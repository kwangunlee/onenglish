"""Offline voice routing and signed-in hint playback, without a speech engine or DB."""

import base64
import os
import unittest
from unittest.mock import patch

from core import llm, packs, tts
from student import lesson


class VoiceRoutingTests(unittest.TestCase):
    @patch.dict(os.environ, TTS_PROVIDER="local")
    def test_children_have_four_distinct_local_voices(self):
        voices = set()
        for friend in ("luna", "rocky", "mochi", "zoom"):
            with self.subTest(friend=friend):
                character = packs.get_character(friend)
                voice = tts.voice_for(character)
                self.assertTrue(voice.strip())
                self.assertEqual(voice, character["voice_local"])
                voices.add(voice)
        self.assertEqual(len(voices), 4)

    @patch.dict(os.environ, TTS_PROVIDER="openai")
    def test_explicit_openai_override_keeps_the_existing_voices(self):
        for friend, expected in {"luna": "shimmer", "rocky": "verse",
                                 "mochi": "coral", "zoom": "fable"}.items():
            with self.subTest(friend=friend):
                self.assertEqual(tts.voice_for(packs.get_character(friend)), expected)


class HintAudioTests(unittest.TestCase):
    def setUp(self):
        self.state = {
            "screen": "chat", "demo": False, "profile": {"id": 1, "level": "kids"},
            "lesson": {"friend": {"id": "rocky"}, "hints": ["Yes, I can.", "Not yet."]},
        }
        self.synthesize = self.enterContext(patch.object(tts, "synthesize"))

    def test_signed_hint_is_cached_by_friend_and_phrase(self):
        clips = [b"ID3-rocky-yes", b"ID3-rocky-not-yet", b"ID3-luna-yes"]
        self.synthesize.side_effect = clips
        first = lesson.example_audio(self.state, 0)
        self.assertEqual(base64.b64decode(first, validate=True), clips[0])
        self.assertEqual(lesson.example_audio(self.state, 0), first)
        self.synthesize.assert_called_once()

        second = lesson.example_audio(self.state, 1)
        self.assertEqual(base64.b64decode(second, validate=True), clips[1])
        self.state["lesson"]["friend"] = {"id": "luna"}
        other = lesson.example_audio(self.state, 0)
        self.assertEqual(base64.b64decode(other, validate=True), clips[2])
        self.assertEqual(
            [(c.args[0], c.kwargs["character"]["id"]) for c in self.synthesize.call_args_list],
            [("Yes, I can.", "rocky"), ("Not yet.", "rocky"), ("Yes, I can.", "luna")],
        )
        self.assertFalse(self.state.get("clip_fallback"))

    @patch.dict(os.environ, TTS_PROVIDER="local")
    def test_changed_voice_profile_invalidates_the_same_hint(self):
        self.synthesize.side_effect = [b"before", b"after"]
        provider = tts.resolve_provider(packs.get_character("rocky"))
        with patch.object(provider, "cache_version", side_effect=[1, 1, 2]):
            first = lesson.example_audio(self.state, 0)
            self.assertEqual(first, lesson.example_audio(self.state, 0))
            self.assertEqual(base64.b64decode(lesson.example_audio(self.state, 0)), b"after")
        self.assertEqual(self.synthesize.call_count, 2)

    def test_failure_returns_only_the_displayed_hint_and_can_be_retried(self):
        self.synthesize.side_effect = [llm.LLMError("Internal failure"), b"ID3-recovered"]
        self.assertEqual(lesson.example_audio(self.state, 1), "")
        self.assertEqual(self.state["clip_fallback"], "Not yet.")
        retried = lesson.example_audio(self.state, 1)
        self.assertEqual(base64.b64decode(retried, validate=True), b"ID3-recovered")
        self.assertFalse(self.state.get("clip_fallback"))

    def test_malformed_or_out_of_range_index_cannot_play_or_reveal_text(self):
        for which in (-1, 2, 999, None, False, True, 0.0, "0", "Speak this!", [], {}):
            with self.subTest(which=which):
                self.state["clip_fallback"] = "Previous hint"
                self.assertEqual(lesson.example_audio(self.state, which), "")
                self.assertFalse(self.state.get("clip_fallback"))
        self.synthesize.assert_not_called()

    def test_demo_and_unsigned_requests_do_not_synthesize_or_disclose_hints(self):
        for updates in ({"demo": True}, {"profile": None}):
            with self.subTest(updates=updates):
                state = {**self.state, **updates}
                self.assertEqual(lesson.example_audio(state, 0), "")
                self.assertFalse(state.get("clip_fallback"))
        self.synthesize.assert_not_called()


if __name__ == "__main__":
    unittest.main()
