"""Plan a season window, retrieve its inputs and publish verified analysis."""
from datetime import date
import json

from agent.collectors.history import collect_season
from agent.config.seasons import GAMES, season_name, window
from agent.processors.history import match_table
from agent.sources.history import http_session, archive_url, FPL
from agent.storage import DATA_DIR, atomic_writer
from analytics.features.form import pre_match
from analytics.models.mining import backtest, cluster_teams
from analytics.statistics.standings import aggregate, team_games, standings, season_summary


def analyze(seasons, start, as_of, full):
    matches, issues = match_table(seasons, as_of)
    complete = matches[matches.season.isin(full)]
    rolling = matches[matches.date >= start.isoformat()]
    if len(complete) != GAMES * len(full) or rolling.empty:
        raise ValueError("Incomplete history: refusing to publish a partial analysis")

    games = team_games(matches)
    league = standings(games)
    summary = season_summary(matches, league)
    for season, group in league.groupby("season"):
        if (group.GD.sum() != 0 or group.W.sum() != group.L.sum()
                or (season in full and not group.MP.eq(38).all())):
            raise ValueError(f"{season}: unbalanced standings")

    period = games[games.date >= start.isoformat()]
    clubs = aggregate(period, ["team"]).sort_values("PPG", ascending=False)
    features = pre_match(matches)
    predictions, metrics = backtest(features, complete, full[-1])
    clusters, profiles = cluster_teams(league[league.season.isin(full)])
    return {
        "matches": rolling,
        "matches_complete_seasons": complete,
        "standings": league,
        "season_summary": summary,
        "clubs": clubs,
        "home_away": aggregate(period, ["team","venue"]),
        "head_to_head": aggregate(period, ["team","opponent"]),
        "team_matches": period,
        "features": features[features.date >= start.isoformat()],
        "clusters": clusters, "cluster_profiles": profiles,
        "backtest": predictions, "model_metrics": metrics, "quality_issues": issues,
    }


def save_json(path, content):
    with atomic_writer(path) as file:
        json.dump(content, file, ensure_ascii=False, indent=2, allow_nan=False)


def run(as_of=None, years=10, *, offline=False, refresh=False, refresh_current=False):
    from agent.reporting import publish

    as_of = as_of or date.today()
    start, closed, current = window(as_of, years)
    full = [season_name(y) for y in closed]
    state = {"start": start.isoformat(), "as_of": as_of.isoformat(), "complete_seasons": full,
             "sources": {season_name(y): archive_url(y) for y in closed+[current]},
             "supplement": FPL+"fixtures/", "events": [], "status": "collecting"}
    state_file = DATA_DIR / "last_run.json"

    def log(action, season, detail):
        print(f"[{season}] {action}: {detail}")
        state["events"].append(dict(action=action, season=season, detail=detail))

    try:
        seasons = {}
        with http_session() as session:
            for year in closed+[current]:
                if year == current and as_of.month == 7:
                    continue
                try:
                    seasons[year] = collect_season(year, session, complete=year in closed,
                                                   offline=offline, log=log,
                                                   refresh=refresh or (refresh_current and year == current))
                except RuntimeError as error:
                    if year in closed:
                        raise
                    log("missing_current", season_name(year), str(error))
        state["status"] = "analyzing"
        tables = analyze(seasons, start, as_of, full)
        matches = tables["matches"]
        state["rows"] = {key: len(value) for key, value in tables.items()}
        state["last_match"] = matches.date.max().date().isoformat()
        state["first_match"] = matches.date.min().date().isoformat()
        state["teams"] = len(tables["clubs"])
        state["missing_detail"] = int(matches.home_corners.isna().sum())
        state["warnings"] = [e for e in state["events"] if e["action"] in
                             ("fallback","invalid_cache","archive_error","live_error","missing_current")]
        state["status"] = "complete_with_warnings" if state["warnings"] else "complete"
        publish(tables, state)
        save_json(DATA_DIR / "processed" / "manifest.json", state)
    except Exception as error:
        state.update(status="failed", error=str(error))
        raise
    finally:
        save_json(state_file, state)
    print(f"Rolling window: {len(matches)} matches, {len(tables['clubs'])} teams, last game {state['last_match']}")
    print(f"Complete seasons: {len(full)}, {len(tables['matches_complete_seasons'])} matches")
    print(f"Report: {DATA_DIR / 'processed' / 'dashboard.html'}")
    return state
