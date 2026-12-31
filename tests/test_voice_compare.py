"""Gemini speech and the teacher's voice comparison. No network requests."""

import base64
import io
import os
import sys
import unittest
import wave
from pathlib import Path
from unittest.mock import patch

from streamlit.testing.v1 import AppTest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import voice_compare  # noqa: E402
from core import packs, tts_providers  # noqa: E402
from core.clients import AIError  # noqa: E402
from core.tts_providers import Direction, gemini_tts  # noqa: E402


def clip() -> bytes:
    out = io.BytesIO()
    with wave.open(out, "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(24000)
        audio.writeframes(b"\0\0" * 2400)
    return out.getvalue()


def answer(raw, mime="audio/wav"):
    return {"candidates": [{"content": {"parts": [
        {"inlineData": {"mimeType": mime, "data": base64.b64encode(raw).decode()}}]}}]}


class VoiceCompareTest(unittest.TestCase):
    def test_gemini_keeps_directions_out_of_the_spoken_text(self):
        luna = packs.get_character("luna")
        provider = tts_providers.get("gemini")
        with patch.object(gemini_tts, "gemini_post", return_value=answer(clip())) as post:
            audio = provider.synthesize("Hello! ⭐", provider.voice_for(luna), Direction(
                instruction=luna["voice_instruction"], mood="excited", rate=.95))
        self.assertEqual(clip(), audio)
        path, body = post.call_args.args
        self.assertEqual("models/gemini-3.8-flash-lite-tts:generateContent", path)
        part = body["contents"][0]["parts"][0]
        self.assertEqual("Hello!", part["text"])
        self.assertIn("excited", part["speechMetadata"]["style"])
        self.assertEqual("Leda", body["generationConfig"]["speechConfig"]["voiceConfig"]["voice"])
        self.assertNotIn("temperature", body["generationConfig"])  # 3.8 rejects it

    def test_gemini_wraps_raw_pcm_and_reports_empty_answers(self):
        provider = tts_providers.get("gemini")
        with patch.object(gemini_tts, "gemini_post", return_value=answer(b"\0\0" * 50, "audio/L16;rate=16000")):
            with wave.open(io.BytesIO(provider.synthesize("Hi", "Leda", Direction()))) as audio:
                self.assertEqual((16000, 50), (audio.getframerate(), audio.getnframes()))
        with patch.object(gemini_tts, "gemini_post", return_value={"candidates": []}):
            with self.assertRaises(AIError):
                provider.synthesize("Hi", "Leda", Direction())

    def test_every_friend_has_a_known_gemini_voice(self):
        names = {v.name for v in gemini_tts.VOICES}
        for friend in packs.characters_for_level("kids"):
            self.assertIn(tts_providers.get("gemini").voice_for(friend), names)

    def test_one_failure_does_not_hide_the_other_voices(self):
        ui = AppTest.from_string("import voice_compare\nvoice_compare.page()", default_timeout=20)
        openai, google, gemini = (tts_providers.get(i) for i in ("openai", "google", "gemini"))
        with patch.dict(os.environ, GOOGLE_API_KEY="test"), \
                patch.object(openai, "is_available", return_value=True), \
                patch.object(openai, "synthesize", return_value=b"ID3mp3") as spoken, \
                patch.object(google, "is_available", return_value=False), \
                patch.object(gemini, "synthesize", return_value=clip()):
            ui.run()
            self.assertFalse(ui.metric)
            spoken.assert_not_called()  # Opening the page costs nothing.
            ui.button[0].click().run()
        self.assertFalse(ui.exception)
        self.assertEqual(2, len(ui.metric))
        self.assertEqual(1, len(ui.warning))
        self.assertEqual("expressive", spoken.call_args.args[2].mode)
        ui.selectbox[0].set_value("rocky").run()
        self.assertFalse(ui.metric)  # Results never appear under another friend.


if __name__ == "__main__":
    unittest.main()
