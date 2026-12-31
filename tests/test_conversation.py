"""Run offline with python -B -m unittest discover -s tests -p test_conversation.py."""

import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from core import config, goals, llm, memory, packs, store
from core.llm_providers.gemini_chat import to_gemini_schema


def learner(text, **kwargs):
    return {"role": "user", "content": text, **kwargs}


def character(text, **kwargs):
    return {"role": "assistant", "content": text, **kwargs}


class ConversationTests(unittest.TestCase):
    def setUp(self):
        self.luna = packs.get_character("luna")
        self.starter = packs.get_level("starter")
        fake = patch.object(llm, "provider")
        self.provider = fake.start().return_value
        self.addCleanup(fake.stop)
        self.provider.is_available.return_value = True
        self.provider.structured.return_value = {
            "reply": "I like red. Red or blue?", "mood": "curious",
            "meaning_ko": "난 빨간색이 좋아. 빨간색이 좋아, 파란색이 좋아?",
            "hints": ["Red!", "I like blue."],
        }

    def test_output_schemas_are_provider_compatible(self):
        for schema in (llm.REPLY_SCHEMA, llm.REPLY_TASK_SCHEMA, llm.OPENER_SCHEMA):
            self.assertEqual(set(schema["required"]), set(schema["properties"]))
            gemini = to_gemini_schema(schema)
            self.assertNotIn("additionalProperties", gemini)
            self.assertEqual(gemini["properties"]["hints"]["items"]["type"], "string")

    def test_one_call_for_reaction_help_and_hints(self):
        answer = llm.reply(
            self.luna, self.starter,
            [character("Red or blue?", hints=["PRIVATE EXAMPLE"]),
             learner("010-1111-0000")],
            "어려워요", child_name="PRIVATE NAME", goal_block="Talk about colors",
        )
        self.assertEqual(answer.hints, ("Red!", "I like blue."))
        self.assertIn("파란색", answer.meaning_ko)
        self.assertEqual(answer.mood, "curious")
        self.assertIsNone(answer.task_done)
        self.provider.structured.assert_called_once()
        payload = self.provider.structured.call_args.kwargs
        self.assertNotIn("PRIVATE", str(payload))
        self.assertEqual(payload["history"], [character("Red or blue?")])
        self.assertIn("learner is stuck", payload["system_prompt"])
        self.assertIn("Talk about colors", payload["system_prompt"])
        self.assertIn(self.starter["question_style"], payload["system_prompt"])

    def test_different_turns_get_different_guidance(self):
        self.assertIn("used Korean", llm._turn_guide(self.starter, [], "사과"))
        self.assertIn("short answer", llm._turn_guide(self.starter, [], "Apple!"))
        history = [learner("I like blue cars.")]
        self.assertIn("longer turns", llm._turn_guide(
            packs.get_level("explorer"), history, "I ride a bike."))
        self.assertNotIn("longer turns", llm._turn_guide(
            self.starter, history, "I ride a bike."))

    def test_no_false_credit_from_strings_or_examples(self):
        self.provider.structured.return_value.update(
            task_done="false", hints=["Red!", "Red!", "http://localhost", None, "Blue!"])
        answer = llm.reply(self.luna, self.starter, [], "No.", task_note="check task")
        self.assertFalse(answer.task_done)
        self.assertEqual(answer.hints, ("Red!", "Blue!"))
        self.provider.structured.return_value.update(task_done=True)
        answer = llm.reply(self.luna, self.starter, [], "Red!", task_note="check task")
        self.assertTrue(answer.task_done)

    def test_no_ai_calls_for_contact_disclosures(self):
        for text in ("010 1111 2222", "０１０-１２３４-００００", "test@example.com",
                     "비밀번호는 apple", "My address is 1 Sample St.", "서울별빛초등학교"):
            with self.subTest(text=text):
                self.assertIsNone(llm.protect_input(text))
                with self.assertRaises(llm.LLMError):
                    llm.reply(self.luna, self.starter, [], text)
        self.provider.structured.assert_not_called()
        self.assertEqual(llm.protect_input("I have 2 cats."), "I have 2 cats.")

    def test_unsafe_text_does_not_reach_the_voice_or_repeat_a_blocked_call(self):
        self.provider.structured.return_value.update(reply="Where do you live?")
        with self.assertRaises(llm.LLMError):
            llm.reply(self.luna, self.starter, [], "Hi!")
        self.provider.structured.side_effect = llm.LLMError("안전 설정 때문에 차단")
        with self.assertRaises(llm.LLMError):
            llm.reply(self.luna, self.starter, [], "Hi!")
        self.provider.chat.assert_not_called()

    def test_opener_supports_topic_and_omits_previous_details(self):
        self.provider.structured.return_value["greeting"] = "Apples or pears?"
        result = llm.opener(self.luna, "PRIVATE NAME", "ask about address",
                            level=self.starter, goal_hint="Talk about fruit.")
        self.assertFalse(result.fallback)
        prompt = self.provider.structured.call_args.kwargs["system_prompt"]
        self.assertNotIn("PRIVATE NAME", prompt)
        self.assertNotIn("ask about address", prompt)
        self.assertIn("Talk about fruit.", prompt)

    def test_profile_appropriate_fallback_has_support(self):
        self.provider.is_available.return_value = False
        for ch in packs.all_characters():
            answer = llm.opener(ch, "학생")
            self.assertTrue(answer.fallback)
            self.assertTrue(answer.meaning_ko)
            self.assertEqual(len(answer.hints), 2)
            self.assertEqual(answer.text.count("?"), 1)
            if ch["audience"] == "adults":
                self.assertIn("tea", answer.text)
        self.assertFalse(llm.suitable_followup(packs.get_level("adult_1"), "favorite toy"))

    def test_starter_opener_avoids_open_ended_questions(self):
        self.provider.structured.return_value.update(greeting="Hi! What did you eat?")
        self.assertTrue(llm.opener(self.luna, "학생", level=self.starter).fallback)
        self.assertFalse(llm.opener(self.luna, "학생", level=packs.get_level("explorer")).fallback)


