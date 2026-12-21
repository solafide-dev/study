"""Serve the site on this computer while it is being built. For development only.

    uv run python web/dev_server.py [--port 8000] [--data fixtures/data]

It serves the pages from `web/`, the files in `web/assets/` as they are, and the sample data in
`fixtures/data/` as `/data/`. Every address in docs/design.md works: the page template for it is filled in
the same way the real build fills it, with `{{base}}` and `{{static}}` empty.
The real site is built with `uv run python -m pipeline build`; this is not part of it.
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import re
import sys
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
DEFAULT_DATA = ROOT / "fixtures" / "data"

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/json", ".json")


def fill(template: str, **values: str) -> str:
    """Fill the placeholders from docs/design.md. Nothing else is rewritten."""
    out = template
    for name in ("base", "title", "description", "book", "book_name", "chapter", "key", "static"):
        out = out.replace("{{" + name + "}}", values.get(name, ""))
    return out


class Handler(SimpleHTTPRequestHandler):
    data_dir: Path = DEFAULT_DATA
    books: list[dict] = []

    def log_message(self, fmt: str, *args) -> None:  # quieter
        sys.stderr.write("%s\n" % (fmt % args))

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    # -- answers -------------------------------------------------------------------------------------

    def send_bytes(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def send_page(self, template: str, status: int = 200, **values: str) -> None:
        html = fill((WEB / template).read_text(encoding="utf-8"), **values)
        self.send_bytes(status, html.encode("utf-8"), "text/html; charset=utf-8")

    def send_file(self, path: Path) -> None:
        if not path.is_file():
            self.not_found()
            return
        ctype = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype == "application/json":
            ctype += "; charset=utf-8"
        self.send_bytes(200, path.read_bytes(), ctype)

    def not_found(self) -> None:
        self.send_page("404.html", status=404, title="Page not found", description="This page is not here.")

    def redirect(self, location: str) -> None:
        self.send_response(HTTPStatus.MOVED_PERMANENTLY)
        self.send_header("Location", location)
        self.send_header("Content-Length", "0")
        self.end_headers()

    # -- routing -------------------------------------------------------------------------------------

    def do_GET(self) -> None:
        self.route()

    def do_HEAD(self) -> None:
        self.route()

    def inside(self, root: Path, relative: str) -> Path | None:
        target = (root / relative).resolve()
        return target if root.resolve() in target.parents else None

    def route(self) -> None:
        path = unquote(urlsplit(self.path).path)
        if path.startswith("/assets/"):
            target = self.inside(WEB / "assets", path[len("/assets/"):])
            return self.send_file(target) if target else self.not_found()
        if path.startswith("/data/"):
            target = self.inside(self.data_dir, path[len("/data/"):])
            return self.send_file(target) if target else self.not_found()
        if path == "/404.html":
            return self.not_found()
        if path == "/":
            return self.send_page("index.html", title="Study", description="A free interlinear Bible study tool.")
        parts = [p for p in path.split("/") if p]
        if not parts:
            return self.not_found()
        known = self.page_for(parts)
        if known is None:
            return self.not_found()
        if not path.endswith("/"):
            return self.redirect(path + "/")
        template, values = known
        self.send_page(template, **values)

    def page_for(self, parts: list[str]) -> tuple[str, dict[str, str]] | None:
        if parts == ["search"]:
            return "search.html", {"title": "Search", "description": "Search the Bible by reference, English word, Strong's number or original word."}
        if parts == ["about"]:
            return "about.html", {"title": "About", "description": "What Study is, and where its data comes from."}
        if len(parts) == 2 and parts[0] == "word" and re.fullmatch(r"[gh]\d{1,4}", parts[1], re.I):
            key = parts[1].upper()
            return "word.html", {"title": key, "description": f"Where the word {key} is used and how it is translated.", "key": key}
        book = next((b for b in self.books if b["slug"] == parts[0]), None)
        if book is None:
            return None
        if len(parts) == 1:
            return "book.html", {
                "title": book["name"], "description": f"The chapters of {book['name']}.",
                "book": book["slug"], "book_name": book["name"],
            }
        if len(parts) == 2 and parts[1].isdigit() and 1 <= int(parts[1]) <= len(book["verses"]):
            return "chapter.html", {
                "title": f"{book['name']} {parts[1]}",
                "description": f"{book['name']} {parts[1]} word by word, with each word's form, Strong's number and other uses.",
                "book": book["slug"], "book_name": book["name"], "chapter": parts[1],
            }
        return None


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA, help="the folder served as /data/")
    args = parser.parse_args()
    Handler.data_dir = args.data.resolve()
    Handler.books = json.loads((Handler.data_dir / "books.json").read_text(encoding="utf-8"))
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"Study (development) at http://{args.host}:{args.port}/  data from {Handler.data_dir}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
