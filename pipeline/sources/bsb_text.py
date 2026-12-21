"""The Berean Standard Bible as plain text, one verse a line, from the publisher.

Public domain. `Genesis 1:1<TAB>text`, three heading lines first, UTF-8 with a byte order mark.
"""

from ..fetch import Source, get
from ._verses import read_verses

SOURCE = Source(
    name="BSB text",
    url="https://bereanbible.com/bsb.txt",
    filename="bsb.txt",
    size=4_331_393,
    sha256="2ac3af1de52d4e68261cba91d85c320b7eadc6560e830d99e591767b8ff5ca96",
)


def verses() -> dict[str, str]:
    return read_verses(get(SOURCE), "utf-8-sig")
