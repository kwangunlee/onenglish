"""선생님 화면의 소리 점검. 목소리를 비교하고, 마이크 소리가 글자로 바뀌는지 확인합니다."""

import hashlib
import time

import streamlit as st

from core import config, packs, stt, tts, tts_providers
from core.clients import AIError

# (음성 id, 화면 이름, 특징, 이 음성을 쓸 때 Secrets에 적을 줄)
CHOICES = [
    ("gemini", "Gemini", "음색은 고정하고 말투만 지시해요.", 'TTS_PROVIDER = "gemini"'),
    ("openai", "OpenAI 생생하게", "표현이 풍부하지만 음색이 조금씩 달라질 수 있어요.",
     'TTS_PROVIDER = "openai"\nVOICE_MODE = "expressive"'),
    ("google", "Google Chirp", "음색이 일정하고 감정은 지시할 수 없어요.", 'TTS_PROVIDER = "google"'),
]

# 화면 이름: (친구가 할 말, 기분, 바로 전에 아이가 한 말, 이 문장의 말투)
# 실제 대화에서는 AI가 답을 쓰면서 기분과 말투도 함께 정합니다.
LINES = {
    "신나는 소식": ("Wow, you played outside! I love running in the park. Did you play with a friend?",
               "excited", "I played outside today.",
               "delighted surprise, then warm and eager to hear more"),
    "놀라고 궁금할 때": ("Shh! Did you hear that? What's making that sound?", "curious", "It is raining.",
                  "hushed and wide-eyed, then leaning in with wonder"),
    "다정하게 위로": ("Oh, you feel sleepy. That's okay. Do you want a soft blanket?",
                "comforting", "I'm tired.", "soft and caring, a small smile at the end"),
}


def make(provider_id: str, character: dict, line: tuple) -> dict:
    """음성 하나. 실패해도 나머지 음성은 비교할 수 있게 안내문을 돌려줍니다."""
    text, mood, scene, style = line
    provider = tts_providers.get(provider_id)
    started = time.perf_counter()
    try:
        if not provider.is_available():
            raise AIError(provider.unavailable_reason())
        audio = provider.synthesize(text, provider.voice_for(character), tts_providers.Direction(
            instruction=character.get("voice_instruction", ""), mood=mood, scene=scene, rate=.95,
            style=style, listener=tts.listener_for(character), mode="expressive"))
        if not audio:
            raise AIError("음성이 비어 있어요. 다시 만들어 주세요.")
    except AIError as exc:
        return {"error": str(exc)}
    except Exception:
        return {"error": "음성을 만들지 못했어요. 잠시 뒤에 다시 시도해 주세요."}
    return {"audio": audio, "seconds": time.perf_counter() - started}


def microphone() -> None:
    st.subheader("마이크 확인")
    st.caption(f"짧게 영어로 말하면 학생 화면과 같은 방법으로 받아써요. 녹음은 저장하지 않아요. "
               f"지금 받아쓰기는 {stt.provider_name()}입니다.")
    clip = st.audio_input("녹음", sample_rate=16000, key="admin_mic", label_visibility="collapsed")
    if clip is None:
        return
    raw = clip.getvalue()
    mark = hashlib.sha256(raw).hexdigest()
    if st.session_state.get("admin_mic_result", {}).get("mark") != mark:
        started = time.perf_counter()
        result = {"mark": mark}
        with st.spinner("받아쓰고 있어요."):
            if stt.is_silent(raw):
                result["error"] = "소리가 너무 작거나 짧아요. 마이크 가까이에서 다시 말해 주세요."
            else:
                try:
                    result["text"] = stt.transcribe(raw)
                    if not result["text"]:
                        result["error"] = "소리는 들어왔지만 말을 찾지 못했어요. 조금 더 또렷하게 말해 주세요."
                except AIError as exc:
                    result["error"] = str(exc)
                except Exception:
                    result["error"] = "받아쓰지 못했어요. 잠시 뒤에 다시 시도해 주세요."
        result["seconds"] = time.perf_counter() - started
        st.session_state.admin_mic_result = result
    result = st.session_state.admin_mic_result
    if result.get("error"):
        st.warning("글자로 바꾸지 못했어요.")
        st.text(result["error"])
    else:
        st.success("마이크와 받아쓰기가 잘 돼요.")
        st.text(result["text"])
        st.caption(f"걸린 시간 {result['seconds']:.1f}초")


def page() -> None:
    microphone()
    st.divider()
    st.subheader("목소리 비교")
    st.caption("같은 문장을 세 가지 음성으로 만들어요. 누를 때마다 음성별로 한 번씩 만들고, "
               "서비스 요금이 조금 나올 수 있어요. 학생 기록은 보내지 않아요.")
    friends = {c["id"]: c for c in packs.characters_for_level("kids")}
    left, right = st.columns(2)
    who = left.selectbox("친구", list(friends), key="admin_voice_friend",
                         format_func=lambda i: friends[i].get("name_ko") or friends[i]["name"])
    which = right.selectbox("상황", list(LINES), key="admin_voice_line")
    st.markdown(f"**{LINES[which][0]}**")

    if st.button("세 목소리 만들기", type="primary", key="admin_voice_make"):
        results = {}
        with st.spinner("목소리를 만들고 있어요. 20초쯤 걸릴 수 있어요."):
            for provider_id, *_ in CHOICES:
                results[provider_id] = make(provider_id, friends[who], LINES[which])
        st.session_state.admin_voice_results = ((who, which), results)

    made_for, results = st.session_state.get("admin_voice_results", (None, {}))
    if made_for != (who, which):
        return
    for column, (provider_id, label, note, setting) in zip(st.columns(len(CHOICES)), CHOICES):
        result = results[provider_id]
        with column.container(border=True):
            st.markdown(f"**{label}**")
            st.caption(note)
            if "error" in result:
                st.warning("이 음성은 만들지 못했어요.")
                st.text(result["error"])
                continue
            audio = result["audio"]
            st.audio(audio, format="audio/wav" if audio.startswith(b"RIFF") else "audio/mpeg")
            st.metric("만드는 데 걸린 시간", f"{result['seconds']:.1f}초")
            st.caption("이 목소리를 쓰려면 Secrets에 적어 주세요.")
            st.code(setting, language="toml")
    st.caption("Secrets에서는 [gcp_service_account]보다 위에 적고, 같은 이름이 이미 있으면 그 줄을 바꿔 주세요. "
               f"지금 회화 음성은 {tts.provider_label()}입니다.")
