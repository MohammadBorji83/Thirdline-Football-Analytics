"""One decision per season: reuse, refresh, supplement, recover or stop."""
import csv
import json
from datetime import date

import requests

from agent.config.seasons import season_name
from agent.sources.history import archive_url, download, get_fpl, read_archive
from agent.storage import RAW_DIR, atomic_writer, is_cache_expired
from agent.validators.season import check_season, merge_results, fixture

SOURCE_ERRORS = (requests.RequestException, ValueError, KeyError, TypeError, csv.Error, AttributeError)


def collect_season(year, session, *, complete, offline, refresh, log):
    name = season_name(year)
    path = RAW_DIR / name / "E0.json"
    cached = []
    if path.exists():
        try:
            candidate = json.loads(path.read_text(encoding="utf-8"))
            check_season(candidate, year, complete)
            cached = candidate
        except SOURCE_ERRORS as error:
            log("invalid_cache", name, str(error))

    if cached and (offline or (not refresh and (complete or not is_cache_expired(path)))):
        log("cache", name, len(cached))
        return cached
    if offline:
        raise RuntimeError(f"No valid offline data for {name}")

    games = []
    try:
        games = read_archive(download(session, archive_url(year)))
        check_season(games, year, complete)
        log("archive", name, len(games))
    except SOURCE_ERRORS as error:
        log("archive_error", name, str(error))
        games = []

    # The archive can lag the league's own results by one match week.
    if not complete and year == date.today().year - (date.today().month < 7):
        try:
            extra = get_fpl(session, year)
            check_season(extra, year, False)
        except SOURCE_ERRORS as error:
            log("live_error", name, str(error))
        else:
            combined = merge_results(games, extra)
            check_season(combined, year, False)
            log("supplement", name, len(combined) - len(games))
            games = combined

    if cached and (not games or not {fixture(g) for g in cached} <= {fixture(g) for g in games}):
        log("fallback", name, "Kept more complete local data")
        return cached
    if not games:
        raise RuntimeError(f"No validated results for {name}")
    # Do not replace rich archive rows with score-only records during an outage.
    if cached:
        rich = {fixture(g): g for g in cached if g.get("stats")}
        for i, game in enumerate(games):
            old = rich.get(fixture(game))
            if old and not game.get("stats") and old["score"]["ft"] == game["score"]["ft"] and old["date"] == game["date"]:
                games[i] = old

    with atomic_writer(path) as file:
        json.dump(games, file, ensure_ascii=False, indent=2)
    log("saved", name, len(games))
    return games
