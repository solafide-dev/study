"""Read a one-verse-a-line text file: `Genesis 1:1<TAB>text`, with a few lines of heading first."""

import re
from pathlib import Path

_REF = re.compile(r"^[1-3]?[A-Za-z ]+ \d+:\d+$")


def read_verses(path: Path, encoding: str) -> dict[str, str]:
    verses: dict[str, str] = {}
    with open(path, encoding=encoding, newline="") as f:
        for line in f.read().splitlines():
            ref, tab, text = line.partition("\t")
            if tab and _REF.match(ref.strip()):
                verses[ref.strip()] = text.strip()
    return verses
