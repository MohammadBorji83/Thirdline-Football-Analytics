from contextlib import closing
from http.client import HTTPConnection
import json
import sqlite3
from threading import Thread
import unittest
from unittest.mock import patch

from backend.dashboard import PROCESSED, dashboard
from backend.main import Handler, ThreadingHTTPServer, main


class TestStartup(unittest.TestCase):
    @patch("backend.main.ThreadingHTTPServer")
    @patch("backend.main.dashboard", return_value={"asOf": "2000-01-01"})
    @patch("backend.main.collect")
    def test_startup_refresh_is_opt_in(self, collect, dashboard_read, server):
        with patch("sys.argv", ["backend.main"]):
            main()
        server.return_value.__enter__.return_value.serve_forever.assert_called_once()
        dashboard_read.assert_not_called()
        collect.assert_not_called()
        with patch("sys.argv", ["backend.main", "--refresh-on-start"]):
            main()
        collect.assert_called_once()


class TestAPI(unittest.TestCase):
    def setUp(self):
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def request(self, method, path, **headers):
        with closing(HTTPConnection(*self.server.server_address)) as client:
            client.request(method, path, headers=headers)
            response = client.getresponse()
            return response.status, json.load(response)

    @patch("backend.main.collect", return_value={"rows": []})
    def test_only_post_from_dashboard_refreshes(self, collect):
        self.assertEqual(self.request("POST", "/api/refresh")[0], 403)
        self.assertEqual(self.request("GET", "/api/refresh")[0], 404)
        self.assertEqual(self.request("GET", "/../agent/storage.py")[0], 404)
        collect.assert_not_called()
        self.assertEqual(self.request("POST", "/api/refresh", **{"X-Thirdline": "dashboard"})[0], 200)
        collect.assert_called_once()

    @unittest.skipUnless((PROCESSED / "football.sqlite").is_file(), "Run agent.main first")
    def test_all_club_totals_match_sqlite(self):
        status, data = self.request("GET", "/api/dashboard")
        self.assertEqual(status, 200)
        self.assertEqual(data, dashboard())
        teams = {}
        for season, _, h, a, hg, ag, *_ in data["rows"]:
            for team, gf, ga in [(h, hg, ag), (a, ag, hg)]:
                acc = teams.setdefault((season, data["clubs"][team]), [0, 0, 0, 0])
                acc[0] += 1
                acc[1] += gf
                acc[2] += ga
                acc[3] += 3 if gf > ga else int(gf == ga)
        with closing(sqlite3.connect(PROCESSED / "football.sqlite")) as db:
            actual = {(s, c): [mp, gf, ga, pts] for s, c, mp, gf, ga, pts in db.execute(
                "SELECT season, team, MP, GF, GA, 3*W+D FROM standings WHERE MP>0")}
        self.assertEqual(teams, actual)
