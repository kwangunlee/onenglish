"""OnEnglish 선생님 공간. Run directly or open through app.py."""

from base64 import b64encode
from datetime import date
from html import escape
from pathlib import Path
import hmac
import json
import os
import re
import time

import streamlit as st

BULB = Path(__file__).resolve().parent / "assets" / "onenglish-bulb.webp"
BULB_DATA = b64encode(BULB.read_bytes()).decode("ascii")


def _bridge_secrets() -> None:
    try:
        secrets = st.secrets
        keys = list(secrets.keys())
    except Exception:
        return
    for key in keys:
        try:
            value = secrets[key]
        except Exception:
            continue
        if key == "gcp_service_account":
            os.environ["GCP_SERVICE_ACCOUNT_JSON"] = json.dumps(dict(value))
        elif isinstance(value, (str, int, float)) and str(value).strip():
            os.environ[key] = str(value).strip()


if __name__ == "__main__":
    st.set_page_config(page_title="OnEnglish 선생님", page_icon=str(BULB), layout="wide")
    _bridge_secrets()

from core import config, goals, packs, store, tts  # noqa: E402

from teacher_insights import TEMPLATES, classroom, local_time  # noqa: E402

KIND_LABEL = {
    "activity": "활동", "person": "사람", "favorite": "좋아하는 것",
    "event": "사건", "other": "기타",
}


LOCK_AFTER = 15 * 60
NAV = {"today": "수업 현황", "students": "학생 관리", "classes": "반 관리",
       "goals": "학습 목표", "trails": "단어 게임", "voices": "목소리 비교"}


def short_time(value: str | None) -> str:
    stamp = local_time(value)
    return stamp.strftime("%Y-%m-%d %H:%M") if stamp else "—"


def plain(text: str) -> str:
    """Escape Markdown for labels rendered by Streamlit (including remote images)."""
    return re.sub(r"([\\\x60*_[\]()!#~$|])", r"\\\1", escape(text))


def flash(message: str, kind: str = "success") -> None:
    st.session_state.admin_flash = (kind, message)


def show_flash() -> None:
    item = st.session_state.pop("admin_flash", None)
    if item:
        kind, message = item
        if kind == "success":
            st.html(f'<div role="status" class="oe-success">✓ {escape(message)}</div>')
        else:
            getattr(st, kind, st.info)(plain(message))


def style() -> None:
    st.html("""
    <style>
      header[data-testid=stHeader], [data-testid=stToolbar], #MainMenu, footer {display:none}
      .stMainBlockContainer, .block-container {max-width: 1160px !important; padding:1.45rem 2rem 3rem !important}
      [data-testid="stAppViewContainer"] {background: #fff9f0; color: #422638; word-break:keep-all}
      [data-testid="stCaptionContainer"], [data-testid="stCaptionContainer"] p {
        color:#765160 !important; opacity:1 !important}
      .st-key-admin_login [data-testid="InputInstructions"] {display:none}
      [data-testid="stMain"] h1 {font-size: 1.85rem; letter-spacing: -.045em; color:#422638}
      [data-testid="stMain"] h3 {font-size: 1.18rem; color:#422638}
      [data-testid="stForm"], .st-key-admin_login {background:#fff; border-color:#ead4d4; border-radius:18px}
      [data-testid="stMain"] button {border-radius:12px; font-weight:600}
      [data-testid="stMain"] button[kind="primary"],
      [data-testid="stMain"] button[kind="primaryFormSubmit"] {color:#fff; background:#ba315d; border-color:#ba315d}
      .st-key-admin_nav {padding: .35rem 0 .65rem; border-bottom:1px solid #edd7d1}
      .st-key-admin_nav button {font-size:.95rem; border-radius:100px; padding: .48rem 1.15rem}
      [data-testid="stRadio"] [role="radiogroup"] {gap:.35rem}
      [data-testid="stRadio"] label[data-baseweb="radio"] {border-radius:12px; padding:.55rem .85rem; margin:0}
      [data-testid="stRadio"] label[data-baseweb="radio"] > div:first-child {display:none}
      [data-testid="stRadio"] label[data-baseweb="radio"]:has(input:checked) {background:#ffe2e8; color:#902248; font-weight:700}
      [data-testid="stRadio"] label[data-baseweb="radio"]:focus-within {outline:2px solid #ba315d}
      .st-key-admin_login {max-width: 460px; padding: clamp(1rem, 4vw, 2.2rem); margin: 6vh auto 0;
        border-top: 5px solid #ffce50; box-shadow: 0 12px 50px #4226380c}
      .st-key-admin_login [data-testid="stForm"] {border:0; padding:0}
      .oe-brand {display:flex; align-items:center; font:bold 26px "Trebuchet MS",sans-serif;
        letter-spacing:-1.3px; color:#422638}
      .oe-brand em {font-style:normal; color:#ba315d}
      .oe-brand img {width:1.8em; height:auto; margin-right:.3em; object-fit:contain; mix-blend-mode:multiply}
      .oe-success {padding:.85rem 1rem; border-radius:14px; color:#612a3e;
        background:#fff1c3; border:1px solid #f7db83; font-weight:600}
      .oe-brand small {letter-spacing:-.03em; font-size:.88rem; padding-left:.65rem; font-weight:600}
      [class*="st-key-admin_row_"] {border-color:#ead6d2; border-radius:16px; background:white}
      .oe-kpis {display:grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap:12px}
      .oe-kpis > div {background:white; border:1px solid #ead6d2; border-radius:18px;
        padding:1rem 1.1rem; font-weight:600; color:#704e57; font-size:.9rem; word-break:keep-all}
      .oe-kpis > div:first-child {background:#ffce50; color:#552834; border-color:#ffce50}
      .oe-kpis strong {display:block; color:#422638; font-size:clamp(1.4rem, 2.6vw, 2rem);
        letter-spacing:-.02em; margin-top:3px; font-variant-numeric:tabular-nums}
      .oe-kpis > div:first-child strong {color:#422638}
      .oe-tip {padding: 1rem 1.1rem; color:#5e3041; background:#ffebdf; border-radius:16px;
        line-height:1.6; overflow-wrap:anywhere}
      .oe-flag {color: #95244d; background: #ffe5ec; font-size:.81rem; font-weight:700;
        padding:.24rem .6rem; border-radius:60px; width:fit-content; display:inline-block; margin-right:.5rem}
      .oe-first {background:#ffecae; color:#724008}
      .oe-roster {display:grid; grid-template-columns:minmax(110px,1fr) 2fr; gap:.7rem;
        align-items:center; color:#422638; font-size:.95rem; overflow-wrap:anywhere}
      .oe-roster small {display:block; color:#765160; margin-top:.25rem; font-size:.92rem}
      .oe-roster strong {font-size:1.04rem}
      @media (max-width:700px) {
        .stMainBlockContainer, .block-container {padding:1rem 1rem 2rem !important}
        .oe-brand {font-size:1.23rem}
        .oe-brand small {display:none}
        .oe-kpis {grid-template-columns:1fr 1fr; gap:.5rem}
        .oe-kpis > div {padding:.75rem}
        .oe-roster {grid-template-columns: 1fr}
        .st-key-admin_nav button {padding:.4rem .62rem}
      }
    </style>
    """)


