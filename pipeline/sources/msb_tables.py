"""The Majority Standard Bible New Testament tables: one row per Greek word.

Public domain. https://berean.bible/terms.htm

How this file differs from the BSB table (found by reading it; also in docs/design.md):

- Column 5 (`MT Greek`) is a running number for the word and column 6 (also `MT Greek`) is the word itself,
  where the BSB table has the word in column 5 and the word with text-critical marks in column 6.
  There are no text-critical marks.
- The two `Parsing` columns are the same short code, in the Robinson style (`N-NSM`, `T-NSM` for the
  article, `V-PAI-3S`). There is no long form. The BSB writes its codes differently (`N-NMS`,
  `Art-NMS`: case, gender, number, where Robinson has case, number, gender).
- `Translit` is not the BSB's spelling. It is plain lower-case letters with no accents or breathings, a
  letter for each Greek letter (`η` is `h`, `ω` is `w`, `χ` is `c`, `θ` is `q`, final `ς` is `v`:
  `Ἰησοῦ` is `ihsou`, `γενέσεως` is `genesewv`).
- One row (Matthew 23:14) is shifted: its `Translit` holds the note `(23:13)` and its `Str Grk` holds the
  transliteration `ouai`.
- The last row has the language `31051` where it should say `Greek`; it is padding, like the many rows with
  no word.
"""

from ..fetch import Source, get

SOURCE = Source(
    name="MSB New Testament tables",
    url="https://majoritybible.com/msb_nt_tables.tsv",
    filename="msb_nt_tables.tsv",
    size=16_764_855,
    sha256="3a59f5633d28a0cc8c6c5ceca85531432837e7e8a377225e3280c7d42e48204a",
)

COLUMNS = dict(
    heb_sort=0, grk_sort=1, verse_no=3, language=4, word=6, word_marked=None, translit=7,
    parse_short=8, parse_long=None, str_heb=10, str_grk=11, verse_id=12, hdg=13, crossref=14,
    begq=17, en=18, pnc=19, endq=20, footnotes=21, end_text=22,
)


def path():
    return get(SOURCE)
