"""온잉글리시 기기 음성을 전용 가상 환경에 설치하고 확인합니다."""

import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT / ".local_voice"
PYTHON = LOCAL / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
PACKAGES = ("kokoro-onnx==0.4.9", "lameenc==1.8.1")
RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
MODELS = {
    "kokoro-v1.0.onnx": "7D5DF8ECF7D4B1878015A32686053FD0EEBE2BC377234608764CC0EF3636A6C5",
    "voices-v1.0.bin": "BCA610B8308E8D99F32E6FE4197E7EC01679264EFED0CAC9140FE9C29F1FBF7D",
}


def ensure_packages():
    if not PYTHON.is_file():
        subprocess.run([sys.executable, "-m", "venv", LOCAL], cwd=ROOT, check=True)
    check_versions = """
import sys
from importlib.metadata import PackageNotFoundError, version
try:
    for spec in sys.argv[1:]:
        name, expected = spec.split("==")
        if version(name) != expected:
            sys.exit(1)
except PackageNotFoundError:
    sys.exit(1)
"""
    result = subprocess.run([PYTHON, "-I", "-c", check_versions, *PACKAGES], cwd=ROOT)
    if result.returncode:
        print("기기 음성에 필요한 패키지를 설치합니다.", flush=True)
        subprocess.run(
            [PYTHON, "-m", "pip", "install", "--only-binary=:all:", *PACKAGES],
            cwd=ROOT, check=True,
        )


def checksum(path):
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def ensure_model(name, expected):
    target = LOCAL / name
    if target.is_file() and checksum(target) == expected:
        print(f"{name} 파일을 확인했습니다. 기존 파일을 사용합니다.", flush=True)
        return
    print(f"{name} 파일을 내려받습니다. 잠시 기다려 주세요.", flush=True)
    part = None
    try:
        with tempfile.NamedTemporaryFile(dir=LOCAL, suffix=".part", delete=False) as temp:
            part = Path(temp.name)
            with urlopen(RELEASE + name, timeout=90) as source:
                shutil.copyfileobj(source, temp, length=1024 * 1024)
        if checksum(part) != expected:
            raise ValueError(f"{name} 파일의 검사값이 일치하지 않습니다. 다시 설치해 주세요.")
        part.replace(target)
    finally:
        if part is not None:
            part.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(
        description="온잉글리시 기기 음성을 .local_voice 폴더에 설치하고 작동을 확인합니다.",
        epilog="처음 설치할 때는 인터넷이 필요합니다. 확인된 파일은 다시 받지 않습니다.",
        add_help=False,
    )
    parser.add_argument("-h", "--help", action="help", help="설치하지 않고 도움말만 표시합니다.")
    parser.parse_args()

    try:
        ready = LOCAL / "ready"
        ready.unlink(missing_ok=True)
        print("[1/3] 기기 음성 전용 환경을 확인합니다.", flush=True)
        ensure_packages()
        print("[2/3] 음성 모델 파일을 확인합니다.", flush=True)
        for name, expected in MODELS.items():
            ensure_model(name, expected)
        print("[3/3] 음성 생성이 잘 되는지 확인합니다.", flush=True)
        subprocess.run(
            [PYTHON, "-I", "-X", "utf8", ROOT / "tools" / "local_voice_worker.py", "--check"],
            cwd=ROOT, check=True,
        )
        ready.write_text("ready\n", encoding="utf-8")
    except subprocess.CalledProcessError as exc:
        print(f"설치 또는 작동 확인에 실패했습니다. 위 메시지를 확인해 주세요. (코드 {exc.returncode})",
              file=sys.stderr)
        return 1
    except (OSError, ValueError) as exc:
        print(f"기기 음성을 설치할 수 없습니다. {exc}", file=sys.stderr)
        return 1
    print("기기 음성 준비가 끝났습니다.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