def brand() -> None:
    st.html(f'<div class="oe-brand"><img src="data:image/webp;base64,{BULB_DATA}" alt="">'
            'On<em>English</em><small>선생님</small></div>')


def metrics(items: list[tuple]) -> None:
    cards = "".join(f"<div>{escape(label)}<strong>{escape(str(val))}</strong></div>"
                    for label, val in items)
    st.html(f'<div class="oe-kpis">{cards}</div>')


def tip(heading: str, text: str) -> None:
    st.html(f'<div class="oe-tip"><b>{escape(heading)}</b><br>{escape(text)}</div>')


def logout() -> None:
    for key in list(st.session_state):
        if key.startswith("admin_"):
            del st.session_state[key]


def go(page="today", pid=None) -> None:
    st.session_state.admin_selected = page
    st.session_state.admin_student = pid
    st.session_state.pop("admin_draft", None)


def draft_review(pid: int, words: list[str]) -> None:
    go("goals")
    st.session_state.admin_draft = {"target_type": "profile", "target_id": pid,
                                    "topic": "단어 게임에서 만난 표현", "words": words, "min_words": 1}


def expired() -> bool:
    return time.monotonic() - st.session_state.get("admin_activity", 0) >= LOCK_AFTER


@st.fragment(run_every=60)
def lock_timer() -> None:
    if expired():
        logout()
        st.rerun()


def sign_in() -> None:
    value = st.session_state.pop("admin_password_input", "")
    required = config.admin_password()
    if st.session_state.get("admin_wait", 0) > time.monotonic():
        return
    if required and hmac.compare_digest(value.encode(), required.encode()):
        st.session_state.admin_ok = True
        st.session_state.admin_activity = time.monotonic()
        st.session_state.pop("admin_attempts", None)
        go()
    else:
        st.session_state.admin_login_failed = True
        attempts = st.session_state.get("admin_attempts", 0) + 1
        st.session_state.admin_attempts = attempts
        if attempts % 5 == 0:
            st.session_state.admin_wait = time.monotonic() + 30


def gate() -> bool:
    required = config.admin_password()
    if required and st.session_state.get("admin_ok"):
        if not expired():
            st.session_state.admin_activity = time.monotonic()
            lock_timer()
            return True
        logout()
    with st.container(key="admin_login"):
        brand()
        st.title("선생님 로그인")
        if config.db_backend() == "firestore":
            # Only check the counters document once per process, never the roster.
            try:
                store.init_db()
            except Exception:
                st.warning("공부방 기록 저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.")
                return False
            st.caption(f"클라우드 기록 저장소 연결 확인 · v{config.APP_VERSION}")
        if not required:
            logout()
            st.error("관리자 비밀번호를 먼저 설정해 주세요. 이 컴퓨터에서는 setup_teacher.bat을 실행하거나 "
                     "Streamlit Secrets에 ADMIN_PASSWORD를 지정하고 다시 시작하세요.")
            return False
        st.caption("학생들의 기록을 보호하려면 수업 후 꼭 잠가 주세요.")
        with st.form("admin_gate", clear_on_submit=True):
            st.text_input("관리자 비밀번호", type="password", key="admin_password_input")
            st.form_submit_button("들어가기", type="primary", width="stretch", on_click=sign_in)
        if st.session_state.get("admin_wait", 0) > time.monotonic():
            st.warning("여러 번 틀렸어요. 30초 후 다시 시도해 주세요.")
        elif st.session_state.pop("admin_login_failed", False):
            st.error("비밀번호가 맞지 않아요.")
    return False


def navigation() -> None:
    with st.container(horizontal=True, vertical_alignment="center"):
        brand()
        st.button("새로고침", icon=":material/refresh:", type="tertiary")
        st.button("잠그기", icon=":material/lock:", on_click=logout)
    with st.container(horizontal=True, key="admin_nav"):
        for route, label in NAV.items():
            active = st.session_state.get("admin_selected") == route
            st.button(label, type="primary" if active else "secondary",
                      on_click=go, args=(route,), key=f"admin_nav_{route}")
    show_flash()