class GoalTests(unittest.TestCase):
    def test_preloaded_goals_and_personal_priority(self):
        base = dict(start_on="2026-05-01", end_on="2026-05-07")
        profile = {"id": 8, "class_id": 1}
        rows = [dict(base, target_type="class", target_id=1, id=5),
                dict(base, target_type="profile", target_id=8, id=4)]
        with patch.object(goals.store, "list_goals") as query:
            self.assertEqual(goals.active_goal(profile, "2026-05-01", rows)["id"], 4)
            self.assertIsNone(goals.active_goal(profile, "2026-05-08", rows))
            self.assertIsNone(goals.active_goal(profile, "2026-05-01", []))
            query.assert_not_called()

    def test_count_target_forms_once_and_separate_teaching_from_use(self):
        goal = {"words": ["lion", "Lion", "jump", "go", "run", "like", "apple", "study"],
                "task": "Tell a story.", "min_words": 5}
        lines = [character("Do you like apples?"),
                 learner("The lions jumped. I went running. I studied.")]
        result = goals.progress(goal, lines)
        self.assertEqual(result["used"], ["lion", "jump", "go", "run", "study"])
        self.assertEqual(result["heard"], ["like", "apple"])
        self.assertEqual(result["remaining"], ["like", "apple"])
        self.assertFalse(result["achieved"])
        self.assertTrue(goals.progress(goal, lines, True)["achieved"])

    def test_whole_words_and_phrases_only(self):
        goal = {"words": ["cat", "red", "ice cream", "I'm", "it"]}
        lines = [learner("Ice."), character("Great!"), learner("Cream!"),
                 learner("I’m tired. Catch it!")]
        self.assertEqual(goals.words_said(goal, lines, "user"), ["I'm", "it"])
        self.assertEqual(goals.words_said(goal, [learner("Ice-cream")], "user"), ["ice cream"])


