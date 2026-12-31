"""Render public classroom scripts with the local engine only. No credentials or DB."""
import argparse
from pathlib import Path
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from core import packs, tts_providers  # noqa: E402
from student import lesson  # noqa: E402


def scripts():
    for name, rows in lesson.OPENINGS.items():
        for i, row in enumerate(rows):
            yield name, f"openings/{name}-{i}.mp3", row[0]
        for i, row in enumerate(lesson.MISSIONS):
            yield name, lesson.mission_clip(name, i), row[0]
        for scene, practice in lesson.PRACTICE.items():
            if name != scene:
                yield name, lesson.scene_clip(name, scene), practice[0][0]
    for name, rows in lesson.PRACTICE.items():
        for i, row in enumerate(rows):
            for j in (0, 2, 3):
                yield name, f"practice/{name}-{i}-{j}.mp3", row[j]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--replace", action="store_true", help="Replace previously generated clips.")
    parser.add_argument("--friend", choices=lesson.OPENINGS)
    args = parser.parse_args()
    provider = tts_providers.get("local")
    if not provider.is_available():
        parser.error(provider.unavailable_reason())
    rows = [(name, file, line) for name, file, line in scripts()
            if not args.friend or args.friend == name]
    if not args.replace and any((ROOT / "static" / file).is_file() for _, file, _ in rows):
        parser.error("Use --replace to refresh existing files.")
    with tempfile.TemporaryDirectory(dir=ROOT / ".local_voice") as temp:
        for n, (name, file, line) in enumerate(rows, 1):
            voice = provider.voice_for(packs.get_character(name))
            if not voice:
                parser.error(f"Missing voice_local for {name}.")
            audio = provider.synthesize(line, voice, tts_providers.Direction(rate=.95))
            path = Path(temp) / file
            path.parent.mkdir(exist_ok=True)
            path.write_bytes(audio)
            if n % 10 == 0:
                print(n, "/", len(rows), name, voice, flush=True)
        for _, file, _ in rows:
            target = ROOT / "static" / file
            target.parent.mkdir(exist_ok=True)
            (Path(temp) / file).replace(target)
        print("Kokoro clips saved", len(rows))


if __name__ == "__main__":
    main()
