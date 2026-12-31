"""OnEnglish student entry point. Run with python -m streamlit run app.py."""
import secrets
import time
from html import escape
from pathlib import Path
import os
import sys

import streamlit as st


# ── 잘못된 실행 방법 막기 ─────────────────────────────────────────
# 스트림릿 앱은 "python app.py" 가 아니라 "streamlit run app.py" 로 띄워야 합니다.
# 그냥 두면 경고가 수십 줄 쏟아지고 브라우저도 안 열려서 뭐가 문제인지 알기
# 어렵기 때문에, 여기서 바로 잡고 안내문을 띄웁니다.
def _running_under_streamlit() -> bool:
    for module_path in (
        "streamlit.runtime.scriptrunner",
        "streamlit.runtime.scriptrunner_utils.script_run_context",
    ):
        try:
            module = __import__(module_path, fromlist=["get_script_run_ctx"])
            return module.get_script_run_ctx() is not None
        except Exception:
            continue
    return True  # 확인할 수 없으면 그냥 진행합니다.


if not _running_under_streamlit():
    print(
        "\n"
        "  ─────────────────────────────────────────────────\n"
        "   실행 방법이 올바르지 않습니다.\n"
        "  ─────────────────────────────────────────────────\n"
        "\n"
        "   ✗  python app.py\n"
        "   ✓  streamlit run app.py\n"
        "\n"
        "   아래 명령으로 다시 실행해 주세요.\n"
        "\n"
        "       streamlit run app.py\n"
        "\n"
        "   (윈도우에서는 run.bat 을 더블클릭해도 됩니다)\n",
        file=sys.stderr,
    )
    sys.exit(1)


st.set_page_config(
    page_title="OnEnglish",
    page_icon=str(Path(__file__).parent / "assets/onenglish-bulb.webp"),
    layout="wide",
    initial_sidebar_state="collapsed",
)


# ── secrets → 환경변수 다리 ───────────────────────────────────────
# core/ 는 환경변수만 읽습니다. 여기서 한 번 옮겨줍니다.
# Streamlit Cloud 에 올려도 st.secrets 가 똑같이 동작하므로 코드 변경이 없습니다.
_SECRET_KEYS = (
    "OPENAI_API_KEY", "CHAT_MODEL", "STT_MODEL", "TTS_MODEL",
    "MAX_HISTORY_TURNS", "MAX_REPLY_TOKENS", "MEMORY_RECALL_COUNT",
    "ALLOW_SIGNUP", "APP_PASSWORD", "PARENT_PASSWORD", "ADMIN_PASSWORD",
    "VOICE_MODE",
    # 프로바이더 선택: AI_PROVIDER 한 줄이면 대화·음성인식·음성합성이 모두 바뀝니다.
    "AI_PROVIDER", "CHAT_PROVIDER", "STT_PROVIDER", "TTS_PROVIDER",
    # 키
    "GOOGLE_API_KEY", "GOOGLE_TTS_KEY", "GOOGLE_TTS_QUOTA_PROJECT",
    # Google 모델 이름 (바뀔 수 있어 설정으로 뺐습니다)
    "GEMINI_CHAT_MODEL", "GEMINI_STT_MODEL", "GEMINI_TTS_MODEL",
    # 데이터베이스 (비워두면 이 컴퓨터의 SQLite 파일)
    "DB_BACKEND", "FIRESTORE_PROJECT", "FIRESTORE_DATABASE",
    "CLOUD_SQL_INSTANCE", "CLOUD_SQL_IP_TYPE",
    "DB_USER", "DB_PASSWORD", "DB_NAME", "DB_HOST", "DB_PORT",
    "GCP_SERVICE_ACCOUNT_JSON",
)


def _bridge_secrets() -> None:
    """secrets 의 값을 환경변수로 옮깁니다.

    setdefault 가 아니라 덮어씁니다. 예전에는 setdefault 였는데, 그러면
    Streamlit Cloud 에서 Secrets 를 고쳐도 앱이 완전히 재시작되기 전까지
    예전 값이 계속 쓰여서 "키를 바꿨는데 안 바뀐다"는 상황이 생겼습니다.
    secrets 에 적힌 값이 항상 이깁니다."""
    try:
        secrets = st.secrets
        if not secrets:
            return
    except Exception:
        return
    for key in _SECRET_KEYS:
        try:
            value = secrets[key]
        except Exception:
            continue
        if value is not None and str(value).strip():
            os.environ[key] = str(value).strip()

    # 서비스 계정 키는 [gcp_service_account] 표로 붙여넣어도 됩니다.
    # (키 파일 JSON 을 TOML 표로 옮긴 형태. Streamlit 문서의 일반적인 방식)
    try:
        table = secrets["gcp_service_account"]
    except Exception:
        table = None
    if table:
        import json
        os.environ["GCP_SERVICE_ACCOUNT_JSON"] = json.dumps(dict(table))


