"""
Gemini 음성 합성 (gemini-3.8-flash-lite-tts 계열).

대화에 쓰는 GOOGLE_API_KEY 를 그대로 씁니다. 서비스 계정은 필요 없습니다.
목소리는 고정한 채 말투만 글로 지시할 수 있습니다. 읽을 문장은 적힌 그대로
읽으므로, 말투 지시는 문장에 섞지 않고 speechMetadata.style 에 따로 넣습니다.
"""

import base64
import binascii
import io
import re
import wave

from .. import config
from ..clients import AIError, gemini_post
from .base import Direction, Provider, Voice, clean_for_speech

VOICES = [
    Voice("Leda", "부드러운 여성", "en-US"),
    Voice("Kore", "밝은 여성", "en-US"),
    Voice("Aoede", "따뜻한 여성", "en-US"),
    Voice("Zephyr", "경쾌한 여성", "en-US"),
    Voice("Orus", "활발한 남성", "en-US"),
    Voice("Puck", "경쾌한 남성", "en-US"),
    Voice("Charon", "차분한 남성", "en-US"),
    Voice("Fenrir", "힘있는 남성", "en-US"),
]


def style_for(direction: Direction) -> str:
    """말투 지시. 길면 효과가 떨어져서 캐릭터 말투 첫 문장과 이 문장의 말투만 씁니다."""
    parts = [re.split(r"(?<=[.!?])\s", direction.instruction.strip(), maxsplit=1)[0]]
    if direction.style:
        parts.append(f"This line: {direction.style.rstrip('.')}.")
    elif direction.mood:
        parts.append(f"Mood: {direction.mood}.")
    parts.append(direction.listener)
    if direction.rate < 1:
        parts.append("Slightly unhurried.")
    return " ".join(p for p in parts if p)


def _as_wav(raw: bytes, mime: str) -> bytes:
    """기본 응답은 완성된 WAV 입니다. 머리말 없는 PCM 이 오면 감싸 줍니다."""
    if raw.startswith(b"RIFF"):
        return raw
    if "l16" not in mime.lower() and "pcm" not in mime.lower():
        raise AIError("Gemini 음성 형식을 읽지 못했어요.")
    rate = re.search(r"rate=(\d+)", mime)
    out = io.BytesIO()
    with wave.open(out, "wb") as clip:
        clip.setnchannels(1)
        clip.setsampwidth(2)
        clip.setframerate(int(rate.group(1)) if rate else 24000)
        clip.writeframes(raw)
    return out.getvalue()


class GeminiProvider(Provider):
    id = "gemini"
    name = "Gemini"
    supports_direction = True
    voice_field = "voice_gemini"

    def is_available(self) -> bool:
        return bool(config.google_api_key())

    def unavailable_reason(self) -> str:
        return "Gemini 음성에는 GOOGLE_API_KEY가 필요해요."

    def list_voices(self) -> list[Voice]:
        return list(VOICES)

    def voice_for(self, character: dict) -> str:
        # Chirp 과 Gemini 는 목소리 이름이 같습니다. en-US-Chirp3-HD-Leda -> Leda
        return super().voice_for(character) or (
            (character.get("voice_google") or "").strip().rsplit("-", 1)[-1])

    def synthesize(self, text: str, voice: str, direction: Direction) -> bytes:
        cleaned = clean_for_speech(text)
        if not cleaned:
            return b""
        voice = voice or "Leda"
        model = config.gemini_tts_model()
        style = style_for(direction)
        part = {"text": cleaned}
        if style:
            part["speechMetadata"] = {"style": style}

        from . import record_call
        record_call(provider=self.id, model=model, voice=voice, mode="style",
                    used_instructions=bool(style), instructions=style)

        result = gemini_post(f"models/{model}:generateContent", {
            "contents": [{"role": "user", "parts": [part]}],
            "generationConfig": {
                "responseModalities": ["AUDIO"],
                "speechConfig": {"voiceConfig": {"voice": voice}},
            },
        })
        for candidate in result.get("candidates") or []:
            for item in (candidate.get("content") or {}).get("parts") or []:
                audio = item.get("inlineData") or {}
                if audio.get("data"):
                    try:
                        raw = base64.b64decode(audio["data"], validate=True)
                    except (binascii.Error, ValueError) as exc:
                        raise AIError("Gemini 음성 응답을 읽지 못했어요.") from exc
                    return _as_wav(raw, audio.get("mimeType") or "")
        raise AIError("Gemini가 음성을 돌려주지 않았어요. 다시 시도해 주세요.")
