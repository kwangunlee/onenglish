"""Google Cloud Text-to-Speech REST API. 서비스 계정 또는 ADC로 인증합니다."""

import base64
import json
from functools import lru_cache

import google.auth
from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import AuthorizedSession
from google.oauth2 import service_account

import requests

from .. import config
from ..clients import AIError
from .base import Direction, Provider, Voice, clean_for_speech

ENDPOINT = "https://texttospeech.googleapis.com/v1/text:synthesize"
VOICES_ENDPOINT = "https://texttospeech.googleapis.com/v1/voices"
TIMEOUT = 30

# 참고용 기본 목록. 실제 사용 가능한 목록은 list_voices() 로 받아옵니다.
KNOWN_VOICES = [
    Voice("en-US-Chirp3-HD-Leda", "부드러운 여성", "en-US"),
    Voice("en-US-Chirp3-HD-Kore", "밝은 여성", "en-US"),
    Voice("en-US-Chirp3-HD-Aoede", "따뜻한 여성", "en-US"),
    Voice("en-US-Chirp3-HD-Zephyr", "경쾌한 여성", "en-US"),
    Voice("en-US-Chirp3-HD-Orus", "활발한 남성", "en-US"),
    Voice("en-US-Chirp3-HD-Puck", "경쾌한 남성", "en-US"),
    Voice("en-US-Chirp3-HD-Charon", "차분한 남성", "en-US"),
    Voice("en-US-Chirp3-HD-Fenrir", "힘있는 남성", "en-US"),
]


def _language_of(voice: str) -> str:
    """목소리 이름 앞부분이 언어 코드입니다. en-US-Chirp3-HD-Leda -> en-US"""
    parts = voice.split("-")
    if len(parts) >= 2:
        return f"{parts[0]}-{parts[1]}"
    return "en-US"


@lru_cache(maxsize=1)
def _credentials(account_json: str, quota_project: str):
    scopes = ["https://www.googleapis.com/auth/cloud-platform"]
    try:
        if account_json:
            creds = service_account.Credentials.from_service_account_info(
                json.loads(account_json), scopes=scopes
            )
            return creds.with_quota_project(quota_project) if quota_project else creds
        creds, _ = google.auth.default(scopes=scopes, quota_project_id=quota_project or None)
        return creds
    except (ValueError, TypeError, GoogleAuthError) as exc:
        raise AIError("Google 음성 인증 설정을 확인해 주세요. "
                      "서비스 계정 또는 Google 기본 인증(ADC)이 필요합니다.") from exc


def _session():
    return AuthorizedSession(_credentials(config.gcp_service_account_json(),
                                          config.google_tts_quota_project()))


class GoogleProvider(Provider):
    id = "google"
    name = "Google"
    # Chirp3-HD 등은 연기 지시를 받지 않습니다. 음색이 항상 일정합니다.
    supports_direction = False
    voice_field = "voice_google"

    def is_available(self) -> bool:
        try:
            _credentials(config.gcp_service_account_json(), config.google_tts_quota_project())
            return True
        except AIError:
            return False

    def unavailable_reason(self) -> str:
        return "Google 음성에 사용할 [gcp_service_account] 또는 기본 인증(ADC)을 확인해 주세요."

    def list_voices(self) -> list[Voice]:
        try:
            with _session() as session:
                response = session.get(VOICES_ENDPOINT, params={"languageCode": "en-US"},
                                       timeout=TIMEOUT)
            response.raise_for_status()
            data = response.json()
        except Exception:
            return list(KNOWN_VOICES)

        out = []
        for v in data.get("voices", []):
            name = v.get("name", "")
            if not name:
                continue
            gender = (v.get("ssmlGender") or "").lower()
            out.append(Voice(name, gender, ", ".join(v.get("languageCodes", []))))
        return out or list(KNOWN_VOICES)

    def synthesize(self, text: str, voice: str, direction: Direction) -> bytes:
        cleaned = clean_for_speech(text)
        if not cleaned:
            return b""

        voice = voice or "en-US-Chirp3-HD-Leda"
        rate = max(0.25, min(4.0, direction.rate))

        payload = {
            "input": {"text": cleaned},
            "voice": {"languageCode": _language_of(voice), "name": voice},
            "audioConfig": {"audioEncoding": "MP3", "speakingRate": rate},
        }

        from . import record_call
        record_call(provider=self.id, model="google-tts", voice=voice,
                    mode="n/a (연기 지시 미지원)", used_instructions=False,
                    instructions="")

        audio = self._post(payload)
        if audio is not None:
            return audio

        # 일부 목소리는 speakingRate 를 받지 않습니다. 속도를 빼고 한 번 더.
        payload["audioConfig"].pop("speakingRate", None)
        audio = self._post(payload, raise_on_fail=True)
        return audio or b""

    def _post(self, payload: dict, raise_on_fail: bool = False):
        try:
            with _session() as session:
                response = session.post(ENDPOINT, json=payload, timeout=TIMEOUT)
        except GoogleAuthError as exc:
            raise AIError("Google 음성 OAuth 인증에 실패했어요. 서비스 계정을 확인해 주세요.") from exc
        except requests.RequestException as exc:
            raise AIError("Google 음성 서버에 연결하지 못했어요.") from exc

        if response.status_code == 200:
            content = response.json().get("audioContent")
            if content:
                return base64.b64decode(content)
            if raise_on_fail:
                raise AIError("Google 음성 응답이 비어 있어요.")
            return None

        detail = self._error_detail(response)
        if not raise_on_fail and "speakingrate" in detail.lower():
            return None  # 속도 빼고 재시도
        raise AIError(self._friendly_error(response.status_code, detail))

    @staticmethod
    def _error_detail(response) -> str:
        try:
            return str(response.json().get("error", {}).get("message", ""))
        except Exception:
            return (response.text or "")[:300]

    @staticmethod
    def _friendly_error(status: int, detail: str) -> str:
        if status in (401, 403):
            return ("Google 음성 요청이 거부됐어요. 서비스 계정의 권한, "
                    "사용 프로젝트의 Cloud Text-to-Speech API 및 결제 상태를 확인해 주세요. "
                    f"(HTTP {status}: {detail})")
        if status == 400:
            return (
                "Google 음성 요청이 잘못됐어요. 목소리 이름이 맞는지 확인해 주세요.\n"
                "  python tools/voice_test.py --google-voices\n"
                f"(원문: {detail})"
            )
        if status == 429:
            return "Google 음성 사용량 한도를 넘었어요. 잠시 뒤에 다시 시도해 주세요."
        return f"Google 음성을 만들지 못했어요 (HTTP {status}): {detail}"
