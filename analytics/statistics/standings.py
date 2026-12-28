"""Aggregate each fixture twice, once from each team's perspective."""
import pandas as pd
from agent.config.seasons import DEDUCTIONS


def team_games(matches):
    frames = []
    for side, other in [("home", "away"), ("away", "home")]:
        t = matches[["season", "date"]].copy()
        t["team"], t["opponent"] = matches[side+"_team"], matches[other+"_team"]
        t["venue"] = side
        t["GF"], t["GA"] = matches[side+"_goals"], matches[other+"_goals"]
        for metric in ("shots", "on_target", "corners", "fouls", "yellow", "red"):
            t[metric] = matches[side+"_"+metric]
        frames.append(t)
    games = pd.concat(frames, ignore_index=True).sort_values(["date","team"], ignore_index=True)
    games["W"] = (games.GF > games.GA).astype(int)
    games["D"] = (games.GF == games.GA).astype(int)
    games["L"] = (games.GF < games.GA).astype(int)
    games["points"] = 3 * games.W + games.D
    games["clean"] = (games.GA == 0).astype(int)
    return games


def aggregate(games, keys):
    groups = games.groupby(keys)
    table = groups[["W","D","L","GF","GA","points","clean"]].sum()
    table["MP"] = groups.size()
    table["GD"] = table.GF - table.GA
    table["PPG"] = table.points / table.MP
    table["win_pct"] = 100 * table.W / table.MP
    table["GF_per_game"] = table.GF / table.MP
    table["GA_per_game"] = table.GA / table.MP
    table["stat_games"] = groups.shots.count()
    for metric in ("shots","on_target","corners","fouls","yellow","red"):
        table[metric+"_per_game"] = groups[metric].mean()
    return table.reset_index()


def standings(games):
    table = aggregate(games, ["season","team"])
    table["deducted"] = [DEDUCTIONS.get(key, 0) for key in zip(table.season, table.team)]
    table["PTS"] = table.points - table.deducted
    table = table.sort_values(["season","PTS","GD","GF","team"],
                              ascending=[True,False,False,False,True], ignore_index=True)
    table["rank"] = table.groupby("season").cumcount() + 1
    first = ["season","rank","team","MP","W","D","L","GF","GA","GD","points","deducted","PTS"]
    return table[first + [c for c in table if c not in first]]


def season_summary(matches, table):
    rows = []
    for season, g in matches.groupby("season"):
        leader = table[table.season == season].iloc[0]
        rows.append(dict(season=season, completed=len(g)==380, matches=len(g),
                         first=g.date.min(), last=g.date.max(), goals=g.total_goals.sum(),
                         goals_per_match=g.total_goals.mean(), home_wins=(g.result=="H").sum(),
                         draws=(g.result=="D").sum(), away_wins=(g.result=="A").sum(),
                         both_scored_pct=g.both_scored.mean()*100, leader=leader.team,
                         leader_points=leader.PTS, detailed_matches=g.home_corners.count()))
    return pd.DataFrame(rows)
