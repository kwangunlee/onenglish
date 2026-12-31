"""Exercise the offline worker's real render path with two synthetic phrases."""

import importlib.util
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

try:
    import numpy as np
except ImportError:
    np = None


@unittest.skipIf(np is None, "NumPy is available in the local voice environment")
class VoiceProcessingTests(unittest.TestCase):
    def setUp(self):
        # Return raw PCM from the encoder so we can inspect the rendered line.
        encoder = Mock()
        encoder.encode.side_effect = lambda pcm: pcm
        encoder.flush.return_value = b""
        dependencies = {
            "lameenc": SimpleNamespace(Encoder=lambda: encoder),
            "onnxruntime": SimpleNamespace(),
            "kokoro_onnx": SimpleNamespace(Kokoro=Mock()),
        }
        path = Path(__file__).resolve().parents[1] / "tools" / "local_voice_worker.py"
        spec = importlib.util.spec_from_file_location("voice_worker_under_test", path)
        worker = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, dependencies):
            spec.loader.exec_module(worker)

        self.worker = worker

    def test_clips_only_excess_hiss_after_a_voiced_ending(self):
        hz = 24000
        voiced = .12 * np.sin(np.arange(4800) * 2 * np.pi * 180 / hz)
        hiss = .03 * np.sin(np.arange(2400) * 2 * np.pi * 7000 / hz)
        samples = np.concatenate((voiced, hiss))
        clean = self.worker.soften_stray_hiss
        for phones in ("ɹʌn.", "ɹʌnɪŋ?", "blu!"):
            out = clean(samples, hz, phones, len(samples))
            self.assertEqual(len(out), len(voiced))
            self.assertAlmostEqual(out[-1], 0)
            np.testing.assert_array_equal(out[:-240], voiced[:-240])
        for phones in ("ɹAs.", "dɔɡz?", "fɪʃ!", "biʧ."):
            np.testing.assert_array_equal(clean(samples, hz, phones, len(samples)), samples)
        np.testing.assert_array_equal(clean(voiced, hz, "ɹʌn.", len(voiced)), voiced)
        np.testing.assert_array_equal(clean(voiced[:100], hz, "hi.", 100), voiced[:100])

    def test_only_mochi_raises_pitch_on_both_phrases(self):
        worker = self.worker
        expected_calls = {"rocky_bright": 0, "zoom_sport": 0, "af_heart": 0, "mochi_young": 2}
        for voice, expected in expected_calls.items():
            with self.subTest(voice=voice):
                model = Mock()
                model.get_voices.return_value = list(expected_calls)
                model.get_voice_style.return_value = np.ones(8, dtype=np.float32)
                model.tokenizer.phonemize.side_effect = lambda phrase, **kwargs: phrase
                # Opposite polarities distinguish the two phrases without a speech model.
                model.create.side_effect = [
                    (np.full(4800, level, dtype=np.float32), 24000) for level in (.12, -.16)
                ]
                with patch.object(worker, "raise_pitch", wraps=worker.raise_pitch) as pitch:
                    data = worker.render(model, "Hi there! How are you?", voice, .95)

                self.assertEqual(pitch.call_count, expected)
                self.assertEqual(model.create.call_count, 2)
                self.assertTrue(all(call.args[0].strip() for call in model.create.call_args_list))
                pcm = np.frombuffer(data, dtype=np.int16)
                first = np.flatnonzero(pcm > 0)
                second = np.flatnonzero(pcm < 0)
                self.assertGreater(first.size, 0)
                self.assertGreater(second.size, 0)
                self.assertGreater(second[0] - first[-1], 1, "missing pause between phrases")


if __name__ == "__main__":
    unittest.main()
