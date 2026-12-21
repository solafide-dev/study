"""The Berean Literal Bible (a draft, all 66 books) as plain text, one verse a line.

Public domain. UTF-8 with a byte order mark. The publisher says this is an early draft that will be
updated; when it is, the build stops (see `pipeline/fetch.py`) so the new file is read before it is used.
"""

from ..fetch import Source, get
from ._verses import read_verses

SOURCE = Source(
    name="BLB text",
    url="https://literalbible.com/blb.txt",
    filename="blb.txt",
    size=4_657_226,
    sha256="b67993a8231a3043b0770cb265829270cade559f495a8fbb12825693762b95bf",
)


def verses() -> dict[str, str]:
    return read_verses(get(SOURCE), "utf-8-sig")
