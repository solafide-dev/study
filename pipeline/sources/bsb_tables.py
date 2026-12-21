"""The Berean Standard Bible translation tables: one row per original word, in BSB order.

Public domain. https://berean.bible/terms.htm
"""

from ..fetch import Source, get

SOURCE = Source(
    name="BSB tables",
    url="https://bereanbible.com/bsb_tables.tsv",
    filename="bsb_tables.tsv",
    size=85_525_369,
    sha256="aa2a9a0f004d015738cd1839c7c56c3be2549e0d4f4537090c2017268c223c60",
)

# Column numbers in the table. The header row repeats some names, so they are counted, not looked up.
COLUMNS = dict(
    heb_sort=0, grk_sort=1, verse_no=3, language=4, word=5, word_marked=6, translit=7,
    parse_short=8, parse_long=9, str_heb=10, str_grk=11, verse_id=12, hdg=13, crossref=14,
    begq=17, en=18, pnc=19, endq=20, footnotes=21, end_text=22,
)

# The first word of a Greek or Hebrew verse is a number with a verse-identifying row; see tables.py.
LANGUAGES = {"Hebrew": "H", "Aramaic": "H", "Greek": "G"}


def path():
    return get(SOURCE)
