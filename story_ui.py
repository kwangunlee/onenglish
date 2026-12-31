"""Host Story Quest. Only the ending code leaves the player's browser."""
from pathlib import Path
import secrets

import streamlit as st
from streamlit.components.v1 import declare_component

from core import store


STORY = "luna-two-moons"
ENDINGS = ("garden", "sky")
player = declare_component("story_quest", path=str(Path(__file__).with_name("story_quest")))


def handle_event(event, session, profile_id, endings):
    if not isinstance(event, dict) or event.get("session") != session:
        return None
    if event.get("kind") in ("home", "logout"):
        return event["kind"]
    ending = event.get("ending")
    if event.get("kind") == "complete" and ending in ENDINGS and ending not in endings:
        if profile_id is not None:
            store.save_story_ending(profile_id, STORY, ending)
        endings.append(ending)
        return "complete"
    return None


def screen(profile):
    state = st.session_state
    pid = None if profile is None else profile["id"]
    if "story_session" not in state or state.story_player != pid:
        if pid is None:
            state.story_unlocked = state.setdefault("story_guest_endings", [])
        else:
            try:
                state.story_unlocked = store.story_endings(pid, STORY)
            except Exception:
                st.warning("동화 기록을 불러오지 못했어요. 연결을 확인해 주세요.")
                st.button("다시 시도")
                if st.button("활동 선택으로"):
                    return "home"
                return None
        state.story_player = pid
        state.story_session = secrets.token_hex(16)

    st.html("""<style>
    header[data-testid=stHeader], [data-testid=stToolbar], #MainMenu, footer {display:none}
    .stApp {background:#171730}
    .stMainBlockContainer {max-width:none; padding:0}
    .stMainBlockContainer > [data-testid=stVerticalBlock] {gap:0}
    .stMainBlockContainer iframe {display:block; height:100dvh; border:none}
    </style>""")
    # Keep a failed save visible above the full-height player without reloading it.
    warning = st.empty()
    event = player(key="story_" + state.story_session, default=None, session=state.story_session,
                   demo=pid is None, signed=bool(state.get("profile")), endings=state.story_unlocked)
    try:
        result = handle_event(event, state.story_session, pid, state.story_unlocked)
    except Exception:
        with warning.container():
            st.warning("결말이 저장되지 않았어요. 연결을 확인하고 다시 시도해 주세요.")
            st.button("결말 저장 다시 시도")
        return None
    if result == "complete":
        st.rerun()
    return result
