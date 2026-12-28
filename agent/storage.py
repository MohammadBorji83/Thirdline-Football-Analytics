import json
import time
from contextlib import contextmanager
from pathlib import Path
from tempfile import NamedTemporaryFile

from agent.sources.football_api import fetch_matches
from agent.validators.match_validator import validate_matches


DATA_DIR = Path(__file__).resolve().parents[1] / "data"
RAW_DIR = DATA_DIR / "raw"


def is_cache_expired(path, ttl_hours=24):
    """Return True when the local file is missing or too old."""
    if not path.is_file():
        return True

    last_modified = path.stat().st_mtime
    age_seconds = time.time() - last_modified
    ttl_seconds = ttl_hours * 3600
    return age_seconds >= ttl_seconds


@contextmanager
def atomic_writer(path):
    """Keep the old file until the new one is complete and inherit folder permissions."""
    path.parent.mkdir(parents=True, exist_ok=True)
    file = NamedTemporaryFile(
        mode="w", encoding="utf-8", newline="", dir=path.parent, suffix=".tmp", delete=False
    )
    temp_path = Path(file.name)
    try:
        with file:
            yield file
        temp_path.replace(path)
    finally:
        temp_path.unlink(missing_ok=True)


def _read_matches(path):
    with path.open(encoding="utf-8") as file:
        matches = json.load(file)
    validate_matches(matches)
    print(f"Loaded from {path}")
    return matches


def load_matches(season="2024-25", league="en.1", *, refresh=False, ttl_hours=24):
    """Refresh expired data and keep the last valid copy if the download fails."""
    path = RAW_DIR / season / f"{league}.json"

    if not refresh and not is_cache_expired(path, ttl_hours):
        return _read_matches(path)

    print("Downloading matches...")
    try:
        matches = fetch_matches(season, league)
        if matches is None:
            raise RuntimeError(f"Could not download matches for {league} {season}")
        validate_matches(matches)
    except (RuntimeError, ValueError, KeyError) as error:
        if not path.is_file():
            raise RuntimeError(f"Refresh failed and no local data is available: {error}") from error
        print(f"Warning: {error}. Using saved data, which may be outdated.")
        return _read_matches(path)

    with atomic_writer(path) as file:
        json.dump(matches, file, ensure_ascii=False, indent=2)
    print(f"Saved to {path}")
    return matches