_bridge_secrets()

from core import config, llm, memory, packs, store, tts  # noqa: E402

from student import lesson, view


KIND_LABEL = {
    "activity": "활동", "person": "사람", "favorite": "좋아하는 것",
    "event": "사건", "other": "기타",
}


def screen_records() -> None:
    profile = st.session_state.profile
    if not profile:
        go("profiles")

    st.markdown(f'<p class="oe-title">{escape(profile["name"])} 님의 기록</p>',
                unsafe_allow_html=True)


    stats = store.profile_stats(profile["id"])
    a, b, c, d = st.columns(4)
    a.metric("대화", f"{stats['sessions']}번")
    b.metric("말한 횟수", f"{stats['child_turns']}번")
    c.metric("기억", f"{stats['memories']}개")
    d.metric("학습 기록", f"{stats['learning']}개")

    tab_memory, tab_learning, tab_history = st.tabs(
        ["기억하고 있는 것", "다시 연습할 표현", "지난 대화"]
    )

    with tab_memory:
        memories = store.all_memories(profile["id"])
        if not memories:
            st.caption("아직 기억이 없어요. 대화를 나누면 쌓여요.")
        for m in memories:
            people = ", ".join(m["people"]) if m["people"] else ""
            meta = " · ".join(
                x for x in (m.get("occurred_on"),
                            KIND_LABEL.get(m["kind"], m["kind"]),
                            people) if x
            )
            row, button = st.columns([6, 1])
            row.markdown(
                f'<div class="oe-mem">{escape(m["summary_ko"])}<br>'
                f'<small>{escape(m["summary_en"])}</small><br>'
                f'<small>{escape(meta)}</small></div>',
                unsafe_allow_html=True,
            )
            with button.popover("삭제"):
                st.caption("이 기억을 지우면 되돌릴 수 없어요.")
                if st.button("기억 삭제", key=f"dm{m['id']}"):
                    store.delete_memory(m["id"])
                    st.rerun()

    with tab_learning:
        mistakes = store.frequent_mistakes(profile["id"])
        if mistakes:
            st.markdown("**반복되는 표현**")
            st.dataframe(
                [
                    {
                        "올바른 표현": m["better_form"],
                        "설명": m["note_ko"] or "",
                        "횟수": m["times"],
                    }
                    for m in mistakes
                ],
                hide_index=True,
                width="stretch",
            )
        entries = store.recent_learning(profile["id"], 50)
        if not entries:
            st.caption("아직 학습 기록이 없어요.")
        else:
            st.markdown("**전체 기록**")
            st.dataframe(
                [
                    {
                        "종류": "실수" if e["kind"] == "mistake" else "새 표현",
                        "말한 것": e["child_said"] or "",
                        "올바른 표현": e["better_form"] or "",
                        "설명": e["note_ko"] or "",
                        "날짜": (e["created_at"] or "")[:10],
                    }
                    for e in entries
                ],
                hide_index=True,
                width="stretch",
            )

    with tab_history:
        sessions = store.list_sessions(profile["id"])
        if not sessions:
            st.caption("아직 대화가 없어요.")
        for s in sessions:
            character = packs.get_character(s["character_id"])
            name = character["name"] if character else s["character_id"]
            when = (s["started_at"] or "")[:16].replace("T", " ")
            with st.expander(f"{when} · {name} · {s['message_count']}개"):
                for m in store.get_messages(s["id"]):
                    who = profile["name"] if m["role"] == "user" else name
                    st.text(f"{who} · {m['content']}")


def reset():
    st.session_state.clear()
    st.session_state.screen = "profiles"
    st.session_state.page_token = secrets.token_hex(10)


def go(screen):
    st.session_state.screen = screen
    st.rerun()


def check_gate(key):
    state = st.session_state
    value = state.pop(key + "_value", "")
    parent = key == "parent_gate"
    required = config.parent_password() if parent else config.app_password()
    if state.get(key + "_wait", 0) > time.monotonic():
        return
    if required and secrets.compare_digest(value.encode(), required.encode()):
        state.pop(key + "_misses", None)
        if parent and state.get("profile"):
            state.parent_ok = True
            state.record_deadline = time.monotonic() + 300
            state.screen = "records"
        elif not parent:
            state.authed = True
    else:
        count = state.get(key + "_misses", 0) + 1
        state[key + "_misses"] = count
        if count % 5 == 0:
            state[key + "_wait"] = time.monotonic() + 30


