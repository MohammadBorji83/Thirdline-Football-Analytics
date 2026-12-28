import json
from pathlib import Path
import sqlite3
from tempfile import NamedTemporaryFile

from agent.storage import DATA_DIR, atomic_writer


def dashboard(tables, state):
    template = Path(__file__).with_name("dashboard.html").read_text(encoding="utf-8")
    keys = ["season_summary","standings","clubs","model_metrics","cluster_profiles"]
    payload = {key: json.loads(tables[key].to_json(orient="records", date_format="iso", double_precision=4))
               for key in keys}
    payload["state"] = state
    payload["games"] = [[r.date.date().isoformat(),r.home_team,r.away_team,int(r.home_goals),
                         int(r.away_goals),r.season] for r in tables["matches"].itertuples()]
    safe = json.dumps(payload, ensure_ascii=False, allow_nan=False).replace("<","\\u003c")
    return template.replace("__DATA__", safe)


def publish(tables, state):
    folder = DATA_DIR / "processed"
    folder.mkdir(parents=True, exist_ok=True)
    html = dashboard(tables, state)
    # Keep temporary files next to their targets to inherit Windows folder permissions.
    with NamedTemporaryFile(dir=folder, suffix=".sqlite.tmp", delete=False) as temp:
        path = Path(temp.name)
    try:
        db = sqlite3.connect(path)
        try:
            for name, table in tables.items():
                data = table.copy()
                for col in data.select_dtypes(include=["datetime"]).columns:
                    data[col] = data[col].dt.strftime("%Y-%m-%d")
                data.to_sql(name, db, index=False)
            db.execute("CREATE UNIQUE INDEX fixture ON matches(season, home_team, away_team)")
            db.execute("CREATE INDEX team_lookup ON team_matches(team, date)")
            db.commit()
            if db.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                raise ValueError("Database integrity check failed")
        finally:
            db.close()
        path.replace(folder / "football.sqlite")
    finally:
        path.unlink(missing_ok=True)
    for name, table in tables.items():
        with atomic_writer(folder / f"{name}.csv") as file:
            table.to_csv(file, index=False, date_format="%Y-%m-%d", float_format="%.8f")
    with atomic_writer(folder / "dashboard.html") as file:
        file.write(html)
