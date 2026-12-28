import pandas as pd

if __name__ == "__main__" and not __package__:
    # Support the Run Python File button in VS Code.
    import sys
    from pathlib import Path

    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from agent.storage import DATA_DIR, atomic_writer, load_matches
from agent.validators.match_validator import validate_matches


# This teaching example exports one season. The historical pipeline owns matches.csv.
CSV_PATH = DATA_DIR / "processed" / "matches_single_season.csv"


def process_matches(matches):
    """Build one row per completed match, using the full-time score."""
    validate_matches(matches)
    rows = []
    for match in matches:
        score = match.get("score") or {}
        goals = score.get("ft")
        if goals is None:
            continue

        home, away = goals
        if home > away:
            result = "H"
        elif home < away:
            result = "A"
        else:
            result = "D"

        rows.append({
            "date": match["date"],
            "home_team": match["team1"],
            "away_team": match["team2"],
            "home_goals": home,
            "away_goals": away,
            "result": result,
        })

    if not rows:
        raise ValueError("No completed matches to export.")

    table = pd.DataFrame(rows)
    table["date"] = pd.to_datetime(table["date"], format="%Y-%m-%d")
    return table.sort_values("date", kind="stable", ignore_index=True)


def export_matches(matches):
    table = process_matches(matches)
    with atomic_writer(CSV_PATH) as file:
        table.to_csv(file, index=False, date_format="%Y-%m-%d")
    print(f"Saved {len(table)} completed matches to {CSV_PATH}")
    if len(table) < len(matches):
        print(f"Skipped {len(matches) - len(table)} matches without a final score.")
    return table


if __name__ == "__main__":
    table = export_matches(load_matches())
    print(table.head().to_string(index=False))
