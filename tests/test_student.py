"""Exercise the student lesson against an isolated local class, without AI credentials."""
import base64
import io
import os
import tempfile
import unittest
import wave
from pathlib import Path
from unittest.mock import patch

from core import config, llm, memory, store, stt, tts
from student import lesson
from tools.setup_teacher import create_settings


class DeploymentTest(unittest.TestCase):
    def test_cloud_does_not_fall_back_to_sqlite(self):
        url = "https://school.streamlit.app/"
        with patch.dict(os.environ, {}, clear=True):
            self.assertFalse(config.storage_setup_issue("http://localhost:8501/"))
            self.assertTrue(config.storage_setup_issue(url))
            os.environ["FIRESTORE_PROJECT"] = "sample"
            self.assertTrue(config.storage_setup_issue(None))
            os.environ["DB_BACKEND"] = "firestor"
            self.assertTrue(config.storage_setup_issue(url))
            os.environ["DB_BACKEND"] = "firestore"
            self.assertFalse(config.storage_setup_issue(url))
            self.assertTrue(config.allow_signup())
            os.environ["ALLOW_SIGNUP"] = "false"
            self.assertFalse(config.allow_signup())

    def test_guest_can_play_only_the_selected_friends_clips(self):
        from student import view
        data = dict(demo=True, rows=[1], friend={"id": "luna"})
        with patch.object(view, "_component"), patch.object(view.st, "markdown"):
            view.mount(data)
        self.assertEqual(len(data["practice_clips"]), 9)
        for name, clip in data["practice_clips"].items():
            self.assertTrue(name.startswith("luna-"))
            self.assertTrue(clip.startswith("data:audio/mpeg;base64,"))
            self.assertGreater(len(base64.b64decode(clip.split(",")[1], validate=True)), 1024)


class StudentTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name)
        self.enterContext(patch.dict(os.environ, DB_BACKEND="sqlite"))
        self.enterContext(patch.multiple(config, DATA_DIR=self.path, DB_PATH=self.path / "lesson.db"))
        store.init_db()
        self.profile = store.create_profile("민트", "kids", "pass")
        self.pid = self.profile["id"]
        self.hello = self.enterContext(patch.object(llm, "opener", return_value=llm.Reply(
            "What do you want?", meaning_ko="뭘 원해?", hints=("A cookie, please.", "Milk, please."))))
        self.reply = self.enterContext(patch.object(llm, "reply", return_value=llm.Reply("Yum!")))
        self.audio = self.enterContext(patch.object(tts, "synthesize", return_value=b"voice"))
        self.notes = self.enterContext(patch.object(memory, "extract_and_save",
                                                    return_value={"error": None, "learning": 0}))

    def start(self):
        return lesson.start(self.profile, "mochi", "snack")

    def send(self, session, text):
        lesson.respond(self.profile, session, {"kind": "text", "text": text})

    def goal(self):
        return store.create_goal(target_type="profile", target_id=self.pid, words=["milk"], topic="음료")

    def test_no_preview_records(self):
        for f in lesson.dashboard(None)["friends"]:
            preview = lesson.start(None, f["id"], "")
            self.assertEqual(len(preview["rows"]), 3)
            for i, row in enumerate(preview["rows"]):
                for col in [0, 2, 3]:
                    mp3 = config.BASE_DIR / "static" / "practice" / f"{f['id']}-{i}-{col}.mp3"
                    self.assertGreater(mp3.stat().st_size, 1024)
        self.hello.assert_not_called()
        self.audio.assert_not_called()
        self.assertEqual(store.list_sessions(self.pid), [])

    def test_local_first_question_rotates_before_any_answer(self):
        recent = []
        for friend in ["luna", "mochi", "rocky", "zoom"] * 5:
            last = {lesson.LINE_TOPICS[line] for line in recent[:4]}
            chat = lesson.start(self.profile, friend, "day", recent)
            line = chat["messages"][0]["content"]
            self.assertNotIn(lesson.LINE_TOPICS[line], last)
            self.assertNotIn("snack", line.lower())
            self.assertTrue(chat["meaning"])
            self.assertEqual(len(chat["hints"]), 2)
            self.assertGreater(len(base64.b64decode(chat["audio"])), 1024)
            self.assertIsNone(lesson.finish(self.profile, chat))
        self.assertFalse(store.list_sessions(self.pid))
        self.hello.assert_not_called()
        self.audio.assert_not_called()
        self.reply.assert_not_called()

    def test_level_and_clip_coverage(self):
        for friend, rows in lesson.OPENINGS.items():
            for i in range(len(rows)):
                mp3 = config.BASE_DIR / "static" / "openings" / f"{friend}-{i}.mp3"
                self.assertGreater(mp3.stat().st_size, 1024)
            if friend == "luna_adult":
                continue
            self.assertIn(lesson.free_opener(friend, "explorer", []), lesson.OPEN_QUESTIONS)
            recent = []
            for _ in range(20):
                i = lesson.free_opener(friend, "starter", recent)
                self.assertNotIn(i, lesson.OPEN_QUESTIONS)
                recent.insert(0, rows[i][0])

    def test_topic_and_teacher_override_friend(self):
        from teacher_insights import TEMPLATES
        for scene, topic in lesson.PRACTICE_TOPIC.items():
            chat = lesson.start(self.profile, "zoom", topic, [])
            self.assertEqual(chat["messages"][0]["content"], lesson.PRACTICE[scene][0][0])
            self.assertTrue(chat["audio"])
        for template in TEMPLATES.values():
            if not template:
                continue
            i = lesson.MISSION_CLIPS[template["topic"]]
            with patch.object(lesson.goals, "goal_for_new_chat", return_value=template):
                chat = lesson.start(self.profile, "rocky", "space", [])
            self.assertEqual(chat["messages"][0]["content"], lesson.MISSIONS[i][0])
            self.assertTrue(chat["audio"])
        self.hello.assert_not_called()
        self.audio.assert_not_called()

    def test_all_friends_share_saved_questions(self):
        lines = []
        for friend in ("rocky", "zoom"):
            chat = lesson.start(self.profile, friend, "day", lines)
            self.send(chat, "Yes!")
            lesson.finish(self.profile, chat)
        self.assertEqual(store.recent_openers(self.pid, None), lines)
        self.assertEqual(store.recent_openers(self.pid, "rocky"), lines[-1:])

    def test_greeting_and_retry_do_not_inflate_stats(self):
        session = self.start()
        self.assertIsNone(lesson.finish(self.profile, session))
        self.reply.side_effect = llm.LLMError("timeout")
        with self.assertRaises(lesson.TryAgain):
            self.send(session, "Milk, please.")
        self.assertFalse(store.list_sessions(self.pid))
        self.reply.side_effect = None
        self.send(session, "Milk, please.")
        self.assertEqual(store.profile_stats(self.pid)["child_turns"], 1)
        self.assertEqual([m["role"] for m in store.get_messages(session["sid"])],
                         ["assistant", "user", "assistant"])

    def test_no_private_content_in_history_or_voice(self):
        session = self.start()
        with self.assertRaises(lesson.TryAgain):
            self.send(session, "Please call 010-1234-5678")
        self.reply.assert_not_called()
        self.audio.assert_not_called()
        self.assertIsNone(session["sid"])
        self.assertNotIn("password_hash", str(lesson.visible(session)))

    def test_roleplay_is_not_life_memory(self):
        session = self.start()
        self.send(session, "A cookie, please.")
        self.send(session, "Just one!")
        result = lesson.finish(self.profile, session)
        self.assertFalse(self.notes.call_args.kwargs["remember_life"])
        self.assertEqual((result["count"], result["voice"]), (2, 0))
        self.assertEqual(store.get_messages(session["sid"])[1]["content"], "A cookie, please.")
        self.assertNotIn("뭘 원해?", str(store.get_messages(session["sid"])))

    def test_only_first_achievement_receives_the_completion_gesture(self):
        self.goal()
        session = self.start()
        self.assertFalse(lesson.visible(session)["new_achievement"])
        self.send(session, "Milk, please.")
        self.assertTrue(lesson.visible(session)["new_achievement"])
        self.send(session, "Thank you!")
        self.assertFalse(lesson.visible(session)["new_achievement"])
        self.assertTrue(lesson.visible(session)["mission"]["achieved"])

    def test_goal_priority_and_cleanup(self):
        self.goal()
        session = self.start()
        self.assertEqual(session["title"], "음료")
        self.send(session, "Milk, please.")
        self.assertTrue(lesson.visible(session)["mission"]["achieved"])
        self.assertIsNone(lesson.dashboard(self.profile)["mission"])
        store.delete_session(session["sid"])
        self.assertFalse(store.goal_results_for_profile(self.pid))
        self.send(self.start(), "Milk!")
        store.delete_profile(self.pid)
        self.assertFalse(store.list_goals())
        self.assertFalse(store.goal_results_for_profile(self.pid))

    def test_audio_and_voice_error(self):
        raw = io.BytesIO()
        with wave.open(raw, "wb") as out:
            out.setparams((1, 2, 16000, 0, "NONE", ""))
            out.writeframes(bytes(32000))
        with self.assertRaises(lesson.TryAgain):
            lesson.decode_audio("not a recording")
        session = self.start()
        self.audio.side_effect = llm.LLMError("tts down")
        with patch.object(stt, "transcribe", return_value="A cookie!"):
            lesson.respond(self.profile, session,
                           dict(kind="voice", wav=base64.b64encode(raw.getvalue()).decode()))
        self.assertTrue(lesson.visible(session)["voice_missing"])
        self.assertEqual(lesson.finish(self.profile, session)["voice"], 1)

    def test_setup_is_non_destructive(self):
        dest = self.path / "settings.toml"
        create_settings(dest, 'mock-password"123')
        with self.assertRaises(FileExistsError):
            create_settings(dest, "second-password")
        self.assertIn("mock-password", dest.read_text("utf8"))

    def test_known_class_login(self):
        self.assertEqual(store.profile_by_name("민트")["id"], self.pid)
        self.assertIsNone(store.profile_by_name("없는 별명"))
        with patch.dict(os.environ, ADMIN_PASSWORD="teacher", ALLOW_SIGNUP=""):
            self.assertTrue(config.allow_signup())