def level_name(level_id: str | None) -> str:
    level = packs.get_level(level_id or "") or {}
    return level.get("name") or (level_id or "-")


def class_name(class_id, classes: list[dict]) -> str:
    found = next((c for c in classes if c["id"] == class_id), None)
    return found["name"] if found else "미배정"


def level_select(label: str, current: str, key: str) -> str:
    levels = packs.load_levels()
    ids = list(levels) or [current]
    if current not in ids:
        ids.append(current)
    return st.selectbox(
        label, ids, index=ids.index(current), key=key,
        format_func=lambda i: levels.get(i, {}).get("name", i),
        help="  \n".join(f"{v['name']} · {v.get('description', '')}" for v in levels.values()),
    )


def class_filter(profiles: list, classes: list, key: str) -> list:
    options = {"all": "전체 반", **{c["id"]: c["name"] for c in classes}, "none": "미배정"}
    remembered = st.session_state.get(key + "_saved", "all")
    index = list(options).index(remembered) if remembered in options else 0
    selected = st.selectbox("반 선택", list(options), index=index, key=key, format_func=options.get)
    st.session_state[key + "_saved"] = selected
    if selected == "all":
        return profiles
    if selected == "none":
        return [p for p in profiles if p.get("class_id") not in options]
    return [p for p in profiles if p.get("class_id") == selected]


def overview(profiles: list[dict], classes: list[dict]) -> None:
    today = date.fromisoformat(store.today())
    st.title("수업 현황")
    st.caption(f"{today.month}월 {today.day}일 {'월화수목금토일'[today.weekday()]}요일 · 한국 시간 · 음성과 채팅 모두 포함")
    if not profiles:
        tip("첫 수업 준비", "반을 만들고 학생을 등록하세요. 오늘 연습할 표현을 정해 두면 캐릭터가 대화에 활용해요.")
        with st.container(horizontal=True):
            st.button("반 만들기", on_click=go, args=("classes",), type="primary")
            st.button("학생 등록하기", on_click=go, args=("students",))
        return
    left, right = st.columns(2)
    with left:
        cohort = class_filter(profiles, classes, "admin_filter")
    with right:
        periods = {1: "오늘", 7: "최근 7일", 30: "최근 30일"}
        days = st.selectbox("대화 시작일 기준", list(periods), key="admin_period",
                            index=list(periods).index(st.session_state.get("admin_days", 1)),
                            format_func=periods.get)
        st.session_state.admin_days = days
    if not cohort:
        st.info("이 반에는 아직 학생이 없어요. 반 관리에서 학생을 배정하세요.")
        st.button("반 관리 열기", on_click=go, args=("classes",))
        return

    rows = classroom(cohort, today, days)
    answered = sum(bool(r["turns"]) for r in rows)
    achieved = sum(r["status"] == "달성" for r in rows)
    assigned = sum(bool(r["goal"]) for r in rows)
    metrics([("참여 학생", f"{answered} / {len(rows)}명"),
             ("학생 답변", f"{sum(r['turns'] for r in rows):,}회"),
             ("아직 답변 없음", f"{len(rows) - answered}명"),
             ("현재 목표 달성", f"{achieved} / {assigned}명" if assigned else "목표 없음")])
    st.caption("한 번이라도 답하면 참여로 세요. 목표 달성은 현재 목표가 있는 학생의 전체 시도 기준이에요.")
    if not assigned:
        st.button("오늘의 학습 목표 정하기", on_click=go, args=("goals",),
                  icon=":material/flag:")
    st.subheader("학생별로 도와줄 일")
    filters = {"전체": lambda r: True, "아직 답변 없음": lambda r: not r["turns"],
               "목표 연습 중": lambda r: r["status"] == "연습 중",
               "비밀번호 필요": lambda r: not store.profile_has_password(r["profile"])}
    chosen = st.radio("표시할 학생", list(filters), horizontal=True,
                      label_visibility="collapsed", key="admin_focus")
    visible = [r for r in rows if filters[chosen or "전체"](r)]
    if not visible:
        st.info("이 조건에 해당하는 학생이 없어요.")
        return
    for r in visible:
        p = r["profile"]
        progress = f'{r["status"]} · {r["goal"]["topic"]}' if r["goal"] else r["status"]
        with st.container(border=True, key=f"admin_row_{p['id']}"):
            body, action = st.columns([5, 1], vertical_alignment="center")
            with body:
                st.html(f"""
                    <div class="oe-roster">
                      <div><strong>{escape(p['name'])}</strong>
                        <small>{escape(class_name(p.get('class_id'), classes))} · 답변 {r['turns']}회</small></div>
                      <div><span class="oe-flag {'oe-first' if r['priority'] < 3 else ''}">{r['label']}</span>
                        {escape(progress)}<small>{escape(r['hint'])}</small></div>
                    </div>""")
            action.button("학생 보기", key=f"admin_open_{p['id']}", width="stretch",
                          on_click=go, args=("students", p["id"]))


def validate_name(name: str) -> None:
    if not 1 <= len(name.strip()) <= 16 or not all(c.isalnum() or c in " -_" for c in name):
        raise ValueError("한글, 영문, 숫자를 써서 16자 이내의 별명을 지어 주세요.")


