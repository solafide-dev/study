"""Command line: `uv run python -m pipeline build`."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from .fetch import ROOT, SourceChanged


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="pipeline", description="Builds the Study site into dist/.")
    commands = parser.add_subparsers(dest="command", required=True)
    build = commands.add_parser("build", help="write the whole site")
    build.add_argument("--base", default="", help="base path the site is served from, for example /study")
    build.add_argument("--sample", action="store_true", help="no downloads: use fixtures/data/")
    build.add_argument("--out", default=str(ROOT / "dist"), help="where to write the site (default dist/)")
    build.add_argument("--web", default=str(ROOT / "web"), help="folder with the page templates (default web/)")
    commands.add_parser("check", help="compare the verse text put together from the words with the publisher's text")
    args = parser.parse_args(argv)
    sys.stdout.reconfigure(encoding="utf-8")  # verse text can be printed on a console that is not UTF-8
    try:
        if args.command == "build":
            from .build import build as run

            base = args.base.rstrip("/")
            if base and not base.startswith("/"):
                base = "/" + base
            run(Path(args.out), base, args.sample, Path(args.web))
        else:
            from .check import run

            run()
    except SourceChanged as problem:
        print(problem, file=sys.stderr)
        return 1
    return 0
