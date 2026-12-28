from agent.config.seasons import GAMES, TEAM_COUNT, season_name
from agent.validators.match_validator import validate_matches


def fixture(game):
    return game["team1"], game["team2"]


def check_season(games, year, complete):
    validate_matches(games)
    teams, pairs, played = set(), set(), set()
    for game in games:
        pair = fixture(game)
        day = game["date"]
        if not f"{year}-07-01" <= day < f"{year + 1}-08-01":
            raise ValueError(f"{day} outside {season_name(year)}")
        if pair in pairs or any((day, t) in played for t in pair):
            raise ValueError(f"Conflicting fixtures: {pair} on {day}")
        pairs.add(pair)
        teams.update(pair)
        played.update((day, t) for t in pair)
        score = game.get("score") or {}
        if not score.get("ft"):
            raise ValueError(f"Missing final score: {pair}")
        if any(ht > ft for ht, ft in zip(score.get("ht", []), score["ft"])):
            raise ValueError(f"Invalid half-time score: {pair}")
        if any(v is not None and (type(v) is not int or v < 0)
               for v in game.get("stats", {}).values()):
            raise ValueError(f"Invalid event counts for {pair}")
    # 380 different ordered pairs among 20 clubs imply a full double round robin.
    if len(teams) > TEAM_COUNT or (complete and (len(teams) != TEAM_COUNT or len(pairs) != GAMES)):
        raise ValueError(f"{season_name(year)}: {len(teams)} teams, {len(pairs)} games, expected 20/380")


def merge_results(primary, supplement):
    """Never double count overlaps or silently pick a conflicting result."""
    games = {fixture(g): g for g in primary}
    for extra in supplement:
        key = fixture(extra)
        if key in games:
            other = games[key]
            if (extra["date"], extra["score"]["ft"]) != (other["date"], other["score"]["ft"]):
                raise ValueError(f"Sources disagree: {key}")
        else:
            games[key] = extra
    return sorted(games.values(), key=lambda g: (g["date"], *fixture(g)))
