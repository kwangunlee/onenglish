"""Run python tools/generate_opening_voice.py --replace on Windows to refresh free-chat audio."""

import argparse
import json
import re
import runpy
import shutil
import subprocess
import tempfile
from pathlib import Path

if __package__:
    from .generate_practice_voice import ROOT, SYNTH, encode
else:
    from generate_practice_voice import ROOT, SYNTH, encode


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--replace", action="store_true", help="Replace existing opening MP3s")
    args = parser.parse_args()
    shell = shutil.which("pwsh") or shutil.which("powershell")
    if not shell or not shutil.which("ffmpeg"):
        parser.error("PowerShell and FFmpeg are required.")
    output = ROOT / "static" / "openings"
    tables = runpy.run_path(str(ROOT / "student" / "openings.py"))
    openings = {**tables["OPENINGS"], "mission": tables["MISSIONS"]}
    lines = []
    for character, rows in openings.items():
        if not re.fullmatch("[a-z_]+", character):
            parser.error("Invalid character ID.")
        for i, (text, _, _, _) in enumerate(rows):
            name = f"{character}-{i}"
            if not args.replace and (output / f"{name}.mp3").exists():
                parser.error("Files already exist. Use --replace to regenerate.")
            lines.append({"name": name, "text": text})
    with tempfile.TemporaryDirectory() as folder:
        temp = Path(folder)
        (temp / "lines.json").write_text(json.dumps(lines), encoding="utf-8")
        subprocess.run([shell, "-NoProfile", "-NonInteractive", "-Command", SYNTH],
                       cwd=temp, check=True)
        encoded = [encode(temp / f"{line['name']}.wav") for line in lines]
        output.mkdir(parents=True, exist_ok=True)
        for clip in encoded:
            shutil.copyfile(clip, output / clip.name)
        print(f"Verified and saved {len(encoded)} opening MP3s.")


if __name__ == "__main__":
    main()
