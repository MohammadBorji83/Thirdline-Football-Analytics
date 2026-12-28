"""Validate OpenFootball fixtures before saving or processing them."""

import json
from datetime import date
from pathlib import Path


def validate_match(match):
    """Check one fixture and return its identity for duplicate detection."""
    if not isinstance(match, dict):
        raise ValueError("Expected a match object")

    for field in ("date", "team1", "team2"):
        value = match.get(field)
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"Missing or invalid {field}")

    match_date = match["date"]
    try:
        parsed_date = date.fromisoformat(match_date)
    except ValueError as error:
        raise ValueError(f"Invalid date {match_date!r}, expected YYYY-MM-DD") from error
    if parsed_date.isoformat() != match_date:
        raise ValueError(f"Invalid date format {match_date!r}, expected YYYY-MM-DD")

    home = match["team1"].strip().casefold()
    away = match["team2"].strip().casefold()
    if home == away:
        raise ValueError("Home and away teams must be different")

    # Scheduled games can lack a final score. Half-time scores are optional.
    score = match.get("score")
    if score is not None:
        if not isinstance(score, dict):
            raise ValueError("Expected a score object")
        for period in ("ht", "ft"):
            goals = score.get(period)
            if goals is None:
                continue
            if not isinstance(goals, list) or len(goals) != 2:
                raise ValueError(f"score.{period} must contain exactly two goal counts")
            # JSON booleans are not goals, even though bool subclasses int.
            if any(type(goal) is not int or goal < 0 for goal in goals):
                raise ValueError(f"score.{period} must contain non-negative integers")

    return match_date, home, away


def validate_matches(matches):
    """Reject the entire batch on the first invalid or duplicate fixture."""
    if not isinstance(matches, list) or not matches:
        raise ValueError("Expected a non-empty list of matches")

    seen = {}
    for number, match in enumerate(matches, start=1):
        try:
            key = validate_match(match)
        except ValueError as error:
            raise ValueError(f"Match {number}: {error}") from error

        if key in seen:
            raise ValueError(f"Match {number} duplicates match {seen[key]} on {key[0]}")
        seen[key] = number


if __name__ == "__main__":
    # Run a read-only check from VS Code without fetching or replacing data.
    project = Path(__file__).resolve().parents[2]
    raw = project / "data" / "raw"
    paths = sorted(raw.glob("*/E0.json")) or [raw / "2024-25" / "en.1.json"]
    try:
        matches = []
        for path in paths:
            batch = json.loads(path.read_text(encoding="utf-8"))
            validate_matches(batch)
            print(f"{path.parent.name}: {len(batch)}")
            matches.extend(batch)
        validate_matches(matches)
    except (OSError, ValueError) as error:
        raise SystemExit(f"Validation failed: {error}") from error
    print(f"Raw archive validated: {len(matches)} matches, no duplicates.")
