"""`python -m pipeline check`: how well does the verse text put together from the words match the text the
publisher gives for the same verse?"""

from __future__ import annotations

from .sources import bsb_tables, bsb_text
from .tables import read_verses, text_from_words


def run() -> None:
    publisher = bsb_text.verses()
    same = total = 0
    different = []
    for verse in read_verses(bsb_tables.path(), bsb_tables.COLUMNS):
        total += 1
        built = text_from_words(verse.words)
        if built == publisher.get(verse.ref):
            same += 1
        else:
            different.append((verse.ref, built, publisher.get(verse.ref)))
    print(f"{same} of {total} verses are exactly the publisher's text.")
    for ref, built, theirs in different:
        print(f"\n{ref}\n  words:     {built}\n  publisher: {theirs}")