def auth_form(title, key):
    with st.form(key, clear_on_submit=True):
        st.subheader(title)
        st.text_input("비밀번호", type="password", max_chars=256, key=key + "_value")
        st.form_submit_button("확인", type="primary", on_click=check_gate, args=(key,))
    if st.session_state.get(key + "_wait", 0) > time.monotonic():
        st.warning("30초 뒤 다시 입력해 주세요.")
    elif st.session_state.get(key + "_misses"):
        st.error("비밀번호를 확인해 주세요.")


def close_records():
    st.session_state.pop("parent_ok", None)
    st.session_state.pop("record_deadline", None)
    st.session_state.screen = "characters"


def chat_available():
    try:
        return llm.provider().is_available()
    except llm.LLMError:
        return False


def welcome(event):
    state = st.session_state
    kind = event.get("kind")
    if kind == "teacher":
        state.screen = "admin"
        return
    if kind == "demo":
        state.screen = "characters"
        state.demo = True
        return
    signup = kind == "signup" and config.allow_signup()
    if kind != "login" and not signup:
        return
    name = str(event.get("name", ""))[:80].strip()
    password = str(event.get("password", ""))[:256].strip()
    state.entry_name = name
    state.signup = signup
    if time.monotonic() < state.get("retry_at", 0):
        raise lesson.TryAgain("잠깐 쉬었다가 30초 뒤에 다시 해 볼까요?")
    if signup:
        if not 1 <= len(name) <= 16 or not all(c.isalnum() or c in " -_" for c in name):
            raise lesson.TryAgain("한글, 영문, 숫자를 써서 16자 이내의 별명을 지어 주세요.")
        if len(password) < 4:
            raise lesson.TryAgain("비밀번호는 네 글자 이상으로 정해 주세요.")
        try:
            profile = store.create_profile(name, packs.default_level_id(), password)
        except ValueError:
            raise lesson.TryAgain("다른 별명을 골라 주세요.") from None
    else:
        profile = store.profile_by_name(name)
        if not profile or not store.profile_has_password(profile) or not store.check_password(
            password, profile.get("password_hash")
        ):
            state.misses = state.get("misses", 0) + 1
            if state.misses % 5 == 0:
                state.retry_at = time.monotonic() + 30
            raise lesson.TryAgain("별명과 비밀번호를 확인해 주세요. 잊었다면 선생님에게 물어보세요.")
    state.profile = profile
    state.screen = "characters"
    state.demo = False
    state.pop("entry_name", None)
    if not signup and chat_available():
        try:
            memory.sweep_orphans(profile["id"], profile["name"])
        except Exception:
            raise lesson.TryAgain("지난 대화를 정리하지 못했어요. 새 대화는 시작할 수 있어요.") from None


def action(event):
    state = st.session_state
    if not isinstance(event, dict) or event.get("page") != state.get("page_token"):
        return
    state.page_token = secrets.token_hex(10)
    screen, kind = state.screen, event.get("kind")
    profile = state.get("profile")
    if screen == "profiles":
        welcome(event)
    elif kind == "logout":
        reset()
        st.rerun()
    elif kind == "listen" and profile and not state.demo:
        if screen == "chat":
            state.draft = str(event.get("draft", ""))[:500]
        try:
            state.clip = lesson.example_audio(state, event.get("index"))
        except llm.LLMError:
            state.clip = ""
        if not state.clip and not state.get("clip_fallback"):
            raise lesson.TryAgain("이 문장의 소리를 들려주기 어려워요. 글을 보고 따라 해 볼까요?")
    elif screen == "characters":
        if kind == "start" and (state.demo or chat_available()):
            session = lesson.start(None if state.demo else profile, event.get("friend"),
                                   str(event.get("topic")), state.setdefault("first_lines", []))
            if session:
                if not state.demo:
                    try:
                        tts.resolve_provider(packs.get_character(session["friend"]["id"])).prepare()
                    except llm.LLMError:
                        pass
                state.lesson = session
                state.screen = "chat"
        elif kind == "trails" and (profile or state.demo):
            state.pop("trail_session", None)
            state.screen = "trails"
        elif kind == "story" and (profile or state.demo):
            state.pop("story_session", None)
            state.screen = "story"
        elif kind == "records" and profile and config.parent_password():
            state.screen = "parent"
        elif kind == "practice":
            state.demo = True
            state.lesson = lesson.start(None, event.get("friend"), "")
            state.screen = "chat" if state.lesson else "characters"
    elif screen == "chat":
        if kind == "end":
            result = None if state.demo else lesson.finish(profile, state.lesson)
            state.pop("lesson", None)
            state.result = result
            state.screen = "summary" if result else "characters"
        elif kind in ("voice", "text") and not state.demo:
            lesson.respond(profile, state.lesson, event)
    elif screen == "summary" and kind == "home":
        state.pop("result", None)
        state.screen = "characters"
    if kind == "leave_demo" and profile and state.get("demo"):
        state.demo = False
        state.pop("lesson", None)
        state.screen = "characters"


