"""Rebuild Pip's local dialogue only. Never overwrite the recorded Luna takes."""
import json
from pathlib import Path
import re
import subprocess

import numpy as np

from local_voice_worker import english_sounds, load_voice

STORY = Path(__file__).resolve().parents[1] / "story_quest"
# Generate at natural speed. Asking Kokoro to speak very slowly can add stray
# consonants to short lines. Adjust tempo separately from character pitch.
#                 voice       synthesis rate   pitch
CAST = {"Pip": ("af_sky", 1.05, 1.165)}
PROMPTS = {"way"}
# Milliseconds of extra voicing following the final consonant in these takes.
TAIL_MS = {("open", 0): 185, ("pip", 0): 97,
           ("splash", 2): 163, ("lost", 0): 52, ("way", 0): 92}


def dialogue(model, key, speaker, line):
    voice, rate, pitch = CAST[speaker]
    text = line.replace("’", "'")
    parts = re.split(r"(?<=[.!?…])\s+", text)
    frames = []
    for index, part in enumerate(parts):
        sounds = english_sounds(model, part.replace("…", "!"))
        sounds = sounds.replace("Iˈæm", "I ˈæm").replace("ɹɹ ", "ɹ ").replace("ɪnðə", "ɪn ðə")
        if key == "reunion" and index:
            rate += .08
        samples, hz = model.create(sounds, voice=voice, speed=rate, is_phonemes=True, trim=False)
        active = np.flatnonzero(np.abs(samples) > .002)
        if not len(active):
            raise ValueError(f"Silent phrase in {key}")
        tail = TAIL_MS.get((key, index), -65)
        start = max(0, active[0] - int(.04 * hz))
        samples = samples[start:active[-1] - int(tail * hz / 1000)]
        fade = int(.012 * hz)
        samples[-fade:] *= np.linspace(1, 0, fade)
        if index:
            pause = .29 if parts[index - 1].endswith("…") else .16
            frames.append(np.zeros(int(pause * hz), dtype=np.float32))
        frames.append(samples)
    signal = np.concatenate(frames)
    peak = float(np.max(np.abs(signal)))
    rms = float(np.sqrt(np.mean(signal ** 2)))
    if not np.isfinite(rms) or rms < .0001:
        raise ValueError(f"Invalid speech in {key}")
    signal *= min(.80 / peak, .112 / rms)
    signal = np.pad(signal, (int(.04 * hz), int(.1 * hz)))
    tempo = .76 if key in PROMPTS else .82
    if key in {"reunion", "shine", "open"}:
        tempo = .90
    filters = f"asetrate={round(hz * pitch)},aresample={hz},atempo={tempo / pitch:.5f}"
    return subprocess.run([
        "ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(hz), "-ac", "1", "-i", "pipe:0",
        "-af", filters, "-b:a", "96k", "-f", "mp3", "pipe:1",
    ], input=signal.tobytes(), stdout=subprocess.PIPE, check=True).stdout


def main():
    script = (STORY / "lines.js").read_text(encoding="utf8")
    lines = json.loads(script.split("window.storyLines = ", 1)[1].strip().removesuffix(";"))
    model = load_voice()
    for key, (speaker, line, _) in lines.items():
        if speaker not in CAST:
            continue
        if not re.fullmatch("[a-z]+", key) or key == "moonlight":
            raise ValueError(key)
        path = STORY / "audio" / (key + ".mp3")
        clip = dialogue(model, key, speaker, line)
        path.write_bytes(clip)
        print(key, len(clip))


if __name__ == "__main__":
    main()

