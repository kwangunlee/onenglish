"""Free talk with Gemini: transcription limits, expression and openings. No network requests."""

import base64
import io
import math
import os
import struct
import tempfile
import unittest
import wave
from pathlib import Path
from unittest.mock import patch

from streamlit.testing.v1 import AppTest

from core import clients, config, llm, packs, store, stt, tts, tts_providers
from core.clients import AIError
from core.tts_providers import Direction
from core.tts_providers.gemini_tts import style_for
from student import lesson


def recording() -> bytes:
    out = io.BytesIO()
    with wave.open(out, "wb") as clip:
        clip.setparams((1, 2, 16000, 0, "NONE", ""))
        clip.writeframes(b"".join(struct.pack("<h", int(9000 * math.sin(i / 6))) for i in range(16000)))
    return out.getvalue()


def text_answer(text, reason="STOP"):
    return {"candidates": [{"finishReason": reason, "content": {"parts": [{"text": text}] if text else []}}]}


class GeminiTextTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, STT_PROVIDER="google", GOOGLE_API_KEY="test"))
        self.post = self.enterContext(patch.object(clients, "gemini_post"))

    def test_transcription_leaves_room_to_think(self):
        self.post.return_value = text_answer("I like dogs.")
        self.assertEqual("I like dogs.", stt.transcribe(recording()))
        settings = self.post.call_args.args[1]["generationConfig"]
        self.assertGreaterEqual(settings["maxOutputTokens"], 2048)
        self.assertEqual({"thinkingLevel": "low"}, settings["thinkingConfig"])
        self.assertNotIn("temperature", settings)

    def test_running_out_of_room_is_an_error_not_silence(self):
        self.post.return_value = text_answer("", "MAX_TOKENS")
        with self.assertRaises(AIError):
            stt.transcribe(recording())
        self.post.return_value = text_answer("")
        self.assertEqual("", stt.transcribe(recording()))

    def test_models_without_thinking_levels_still_answer(self):
        self.post.side_effect = [AIError("Thinking level is not supported"), text_answer("Hi")]
        self.assertEqual("Hi", stt.transcribe(recording()))
        self.assertNotIn("thinkingConfig", self.post.call_args.args[1]["generationConfig"])
        self.post.reset_mock(side_effect=True)
        clients.gemini_generate("gemini-2.0-flash", {"generationConfig": {"temperature": 0}})
        self.assertEqual(0, self.post.call_args.args[1]["generationConfig"]["temperature"])


class ExpressionTest(unittest.TestCase):
    def test_line_style_replaces_the_single_mood_word(self):
        style = style_for(Direction(instruction="Warm voice. More detail.", mood="excited",
                                    style="gasps, then curious", listener=tts.CHILD_LISTENER, rate=.95))
        self.assertIn("Warm voice.", style)
        self.assertIn("gasps, then curious", style)
        self.assertIn("elementary school", style)
        self.assertNotIn("excited", style)
        self.assertNotIn("More detail", style)
        self.assertEqual("", tts.listener_for(packs.get_character("luna_adult")))

    def test_only_short_english_directions_reach_the_voice(self):
        self.assertEqual("soft, then curious", llm._voice_style(" soft, then  curious "))
        for bad in (None, 3, "", "속삭이듯", "<laugh> hi", "a" * 200, "call 010-1234"):
            self.assertEqual("", llm._voice_style(bad))

    def test_gemini_is_the_default_voice_only_without_an_explicit_choice(self):
        with patch.dict(os.environ, GOOGLE_API_KEY="test", TTS_PROVIDER="", AI_PROVIDER="google"):
            self.assertEqual("gemini", config.tts_provider())
            os.environ["TTS_PROVIDER"] = "openai"
            self.assertEqual("openai", config.tts_provider())


class OpeningTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        path = Path(temp.name)
        self.enterContext(patch.dict(os.environ, DB_BACKEND="sqlite", GOOGLE_API_KEY="test", TTS_PROVIDER="gemini"))
        self.enterContext(patch.multiple(config, DATA_DIR=path, DB_PATH=path / "talk.db"))
        self.enterContext(patch.dict(lesson._opening_clips, clear=True))
        store.init_db()
        self.profile = store.create_profile("민트", "kids", "pass")
        self.voice = self.enterContext(patch.object(tts_providers.get("gemini"), "synthesize", return_value=b"RIFFvoice"))
        self.hello = self.enterContext(patch.object(llm, "opener", return_value=llm.Reply(
            "Hi! Was your recital fun or scary?", "curious", meaning_ko="발표회는 재밌었어, 떨렸어?",
            hints=("It was fun!", "A little scary."), voice_style="warm, then curious")))
        self.reply = self.enterContext(patch.object(llm, "reply", return_value=llm.Reply(
            "Wow, fun!", "excited", voice_style="delighted")))

    def remember(self):
        store.add_memory(profile_id=self.profile["id"], session_id=None, kind="event",
                         summary_ko="피아노 발표회", summary_en="has a piano recital", people=[],
                         sentiment="excited", occurred_on="2026-01-01", followup="ask how the piano recital went",
                         expires_on="2999-01-01", ask_after="2026-01-02")
        with store.connect() as conn:  # 들은 날에는 다시 묻지 않습니다.
            conn.execute("UPDATE memories SET created_at = '2026-01-01T12:00:00+09:00'")

    def test_fixed_first_line_uses_the_chat_voice_and_is_reused(self):
        with patch.object(lesson, "free_opener", return_value=0):
            for _ in range(2):
                chat = lesson.start(self.profile, "luna", "day", [])
                self.assertEqual(b"RIFFvoice", base64.b64decode(chat["audio"]))
        self.voice.assert_called_once()
        self.hello.assert_not_called()

    def test_saved_clip_covers_a_voice_failure(self):
        self.voice.side_effect = AIError("down")
        chat = lesson.start(self.profile, "luna", "day", [])
        self.assertGreater(len(base64.b64decode(chat["audio"])), 1024)

    def test_last_time_is_asked_once_and_only_after_an_answer(self):
        self.remember()
        chat = lesson.start(self.profile, "luna", "day", [])
        self.assertIn("recital", chat["messages"][0]["content"])
        self.assertEqual("warm, then curious", self.voice.call_args.args[2].style)
        self.assertIn("recital", lesson.start(self.profile, "luna", "day", [])["messages"][0]["content"])
        lesson.respond(self.profile, chat, {"kind": "text", "text": "It was fun!"})
        self.assertEqual("delighted", self.voice.call_args.args[2].style)
        self.assertNotIn("recital", lesson.start(self.profile, "luna", "day", [])["messages"][0]["content"])

    def test_role_play_and_failures_do_not_use_last_time(self):
        self.remember()
        lesson.start(self.profile, "mochi", "snack", [])
        self.hello.assert_not_called()
        self.hello.side_effect = RuntimeError
        self.assertTrue(lesson.start(self.profile, "luna", "day", [])["messages"][0]["content"])


class MicrophoneCheckTest(unittest.TestCase):
    def ui(self):
        return AppTest.from_string(
            "import io, streamlit as st, voice_compare\n"
            "from unittest.mock import patch\n"
            "from tests.test_free_talk import recording\n"
            "with patch.object(st, 'audio_input', return_value=io.BytesIO(recording())):\n"
            "    voice_compare.microphone()\n", default_timeout=20)

    def test_shows_the_text_once_per_recording(self):
        ui = self.ui()
        with patch.object(stt, "transcribe", return_value="I like dogs.") as heard:
            ui.run()
            ui.run()
        heard.assert_called_once()
        self.assertEqual("I like dogs.", ui.text[0].value)

    def test_shows_the_reason_for_a_failure(self):
        ui = self.ui()
        with patch.object(stt, "transcribe", side_effect=AIError("키를 확인해 주세요")):
            ui.run()
        self.assertFalse(ui.success)
        self.assertEqual("키를 확인해 주세요", ui.text[0].value)


if __name__ == "__main__":
    unittest.main()
