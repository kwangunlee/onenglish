"""An isolated Streamlit component. Browser receives only the current screen's view model."""
import base64
from functools import lru_cache
from pathlib import Path

import streamlit as st

from core import config
from student.frontend import CHARACTER_MODULES, student_script

ROOT = Path(__file__).resolve().parent
BULB = "data:image/webp;base64," + base64.b64encode(
    (ROOT.parent / "assets/onenglish-bulb.webp").read_bytes()
).decode("ascii")
FRONTEND_FILES = (ROOT / "student.css", ROOT / "vendor/three.min.js", *(
    ROOT / f"{name}.js" for name in (*CHARACTER_MODULES, "companion", "student")
))


@lru_cache(maxsize=1)
def _component(revision):
    # Streamlit watches Python modules. Also refresh when only a rig or its
    # motion catalog changes, without restarting active classroom sessions.
    return st.components.v2.component(
        "onenglish_student",
        html='<main id="oe" lang="ko"></main>',
        css=(ROOT / "student.css").read_text("utf8").replace("BULB_IMAGE", BULB),
        js=student_script(),
    )


RECORDS_STYLE = """<style>
.block-container {max-width:900px}
.oe-title {font-size:1.7rem;font-weight:bold}
.oe-mem {padding:1rem;border-radius:18px;background:white;line-height:1.6}
.oe-mem small {color:#705461}
</style>"""


def capture():
    event = st.session_state["classroom"].action
    if event:
        st.session_state.pending = event


def mount(data):
    st.markdown("""<style>
    header[data-testid=stHeader], [data-testid=stToolbar], #MainMenu, footer {display:none}
    .stMainBlockContainer {max-width:none;padding:0}
    .stMainBlockContainer > [data-testid=stVerticalBlock] {gap:0}
    .stApp {background:#fff9f0}
    </style>""", unsafe_allow_html=True)
    # Surface the active speech mode for browser diagnostics, never credentials.
    data["local_voice"] = config.tts_provider() == "local"
    if data.get("demo") and data.get("rows"):
        # Streamlit static serving can send MP3s as text/plain with nosniff.
        # Include only the selected friend's short, pre-recorded lesson.
        prefix = data["friend"]["id"] + "-"
        data["practice_clips"] = {
            path.stem: "data:audio/mpeg;base64," + base64.b64encode(path.read_bytes()).decode("ascii")
            for path in (ROOT.parent / "static/practice").glob("*.mp3")
            if path.name.startswith(prefix)
        }
    student = _component(tuple(path.stat().st_mtime_ns for path in FRONTEND_FILES))
    student(data=data, key="classroom", on_action_change=capture)
