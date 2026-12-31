"""Rebuild the bundled offline demo speech on Windows.

Requires Microsoft Zira Desktop, PowerShell with System.Speech and FFmpeg
with libmp3lame. Run python tools/generate_practice_voice.py --replace
after changing the PRACTICE rows. No API, app imports or database access.
"""

import argparse
import ast
import json
import math
import re
import shutil
import subprocess
import tempfile
import wave
from array import array
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "static" / "practice"
SYNTH = r"""
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $voice.SelectVoice('Microsoft Zira Desktop')
    $voice.Rate = -1
    $lines = Get-Content -LiteralPath 'lines.json' -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($line in $lines) {
        $voice.SetOutputToWaveFile((Join-Path (Get-Location).Path ($line.name + '.wav')))
        $voice.Speak($line.text)
        $voice.SetOutputToNull()
    }
} finally {
    $voice.Dispose()
}
"""


def practice_lines():
    tree = ast.parse((ROOT / "student" / "lesson.py").read_text(encoding="utf-8"))
    table = ast.literal_eval(next(
        node.value for node in tree.body if isinstance(node, ast.Assign)
        and isinstance(node.targets[0], ast.Name) and node.targets[0].id == "PRACTICE"
    ))
    for friend, rows in table.items():
        if not re.fullmatch("[a-z_]+", friend):
            raise ValueError("Invalid character ID")
        for i, row in enumerate(rows):
            for j in (0, 2, 3):
                yield {"name": f"{friend}-{i}-{j}", "text": row[j]}


def encode(wav: Path) -> Path:
    with wave.open(str(wav), "rb") as stream:
        if (stream.getnchannels(), stream.getsampwidth()) != (1, 2):
            raise ValueError(f"Expected mono 16-bit WAV from Zira: {wav.name}")
        rate = stream.getframerate()
        raw = array("h", stream.readframes(stream.getnframes()))

    # Keep quiet consonants, brief padding and the original pauses inside a sentence.
    first = next(i for i, v in enumerate(raw) if abs(v) > 32)
    last = len(raw) - next(i for i, v in enumerate(reversed(raw)) if abs(v) > 32)
    clip = raw[max(0, first - int(.08 * rate)):last + int(.18 * rate)]
    # One static gain adjustment per line. Target -19 dBFS RMS with headroom.
    rms = math.sqrt(sum(v * v for v in clip) / len(clip))
    desired = -19 - 20 * math.log10(rms / 32768)
    headroom = -2 - 20 * math.log10(max(map(abs, clip)) / 32768)
    gain = min(headroom, max(-3, min(3, desired)))
    path = wav.with_suffix(".mp3")
    subprocess.run([
        "ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1",
        "-i", "pipe:0", "-af", f"volume={gain:.2f}dB", "-c:a", "libmp3lame",
        "-b:a", "80k", str(path),
    ], input=clip.tobytes(), check=True)
    check = subprocess.check_output([
        "ffmpeg", "-v", "error", "-xerror", "-i", str(path), "-f", "s16le", "pipe:1",
    ])
    samples = array("h", check)
    if abs(len(samples) - len(clip)) > rate * .05 or not 1024 < max(map(abs, samples)) < 32767:
        raise ValueError(f"Length, silence or clipping error: {path.name}")
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--replace", action="store_true", help="Replace existing demo MP3s")
    args = parser.parse_args()
    shell = shutil.which("pwsh") or shutil.which("powershell")
    if not shell or not shutil.which("ffmpeg"):
        parser.error("PowerShell and FFmpeg are required.")
    lines = list(practice_lines())
    if not args.replace and any((OUT / f"{line['name']}.mp3").exists() for line in lines):
        parser.error("Files already exist. Use --replace to regenerate.")
    with tempfile.TemporaryDirectory() as folder:
        temp = Path(folder)
        (temp / "lines.json").write_text(json.dumps(lines), encoding="utf-8")
        subprocess.run([shell, "-NoProfile", "-NonInteractive", "-Command", SYNTH],
                       cwd=temp, check=True)
        encoded = [encode(temp / f"{line['name']}.wav") for line in lines]
        OUT.mkdir(parents=True, exist_ok=True)
        for clip in encoded:
            shutil.copyfile(clip, OUT / clip.name)
        print(f"Verified and saved {len(encoded)} MP3s ({sum(p.stat().st_size for p in encoded)} bytes)")


if __name__ == "__main__":
    main()
