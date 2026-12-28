"""Compute features in date order. No result from the target day enters its inputs."""
from collections import defaultdict, deque

import pandas as pd


def pre_match(matches):
    ratings = defaultdict(lambda: 1500.0)
    history = defaultdict(lambda: deque(maxlen=5))
    rows = []
    for day, group in matches.sort_values("date").groupby("date"):
        updates = []
        for game in group.itertuples(index=False):
            home, away = game.home_team, game.away_team
            row = dict(season=game.season, date=day, home_team=home, away_team=away)
            for side, team in [("home", home), ("away", away)]:
                recent = history[(game.season, team)]
                row[side+"_elo"] = ratings[team]
                row[side+"_n5"] = len(recent)
                for i, metric in enumerate(["ppg5","gf5","ga5"]):
                    row[side+"_"+metric] = sum(g[i] for g in recent)/len(recent) if recent else None
                row[side+"_rest"] = (day - recent[-1][3]).days if recent else None
            rows.append(row)
            expected = 1 / (1 + 10 ** ((ratings[away] - ratings[home] - 60) / 400))
            delta = 20 * ({"H":1,"D":0.5,"A":0}[game.result] - expected)
            updates.append((game, delta))
        for game, delta in updates:
            h, a = game.home_team, game.away_team
            ratings[h] += delta
            ratings[a] -= delta
            hp, ap = {"H":(3,0),"D":(1,1),"A":(0,3)}[game.result]
            history[game.season,h].append((hp,game.home_goals,game.away_goals,day))
            history[game.season,a].append((ap,game.away_goals,game.home_goals,day))
    return pd.DataFrame(rows)