@patch.object(memory, "store")
class MemoryTests(unittest.TestCase):
    def setUp(self):
        self.day = "2026-04-12"
        self.lines = [
            character("I ate bread.", created_at=self.day + "T12:00:00+09:00"),
            learner("I like apples."), learner("I go to the park yesterday.",
                                               created_at=self.day + "T12:05:00+09:00"),
        ]
        self.notes = {
            "memories": [{"kind": "favorite", "summary_en": "likes apples",
                          "summary_ko": "사과를 좋아한다", "evidence": "I like apples"}],
            "learning": [{"kind": "mistake", "child_said": "I go to the park yesterday",
                          "better_form": "I went to the park yesterday.", "note_ko": "과거형 연습"}],
        }

    def test_no_model_call_for_short_or_private_transcript(self, store):
        with patch.object(memory, "structured") as call:
            notes = memory.extract([learner("I play."), learner("My phone number is 123")])
            self.assertEqual(notes, {"memories": [], "learning": []})
            call.assert_not_called()

    def test_evidence_filters_and_source_date(self, store):
        first = self.notes["memories"][0]
        self.notes["memories"] += [dict(first, evidence="I ate bread"),
                                   dict(first, summary_en="lives in Seoul")]
        self.notes["learning"] += [
            {"kind": "new_expression", "child_said": "I ate bread", "better_form": "I ate bread"},
            {"kind": "new_expression", "child_said": "I like apples", "better_form": "I like apples"},
        ]
        with patch.object(memory, "structured", return_value=self.notes) as call:
            notes = memory.extract(self.lines + [learner("My password is private.")], "PRIVATE NAME")
        sent = call.call_args.kwargs["user_text"]
        self.assertNotIn("PRIVATE NAME", sent)
        self.assertNotIn("password", sent)
        self.assertIn("Today is 2026-04-12", sent)
        self.assertEqual(len(notes["memories"]), 1)
        self.assertEqual(len(notes["learning"]), 2)
        self.assertEqual(notes["memories"][0]["people"], [])

    def test_followup_respects_event_window(self, store):
        day = date.fromisoformat(self.day)
        self.assertEqual(memory.followup_window("2026-04-15", None, True, day),
                         ("2026-04-16", "2026-04-23"))
        self.assertEqual(memory.followup_window(None, None, False, day), (None, None))
        store.today.return_value = self.day
        store.recent_memories.return_value = [
            {"summary_en": "piano recital", "ask_after": "2026-04-16"},
            {"summary_en": "hiking", "expires_on": "2026-04-11"},
            {"summary_en": "likes music"},
        ]
        store.recent_learning.return_value = []
        self.assertEqual(memory.recall(1)[0], [{"summary_en": "likes music"}])

    def test_roleplay_never_creates_personal_memories(self, store):
        with patch.object(memory, "structured", return_value=self.notes):
            result = memory.extract_and_save(1, "s", self.lines, remember_life=False)
        self.assertEqual(result, {"memories": 0, "learning": 1, "error": None})
        store.add_memory.assert_not_called()
        store.add_learning_entry.assert_called_once()

    def test_save_failure_is_non_fatal_and_hides_raw_error(self, store):
        store.memory_exists.return_value = False
        store.add_memory.side_effect = RuntimeError("PRIVATE")
        with patch.object(memory, "structured", return_value=self.notes):
            result = memory.extract_and_save(1, "s", self.lines)
        self.assertTrue(result["error"])
        self.assertNotIn("PRIVATE", result["error"])

    def test_orphans_skip_active_and_resumed_sessions(self, store):
        store.orphan_sessions.return_value = [{"id": 1}]
        store.now.return_value = self.day + "T12:20:00+09:00"
        store.get_messages.return_value = self.lines
        with patch.object(memory, "structured", return_value=self.notes) as call:
            result = memory.sweep_orphans(1, "학생")
            self.assertEqual(result["sessions"], 0)
            call.assert_not_called()
            store.now.return_value = self.day + "T13:00:00+09:00"
            store.get_messages.side_effect = [self.lines, self.lines + [learner("New turn")]]
            memory.sweep_orphans(1, "학생")
        store.end_session.assert_not_called()
        store.add_learning_entry.assert_not_called()

    def test_orphans_only_one_extraction_per_login(self, store):
        store.orphan_sessions.return_value = [{"id": 1}, {"id": 2}]
        store.now.return_value = self.day + "T13:00:00+09:00"
        store.get_messages.return_value = self.lines
        store.memory_exists.return_value = False
        with patch.object(memory, "structured", return_value=self.notes) as call:
            result = memory.sweep_orphans(1, "학생")
        call.assert_called_once()
        store.end_session.assert_called_once_with(1)
        self.assertEqual(result, {"sessions": 1, "memories": 0, "learning": 1})


class StudyRoomStorageTests(unittest.TestCase):
    def test_completed_session_rolls_into_review_for_only_that_student(self):
        with tempfile.TemporaryDirectory() as tmp, patch.multiple(
            config, DATA_DIR=Path(tmp), DB_PATH=Path(tmp) / "test.db", db_backend=lambda: "sqlite"
        ):
            store.init_db()
            first = store.create_profile("가상 학생 1", password="test-only")
            second = store.create_profile("가상 학생 2", password="test-only")
            pid = first["id"]
            goal = store.create_goal(target_type="profile", target_id=pid, topic="간식",
                                     words=["apple", "pear"], min_words=1)
            sid = store.start_session(pid, "mochi", goal_id=goal["id"])
            for line in (character("Apples or pears?"), learner("I like apples."),
                         character("Red or green?"), learner("Green.")):
                store.add_message(sid, **line)
            lines = store.get_messages(sid)
            goals.save(sid, pid, goal, goals.progress(goal, lines))
            notes = {
                "memories": [{"kind": "favorite", "summary_en": "likes apples",
                              "summary_ko": "사과를 좋아함", "evidence": "I like apples."}],
                "learning": [{"kind": "new_expression", "child_said": "I like apples.",
                              "better_form": "I like apples.", "note_ko": "다른 과일로 바꿔 보세요."}],
            }
            with patch.object(memory, "structured", return_value=notes):
                result = memory.extract_and_save(pid, sid, lines)
            store.end_session(sid)
            self.assertEqual(result, {"memories": 1, "learning": 1, "error": None})
            self.assertIsNone(goals.goal_for_new_chat(first))
            self.assertTrue(goals.already_achieved(pid, goal))
            self.assertEqual(memory.recall(pid)[1][0]["better_form"], "I like apples.")
            self.assertEqual(memory.recall(second["id"]), ([], []))
            self.assertFalse(goals.already_achieved(second["id"], goal))


if __name__ == "__main__":
    unittest.main()