def new_student(classes: list[dict]) -> None:
    names = {None: "미배정", **{c["id"]: f"{c['name']} · {level_name(c['level'])}" for c in classes}}
    with st.form("admin_add_student", clear_on_submit=True):
        name = st.text_input("학생 별명", placeholder="로그인에 쓸 별명 · 16자 이내", max_chars=16)
        password = st.text_input("학생 비밀번호", type="password", max_chars=256, placeholder="네 글자 이상")
        selected = st.selectbox("소속 반", list(names), format_func=names.get)
        level = level_select("개인 수준 · 반에 속하면 반 수준이 우선해요",
                             packs.default_level_id(), "admin_new_level")
        if st.form_submit_button("학생 등록", type="primary"):
            try:
                validate_name(name)
                if len(password.strip()) < 4:
                    raise ValueError("학생 비밀번호는 네 글자 이상으로 정해 주세요.")
                created = store.create_profile(name, level, password)
            except ValueError as e:
                st.error(plain(str(e)))
                return
            go("students", created["id"])
            if selected is not None:
                try:
                    store.set_profile_class(created["id"], selected)
                except Exception:
                    flash("학생을 등록했지만 반을 배정하지 못했어요. 학생 정보에서 다시 확인해 주세요.", "warning")
                    st.rerun()
            flash(f"{created['name']} 학생을 등록했어요.")
            st.rerun()


def roster(profiles: list, classes: list) -> None:
    st.title("학생 관리")
    with st.expander("새 학생 등록", expanded=not profiles, icon=":material/person_add:"):
        new_student(classes)
    if not profiles:
        return
    left, right = st.columns(2)
    with left:
        cohort = class_filter(profiles, classes, "admin_roster_class")
    query = right.text_input("이름 검색", key="admin_query").strip().casefold()
    visible = [p for p in cohort if query in p["name"].casefold()]
    if not visible:
        st.info("이 조건에 해당하는 학생이 없어요.")
        return
    levels = {c["id"]: c["level"] for c in classes}
    rows = []
    for p in visible:
        stats = store.profile_stats(p["id"])
        rows.append({
            "학생": p["name"], "반": class_name(p.get("class_id"), classes),
            "수준": level_name(levels.get(p.get("class_id")) or p.get("level")),
            "비밀번호": "설정됨" if store.profile_has_password(p) else "설정 필요",
            "전체 대화": stats["sessions"], "학생 답변": stats["child_turns"],
            "기억": stats["memories"], "학습 기록": stats["learning"],
            "마지막 접속": short_time(p.get("last_seen_at")),
        })
    labels = {p["id"]: f"{p['name']} · {class_name(p.get('class_id'), classes)}" for p in visible}
    chosen = st.selectbox("학생 기록과 정보 열기", list(labels), index=None,
                          placeholder="학생을 선택하세요", format_func=labels.get)
    if chosen is not None:
        go("students", chosen)
        st.rerun()
    st.caption(f"총 {len(rows)}명 · 등록 이후 누적 기록")
    st.dataframe(rows, hide_index=True, width="stretch")


def student(profile: dict, classes: list[dict], profiles: list[dict]) -> None:
    pid = profile["id"]
    st.button("학생 목록", icon=":material/arrow_back:", on_click=go, args=("students",),
              type="tertiary")
    st.title(plain(profile["name"]), anchor=False)
    st.caption(plain(f"{class_name(profile.get('class_id'), classes)} · "
                     f"{level_name(store.effective_level(profile))} · "
                     f"마지막 접속 {short_time(profile.get('last_seen_at'))}"))
    if not store.profile_has_password(profile):
        st.warning("개인 비밀번호가 없어요. 학생 정보에서 비밀번호를 먼저 정해 주세요.")

    sections = ["수업 준비", "대화 기록", "학습 목표", "학습 기록", "기억", "단어 게임", "학생 정보"]
    tab = st.radio("학생 메뉴", sections, horizontal=True,
                   label_visibility="collapsed", key=f"admin_tab_{pid}")
    # Render only the chosen section. Hidden tabs must not preload transcripts.
    if tab == "대화 기록":
        conversations(profile)
    elif tab == "학습 목표":
        student_goals(profile, profiles, classes)
    elif tab == "학습 기록":
        learning(pid)
    elif tab == "기억":
        memories(pid)
    elif tab == "단어 게임":
        from trail_ui import history
        history(store.trail_results(pid))
    elif tab == "학생 정보":
        edit_info(profile, classes)
        st.subheader("비밀번호 재설정")
        reset_password(profile)
        with st.expander("학생 삭제"):
            delete_student(profile)
    else:
        lesson(profile)


def lesson(profile: dict) -> None:
    pid = profile["id"]
    snapshot = classroom([profile], date.fromisoformat(store.today()), 7)[0]
    stats = store.profile_stats(pid)
    metrics([("7일간 답한 대화", f"{snapshot['answered']}회"),
             ("7일간 학생 답변", f"{snapshot['turns']}회"),
             ("누적 학생 답변", f"{stats['child_turns']:,}회"),
             ("누적 학습 기록", f"{stats['learning']:,}개")])
    goal = snapshot["goal"]
    tip(snapshot["status"] + (f" · {goal['topic']}" if goal else ""), snapshot["hint"])
    if goal:
        st.text(" · ".join(goal.get("expressions") or goal["words"]) or goal.get("task") or "")
    recent = store.recent_learning(pid, 5)
    example = next((e for e in recent if e.get("better_form")), None)
    if example:
        tip("다시 연습할 표현", example["better_form"])
        if example.get("note_ko"):
            st.text(example["note_ko"])
        st.caption("자동으로 정리된 내용이에요. 수업에 쓰기 전 대화 기록과 비교해 주세요.")
    else:
        st.caption("대화에서 학습 기록이 생기면 다시 연습할 표현을 보여 드려요.")
    games = store.trail_results(pid)
    if games:
        from trail_ui import review_words
        review = review_words(games)[:3]
        if review:
            tip("단어 게임에서 다시 연습할 단어", " · ".join(review))
            st.button("이 단어로 개인 목표 준비하기", on_click=draft_review,
                      args=(pid, review), icon=":material/flag:")