def student_screen(error):
    state = st.session_state
    demo = state.get("demo", False)
    profile = state.get("profile")
    data = dict(screen=state.screen, page=state.page_token, demo=demo, error=error,
                name=profile["name"] if profile else "", signed=bool(profile))
    if state.screen == "profiles":
        data.update(version=config.APP_VERSION, allow_signup=config.allow_signup(), signup=state.get("signup", False),
                    entry=state.get("entry_name", ""))
    elif state.screen == "characters":
        data.update(lesson.dashboard(None if demo else profile))
        if profile and not demo and "first_lines" not in state:
            # Read once at login, never on the path from friend selection to speech.
            previous = store.recent_openers(profile["id"], None, limit=8)
            state.first_lines = [line for line in previous if line in lesson.LINE_TOPICS]
        data.update(has_chat=chat_available(), records=bool(config.parent_password()))
        state.review_phrase = data.get("practice")
    elif state.screen == "chat":
        data.update(lesson.visible(state.lesson))
        data["draft"] = state.pop("draft", "")
    elif state.screen == "summary":
        data.update(state.result)
    data["clip"] = state.pop("clip", "")
    data["clip_fallback"] = state.pop("clip_fallback", "")
    view.mount(data)


@st.fragment(run_every=30)
def record_lock():
    if time.monotonic() >= st.session_state.get("record_deadline", 0):
        reset()
        st.rerun()


def main():
    state = st.session_state
    state.setdefault("screen", "profiles")
    state.setdefault("page_token", secrets.token_hex(10))
    if config.app_password() and not state.get("authed"):
        auth_form("OnEnglish · 공부방 입장", "app_gate")
        return
    if config.storage_setup_issue(st.context.url):
        st.error("공부방 저장소 설정을 확인해 주세요. 기록이 다른 곳에 저장되지 않도록 입장을 멈췄어요.")
        return
    # A guest preview must also work without credentials or an accessible class DB.
    event = state.pop("pending", None)
    auth = isinstance(event, dict) and event.get("kind") in ("signup", "login")
    if auth or state.get("profile"):
        try:
            if auth:
                store.init_db()
            if state.get("profile"):
                profile = store.get_profile(state.profile["id"])
        except Exception:
            st.error("공부방 저장소에 연결하지 못했어요. 선생님이 저장소 설정을 확인해 주세요.")
            st.button("첫 화면으로", on_click=reset)
            return
    if state.get("profile"):
        old = state.profile
        if not profile or old.get("password_hash") != profile.get("password_hash"):
            reset()
            st.rerun()
        state.profile = profile
        if state.screen == "chat" and not state.demo and store.effective_level(profile) != state.lesson["level"]:
            lesson.finish(profile, state.pop("lesson"))
            go("characters")
    error = ""
    if event:
        try:
            action(event)
        except lesson.TryAgain as e:
            error = str(e)
            if state.screen == "chat" and event.get("kind") == "text":
                state.draft = str(event.get("text", ""))[:500]
        except llm.LLMError:
            error = "지금은 친구와 연결하기 어려워요. 잠시 후 다시 해 볼까요?"
    if state.screen == "admin":
        import admin
        st.button("← 학생 화면으로 돌아가기", on_click=reset)
        admin.main()
    elif state.screen == "trails" and (state.get("profile") or state.get("demo")):
        import trail_ui
        with st.container(horizontal=True, horizontal_alignment="distribute"):
            st.button("← 활동 선택", on_click=state.update, args=({"screen": "characters"},))
            st.button("로그아웃" if state.get("profile") else "체험 종료", on_click=reset)
        trail_ui.screen(None if state.demo else state.profile)
    elif state.screen == "story" and (state.get("profile") or state.get("demo")):
        import story_ui
        result = story_ui.screen(None if state.demo else state.profile)
        if result == "home":
            go("characters")
        if result == "logout":
            reset()
            st.rerun()
    elif state.screen in ("parent", "records") and state.get("profile"):
        if not config.parent_password():
            state.pop("parent_ok", None)
            go("characters")
        st.markdown(view.RECORDS_STYLE, unsafe_allow_html=True)
        st.button("← 기록 닫고 활동 선택", on_click=close_records)
        if not state.get("parent_ok"):
            auth_form("보호자 확인", "parent_gate")
        else:
            record_lock()
            screen_records()
            st.button("로그아웃", on_click=reset)
    else:
        student_screen(error)


main()
