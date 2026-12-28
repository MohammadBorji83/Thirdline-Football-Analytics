"""Project the agent's SQLite tables into a portable, public match dataset."""
from contextlib import closing
import json
from pathlib import Path
import sqlite3

from agent.config.seasons import ALIASES
from agent.storage import DATA_DIR, atomic_writer

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"
PROCESSED = DATA_DIR / "processed"
EXPORT = FRONTEND / "worker" / "agent.json"

# The rolling table overlaps the archive. Use only seasons absent from the archive.
COLUMNS = "season, date, home_team, away_team, home_goals, away_goals, home_shots, away_shots, source"
SQL = f"""
    SELECT {COLUMNS} FROM matches_complete_seasons
    UNION ALL
    SELECT {COLUMNS} FROM matches
    WHERE season NOT IN (SELECT season FROM matches_complete_seasons)
    ORDER BY date, home_team
"""


def dashboard(directory=PROCESSED):
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    uri = (directory / "football.sqlite").resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as db:
        matches = db.execute(SQL).fetchall()
        db.row_factory = sqlite3.Row
        metrics = [dict(row) for row in db.execute(
            "SELECT model, test_season, test_matches, accuracy FROM model_metrics"
        )]
    if not matches or matches[-1][1][:10] != manifest["last_match"]:
        raise ValueError("No consistent published data")
    names = sorted({name for row in matches for name in row[2:4]})
    priority = ["Arsenal", "Manchester City"]
    clubs = [name for name in priority if name in names] + [name for name in names if name not in priority]
    ids = {name: i for i, name in enumerate(clubs)}
    rows = []
    seen = set()
    for season, day, home, away, hg, ag, hs, aws, source in matches:
        key = season, home, away
        if key in seen or home == away or min(hg, ag) < 0:
            raise ValueError("Invalid match in agent output")
        seen.add(key)
        rows.append([season, day[:10], ids[home], ids[away], hg, ag, hs, aws, source])
    return dict(rows=rows, clubs=clubs, asOf=manifest["as_of"], metrics=metrics,
                warnings=len(manifest.get("warnings", [])), mode="local")


def export():
    data = dashboard()
    data.update(mode="cloud", aliases=ALIASES)
    EXPORT.parent.mkdir(exist_ok=True)
    with atomic_writer(EXPORT) as file:
        json.dump(data, file, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    print(f"Exported {len(data['rows'])} matches through {data['rows'][-1][1]}")


if __name__ == "__main__":
    export()