def conversations(profile: dict) -> None:
    sessions = store.list_sessions(profile["id"], 100)
    if not sessions:
        st.caption("아직 대화가 없어요.")
        return
    options = {}
    for number, s in enumerate(sessions, 1):
        character = packs.get_character(s["character_id"])
        who = character["name"] if character else s["character_id"]
        state = "마침" if s.get("ended_at") else "종료 기록 없음"
        options[s["id"]] = (f"{number}. {short_time(s['started_at'])} · {who} · "
                            f"메시지 {s['message_count']}개 · {state}")
    sid = st.selectbox("대화 선택 · 최근 100건", list(options), index=None, format_func=options.get,
                       placeholder="확인할 대화를 선택하세요", key=f"admin_transcript_{profile['id']}")
    if not sid:
        return
    messages = store.get_messages(sid)
    if not messages:
        st.caption("이 대화에는 메시지가 없어요.")
    for m in messages:
        child = m["role"] == "user"
        with st.chat_message("user" if child else "assistant"):
            st.caption(("학생" if child else "캐릭터") + " · " + short_time(m.get("created_at"))[11:])
            st.text(m["content"])
    with st.expander("대화 삭제"):
        sure = st.checkbox("대화와 이 대화의 목표 결과를 지웁니다. 기억과 학습 기록은 남아요.",
                           key=f"admin_confirm_s_{sid}")
        if st.button("대화 삭제", key=f"admin_del_s_{sid}", disabled=not sure):
            store.delete_session(sid)
            flash("대화를 지웠어요.")
            st.rerun()


def delete_action(key: str) -> bool:
    with st.popover("삭제"):
        st.caption("선택한 기록 한 건이 영구 삭제됩니다.")
        return st.button("이 기록 삭제", key="admin_delete_" + key)


def memories(pid: int) -> None:
    rows = store.all_memories(pid)
    if not rows:
        st.caption("아직 기억이 없어요. 아이가 '대화 끝내기'를 누르면 정리돼서 쌓입니다.")
        return
    for m in rows:
        left, right = st.columns([6, 1])
        with left:
            meta = " · ".join(x for x in (
                m.get("occurred_on"), KIND_LABEL.get(m.get("kind"), m.get("kind")),
                ", ".join(m.get("people") or []),
            ) if x)
            st.text(f"{m.get('summary_ko') or ''}\n{m.get('summary_en') or ''}")
            extra = meta
            if m.get("followup"):
                asked = "물어봄" if m.get("opener_used_at") else "아직 안 물어봄"
                extra += (f"  \n다음에 물어볼 것: {m['followup']} "
                          f"({m.get('ask_after') or '-'} ~ {m.get('expires_on') or '-'}, {asked})")
            st.caption(plain(extra))
        with right:
            if delete_action(f"m_{m['id']}"):
                store.delete_memory(m["id"])
                flash("기억을 지웠어요.")
                st.rerun()
        st.divider()


def learning(pid: int) -> None:
    rows = store.recent_learning(pid, 200)
    if not rows:
        st.caption("아직 학습 기록이 없어요.")
        return
    for e in rows:
        left, right = st.columns([6, 1])
        with left:
            kind = "다시 연습" if e.get("kind") == "mistake" else "새 표현"
            said = e.get("child_said") or ""
            better = e.get("better_form") or ""
            line = f"{said} → {better}" if said else better
            st.text(f"[{kind}] {line}")
            st.caption(plain(" · ".join(x for x in (e.get("note_ko"), short_time(e.get("created_at"))) if x)))
        with right:
            if delete_action(f"l_{e['id']}"):
                store.delete_learning_entry(e["id"])
                flash("학습 기록을 지웠어요.")
                st.rerun()


def edit_info(profile: dict, classes: list[dict]) -> None:
    class_ids = [None] + [c["id"] for c in classes]
    current_class = profile.get("class_id") if profile.get("class_id") in class_ids else None
    with st.form(f"edit_{profile['id']}"):
        name = st.text_input("학생 별명", value=profile["name"])
        chosen_class = st.selectbox(
            "반", class_ids, index=class_ids.index(current_class),
            key=f"admin_class_{profile['id']}",
            format_func=lambda i: "반 없음" if i is None else
            f"{class_name(i, classes)} ({level_name(next(c['level'] for c in classes if c['id'] == i))})",
        )
        level = level_select("개인 레벨 (반이 없을 때만 쓰임)",
                             profile.get("level") or packs.default_level_id(),
                             key=f"admin_level_{profile['id']}")
        if st.form_submit_button("저장", type="primary"):
            try:
                if name != profile["name"]:
                    validate_name(name)
                store.update_profile(profile["id"], name=name, level=level)
                store.set_profile_class(profile["id"], chosen_class)
            except ValueError as e:
                st.error(plain(str(e)))
            else:
                flash("저장했어요.")
                st.rerun()
    st.caption("학생은 바뀐 별명으로 로그인해요. 반을 배정하면 반 수준이 우선해요. "
               "대화 중에 수준을 변경하면 현재 대화가 종료될 수 있어요.")


