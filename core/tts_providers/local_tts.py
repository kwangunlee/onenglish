"""Local Kokoro speech in an isolated Python process. Nothing is sent over the network."""
import atexit
import base64
import json
import os
import subprocess
import threading

from .. import config
from ..clients import AIError
from .base import Direction, Provider, Voice, clean_for_speech


class LocalProvider(Provider):
    id = "local"
    name = "Kokoro (PC)"
    voice_field = "voice_local"

    def __init__(self):
        self._lock = threading.Lock()
        self._child = None
        self._home = config.BASE_DIR / ".local_voice"
        self._python = self._home / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
        self._worker = config.BASE_DIR / "tools/local_voice_worker.py"
        atexit.register(self.close)

    def is_available(self):
        return all(p.is_file() for p in (self._worker, self._python, self._home / "ready",
                                        self._home / "kokoro-v1.0.onnx", self._home / "voices-v1.0.bin"))

    def unavailable_reason(self):
        return "PC 음성을 준비하려면 python tools/setup_local_voice.py를 실행해 주세요."

    def list_voices(self):
        return [Voice(v, v, "en-US") for v in
                ("af_heart", "rocky_bright", "mochi_young", "zoom_sport", "af_sarah",
                 "af_bella", "am_michael", "am_puck")]

    def cache_version(self) -> int:
        try:
            return self._worker.stat().st_mtime_ns
        except OSError:
            return 0

    def _start(self):
        # Reload the voice profiles between requests if they changed during a lesson.
        version = self.cache_version()
        if self._child is None or self._child.poll() is not None or version != self._worker_version:
            self.close()
            # Keep credentials out of the synthesis process and speech out of the command line.
            keep = {"PATH", "SYSTEMROOT", "TEMP", "TMP", "WINDIR", "USERPROFILE", "HOME", "LOCALAPPDATA"}
            self._worker_version = version
            self._child = subprocess.Popen(
                [str(self._python), "-I", "-X", "utf8", str(self._worker)],
                cwd=self._home, env={k: v for k, v in os.environ.items() if k.upper() in keep},
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
        return self._child

    def prepare(self):
        """Start loading while the pre-recorded greeting is playing."""
        if not self.is_available() or not self._lock.acquire(blocking=False):
            return
        try:
            self._start()
        except OSError:
            pass  # A failed warm-up must not prevent the student from reading the question.
        finally:
            self._lock.release()

    def close(self):
        child, self._child = self._child, None
        if child is None:
            return
        try:
            child.stdin.close()
        except OSError:
            pass
        if child.poll() is None:
            child.terminate()
        child.wait(timeout=3)
        child.stdout.close()

    def synthesize(self, text: str, voice: str, direction: Direction) -> bytes:
        line = clean_for_speech(text)
        if not line:
            return b""
        request = json.dumps(dict(text=line, voice=voice or "af_heart", rate=direction.rate))
        # Serialize calls so two students can never receive each other's audio.
        with self._lock:
            try:
                child = self._start()
                timeout = threading.Timer(18, child.kill)
                timeout.daemon = True
                timeout.start()
                try:
                    child.stdin.write(request.encode("utf8") + b"\n")
                    child.stdin.flush()
                    encoded = child.stdout.readline()
                finally:
                    timeout.cancel()
                audio = base64.b64decode(encoded.strip(), validate=True)
                if len(audio) < 1024:
                    raise ValueError("No speech")
                return audio
            except (OSError, ValueError, subprocess.SubprocessError) as exc:
                self.close()
                raise AIError("PC에서 영어 음성을 만들지 못했어요.") from exc
