from datetime import date
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

if __name__ == "__main__" and not __package__:
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pandas as pd

from agent.collectors.history import collect_season
from agent.config.seasons import club, window
from agent.processors.history import match_table
from agent.storage import DATA_DIR
from agent.validators.season import check_season, merge_results
from analytics.features.form import pre_match
from analytics.statistics.standings import standings, team_games


def fixture(day, home="A", away="B", goals=(2, 1)):
    return {"date":day,"team1":home,"team2":away,"score":{"ft":list(goals)},"source":"example"}


class HistoryTests(unittest.TestCase):
    def setUp(self):
        self.one = fixture("2024-08-03")
        self.two = fixture("2024-08-10","B","A",(1,1))

    def test_calendar_boundary(self):
        start, full, current = window(date(2026,12,28),10)
        self.assertEqual(start, date(2016,12,28))
        self.assertEqual(full, list(range(2016,2026)))
        self.assertEqual(current, 2026)
        self.assertEqual(window(date(2024,2,29),10)[0],date(2014,2,28))

    def test_aliases(self):
        self.assertEqual(club("Man Utd"),club("Man United"))
        self.assertEqual(club("Man City"),club("Manchester City FC"))

    def test_overlap_and_conflict(self):
        self.assertEqual(len(merge_results([self.one],[self.one,self.two])),2)
        with self.assertRaises(ValueError):
            merge_results([self.one],[fixture("2024-08-03",goals=(1,1))])

    def test_reject_incomplete_or_duplicate_round_robin(self):
        with self.assertRaises(ValueError):
            check_season([self.one],2024,True)
        with self.assertRaises(ValueError):
            check_season([self.one,fixture("2024-10-10")],2024,False)

    def test_no_result_leakage(self):
        def features(goals):
            frame,_ = match_table({2024:[self.one,fixture("2024-08-10","B","A",goals)]},date(2024,9,1))
            return pre_match(frame)
        values = features((0,0))
        pd.testing.assert_frame_equal(values,features((4,1)))
        self.assertEqual(values.iloc[1].away_ppg5,3)
        self.assertEqual(values.iloc[1].home_rest,7)

    def test_aggregate_and_cutoff(self):
        frame,_ = match_table({2024:[self.one,self.two,fixture("2024-12-01")]},date(2024,11,30))
        table = standings(team_games(frame))
        self.assertEqual(table.PTS.tolist(),[4,1])
        self.assertEqual(table.GD.sum(),0)
        self.assertEqual(table.MP.sum(),4)

    def test_failed_refresh_does_not_replace_cache(self):
        with TemporaryDirectory() as d, patch("agent.collectors.history.RAW_DIR",Path(d)):
            p = Path(d)/"2024-25"/"E0.json"
            p.parent.mkdir()
            p.write_text(json.dumps([self.one,self.two]), encoding="utf-8")
            original = p.read_bytes()
            with patch("agent.collectors.history.download",return_value=b"not a CSV"):
                result = collect_season(2024,None,complete=False,offline=False,refresh=True,
                                        log=lambda *args:None)
            self.assertEqual(len(result),2)
            self.assertEqual(p.read_bytes(),original)

    def test_published_tables(self):
        folder = DATA_DIR/"processed"
        if not (folder/"football.sqlite").exists():
            self.skipTest("Run agent.main first")
        state = json.loads((folder/"manifest.json").read_text(encoding="utf-8"))
        db = sqlite3.connect((folder/"football.sqlite").as_uri()+"?mode=ro",uri=True)
        try:
            self.assertEqual(db.execute("PRAGMA integrity_check").fetchone()[0],"ok")
            self.assertEqual(db.execute("SELECT COUNT(*) FROM matches_complete_seasons").fetchone()[0],
                             380*len(state["complete_seasons"]))
            self.assertEqual(db.execute("SELECT COUNT(*) FROM matches WHERE date < ? OR date > ?",
                                        (state["start"],state["as_of"])).fetchone()[0],0)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM features").fetchone()[0],
                             state["rows"]["matches"])
            self.assertEqual(db.execute("SELECT COUNT(*) FROM backtest WHERE abs(p_home+p_draw+p_away-1)>0.00001").fetchone()[0],0)
        finally:
            db.close()


if __name__ == "__main__":
    unittest.main()