def reset_password(profile: dict) -> None:
    has = store.profile_has_password(profile)
    st.write(f"지금 비밀번호: **{'있음' if has else '없음'}**")
    st.caption("비밀번호는 원래 값을 알 수 없게 저장돼서 볼 수는 없어요. "
               "잊었다면 여기서 새로 정해 주세요.")
    with st.form(f"pw_{profile['id']}", clear_on_submit=True):
        first = st.text_input("새 비밀번호", type="password", max_chars=256)
        second = st.text_input("한 번 더", type="password", max_chars=256)
        if st.form_submit_button("비밀번호 저장", type="primary"):
            if len(first.strip()) < 4:
                st.error("비밀번호는 네 글자 이상으로 정해 주세요.")
            elif first != second:
                st.error("두 비밀번호가 달라요.")
            else:
                try:
                    store.set_profile_password(profile["id"], first)
                except ValueError as e:
                    st.error(plain(str(e)))
                else:
                    flash("비밀번호를 새로 정했어요.")
                    st.rerun()


def delete_student(profile: dict) -> None:
    st.warning(f"‘{plain(profile['name'])}’ 학생과 대화·기억·학습·게임 기록을 지웁니다. "
               "되돌릴 수 없어요.")
    typed = st.text_input("확인을 위해 학생 이름을 그대로 입력하세요",
                          key=f"admin_confirm_{profile['id']}")
    if st.button("학생 삭제", type="primary", disabled=typed.strip() != profile["name"],
                 key=f"admin_del_p_{profile['id']}"):
        store.delete_profile(profile["id"])
        go("students")
        flash(f"'{profile['name']}' 학생을 지웠어요.")
        st.rerun()


# ── 반 관리 ──────────────────────────────────────────────────────

def classes_page(profiles: list[dict], classes: list[dict]) -> None:
    st.title("반 관리")
    st.caption("반마다 수준을 정하면, 그 반 학생들은 그 수준에 맞는 말투와 질문으로 "
               "대화합니다. 학생은 한 반에만 들어갈 수 있어요.")

    with st.expander("새 반 만들기", expanded=not classes):
        with st.form("add_class", clear_on_submit=True):
            name = st.text_input("반 이름", placeholder="예: 월수 4시반")
            level = level_select("수준", packs.default_level_id(), key="admin_new_class_level")
            memo = st.text_input("메모 (선택)", placeholder="예: 7세 3명, 영어 처음")
            if st.form_submit_button("만들기", type="primary"):
                try:
                    created = store.create_class(name, level, memo)
                except ValueError as e:
                    st.error(plain(str(e)))
                else:
                    flash(f"'{created['name']}' 반을 만들었어요.")
                    st.rerun()

    if not classes:
        st.info("아직 반이 없어요.")
        return

    st.dataframe([
        {"반": c["name"], "수준": level_name(c["level"]),
         "학생 수": sum(1 for p in profiles if p.get("class_id") == c["id"]),
         "학생": ", ".join(p["name"] for p in profiles if p.get("class_id") == c["id"]),
         "메모": c.get("memo") or ""}
        for c in classes
    ], hide_index=True, width="stretch")

    labels = {c["id"]: c["name"] for c in classes}
    cid = st.selectbox("수정할 반", list(labels), format_func=labels.get, key="admin_class_pick")
    current = next(c for c in classes if c["id"] == cid)
    members = [p["id"] for p in profiles if p.get("class_id") == cid]
    student_labels = {p["id"]: p["name"] + (
        f" · 현재 {class_name(p['class_id'], classes)}" if p.get("class_id") not in (None, cid) else ""
    ) for p in profiles}
    with st.container(border=True):
        new_name = st.text_input("반 이름", current["name"], key=f"admin_class_name_{cid}")
        new_level = level_select("수준", current["level"], key=f"admin_class_level_{cid}")
        new_memo = st.text_input("메모", current.get("memo") or "", key=f"admin_class_note_{cid}")
        picked = st.multiselect("이 반 학생", list(student_labels), default=members,
                                format_func=student_labels.get, key=f"admin_members_{cid}")
        moves = [student_labels[p["id"]] for p in profiles
                 if p["id"] in picked and p.get("class_id") not in (None, cid)]
        removing = [student_labels[pid] for pid in members if pid not in picked]
        if moves:
            st.text("다른 반에서 옮길 학생  " + ", ".join(moves))
        if removing:
            st.text("미배정으로 바뀌는 학생  " + ", ".join(removing))
        confirmed = not (moves or removing) or st.checkbox(
            "위 학생의 소속 반 변경을 확인했어요.",
            key=f"admin_confirm_moves_{cid}_{'_'.join(map(str, sorted(picked)))}")
        if st.button("반 정보 저장", type="primary", disabled=not confirmed):
            try:
                store.update_class(cid, name=new_name, level=new_level, memo=new_memo)
                for pid in set(picked) ^ set(members):
                    store.set_profile_class(pid, cid if pid in picked else None)
            except ValueError as e:
                st.error(plain(str(e)))
            else:
                flash(f"{new_name.strip()} 반을 저장했어요.")
                st.rerun()
    with st.expander("반 삭제"):
        sure = st.checkbox("이 반을 지우면 소속 학생은 미배정이 됩니다. 학생 기록은 남아요.",
                           key=f"admin_sure_c_{cid}")
        if st.button("반 삭제", key=f"admin_del_c_{cid}", disabled=not sure):
            store.delete_class(cid)
            flash("반을 지웠어요.")
            st.rerun()


def _targets(profiles: list[dict], classes: list[dict]) -> list[tuple[str, int]]:
    return ([("class", c["id"]) for c in classes]
            + [("profile", p["id"]) for p in profiles])


def target_label(target: tuple, profiles: list[dict], classes: list[dict]) -> str:
    kind, tid = target
    if kind == "class":
        return "반 · " + next((c["name"] for c in classes if c["id"] == tid), "삭제된 반")
    found = next((p["name"] for p in profiles if p["id"] == tid), "삭제된 학생")
    return f"학생 · {found}"


