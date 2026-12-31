"""Story Quest completion, classroom isolation and offline player checks."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

from core import config, store
import story_ui
from tools import build_preview


class StoryTest(unittest.TestCase):
    def setUp(self):
        path = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.dict(os.environ, DB_BACKEND="sqlite"))
        self.enterContext(patch.multiple(config, DATA_DIR=path, DB_PATH=path / "story.db"))
        store.init_db()
        self.pid = store.create_profile("새벽", password="fake")["id"]
        self.event = {"kind": "complete", "session": "current", "ending": "sky"}

    def test_collect_once_per_ending_and_player(self):
        other = store.create_profile("여름", password="test")["id"]
        endings = []
        for ending in ("garden", "sky", "garden"):
            event = {**self.event, "ending": ending}
            story_ui.handle_event(event, "current", self.pid, endings)
        self.assertEqual(endings, ["garden", "sky"])
        store.save_story_ending(self.pid, story_ui.STORY, "sky")
        store.init_db()
        self.assertEqual(store.story_endings(self.pid, story_ui.STORY), endings)
        self.assertEqual(store.story_endings(other, story_ui.STORY), [])
        self.assertEqual(store.story_endings(self.pid, "other"), [])
        self.assertEqual(store.list_sessions(self.pid), [])
        self.assertEqual(store.trail_results(self.pid), [])
        store.save_story_ending(other, story_ui.STORY, "garden")
        store.delete_profile(self.pid)
        self.assertEqual(store.story_endings(self.pid, story_ui.STORY), [])
        self.assertEqual(store.story_endings(other, story_ui.STORY), ["garden"])

    def test_guest_or_stale_browser_cannot_change_a_student(self):
        with patch.object(store, "save_story_ending") as save:
            guest = []
            story_ui.handle_event(self.event, "current", None, guest)
            self.assertEqual(guest, ["sky"])
            for event in (None, {}, "complete", {**self.event, "session": "old"},
                          {**self.event, "ending": "other"}, {**self.event, "ending": ["sky"]},
                          {**self.event, "kind": "logout"}, {**self.event, "kind": "home"}):
                story_ui.handle_event(event, "current", self.pid, [])
            save.assert_not_called()

    def test_failing_write_can_be_retried(self):
        endings = []
        with patch.object(store, "save_story_ending", side_effect=OSError), self.assertRaises(OSError):
            story_ui.handle_event(self.event, "current", self.pid, endings)
        self.assertFalse(endings)
        self.assertEqual(story_ui.handle_event(self.event, "current", self.pid, endings), "complete")
        self.assertEqual(endings, ["sky"])

    def test_firestore_writes_once_under_the_active_profile(self):
        from core import store_firestore
        from google.cloud import firestore

        client = Mock()
        profile = client.collection.return_value.document.return_value
        profile.get.return_value.exists = True
        shelf = profile.collection.return_value
        entry = shelf.document.return_value
        entry.get.return_value.exists = False
        with patch.dict(os.environ, DB_BACKEND="firestore"), \
                patch.object(store_firestore, "client", return_value=client), \
                patch.object(firestore, "transactional", side_effect=lambda fn: fn):
            store.save_story_ending(self.pid, story_ui.STORY, "garden")
            entry.get.return_value.exists = True
            store.save_story_ending(self.pid, story_ui.STORY, "garden")
            profile.get.return_value.exists = False
            with self.assertRaises(ValueError):
                store.save_story_ending(self.pid, story_ui.STORY, "sky")
        client.collection.assert_called_with("profiles")
        client.collection.return_value.document.assert_called_with(str(self.pid))
        profile.collection.assert_called_with("story_endings")
        shelf.document.assert_any_call(story_ui.STORY + ":garden")
        create = client.transaction.return_value.create
        create.assert_called_once()
        self.assertEqual(create.call_args.args[1]["ending"], "garden")

    def test_offline_media_and_scripts_are_local(self):
        doc, assets = build_preview.story_page()
        self.assertNotIn('<script defer src=', doc)
        self.assertNotIn('href="style.css"', doc)
        self.assertIn("parent.storyAsset(path)", doc)
        for name in ("alley", "map", "moon", "fork", "garden", "memory", "sky"):
            self.assertTrue(assets[f"art/{name}.webp"].startswith("data:image/webp;base64,"))
        script = (build_preview.ROOT / "story_quest" / "lines.js").read_text("utf8")
        lines = json.loads(script.split("window.storyLines = ", 1)[1].strip().removesuffix(";"))
        script = (build_preview.ROOT / "story_quest" / "acting.js").read_text("utf8")
        timing = json.loads(script.split("window.storyActing = ", 1)[1].strip().removesuffix(";"))
        self.assertEqual(set(timing), set(lines))
        self.assertIn("window.drawLuna=", doc)
        self.assertIn("window.createStoryFairy=", doc)
        self.assertIn("window.createStoryFlight=", doc)
        self.assertIn("window.createStoryMap", doc)
        self.assertIn("THREE", doc)
        self.assertIn("Three.js Authors", doc)
        for name in ("bg-moon", "bg-alley", "bg-garden", "bg-sky", "bg-fork",
                     "title-3d", "ending-garden", "ending-sky"):
            self.assertTrue(assets[f"art/{name}.webp"].startswith("data:image/webp;base64,"))
        self.assertIn("window.storyActing = ", doc)
        blink = timing["two"]["beats"]
        self.assertLess(blink["blink"], blink["gasp"])
        for key, (actor, line, translation) in lines.items():
            with self.subTest(key=key):
                self.assertIn(actor, ("Luna", "Pip"))
                self.assertTrue(line and translation)
                self.assertGreater(len(assets[f"audio/{key}.mp3"]), 1024)
                take = timing[key]
                self.assertLess(abs(len(take["levels"]) - 30 * take["duration"]), 1.02)
                self.assertTrue(all(0 <= v <= 1 for v in take["levels"]))
                self.assertGreater(max(take["levels"]), .5)
                fx = take["fx"] + ([take["after"]] if "after" in take else [])
                for name, start, gain in fx:
                    self.assertIn(f"audio/fx-{name}.mp3", assets)
                    self.assertTrue(0 <= start < take["duration"] + take["gap"])
                    self.assertTrue(0 < gain <= 1)


if __name__ == "__main__":
    unittest.main()
