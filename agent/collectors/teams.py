def extract_teams(matches):
    teams = set()

    for match in matches:
        teams.add(match["team1"])
        teams.add(match["team2"])

    return sorted(teams)


if __name__ == "__main__":
    if not __package__:
        # Direct script execution puts collectors/ on the import path.
        import sys
        from pathlib import Path

        sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

    import csv
    from agent.storage import DATA_DIR, load_matches

    history = DATA_DIR / "processed" / "matches.csv"
    if history.exists():
        with history.open(encoding="utf-8-sig", newline="") as file:
            teams = sorted({row[key] for row in csv.DictReader(file)
                            for key in ("home_team", "away_team")})
    else:
        teams = extract_teams(load_matches())
    print(f"Total teams: {len(teams)}")

    for number, team in enumerate(teams, start=1):
        print(f"{number}. {team}")
