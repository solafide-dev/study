"""The build: writes the whole site to `dist/` (see docs/design.md)."""

from __future__ import annotations

import json
import shutil
import time
from pathlib import Path

from . import steps
from .fetch import ROOT
from .pages import Pages
from .robinson import BsbNames, make_long_form
from .greek import spell
from .sources import blb_text, bsb_tables, bsb_text, msb_tables, msb_text
from .tables import RawVerse, read_verses
from .util import book_slug, split_ref, write_json
from .words import WordIndex

NEW_TESTAMENT = {
    "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians",
    "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy",
    "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude",
    "Revelation",
}
MAX_CROSS_REFERENCES = 20


def build(out: Path, base: str = "", sample: bool = False, web: Path | None = None) -> None:
    started = time.time()
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    pages = Pages(web or ROOT / "web", out, base)
    if sample:
        _build_sample(out, pages)
    else:
        steps.run_optional_steps()
        _build_full(out, pages)
    pages.site_pages()
    assets = pages.copy_assets()
    _report_pages(pages, assets)
    print(f"Done in {time.time() - started:.0f} s: {out}")


def _report_pages(pages: Pages, assets: int) -> None:
    if pages.missing:
        print(
            "Templates not in web/ yet, so these pages were not written: "
            + ", ".join(pages.missing)
            + ". The data files were written."
        )
    print(f"Pages written: {pages.count}. Asset files copied: {assets}.")


# ---------------------------------------------------------------- the sample

def _build_sample(out: Path, pages: Pages) -> None:
    source = ROOT / "fixtures" / "data"
    shutil.copytree(source, out / "data")
    books = json.loads((source / "books.json").read_text(encoding="utf-8"))
    testament = {b["slug"]: b["t"] for b in books}
    for book in books:
        pages.book(book)
    for path in sorted((source / "ch").glob("*/*.json")):
        chapter = json.loads(path.read_text(encoding="utf-8"))
        pages.chapter(chapter, testament[chapter["slug"]])
    for path in sorted(source.glob("word/*.json")):
        if path.stem.count(".") == 0:
            summary = json.loads(path.read_text(encoding="utf-8"))
            first = json.loads((source / "word" / f"{path.stem}.1.json").read_text(encoding="utf-8"))
            pages.word(summary, first, first[0][2] if first else summary["k"])


# ---------------------------------------------------------------- the whole Bible

def _texts() -> dict[str, dict[str, str]]:
    return {"bsb": bsb_text.verses(), "blb": blb_text.verses(), "msb": msb_text.verses()}


def _build_full(out: Path, pages: Pages) -> None:
    data = out / "data"
    lexicon = steps.load(steps.LEXICON, "dictionary entries")
    xrefs = steps.load(steps.XREFS, "cross-references")
    texts = _texts()
    index = WordIndex()
    bsb_forms = BsbNames()
    books: list[dict] = []
    chapters_written = 0

    def finish_chapter(book: dict, number: int, verses: list[dict]) -> None:
        nonlocal chapters_written
        chapter = {"book": book["name"], "slug": book["slug"], "chapter": number, "verses": verses}
        write_json(data / "ch" / book["slug"] / f"{number}.json", chapter)
        pages.chapter(chapter, book["t"])
        chapters_written += 1

    current: dict | None = None
    number = 0
    verses: list[dict] = []
    for raw in read_verses(bsb_tables.path(), bsb_tables.COLUMNS):
        name, chapter_no, verse_no = split_ref(raw.ref)
        if current is None or name != current["name"]:
            if current is not None:
                finish_chapter(current, number, verses)
                current["verses"] = _verse_counts(current)
                pages.book(current)
            current = {
                "slug": book_slug(name), "name": name, "t": "NT" if name in NEW_TESTAMENT else "OT",
                "verses": [], "_counts": {},
            }
            books.append(current)
            number, verses = chapter_no, []
        elif chapter_no != number:
            finish_chapter(current, number, verses)
            number, verses = chapter_no, []
        current["_counts"][chapter_no] = max(current["_counts"].get(chapter_no, 0), verse_no)
        verses.append(_verse(raw, verse_no, texts, xrefs))
        index.add_verse(raw.ref, raw.words)
        bsb_forms.add(raw.words)
    finish_chapter(current, number, verses)
    current["verses"] = _verse_counts(current)
    pages.book(current)

    books_out = [{"slug": b["slug"], "name": b["name"], "t": b["t"], "verses": b["verses"]} for b in books]
    write_json(data / "books.json", books_out)
    _write_msb(data, make_long_form(bsb_forms.names()))
    _write_words(data, index, lexicon, pages)
    print(f"Chapters: {chapters_written}. Strong's numbers: {len(index.uses)}.")


def _write_msb(data: Path, long_form) -> None:
    """The MSB chapters from the MSB table, in the MSB's own verses (it puts the doxology at Romans 14:24-26)."""
    current: tuple[str, int] | None = None
    verses: list[dict] = []

    def flush() -> None:
        if current:
            name, number = current
            write_json(
                data / "msb" / book_slug(name) / f"{number}.json",
                {"book": name, "slug": book_slug(name), "chapter": number, "verses": verses},
            )

    for raw in read_verses(msb_tables.path(), msb_tables.COLUMNS, long_form=long_form, spell=spell):
        name, number, verse_no = split_ref(raw.ref)
        if current != (name, number):
            flush()
            current, verses = (name, number), []
        verses.append(_msb_verse(raw, verse_no))
    flush()


def _verse_counts(book: dict) -> list[int]:
    counts = book.pop("_counts")
    return [counts[c] for c in range(1, max(counts) + 1)]


def _verse(raw: RawVerse, number: int, texts: dict, xrefs: dict) -> dict:
    verse: dict = {"v": number}
    if raw.hdg:
        verse["hdg"] = raw.hdg
    if raw.xr:
        verse["xr"] = raw.xr
    # The MSB has no Romans 16:25-27: it puts that passage at Romans 14:24-26. Its text is left out there.
    missing = [t for t in ("bsb", "blb") if raw.ref not in texts[t]]
    if missing:
        raise SystemExit(f"{raw.ref} is in the BSB table but not in the text file of: {', '.join(missing)}.")
    verse["t"] = {name: texts[name][raw.ref] for name in ("bsb", "blb", "msb") if raw.ref in texts[name]}
    if raw.fn:
        verse["fn"] = raw.fn
    cross = xrefs.get(raw.ref)
    if cross:
        verse["x"] = cross[:MAX_CROSS_REFERENCES]
    verse["w"] = raw.words
    return verse


def _msb_verse(raw: RawVerse, number: int) -> dict:
    verse: dict = {"v": number}
    if raw.hdg:
        verse["hdg"] = raw.hdg
    if raw.fn:
        verse["fn"] = raw.fn
    verse["w"] = raw.words
    return verse


def _write_words(data: Path, index: WordIndex, lexicon: dict, pages: Pages) -> None:
    for key in index.keys():
        summary = index.word_file(key, lexicon.get(key))
        write_json(data / "word" / f"{key.lower()}.json", summary)
        first: list = []
        for page, uses in index.use_pages(key):
            write_json(data / "word" / f"{key.lower()}.{page}.json", uses)
            if page == 1:
                first = uses
        pages.word(summary, first, index.common_form(key))
    write_json(data / "search" / "keys.json", index.search_keys(lexicon))
    for letter, words in index.english_files().items():
        write_json(data / "search" / "en" / f"{letter}.json", words)
