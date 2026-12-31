"""Offline checks for Word Trails. Uses no profile or database."""
import unittest
from copy import deepcopy
from uuid import uuid4

from trail_ui import ROOT, courses, grade, make_round, review_words


class TrailTests(unittest.TestCase):
    def setUp(self):
        self.session = str(uuid4())
        self.plans = [make_round(c, []) for c in courses()]
        first = self.plans[0]
        self.targets = first["options"]
        self.word = next(iter(self.targets))
        self.event = {
            "session": self.session, "round": first["id"], "course": 0,
            "attempts": {w: [w] for w in self.targets}
        }

    def test_catalog_fits_board_and_recordings(self):
        for course, plan in zip(courses(), self.plans):
            words = [entry[0] for entry in course["entries"]]
            with self.subTest(course=course["title"]):
                self.assertEqual(len(words), len(set(words)))
                self.assertGreaterEqual(len(words), 12)
                self.assertGreaterEqual(course["size"], 6)
                self.assertEqual(len(plan["options"]), 6)
                for word, choices in plan["options"].items():
                    self.assertIn(word, words)
                    self.assertIn(word, choices)
                    self.assertEqual(len(set(choices)), 3)
                    self.assertTrue(set(choices).issubset(plan["options"]))
                for word, _, sentence, _ in course["entries"]:
                    self.assertLessEqual(len(word), course["size"])
                    self.assertEqual(sentence.count("___"), 1)
                    for folder in ("words", "sentences"):
                        audio = ROOT / "word_trails" / "voice" / folder / (word.lower() + ".mp3")
                        self.assertGreater(audio.stat().st_size, 0)

    def test_first_attempt_only_and_idempotent_scores(self):
        full = grade(self.event, self.session, self.plans)
        self.assertEqual(full["score"], 12)
        wrong = [w for w in self.targets[self.word] if w != self.word]
        self.event["attempts"][self.word] = wrong + [self.word]
        result = grade(self.event, self.session, self.plans)
        self.assertEqual(result["score"], 11)
        self.assertEqual(result["review"], [self.word])
        self.assertEqual(full["id"], result["id"])

    def test_incomplete_or_unissued_answers_are_rejected(self):
        invalid = [
            {"course": True}, {"course": 1}, {"course": -1},
            {"session": str(uuid4())}, {"round": str(uuid4())},
            {"attempts": {}}, {"attempts": []},
        ]
        outside = next(w for w in self.targets if w not in self.targets[self.word])
        for options in ([], [outside, self.word], [self.word, self.word], [outside], [None]):
            bad = deepcopy(self.event["attempts"])
            bad[self.word] = options
            invalid.append({"attempts": bad})
        for change in invalid:
            with self.subTest(change=change), self.assertRaises(ValueError):
                grade({**self.event, **change}, self.session, self.plans)

    def test_review_goes_away_after_first_try_success(self):
        course = courses()[0]
        missed = {"words": list(self.targets), "review": [self.word]}
        retry = make_round(course, [missed])
        self.assertIn(self.word, retry["options"])
        self.assertEqual(len(set(retry["options"]) - self.targets.keys()), 5)
        clean = {"words": list(retry["options"]), "review": []}
        self.assertEqual(review_words([clean, missed]), [])
        self.assertEqual(review_words([missed, clean]), [self.word])
        self.assertNotEqual(retry["id"], self.event["round"])

    def test_many_mistakes_still_leave_room_for_new_words(self):
        previous = list(self.targets)
        plan = make_round(courses()[0], [{"words": previous, "review": previous}])
        self.assertEqual(len(plan["options"].keys() - self.targets.keys()), 3)


if __name__ == "__main__":
    unittest.main()
