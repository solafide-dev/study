"""The Majority Standard Bible as plain text, one verse a line, from the publisher.

Public domain. This file is Windows-1252, not UTF-8.
"""

from ..fetch import Source, get
from ._verses import read_verses

SOURCE = Source(
    name="MSB text",
    url="https://majoritybible.com/msb.txt",
    filename="msb.txt",
    size=4_299_924,
    sha256="99ca452c23fb901a0f5a814b16d9a52fd61015e2e80987d9bf26dfb2ea850d24",
)


def verses() -> dict[str, str]:
    return read_verses(get(SOURCE), "cp1252")
