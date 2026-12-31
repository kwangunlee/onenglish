"""Isolated, offline English speech worker. Read one JSON line, write one MP3 as base64."""
import base64
import json
import os
from pathlib import Path
import re
import sys

import lameenc
import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

HOME = Path(__file__).resolve().parents[1] / ".local_voice"
# Calibrate each voice at the synthesis stage, before playback.
TEMPO = {"af_heart": .84, "af_bella": .84, "am_michael": .96, "am_puck": .84, "af_sarah": .94}


# Each role has its own timbre, pitch ratio, and final speaking tempo.
# The regular Kokoro voices (including Luna) keep their original synthesis path.
PROFILES = {
    # For Rocky and Zoom, tune only the model's style and pace. Leave the
    # waveform at the native pitch so speech retains its natural resonance.
    "rocky_bright": ({"am_fenrir": .70, "af_heart": .30}, 1.0, .92),
    "mochi_young": ({"af_bella": .82, "af_heart": .18}, 1.14, .96),
    "zoom_sport": ({"am_echo": .55, "am_fenrir": .32, "af_heart": .13}, 1.0, 1.0),
}


def raise_pitch(samples, ratio):
    # Limit high frequencies before downsampling. Keep the MP3 sample rate
    # unchanged so regular, slow and offline playback use the same timbre.
    taps = np.arange(-16, 17)
    kernel = np.sinc(taps / ratio) * np.hanning(len(taps))
    filtered = np.convolve(samples, (kernel / kernel.sum()).astype(np.float32), mode="same")
    pos = np.arange(0, len(filtered), ratio)
    return np.interp(pos, np.arange(len(filtered)), filtered).astype(np.float32)


def load_voice():
    options = ort.SessionOptions()
    options.intra_op_num_threads = min(5, max(1, (os.cpu_count() or 2) // 2))
    options.inter_op_num_threads = 1
    options.add_session_config_entry("session.intra_op.allow_spinning", "0")
    session = ort.InferenceSession(str(HOME / "kokoro-v1.0.onnx"), sess_options=options,
                                   providers=["CPUExecutionProvider"])
    return Kokoro.from_session(session, str(HOME / "voices-v1.0.bin"))


def english_sounds(model, phrase):
    # Express US diphthongs and affricates as the single tokens used by Kokoro.
    sounds = model.tokenizer.phonemize(phrase, lang="en-us")
    for ipa, token in (("aɪ", "I"), ("eɪ", "A"), ("oʊ", "O"), ("aʊ", "W"),
                       ("ɔɪ", "Y"), ("tʃ", "ʧ"), ("dʒ", "ʤ"), ("ɜːɹ", "ɜɹ"),
                       ("ɜː", "ɜɹ"), ("ɚ", "əɹ"), ("ɐ", "ə"), ("ː", "")):
        sounds = sounds.replace(ipa, token)
    return sounds


def soften_stray_hiss(samples, hz, phones, end):
    """Suppress an extra hiss after a voiced ending, never a real final s or sh."""
    ending = phones.rstrip(' .?!,;:…"”')
    stop = ending.endswith(("d", "g", "b"))
    if not stop and not ending.endswith(tuple("mnŋɹləɜɑɔæɛɪiʊuʌaAIOWY")):
        return samples
    # A few short Kokoro utterances add an unvoiced fricative after the final
    # vowel or nasal. Require a sustained burst after the last voiced frame.
    hop = int(hz * .005)
    count = min(52, end // hop)
    if count < 16:
        return samples
    start = end - count * hop
    tail = samples[start:end].reshape(count, hop)
    energy = np.mean(tail ** 2, axis=1)
    changes = np.mean(np.diff(tail, axis=1) ** 2, axis=1)
    voiced = np.flatnonzero((energy > .003 ** 2) & (changes < .48 ** 2 * energy))
    if not len(voiced):
        return samples
    onset = voiced[-1] + 1
    hiss = (changes[onset:] > energy[onset:]) & (energy[onset:] > .002 ** 2)
    if np.count_nonzero(hiss) < (12 if stop else 6) or count - onset > 39:
        return samples
    # Keep the brief release of a voiced stop (for example, the d in build).
    cut = start + (onset + (7 if stop else 0)) * hop
    clean = samples[:cut].copy()
    fade = min(cut, hop * 2)
    clean[-fade:] *= np.linspace(1, 0, fade)
    return clean


def render(model, text, voice, rate):
    text = text.strip().replace("’", "'").replace("…", "...")
    if not text or len(text) > 1200 or (voice not in PROFILES and voice not in model.get_voices()):
        raise ValueError("Invalid speech request")
    pitch, tempo, style = 1.0, TEMPO.get(voice, 1.0), voice
    if voice in PROFILES:
        mix, pitch, tempo = PROFILES[voice]
        style = sum(model.get_voice_style(name) * weight for name, weight in mix.items())
    # Account for the pitch shift before synthesis to keep learner-friendly timing.
    speed = max(.65, min(1.35, rate * tempo / pitch))
    # Short exchanges often contain an exclamation and a follow-up question.
    # Keep the words of each thought together and give the learner a small pause.
    parts = re.split(r"(?<=[!?])\s+|(?<!\bMr\.)(?<!\bMs\.)(?<!\bMrs\.)(?<=\.)\s+(?=[A-Z])", text, maxsplit=5)
    frames = []
    for part in parts:
        if not re.search(r"\w", part):
            continue
        phrase_rate = speed * .96 if len(part.split()) >= 7 else speed
        if voice == "rocky_bright" and part.endswith("!"):
            phrase_rate *= 1.035
        phones = english_sounds(model, part)
        samples, hz = model.create(phones, voice=style, speed=phrase_rate, is_phonemes=True, trim=False)
        active = np.flatnonzero(np.abs(samples) > .002)
        if len(active) == 0:
            raise ValueError("Silent phrase")
        if voice in ("rocky_bright", "zoom_sport"):
            samples = soften_stray_hiss(samples, hz, phones, active[-1] + 1)
        samples = samples[max(0, active[0] - int(.04 * hz)):active[-1] + int(.075 * hz)]
        if pitch != 1.0:
            samples = raise_pitch(samples, pitch)
        if frames:
            pause = .145 if voice == "rocky_bright" else .17
            frames.append(np.zeros(int(pause * hz), dtype=np.float32))
        frames.append(samples)
    signal = np.concatenate(frames)
    peak = float(np.max(np.abs(signal)))
    rms = float(np.sqrt(np.mean(signal ** 2)))
    if not np.isfinite(rms) or rms < .0001:
        raise ValueError("No usable speech")
    # One gain per line keeps natural stresses intact.
    signal = signal * min(.84 / peak, .113 / rms)
    signal = np.pad(signal, (int(.04 * hz), int(.09 * hz)))
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(96)
    encoder.set_in_sample_rate(hz)
    encoder.set_channels(1)
    encoder.set_quality(2)
    return encoder.encode(np.int16(signal * 32767).tobytes()) + encoder.flush()


def main():
    model = load_voice()
    if "--check" in sys.argv:
        assert len(render(model, "How are you?", "af_heart", .95)) > 1024
        print("OK")
        return
    for message in sys.stdin.buffer:
        try:
            request = json.loads(message)
            clip = render(model, **request)
            response = base64.b64encode(clip)
        except Exception:
            # Never echo student text or details to logs.
            response = b""
        sys.stdout.buffer.write(response + b"\n")
        sys.stdout.buffer.flush()


if __name__ == "__main__":
    main()