def goal_form(key: str, profiles, classes, goal: dict | None = None) -> dict | None:
    """목표 입력 칸. 저장 버튼을 누르면 값(dict), 아니면 None."""
    g = goal or {}
    targets = _targets(profiles, classes)
    if not targets:
        st.info("먼저 반이나 학생을 만들어 주세요.")
        return None
    if not goal:
        templates = dict(TEMPLATES)
        if st.session_state.get("admin_draft"):
            templates = {"게임 단어 복습": st.session_state.admin_draft, **templates}
        preset = st.selectbox("예시로 시작하기", list(templates), key="admin_template")
        g = templates[preset]
        key += "_" + str(list(templates).index(preset))
    current = (g.get("target_type"), g.get("target_id"))
    if current[0] and current not in targets:
        st.warning("목표를 배정한 학생이나 반이 삭제되었어요. 새 목표를 만들어 주세요.")
        return None
    today = date.fromisoformat(store.today())
    with st.form(key):
        target = st.selectbox(
            "누구에게", targets, index=targets.index(current) if current in targets else None,
            placeholder="수업할 반 또는 학생을 선택하세요",
            format_func=lambda t: target_label(t, profiles, classes),
            help="학생 개인 목표가 반 목표보다 먼저 적용됩니다.",
        )
        left, right = st.columns(2)
        start = left.date_input("시작하는 날",
                                value=date.fromisoformat(g["start_on"]) if g.get("start_on") else today)
        end = right.date_input("끝나는 날",
                               value=date.fromisoformat(g["end_on"]) if g.get("end_on") else today)
        topic = st.text_input("주제", value=g.get("topic") or "",
                              placeholder="예: 동물원에서 본 동물")
        words = st.text_input("핵심 단어 (쉼표로 구분)", value=", ".join(g.get("words") or []),
                              placeholder="예: lion, tiger, elephant")
        expressions = st.text_area("표현 (한 줄에 하나, 선택)",
                                   value="\n".join(g.get("expressions") or []),
                                   placeholder="예: I like ___.\nIt is big.")
        task = st.text_input("과제 (선택)", value=g.get("task") or "",
                             placeholder="예: 좋아하는 동물 2가지를 영어로 말하기")
        min_words = st.number_input(
            "달성 기준: 아이가 직접 말해야 하는 단어 수 (0 = 전부)",
            min_value=0, max_value=50, value=int(g.get("min_words") or 0), step=1)
        memo = st.text_input("메모 (선택)", value=g.get("memo") or "")
        if st.form_submit_button("저장" if goal else "목표 만들기", type="primary"):
            unique = {}
            for word in words.split(","):
                word = word.strip()
                if word:
                    unique.setdefault(word.casefold().replace("’", "'"), word)
            cleaned = list(unique.values())
            if not target:
                st.error("목표를 받을 반이나 학생을 골라 주세요.")
            elif not topic.strip():
                st.error("대화 주제를 입력해 주세요.")
            elif not start or not end:
                st.error("시작일과 종료일을 모두 선택해 주세요.")
            elif end < start:
                st.error("끝나는 날이 시작하는 날보다 빨라요.")
            elif not cleaned and not task.strip():
                st.error("핵심 단어나 과제 중 하나를 입력해 주세요.")
            elif any(not re.search(r"[a-zA-Z]", word) for word in cleaned):
                st.error("핵심 단어는 영어로 적어 주세요.")
            elif min_words > len(cleaned):
                st.error("달성 기준이 중복을 뺀 핵심 단어 수보다 커요.")
            else:
                return {
                    "target_type": target[0], "target_id": target[1],
                    "start_on": start.isoformat(), "end_on": end.isoformat(),
                    "topic": topic, "words": cleaned, "expressions": expressions.splitlines(),
                    "task": task, "min_words": min_words or None, "memo": memo,
                }
    return None


def goal_members(goal: dict, profiles: list[dict]) -> list[dict]:
    if goal["target_type"] == "profile":
        return [p for p in profiles if p["id"] == goal["target_id"]]
    return [p for p in profiles if p.get("class_id") == goal["target_id"]]


def goal_result_rows(goal: dict, profiles: list[dict]) -> list[dict]:
    results = store.goal_results_for_goal(goal["id"])
    rows = []
    for p in goal_members(goal, profiles):
        mine = [r for r in results if r["profile_id"] == p["id"]]
        used = sorted({w for r in mine for w in r["words_used"]})
        heard = sorted({w for r in mine for w in r["words_heard"]})
        task = ("완료" if any(r["task_done"] for r in mine) else "아직") if goal.get("task") else "-"
        rows.append({
            "학생": p["name"],
            "달성": "달성" if any(r["achieved"] for r in mine) else ("진행 중" if mine else "아직 대화 없음"),
            "대화": len(mine),
            "학생이 사용한 단어 · 누적":
                ", ".join(used) or "—",
            "캐릭터가 들려준 단어": ", ".join(heard),
            "과제": task,
        })
    return rows


