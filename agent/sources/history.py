"""Read the E0 results archive and completed Premier League fixtures."""
import csv
import io
from datetime import datetime

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from agent.config.seasons import LEAGUE, club
from agent.validators.match_validator import validate_matches

FPL = "https://fantasy.premierleague.com/api/"
STATS = {"S": "shots", "ST": "on_target", "C": "corners", "F": "fouls",
         "Y": "yellow", "R": "red"}


def archive_url(year):
    code = f"{year % 100:02d}{(year + 1) % 100:02d}"
    return f"https://www.football-data.co.uk/mmz4281/{code}/{LEAGUE}.csv"


def http_session():
    session = requests.Session()
    retries = Retry(total=2, backoff_factor=0.5, status_forcelist=[429, 500, 502, 503, 504],
                    allowed_methods=["GET"], respect_retry_after_header=False)
    session.mount("https://", HTTPAdapter(max_retries=retries))
    return session


def download(session, url):
    response = session.get(url, timeout=(6, 20))
    response.raise_for_status()
    return response.content


def read_archive(content):
    """Keep only sporting data. Prices and unrelated source columns are omitted."""
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = content.decode("cp1252")
    games = []
    for row in csv.DictReader(io.StringIO(text)):
        if not any(row.values()):
            continue
        if row["Div"] != LEAGUE:
            raise ValueError("Unexpected league in E0 archive")
        date_text = row["Date"].strip()
        fmt = "%d/%m/%y" if len(date_text.split("/")[-1]) == 2 else "%d/%m/%Y"
        day = datetime.strptime(date_text, fmt).date().isoformat()
        h, a = int(row["FTHG"]), int(row["FTAG"])
        if row["FTR"] != ("H" if h > a else "A" if a > h else "D"):
            raise ValueError(f"Result and score disagree on {day}")
        score = {"ft": [h, a]}
        if row.get("HTHG") and row.get("HTAG"):
            score["ht"] = [int(row["HTHG"]), int(row["HTAG"])]
        stats = {}
        for prefix, side in [("H", "home"), ("A", "away")]:
            for field, metric in STATS.items():
                value = row.get(prefix + field)
                stats[f"{side}_{metric}"] = int(value) if value else None
        games.append({"date": day, "team1": club(row["HomeTeam"]),
                      "team2": club(row["AwayTeam"]), "score": score,
                      "stats": stats, "source": "Football-Data"})
    return games


def read_fpl(bootstrap, fixtures, year):
    teams = {item["id"]: club(item["name"]) for item in bootstrap["teams"]}
    games = []
    for game in fixtures:
        if not game["finished"]:
            continue
        day = game["kickoff_time"][:10]
        if f"{year}-07-01" <= day < f"{year + 1}-07-01":
            games.append({"date": day, "team1": teams[game["team_h"]],
                          "team2": teams[game["team_a"]],
                          "score": {"ft": [game["team_h_score"], game["team_a_score"]]},
                          "source": "Premier League"})
    if not games:
        raise ValueError("No completed FPL games in this season")
    validate_matches(games)
    return games


def get_fpl(session, year):
    import json
    bootstrap = json.loads(download(session, FPL + "bootstrap-static/"))
    fixtures = json.loads(download(session, FPL + "fixtures/"))
    return read_fpl(bootstrap, fixtures, year)
