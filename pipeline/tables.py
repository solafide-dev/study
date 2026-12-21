"""Read a BSB or MSB translation table and give back one verse at a time.

Both tables have one row per original word, in the English translation's order, and about as many
padding rows with no word. A verse is a run of rows that share a running verse number; the first row has the
verse's address (`Genesis 1:1`), and the heading, cross-references, footnotes and so on are in cells of
the verse's rows. The table is read in one pass and never held whole in memory.
"""

from __future__ import annotations

import csv
import html
import re
from dataclasses import dataclass, field
from itertools import groupby
from pathlib import Path
from typing import Callable, Iterator

# The cells are HTML in places. `|` stands for a double quote in them.
_TAG = re.compile(r"<[^>]*>")
_BLOCK = re.compile(r"<(?:p|br|div)\b[^>]*>|</p>")
_QUOTES = "”’"
_VERSE_NUMBER_MARK = re.compile(r"<span class=\|reftext\|>.*?</span>")
_REF_LINK = re.compile(r"<a [^>]*>(.*?)</a>")
_SUPPLIED = re.compile(r"[\[\]{}]")


def clean(cell: str, parts: str = "") -> str:
    """A cell as plain text: no HTML, a real double quote for `|`, no spaces at the ends.

    A heading can have two parts, each in its own paragraph tag: `parts` is what goes between them.
    """
    cell = _VERSE_NUMBER_MARK.sub("", cell)
    if parts:
        cell = _BLOCK.sub(parts, cell)
    cell = _TAG.sub("", cell).replace("|", '"')
    cell = html.unescape(cell).strip()
    return cell.strip(" /") if parts else cell


@dataclass
class RawVerse:
    ref: str
    words: list[dict] = field(default_factory=list)
    hdg: str = ""
    xr: list[str] = field(default_factory=list)
    fn: list[str] = field(default_factory=list)


def _number(cell: str) -> int | None:
    return int(cell) if cell.isdigit() else None


def read_verses(
    path: Path,
    columns: dict,
    *,
    long_form: Callable[[str, str], str] | None = None,
    spell: Callable[[str], str] | None = None,
) -> Iterator[RawVerse]:
    """Yield each verse of the table, with its words in the table's (English) order.

    `long_form` makes the long form of a short parsing code when the table has none. `spell` says how a
    word sounds when the table's own transliteration is not in the BSB's style. Both are for the MSB.
    """
    c = columns
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE)
        next(rows)
        # Padding rows with another language (`z`, `31051`) are not words and not part of a verse.
        usable = (r for r in rows if r[c["language"]] in ("Hebrew", "Aramaic", "Greek"))
        for _, group in groupby(usable, key=lambda r: r[c["verse_no"]]):
            yield _verse(list(group), c, long_form, spell)


def _verse(rows: list[list[str]], c: dict, long_form, spell) -> RawVerse:
    verse = RawVerse(ref="")
    sorts = []
    for row in rows:
        if row[c["verse_id"]]:
            verse.ref = row[c["verse_id"]].strip()
        heading = clean(row[c["hdg"]], " / ")
        if heading and not verse.hdg:
            verse.hdg = heading
        if row[c["crossref"]] and not verse.xr:
            verse.xr = [
                clean(m).replace("–", "-").replace("—", "-") for m in _REF_LINK.findall(row[c["crossref"]])
            ]
        note = clean(row[c["footnotes"]])
        if note:
            verse.fn.append(note)
        word = row[c["word"]].strip()
        if not word:
            continue
        language = row[c["language"]]
        sort = _number(row[c["heb_sort"] if language != "Greek" else c["grk_sort"]]) or 0
        sorts.append(sort)
        verse.words.append(_word(row, c, word, language, long_form, spell))
    # `o` is the word's place in the original order: the rank of its sort number within the verse.
    ranks = {s: i for i, s in enumerate(sorted(set(sorts)), 1)}
    taken: dict[int, int] = {}
    for word, sort in zip(verse.words, sorts):
        # Two words never share a sort number in the tables; if they did, keep them apart.
        n = taken[sort] = taken.get(sort, 0) + 1
        word["o"] = ranks[sort] + (n - 1)
    return verse


def _word(row, c, word, language, long_form, spell) -> dict:
    strong_heb, strong_grk = row[c["str_heb"]].strip(), row[c["str_grk"]].strip()
    translit = row[c["translit"]].strip()
    key = ""
    if strong_heb.isdigit():
        key = "H" + strong_heb
    elif strong_grk.isdigit():
        key = "G" + strong_grk
    elif strong_grk and not translit.isascii():
        # One MSB row has its cells shifted: the sound is in the Strong's column and a note is in the
        # sound's column. The number is not given, so the word has no key.
        translit = ""
    short = row[c["parse_short"]].strip()
    long_ = row[c["parse_long"]].strip() if c["parse_long"] is not None else ""
    if not long_ and short and long_form:
        long_ = long_form(short, key)
    if spell:
        translit = spell(word)
    out = {"o": 0, "w": word}
    marked = row[c["word_marked"]].strip() if c["word_marked"] is not None else ""
    if marked and marked != word:
        out["wv"] = marked
    out["tr"] = translit
    out["ps"] = short
    out["pl"] = long_
    if key:
        out["k"] = key
    wording = clean(row[c["en"]])
    # What closes after the word is in the `endQ` column and then the `End text` column. A bracketed `[’’]`
    # there is a quote the published text leaves out. In two places `End text` holds more of the English
    # wording instead; that goes with the wording.
    ending = clean(row[c["end_text"]]).replace("[’’]", "")
    if any(ch.isalpha() for ch in ending):
        wording = f"{wording} {ending}".strip()
        ending = ""
    out["en"] = wording
    out["p"] = clean(row[c["pnc"]])
    bq = _SUPPLIED.sub("", clean(row[c["begq"]]))
    if bq:
        out["bq"] = bq
    eq = (clean(row[c["endq"]]) + ending).strip()
    if eq:
        out["eq"] = eq
    if language == "Aramaic":
        out["l"] = "A"
    return out


def text_from_words(words: list[dict]) -> str:
    """The verse's plain text put together from its words, as a check on the publisher's own text.

    Leaves out `-`, `. . .` and `vvv`, takes the brackets and braces off supplied words and puts the
    quote marks and punctuation where they belong. Used by `python -m pipeline check`, not by the build.
    """
    pieces = []
    for w in words:
        en = re.sub(r"(?<![\w-])(?:-|\. \. \.|vvv)(?![\w-])", "", w["en"])
        pieces.append(" ".join([w.get("bq", ""), en, w["p"], w.get("eq", "")]))
    text = _SUPPLIED.sub("", " ".join(pieces))
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r" (?=[,.;:?!”’)—])", "", text)
    text = re.sub(r"(?<=[“‘(—]) ", "", text)
    return text.replace("— ", "—").strip()
