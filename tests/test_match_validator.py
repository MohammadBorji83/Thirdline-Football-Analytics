import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

if __name__ == "__main__" and not __package__:
    import sys

    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agent import storage
from agent.processors.matches import process_matches
from agent.validators.match_validator import validate_matches


GAME = {"date": "2024-08-16", "team1": "A", "team2": "B", "score": {"ft": [1, 0]}}


class MatchValidationTests(unittest.TestCase):
    def test_scheduled_match_is_valid_but_not_in_results(self):
        scheduled = {"date": "2024-08-17", "team1": "B", "team2": "A"}
        table = process_matches([GAME, scheduled])
        self.assertEqual(table["result"].tolist(), ["H"])

    def test_required_fields(self):
        for field in ("date", "team1", "team2"):
            with self.subTest(field=field):
                match = GAME.copy()
                del match[field]
                with self.assertRaisesRegex(ValueError, field):
                    validate_matches([match])

    def test_impossible_date(self):
        with self.assertRaisesRegex(ValueError, "Invalid date"):
            validate_matches([dict(GAME, date="2025-02-29")])

    def test_same_team(self):
        with self.assertRaisesRegex(ValueError, "different"):
            validate_matches([dict(GAME, team2=" a ")])

    def test_invalid_scores(self):
        for score in ([-1, 0], [1], [True, 0], [1.5, 0], ["1", 0]):
            with self.subTest(score=score):
                with self.assertRaisesRegex(ValueError, "score.ft"):
                    validate_matches([dict(GAME, score={"ft": score})])
        with self.assertRaisesRegex(ValueError, "score.ht"):
            validate_matches([dict(GAME, score={"ht": [0, -1], "ft": [1, 0]})])

    def test_duplicate_even_if_score_changed(self):
        duplicate = dict(GAME, team1=" a ", score={"ft": [2, 0]})
        with self.assertRaisesRegex(ValueError, "Match 2 duplicates match 1"):
            process_matches([GAME, duplicate])

    def test_repeat_pair_on_another_day(self):
        validate_matches([GAME, dict(GAME, date="2024-08-23")])

    def test_invalid_download_keeps_good_cache(self):
        with TemporaryDirectory() as folder, patch.object(storage, "RAW_DIR", Path(folder)):
            path = Path(folder) / "2024-25" / "en.1.json"
            path.parent.mkdir()
            path.write_text(json.dumps([GAME]), encoding="utf-8")
            original = path.read_bytes()
            with patch.object(storage, "fetch_matches", return_value=[GAME, GAME]):
                self.assertEqual(storage.load_matches(refresh=True), [GAME])
            self.assertEqual(path.read_bytes(), original)


if __name__ == "__main__":
    unittest.main(verbosity=2)
