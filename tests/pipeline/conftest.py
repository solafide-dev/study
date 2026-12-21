"""Small made-up tables in the shape of the BSB and MSB tables. No downloads."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

HEADER = "\t".join(["h"] * 23)


def row(
    verse_no, language="Hebrew", word="", sorts=(0, 0), marked=None, translit="", short="", long="",
    heb="", grk="", ref="", hdg="", cross="", begq="", en="", pnc="", endq="", fn="", end="", number=None,
):
    """One table row. For an MSB-style row pass `number` (column 5 is then a word number)."""
    cells = [""] * 23
    cells[0], cells[1], cells[2] = str(sorts[0]), str(sorts[1]), "0"
    cells[3] = str(verse_no)
    cells[4] = language
    if number is not None:
        cells[5], cells[6] = str(number), word
    else:
        cells[5] = word
        cells[6] = marked if marked is not None else word
    cells[7], cells[8], cells[9] = translit, short, long
    cells[10], cells[11], cells[12] = heb, grk, ref
    cells[13], cells[14] = hdg, cross
    cells[17], cells[18], cells[19], cells[20], cells[21], cells[22] = begq, en, pnc, endq, fn, end
    return "\t".join(cells)


def write_table(path: Path, rows: list[str]) -> Path:
    path.write_text(HEADER + "\n" + "\n".join(rows) + "\n", encoding="utf-8")
    return path


# A tiny BSB-style table: Genesis 1:1-2 (Hebrew), Genesis 2:1, then John 1:1 (Greek).
BSB_ROWS = [
    row(1, word="בְּרֵאשִׁית", sorts=(1, 0), translit="bə·rê·šîṯ", short="Prep-b | N-fs",
        long="Preposition-b | Noun - feminine singular", heb="7225", ref="Genesis 1:1",
        hdg="<p class=|hdg|>The Creation", cross="<br /><span class=|cross|>(<a href =|../john/1.htm|>John 1:1–5</a>; <a href =|../hebrews/11.htm|>Hebrews 11:1–3</a>)</span>",
        en=" In the beginning "),
    row(1, word="אֱלֹהִים", sorts=(3, 0), translit="’ĕ·lō·hîm", short="N-mp", long="Noun - masculine plural", heb="430", en=" God "),
    row(1, word="אֵת", sorts=(4, 0), translit="’êṯ", short="DirObjM", long="Direct object marker", heb="853", en=" - "),
    row(1, word="בָּרָא", sorts=(2, 0), translit="bā·rā", short="V-Qal-Perf-3ms", long="Verb", heb="1254", en=" created "),
    row(1, word="הָאָרֶץ׃", sorts=(5, 0), translit="hā·’ā·reṣ", short="Art | N-fs", long="Article | Noun", heb="776", en=" the earth ", pnc="."),
    row(1),  # padding
    row(2, word="וְהָאָרֶץ", sorts=(9, 0), translit="wə·hā·’ā·reṣ", short="Conj-w", long="Conjunctive waw", heb="776",
        ref="Genesis 1:2", en=" Now the earth ", fn="Or <i>was</i> formless"),
    row(2, word="הָיְתָה", sorts=(10, 0), translit="hā·yə·ṯāh", short="V", long="Verb", heb="1961", en=" was ", pnc=","),
    row(2, word="וְחֹשֶׁךְ", sorts=(11, 0), translit="wə·ḥō·šeḵ", short="N", long="Noun", heb="2822", en=" and darkness "),
    row(3, language="Aramaic", word="יְגַר", sorts=(20, 0), translit="yə·ḡar", short="N", long="Noun", heb="3026", ref="Genesis 2:1",
        begq="“", en=" Heap ", pnc=".", endq="”"),
    row(3, language="Aramaic", word="x", sorts=(21, 0), translit="x", short="N", long="Noun", en=" [the] {has} vvv "),
    row(9, language="z"),
    row(4, language="Greek", word="Ἐν", sorts=(0, 1), translit="En", short="Prep", long="Preposition", grk="1722", ref="John 1:1",
        hdg="<p class=|hdg|>The Beginning", en=" In "),
    row(4, language="Greek", word="Λόγος", marked="‹Λόγος›", sorts=(0, 3), translit="Logos", short="N-NMS",
        long="Noun - Nominative Masculine Singular", grk="3056", en=" the Word ", pnc=","),
    row(4, language="Greek", word="ἀρχῇ", sorts=(0, 2), translit="archē", short="N-DFS", long="Noun", grk="746", en=" beginning "),
]

BSB_TEXT = {
    "Genesis 1:1": "In the beginning God created the earth.",
    "Genesis 1:2": "Now the earth was, and darkness.",
    "Genesis 2:1": "“Heap.”",
    "John 1:1": "In the beginning the Word,",
}

MSB_ROWS = [
    row(10, language="Greek", word="Ἐν", sorts=(0, 1), number=1, translit="en", short="PREP", grk="1722",
        ref="John 1:1", hdg="<p class=|hdg|>The Beginning", en=" In "),
    row(10, language="Greek", word="Λόγος", sorts=(0, 3), number=2, translit="logov", short="N-NSM", grk="3056", en=" the Word "),
    row(10, language="Greek", word="ἀρχῇ", sorts=(0, 2), number=3, translit="arch", short="N-DSF", grk="746", en=" beginning "),
    row(10, language="Greek"),
    row(11, language="Greek", word="Οὐαὶ", sorts=(0, 5), number=14003, translit="(23:13)", short="INJ", grk="ouai",
        ref="Matthew 23:14", en=" Woe "),
    row(12, language="31051"),
]


@pytest.fixture
def bsb_table(tmp_path):
    return write_table(tmp_path / "bsb.tsv", BSB_ROWS)


@pytest.fixture
def msb_table(tmp_path):
    return write_table(tmp_path / "msb.tsv", MSB_ROWS)