def goals_page(profiles: list[dict], classes: list[dict]) -> None:
    st.title("학습 목표")
    st.caption("개인 목표가 반 목표보다 우선해요. 같은 대상의 기간이 겹치면 시작일이 가장 늦은 목표가 적용돼요.")
    all_goals = store.list_goals()
    with st.expander("새 목표 만들기", expanded=not all_goals or bool(st.session_state.get("admin_draft")),
                     icon=":material/add:"):
        revision = st.session_state.get("admin_goal_revision", 0)
        values = goal_form(f"admin_new_goal_{revision}", profiles, classes)
        if values:
            try:
                store.create_goal(**values)
            except ValueError as e:
                st.error(plain(str(e)))
            else:
                st.session_state.pop("admin_draft", None)
                st.session_state.admin_goal_revision = revision + 1
                flash("목표를 만들었어요. 새 대화부터 적용돼요.")
                st.rerun()
    if not all_goals:
        return
    day = store.today()
    groups = {
        "진행 중": [g for g in all_goals if g["start_on"] <= day <= g["end_on"]],
        "예정": [g for g in all_goals if g["start_on"] > day],
        "지난 목표": [g for g in all_goals if g["end_on"] < day],
    }
    group = st.selectbox("목표 기간", [k for k, v in groups.items() if v],
                         format_func=lambda k: f"{k} · {len(groups[k])}개")
    options = {}
    for g in groups[group]:
        period = g["start_on"] if g["start_on"] == g["end_on"] else f"{g['start_on']} ~ {g['end_on']}"
        who = target_label((g["target_type"], g["target_id"]), profiles, classes)
        options[g["id"]] = f"{len(options) + 1}. {g['topic']}  ·  {who}  ·  {period}"
    selected = st.selectbox("결과를 볼 목표", list(options), format_func=options.get)
    g = next(g for g in groups[group] if g["id"] == selected)
    required = goals.required_words(g)
    parts = []
    if required:
        parts.append(f"핵심 단어 {required}개 이상 사용하기")
    if g.get("task"):
        parts.append(g["task"])
    tip("한 대화에서 달성할 기준", " + ".join(parts) or "별도 기준 없음")
    if g["words"]:
        st.text("핵심 단어    " + " · ".join(g["words"]))
    if g["expressions"]:
        st.text("표현    " + " / ".join(g["expressions"]))
    rows = goal_result_rows(g, profiles)
    if rows:
        st.dataframe(rows, hide_index=True, width="stretch")
        st.caption("단어와 과제는 전체 시도에서 모은 내용이에요. 달성은 한 대화에서 모든 기준을 충족했을 때만 표시해요.")
    else:
        st.caption("이 목표를 받을 학생이 없어요.")
    with st.expander("목표 수정"):
        st.caption("기존 결과는 다시 계산되지 않아요. 달성 기준이나 대상을 바꿀 때는 새 목표를 만드는 편이 좋아요.")
        values = goal_form(f"admin_edit_goal_{selected}", profiles, classes, g)
        if values:
            try:
                store.update_goal(selected, **values)
            except ValueError as e:
                st.error(plain(str(e)))
            else:
                flash("목표를 저장했어요.")
                st.rerun()
    with st.expander("목표 삭제"):
        sure = st.checkbox("이 목표의 결과 기록도 함께 지워져요.", key=f"admin_sure_g_{selected}")
        if st.button("목표 삭제", key=f"admin_del_g_{selected}", disabled=not sure):
            store.delete_goal(selected)
            flash("목표를 지웠어요.")
            st.rerun()


def student_goals(profile: dict, profiles: list[dict], classes: list[dict]) -> None:
    current = goals.active_goal(profile)
    if current:
        done = goals.already_achieved(profile["id"], current)
        st.text(
            f"현재 목표   {current['topic']} "
            f"({target_label((current['target_type'], current['target_id']), profiles, classes)}) — "
            + ("달성, 이제 일상 대화" if done else "진행 중")
        )
    else:
        st.caption("현재 목표가 없어요. 일상 대화를 합니다.")
    results = store.goal_results_for_profile(profile["id"])
    if not results:
        return
    by_id = {g["id"]: g for g in store.list_goals()}
    st.dataframe([
        {
            "날짜": short_time(r.get("updated_at")),
            "목표": (by_id.get(r["goal_id"]) or {}).get("topic", "(지운 목표)"),
            "아이가 말한 단어": ", ".join(r["words_used"]),
            "들려준 단어": ", ".join(r["words_heard"]),
            "과제": "-" if r["task_done"] is None else ("완료" if r["task_done"] else "아직"),
            "달성": "달성" if r["achieved"] else "",
        }
        for r in results
    ], hide_index=True, width="stretch")


def main() -> None:
    style()
    if not gate():
        return
    if config.storage_setup_issue(st.context.url):
        st.error("공부방 저장소를 확인해 주세요. Streamlit Secrets에서 DB_BACKEND와 기존 연결 설정을 확인하세요.")
        return
    navigation()
    try:
        store.init_db()
        profiles = sorted(store.list_profiles(), key=lambda p: p["name"])
        classes = store.list_classes()
    except Exception:
        st.error("저장소에 연결하지 못했어요. 연결 설정을 확인하고 새로고침해 주세요.")
        return

    selected = st.session_state.get("admin_selected")
    if selected == "trails":
        from trail_ui import leaderboard
        leaderboard(profiles, classes)
    elif selected == "voices":
        import voice_compare
        voice_compare.page()
    elif selected == "classes":
        classes_page(profiles, classes)
    elif selected == "goals":
        goals_page(profiles, classes)
    elif selected == "students":
        pid = st.session_state.get("admin_student")
        profile = next((p for p in profiles if p["id"] == pid), None)
        if profile is None:
            roster(profiles, classes)
        else:
            student(profile, classes, profiles)
    else:
        overview(profiles, classes)
    st.divider()
    storage = {"sqlite": "SQLite", "firestore": "Firestore", "postgres": "PostgreSQL",
               "cloudsql": "Cloud SQL"}[config.db_backend()]
    st.caption(f"학생에게 기기를 넘기기 전에 잠그기를 눌러 주세요. 15분간 사용하지 않으면 자동으로 잠겨요.  ·  저장소 {storage}  ·  회화 음성 {tts.provider_label()}  ·  v{config.APP_VERSION}")


if __name__ == "__main__":
    main()
