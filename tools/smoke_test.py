"""Exercise the actual student router with fake providers and a temporary SQLite DB."""
import os
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

import streamlit as st
from streamlit.testing.v1 import AppTest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from core import config, llm, store, tts  # noqa: E402
from student import view  # noqa: E402


def run():
    def screen(key):
        assert not at.exception, "Streamlit raised an exception"
        assert at.session_state["screen"] == key, key

    def send(kind, **fields):
        at.session_state["pending"] = dict(page=at.session_state["page_token"], kind=kind, **fields)
        at.run()
        assert not at.exception, kind

    with patch.object(view, "mount") as ui:
        at = AppTest.from_file(str(ROOT / "app.py"), default_timeout=15).run()
        screen("profiles")
        send("demo")
        screen("characters")
        friend = ui.call_args.args[0]["friends"][0]["id"]
        send("start", friend=friend)
        screen("chat")
        assert len(ui.call_args.args[0]["rows"]) == 3
        send("end")
        send("logout")
        screen("profiles")
        assert not config.DB_PATH.exists()
        print("OK  guest practice without DB or API")
        with patch.object(llm, "opener", return_value=llm.Reply("Hi! Tea or milk?")), \
                patch.object(llm, "reply", return_value=llm.Reply("I love milk!")), \
                patch.object(tts, "synthesize", return_value=b"example"), \
                patch.object(llm, "provider") as provider:
            provider.return_value.is_available.return_value = True
            creds = dict(name="민트", password="sample")
            send("signup", **creds)
            screen("characters")
            send("start", friend=friend, topic="day")
            screen("chat")
            assert not store.list_sessions(1)
            old = at.session_state["page_token"]
            send("text", text="Milk, please.")
            at.session_state["pending"] = dict(page=old, kind="text", text="Milk, please.")
            at.run()
            assert len(at.session_state["lesson"]["messages"]) == 3
            send("end")
            screen("summary")
            assert store.profile_stats(1)["child_turns"] == 1
            send("home")
            send("records")
            screen("parent")
            at.text_input[0].set_value("family")
            next(b for b in at.button if b.label == "확인").click().run()
            screen("records")
            next(b for b in at.button if "기록 닫고" in b.label).click().run()
            send("records")
            screen("parent")
            assert not at.session_state.filtered_state.get("parent_ok")
            next(b for b in at.button if "기록 닫고" in b.label).click().run()
            send("logout")
            screen("profiles")
            assert not at.session_state.filtered_state.get("profile")
            send("login", name="민트", password="wrong")
            screen("profiles")
            send("login", **creds)
            screen("characters")
            send("logout")
            print("OK  student login, answer, duplicate protection, review and family lock")
        send("teacher")
        screen("admin")
        assert at.error and not at.text_input
        with patch.object(config, "app_password", return_value="school"):
            at = AppTest.from_file(str(ROOT / "app.py"), default_timeout=15).run()
            assert at.text_input
            at.text_input[0].set_value("school")
            at.button[0].click().run()
            assert at.session_state["authed"]
        print("OK  teacher lock and school password")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as temp, patch.object(st, "secrets", {}), \
            patch.multiple(config, DB_PATH=Path(temp) / "test.db", DATA_DIR=Path(temp)), \
            patch.object(config, "db_backend", return_value="sqlite"), \
            patch.dict(os.environ, APP_PASSWORD="", ADMIN_PASSWORD="", PARENT_PASSWORD="family",
                       ALLOW_SIGNUP="true", OPENAI_API_KEY="", GOOGLE_API_KEY=""):
        run()
