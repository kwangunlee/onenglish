"""Offline teacher workflows on a temporary SQLite database. Run unittest discover -s tests."""

import os
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from streamlit.testing.v1 import AppTest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from core import config, store  # noqa: E402
from teacher_insights import classroom, goal_status, participation  # noqa: E402


class TeacherTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        base = Path(temp.name)
        self.enterContext(patch.multiple(config, DATA_DIR=base, DB_PATH=base / "teacher.db"))
        self.enterContext(patch.dict(os.environ, DB_BACKEND="sqlite", ADMIN_PASSWORD="테스트 전용",
                                     PARENT_PASSWORD="가족용"))
        store.init_db()

    def ui(self):
        # Avoid loading the machine's secrets when exercising the embedded app.
        return AppTest.from_string("import admin\nadmin.main()", default_timeout=20).run()

    def click(self, ui, label):
        next(b for b in ui.button if b.label == label).click().run()
        self.assertFalse(ui.exception)

    def signed_in(self):
        ui = self.ui()
        ui.text_input[0].set_value("테스트 전용")
        self.click(ui, "들어가기")
        self.assertTrue(ui.session_state["admin_ok"])
        return ui

    def test_cloud_gate_checks_connection_without_reading_students(self):
        with patch.dict(os.environ, DB_BACKEND="firestore"), \
                patch.object(store, "init_db") as connect, patch.object(store, "list_profiles") as roster:
            ui = self.ui()
            connect.assert_called_once()
            self.assertTrue(any("저장소 연결 확인" in c.value for c in ui.caption))
            self.assertTrue(ui.text_input)
            connect.side_effect = RuntimeError("private details")
            ui = self.ui()
            self.assertFalse(ui.text_input)
            self.assertTrue(ui.warning)
            self.assertNotIn("private details", ui.warning[0].value)
            roster.assert_not_called()

    def test_korean_midnight_and_only_student_answers(self):
        profile = store.create_profile("A", "kids", "test")
        pid = profile["id"]
        for stamp, answer in (("2026-03-01T14:59:59+00:00", True),
                              ("2026-03-01T15:00:00+00:00", True),
                              ("2026-03-02T14:59:59+00:00", False),
                              ("2026-03-03T00:00:00+09:00", True)):
            sid = store.start_session(pid, "example")
            store.add_message(sid, "assistant", "Hi!")
            if answer:
                store.add_message(sid, "user", "Hi!")
            with store.connect() as conn:
                conn.execute("UPDATE sessions SET started_at=? WHERE id=?", (stamp, sid))
        day = date(2026, 3, 2)
        self.assertEqual(participation([pid], day, day)[pid],
                         {"opened": 2, "answered": 1, "turns": 1})
        self.assertEqual(classroom([profile], day, 1)[0]["label"], "한 번 더")

    def test_no_combining_partial_attempts(self):
        goal = {"words": ["apple", "milk"], "min_words": 2}
        results = [{"words_used": ["apple"], "achieved": False, "updated_at": "2026-01-01"},
                   {"words_used": ["milk"], "achieved": False, "updated_at": "2026-01-02"}]
        status, prompt = goal_status(goal, results)
        self.assertEqual(status, "연습 중")
        self.assertIn("apple", prompt)
        results[0]["achieved"] = True
        self.assertEqual(goal_status(goal, results)[0], "달성")

    def test_family_credentials_do_not_grant_teacher_access(self):
        with patch.dict(os.environ, ADMIN_PASSWORD=""):
            ui = self.ui()
            self.assertTrue(ui.error)
            self.assertFalse(ui.text_input)
        ui = self.ui()
        ui.text_input[0].set_value("가족용")
        self.click(ui, "들어가기")
        self.assertTrue(ui.error)
        self.assertFalse(ui.session_state.filtered_state.get("admin_ok"))

    def test_student_and_goal_setup(self):
        ui = self.signed_in()
        self.click(ui, "반 관리")
        ui.text_input[0].set_value("바다")
        self.click(ui, "만들기")
        cid = store.list_classes()[0]["id"]
        self.click(ui, "학생 관리")
        ui.text_input[0].set_value("토리")
        ui.text_input[1].set_value("test")
        ui.selectbox[0].select(cid)
        self.click(ui, "학생 등록")
        profile = store.list_profiles()[0]
        self.assertEqual(profile["class_id"], cid)
        self.click(ui, "학습 목표")
        ui.selectbox(key="admin_template").select("입문 · 동물원").run()
        ui.selectbox[1].select(("class", cid))
        self.click(ui, "목표 만들기")
        self.assertEqual(store.list_goals()[0]["words"], ["lion", "tiger", "monkey"])
        self.click(ui, "수업 현황")
        self.assertEqual(classroom([profile], date.fromisoformat(store.today()), 1)[0]["status"], "연습 중")
        self.click(ui, "학생 보기")
        self.click(ui, "잠그기")
        self.assertFalse(ui.session_state.filtered_state.get("admin_ok"))
        self.assertNotIn("admin_student", ui.session_state.filtered_state)

    def test_transcripts_are_opt_in_and_locked_after_timeout(self):
        p = store.create_profile("익명", "kids", "test")
        sid = store.start_session(p["id"], "example")
        store.add_message(sid, "user", "Private")
        store.add_learning_entry(p["id"], sid, "mistake", "I like cat.", "I like cats.")
        store.add_memory(p["id"], sid, "activity", "고양이", "Cats")
        with patch.object(store, "get_messages", wraps=store.get_messages) as fetch:
            ui = self.signed_in()
            self.click(ui, "학생 보기")
            for tab in ("학습 목표", "기억", "단어 게임", "학습 기록", "학생 정보", "대화 기록"):
                ui.radio[0].set_value(tab).run()
                self.assertFalse(ui.exception)
            fetch.assert_not_called()
            ui.selectbox[0].select(sid).run()
            fetch.assert_called_once_with(sid)
            ui.session_state["admin_activity"] = -1000
            ui.run()
            self.assertFalse(ui.session_state.filtered_state.get("admin_ok"))
            self.assertFalse(ui.chat_message)

    def test_game_review_creates_draft_until_teacher_approves(self):
        p = store.create_profile("두리", "kids", "test")
        store.save_trail_result(p["id"], {"id": "sample", "score": 10, "course": 0,
                                          "words": ["dog", "cat", "lion", "fox", "ant", "tiger"],
                                          "review": ["cat", "dog"]})
        ui = self.signed_in()
        self.click(ui, "학생 보기")
        self.click(ui, "이 단어로 개인 목표 준비하기")
        self.assertEqual(store.list_goals(), [])
        self.assertEqual(ui.selectbox[1].value, ("profile", p["id"]))
        self.click(ui, "목표 만들기")
        current = store.list_goals()[0]
        self.assertEqual(current["words"], ["cat", "dog"])
        self.assertEqual(current["target_id"], p["id"])
        self.assertEqual(current["target_type"], "profile")

    def test_empty_goals_and_bad_passwords_are_rejected(self):
        ui = self.signed_in()
        self.click(ui, "학생 관리")
        ui.text_input[0].set_value("테스트")
        ui.text_input[1].set_value("1")
        self.click(ui, "학생 등록")
        self.assertTrue(ui.error)
        self.assertFalse(store.list_profiles())
        p = store.create_profile("테스트", "kids", "test")
        self.click(ui, "학습 목표")
        ui.selectbox[1].select(("profile", p["id"]))
        ui.text_input[0].set_value("동물원")
        self.click(ui, "목표 만들기")
        self.assertTrue(ui.error)
        self.assertFalse(store.list_goals())


if __name__ == "__main__":
    unittest.main()
