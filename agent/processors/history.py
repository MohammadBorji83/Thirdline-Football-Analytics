"""Flatten validated fixtures, retaining unknown measurements as missing values."""
import pandas as pd

from agent.config.seasons import season_name
from agent.sources.history import STATS
from agent.validators.season import fixture


def match_table(seasons, as_of):
    rows, issues = [], []
    for year, games in seasons.items():
        for game in games:
            if game["date"] > as_of.isoformat():
                continue
            h, a = game["score"]["ft"]
            home, away = fixture(game)
            hh, ha = game["score"].get("ht", [None, None])
            row = dict(season=season_name(year), date=game["date"], home_team=home, away_team=away,
                       home_goals=h, away_goals=a, result="H" if h > a else "A" if h < a else "D",
                       home_ht=hh, away_ht=ha, total_goals=h+a, both_scored=int(h > 0 and a > 0),
                       source=game["source"])
            for side in ("home", "away"):
                for stat in STATS.values():
                    key = f"{side}_{stat}"
                    row[key] = game.get("stats", {}).get(key)
                shots, target = row[side+"_shots"], row[side+"_on_target"]
                if shots is not None and target is not None and target > shots:
                    issues.append(dict(date=row["date"], team=row[side+"_team"],
                                       issue="on target exceeds shots", raw=f"{target}/{shots}",
                                       action="both shot fields excluded"))
                    row[side+"_on_target"] = row[side+"_shots"] = None
            rows.append(row)
    data = pd.DataFrame(rows).convert_dtypes()
    data["date"] = pd.to_datetime(data["date"])
    data = data.sort_values(["date", "home_team"], ignore_index=True)
    if data.duplicated(["date", "home_team", "away_team"]).any():
        raise ValueError("Duplicate matches across seasons")
    return data, pd.DataFrame(issues, columns=["date", "team", "issue", "raw", "action"])
