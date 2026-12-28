import argparse
from datetime import date

if __name__ == "__main__" and not __package__:
    import sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agent.pipeline import run


def main():
    parser = argparse.ArgumentParser(description="Collect and analyze Premier League history")
    parser.add_argument("--years", type=int, default=10, help="Rolling years and complete seasons (2-20)")
    parser.add_argument("--as-of", type=date.fromisoformat, default=date.today(), help="YYYY-MM-DD")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--refresh", action="store_true", help="Refresh all sources")
    mode.add_argument("--offline", action="store_true", help="Use validated local data only")
    args = parser.parse_args()
    try:
        run(**vars(args))
    except (RuntimeError, OSError, ValueError) as error:
        parser.exit(1, f"Error: {error}\n")


if __name__ == "__main__":
    main()
