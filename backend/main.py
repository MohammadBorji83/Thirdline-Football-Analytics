"""Local dashboard server. Start from VS Code or run python -m backend.main."""
import argparse
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import logging
import mimetypes
from pathlib import Path
import sys
import threading
from urllib.parse import urlsplit

if __name__ == "__main__" and not __package__:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.dashboard import FRONTEND, dashboard

CLIENT = (FRONTEND / "build-client").resolve()
refresh_lock = threading.Lock()


def collect():
    from agent.pipeline import run
    run(refresh_current=True)
    return dashboard()


class Handler(BaseHTTPRequestHandler):
    def send(self, code, body, mime):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def json(self, obj, code=200):
        self.send(code, json.dumps(obj, allow_nan=False, separators=(",", ":")).encode(),
                  "application/json; charset=utf-8")

    def allowed(self):
        hosts = {f"{host}:{self.server.server_port}" for host in ("localhost", "127.0.0.1")}
        return self.headers.get("Host") in hosts

    def do_GET(self):
        if not self.allowed():
            return self.json({"error": "Invalid host"}, 403)
        path = urlsplit(self.path).path
        if path in ("/api/dashboard", "/api/health"):
            try:
                data = dashboard()
            except Exception:
                logging.exception("Could not load agent database")
                return self.json({"error": "Agent output unavailable"}, 503)
            if path == "/api/health":
                return self.json({"status": "ok", "matches": len(data["rows"]),
                                  "asOf": data["asOf"], "latest": data["rows"][-1][1]})
            return self.json(data)
        if path == "/":
            path = "/index.html"
        if not path.startswith("/") or ":" in path or "\\" in path:
            return self.json({"error": "Invalid path"}, 400)
        asset = (CLIENT / path[1:]).resolve()
        if not asset.is_relative_to(CLIENT) or not asset.is_file():
            return self.json({"error": "Not found. Build the frontend with npm run build."}, 404)
        mime = {".js": "text/javascript", ".woff2": "font/woff2"}.get(asset.suffix)
        self.send(200, asset.read_bytes(), mime or mimetypes.guess_type(asset)[0] or "application/octet-stream")

    def do_POST(self):
        if not self.allowed() or self.headers.get("X-Thirdline") != "dashboard":
            return self.json({"error": "Forbidden"}, 403)
        if urlsplit(self.path).path != "/api/refresh":
            return self.json({"error": "Not found"}, 404)
        if not refresh_lock.acquire(blocking=False):
            return self.json({"error": "Agent already running"}, 409)
        try:
            data = collect()
        except Exception:
            logging.exception("Agent refresh failed")
            return self.json({"error": "Refresh failed"}, 503)
        finally:
            refresh_lock.release()
        self.json(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8035)
    parser.add_argument("--refresh-on-start", action="store_true",
                        help="Check for stale or missing data and run the agent at startup")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        if args.refresh_on_start:
            try:
                stale = dashboard()["asOf"] < date.today().isoformat()
            except (OSError, ValueError):
                stale = True
            if stale:
                try:
                    collect()
                except Exception:
                    logging.exception("Startup sync failed, retaining the last published data")
        print(f"Thirdline http://127.0.0.1:{args.port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
