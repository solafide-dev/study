"""Cross-references for each verse, from the OpenBible.info cross-reference set (CC BY).

The set is a list of pairs, each with a vote count: "Gen.1.1  John.1.1-John.1.3  390". This module keeps the
pairs with more yes votes than no votes, puts the best-voted first, keeps at most 20 for each verse, writes
each reference the way `docs/design.md` does (`1 John 4:8`, `John 1:1-5`), and drops any whose book,
chapter or verse is not in `books.json`.

Output: `.cache/build/xrefs.json`, `{"John 1:1": ["Genesis 1:1", "Proverbs 8:22"]}`.

Run by itself with `uv run python -m pipeline.sources.xrefs`.
"""

from __future__ import annotations

import hashlib
import io
import json
import sys
import urllib.request
import zipfile
from pathlib import Path

SOURCE = {
    "name": "openbible-cross-references.zip",
    "url": "https://a.openbible.info/data/cross-references.zip",
    "size": 1983954,
    "sha256": "ab02b3c0e5d53cdeafcf7328026dddfd75ca3be661f6e61d8e3bb26f940decd8",
}
MEMBER = "cross_references.txt"
MAX_PER_VERSE = 20

# The set's short book names, in the order of the Bible. They line up with the 66 names in books.json.
CODES = (
    "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song "
    "Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal "
    "Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas "
    "1Pet 2Pet 1John 2John 3John Jude Rev"
).split()

DEFAULT_BOOKS = Path(__file__).resolve().parents[2] / "fixtures" / "data" / "books.json"


# --- downloading ------------------------------------------------------------------------------------------


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def fetch(cache_dir: str | Path = ".cache") -> Path:
    """Download the zip into `<cache_dir>/xrefs/` the first time, and check it every time."""
    folder = Path(cache_dir) / "xrefs"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / SOURCE["name"]
    if not path.exists():
        print(f"Downloading {SOURCE['name']} ...", file=sys.stderr)
        request = urllib.request.Request(SOURCE["url"], headers={"User-Agent": "study-build"})
        part = path.with_suffix(".part")
        with urllib.request.urlopen(request, timeout=120) as response, open(part, "wb") as out:
            while block := response.read(1 << 20):
                out.write(block)
        part.replace(path)
    if path.stat().st_size != SOURCE["size"] or _sha256(path) != SOURCE["sha256"]:
        raise SystemExit(
            f"The cross-reference file {SOURCE['name']} has changed from the one this build was written for.\n"
            f"  Address: {SOURCE['url']}\n"
            f"  Expected: {SOURCE['size']} bytes, sha256 {SOURCE['sha256']}\n"
            f"  Found:    {path.stat().st_size} bytes, sha256 {_sha256(path)}\n"
            "OpenBible.info updates this set from time to time. Read its license again at "
            "https://www.openbible.info/labs/cross-references/, then update the size and sha256 in "
            f"{Path(__file__).name}. The file is kept at {path} for you to look at."
        )
    return path


# --- reading ----------------------------------------------------------------------------------------------


class Bible:
    """The books, chapters and verses that exist, from books.json."""

    def __init__(self, books: list[dict]):
        if len(books) != len(CODES):
            raise ValueError(f"books.json should have {len(CODES)} books, it has {len(books)}")
        self.names = [b["name"] for b in books]
        self.verses = [b["verses"] for b in books]
        self.index = {code: i for i, code in enumerate(CODES)}

    def parse(self, text: str) -> tuple[int, int, int] | None:
        """`John.1.3` -> (book index, chapter, verse), or None when it is not a verse that exists."""
        try:
            code, chapter, verse = text.strip().split(".")
            book, chapter, verse = self.index[code], int(chapter), int(verse)
        except (ValueError, KeyError):
            return None
        chapters = self.verses[book]
        if not 1 <= chapter <= len(chapters) or not 1 <= verse <= chapters[chapter - 1]:
            return None
        return book, chapter, verse

    def reference(self, start: tuple[int, int, int], end: tuple[int, int, int] | None = None) -> str:
        book, chapter, verse = start
        text = f"{self.names[book]} {chapter}:{verse}"
        if end is None or end == start:
            return text
        _, end_chapter, end_verse = end
        return text + (f"-{end_verse}" if end_chapter == chapter else f"-{end_chapter}:{end_verse}")

    def target(self, text: str) -> tuple[tuple[int, int, int], str] | None:
        """A pair's second column: a verse or a range. Returns (where it starts, how to write it) or None."""
        first, _, last = text.partition("-")
        start = self.parse(first)
        if start is None:
            return None
        if not last:
            return start, self.reference(start)
        end = self.parse(last)
        if end is None or end[0] != start[0] or end < start:
            return None
        return start, self.reference(start, end)


def collect(lines, bible: Bible) -> tuple[dict[str, list[str]], dict[str, int]]:
    """Turn the set's lines into `{verse: [references, best first]}`, and counts of what was kept or dropped."""
    found: dict[str, dict[str, tuple[int, tuple[int, int, int]]]] = {}
    counts = {"pairs": 0, "kept": 0, "no_votes": 0, "not_in_books": 0}
    for line in lines:
        cols = line.rstrip("\r\n").split("\t")
        if len(cols) < 3 or cols[0] == "From Verse":
            continue
        counts["pairs"] += 1
        try:
            votes = int(cols[2])
        except ValueError:
            continue
        if votes <= 0:
            counts["no_votes"] += 1
            continue
        source = bible.parse(cols[0])
        target = bible.target(cols[1])
        if source is None or target is None:
            counts["not_in_books"] += 1
            continue
        start, text = target
        key = bible.reference(source)
        if text == key:
            continue
        counts["kept"] += 1
        known = found.setdefault(key, {})
        if text not in known or known[text][0] < votes:
            known[text] = (votes, start)
    xrefs = {}
    for key, targets in found.items():
        # Most votes first; the Bible's own order settles a tie.
        best = sorted(targets.items(), key=lambda item: (-item[1][0], item[1][1]))
        xrefs[key] = [text for text, _ in best[:MAX_PER_VERSE]]
    return xrefs, counts


def build(cache_dir: str | Path = ".cache", books_path: str | Path | None = None) -> Path:
    """Download (once), check, and write `<cache_dir>/build/xrefs.json`. Returns that path.

    `books_path` is the `books.json` that says which verses exist; it defaults to the sample in `fixtures/data/`.
    """
    archive = fetch(cache_dir)
    with open(books_path or DEFAULT_BOOKS, encoding="utf-8") as f:
        bible = Bible(json.load(f))
    with zipfile.ZipFile(archive) as z, z.open(MEMBER) as raw:
        xrefs, counts = collect(io.TextIOWrapper(raw, encoding="utf-8"), bible)
    print(
        f"{counts['pairs']} pairs read: {counts['kept']} kept, {counts['no_votes']} left out for not having more "
        f"yes votes than no votes, {counts['not_in_books']} left out because the verse is not in books.json. "
        f"{len(xrefs)} verses have cross-references.",
        file=sys.stderr,
    )
    target = Path(cache_dir) / "build" / "xrefs.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    with open(target, "w", encoding="utf-8") as f:
        json.dump(xrefs, f, ensure_ascii=False, separators=(",", ":"))
    return target


if __name__ == "__main__":
    print(build())
