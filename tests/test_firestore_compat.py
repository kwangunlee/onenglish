"""Offline compatibility with Firestore records created before Story Quest."""
import hashlib
import os
import unittest
from copy import deepcopy
from types import SimpleNamespace
from unittest.mock import Mock, patch
from uuid import uuid4

from google.cloud import firestore

from core import store, store_firestore as fs


class Collection:
    """Read synthetic document paths and equality queries without creating an SDK client."""

    def __init__(self, docs, path):
        self.docs, self.path = docs, path
        self.rows = []
        for p in docs:
            parent, _, key = p.rpartition("/")
            if parent == path:
                self.rows.append(self.document(key))

    def document(self, key=None):
        key = key or str(uuid4())
        path = self.path + "/" + key
        doc = SimpleNamespace(id=key, path=path, exists=path in self.docs)
        doc.get = lambda **kwargs: doc
        doc.to_dict = lambda: deepcopy(self.docs.get(path))
        doc.collection = lambda name: Collection(self.docs, path + "/" + name)
        return doc

    def where(self, *, filter):
        assert filter.op_string == "=="
        self.rows = [d for d in self.rows if d.to_dict().get(filter.field_path) == filter.value]
        return self

    def order_by(self, key, direction=None):
        self.rows.sort(key=lambda d: d.to_dict()[key], reverse=direction == firestore.Query.DESCENDING)
        return self

    def limit(self, n):
        self.rows = self.rows[:n]
        return self

    def stream(self):
        return iter(self.rows)

    def count(self):
        return SimpleNamespace(get=lambda: [[SimpleNamespace(value=len(self.rows))]])

    def sum(self, key):
        total = sum(doc.to_dict()[key] for doc in self.rows)
        return SimpleNamespace(get=lambda: [[SimpleNamespace(value=total)]])


class FirestoreCompatibility(unittest.TestCase):
    def setUp(self):
        salt = b"offline-fixture!"
        digest = hashlib.pbkdf2_hmac("sha256", b"123", salt, 200_000)
        stamp = "2025-06-01T15:30:00+00:00"
        self.docs = {
            "profiles/1": dict(name="Test", level="kids", class_id=1,
                               password_hash=f"pbkdf2$200000${salt.hex()}${digest.hex()}"),
            "classes/1": dict(name="Sample", level="explorer"),
            "goals/1": dict(target_type="profile", target_id=1, topic="Colors", words=["red"]),
            "goal_results/1-old": dict(goal_id=1, profile_id=1, achieved=True, updated_at=stamp),
            "profiles/1/sessions/1-old": dict(profile_id=1, character_id="luna", started_at=stamp,
                                               turn_count=2, user_turns=1, goal_id=1),
            "profiles/1/sessions/1-old/messages/b": dict(ts=2, role="user", content="Red."),
            "profiles/1/sessions/1-old/messages/a": dict(ts=1, role="assistant", content="Color?"),
            "profiles/1/memories/m": dict(summary_en="Likes red", created_at=stamp),
            "profiles/1/learning/l": dict(better_form="It is red.", created_at=stamp),
            "profiles/1/trail_results/t": dict(score=11, words=["red"], review=["red"], created_at=stamp),
        }
        self.db = Mock()
        self.db.collection.side_effect = lambda name: Collection(self.docs, name)
        self.enterContext(patch.dict(os.environ, DB_BACKEND="firestore"))
        self.enterContext(patch.object(fs, "client", return_value=self.db))
        self.enterContext(patch.object(firestore, "transactional", lambda fn: fn))

    def test_existing_account_and_records_need_no_backfill(self):
        before = deepcopy(self.docs)
        profile = store.profile_by_name(" Test ")
        self.assertEqual(profile["id"], 1)
        self.assertIsNone(store.profile_by_name("Other"))
        self.assertTrue(store.verify_profile_password(1, "123"))
        self.assertFalse(store.verify_profile_password(1, "999"))
        self.assertEqual(store.effective_level(profile), "explorer")
        self.assertEqual(store.get_goal(1)["words"], ["red"])
        self.assertTrue(store.goal_results_for_profile(1)[0]["achieved"])
        self.assertEqual(store.list_sessions(1)[0]["message_count"], 2)
        self.assertEqual([r["content"] for r in store.get_messages("1-old")], ["Color?", "Red."])
        self.assertEqual(store.recent_memories(1)[0]["summary_en"], "Likes red")
        self.assertEqual(store.recent_learning(1)[0]["better_form"], "It is red.")
        self.assertEqual(store.trail_results(1)[0]["score"], 11)
        self.assertEqual(store.profile_stats(1), dict(sessions=1, child_turns=1, memories=1, learning=1))
        self.assertEqual(store.recent_openers(1, None), [])
        self.assertEqual(store.story_endings(1, "story"), [])
        self.assertEqual(self.docs, before)
        self.db.batch.assert_not_called()
        self.db.transaction.assert_not_called()

    def test_new_exchange_preserves_legacy_messages_and_counters(self):
        path = "profiles/1/sessions/1-new"
        self.docs[path] = dict(profile_id=1, started_at="2026-07-01T10:00:00+09:00",
                               turn_count=0, user_turns=0)
        store.add_exchange("1-new", "Blue.", "Yes!", greeting="Color?")
        batch = self.db.batch.return_value
        batch.commit.assert_called_once()
        for call in batch.set.call_args_list:
            ref, data = call.args
            self.assertEqual(ref.path.rpartition("/")[0], path + "/messages")
            self.docs[ref.path] = data
        ref, counts = batch.update.call_args.args
        self.assertEqual(ref.path, path)
        self.assertEqual(counts["turn_count"].value, 3)
        self.assertEqual(counts["user_turns"].value, 1)
        self.assertEqual(counts["first_question"], "Color?")
        self.docs[path].update(turn_count=counts["turn_count"].value,
                               user_turns=counts["user_turns"].value, first_question=counts["first_question"])
        self.assertEqual(store.recent_openers(1, None), ["Color?"])
        self.assertEqual(store.profile_stats(1), dict(sessions=2, child_turns=2, memories=1, learning=1))
        self.assertEqual([(m["role"], m["content"]) for m in store.get_messages("1-new")],
                         [("assistant", "Color?"), ("user", "Blue."), ("assistant", "Yes!")])

    def test_missing_counters_cannot_overwrite_existing_documents(self):
        # With no meta/counters, all three allocations try id 1. Firestore create
        # rejects an occupied path atomically, whereas set would replace the record.
        tx = self.db.transaction.return_value
        for path, allocate in (
            ("profiles/1", lambda: store.create_profile("New", password="test")),
            ("classes/1", lambda: store.create_class("New", "kids")),
            ("goals/1", lambda: store.create_goal(target_type="profile", target_id=1, topic="Animals")),
        ):
            with self.subTest(path=path):
                tx.reset_mock()
                allocate()
                self.assertIn(path, [call.args[0].path for call in tx.create.call_args_list])
                self.assertNotIn(path, [call.args[0].path for call in tx.set.call_args_list])
