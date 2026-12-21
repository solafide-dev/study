"""Small helpers: writing JSON and HTML files, book names and addresses."""

from __future__ import annotations

import json
from pathlib import Path


def write_json(path: Path, value) -> int:
    """Write compact UTF-8 JSON, making folders as needed. Returns the number of bytes written."""
    data = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    write_bytes(path, data)
    return len(data)


def write_text(path: Path, text: str) -> int:
    data = text.encode("utf-8")
    write_bytes(path, data)
    return len(data)


def write_bytes(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def book_slug(name: str) -> str:
    """`1 John` becomes `1-john`, `Song of Solomon` becomes `song-of-solomon`."""
    return name.lower().replace(" ", "-")


def split_ref(ref: str) -> tuple[str, int, int]:
    """`1 John 4:8` becomes `("1 John", 4, 8)`."""
    book, _, rest = ref.rpartition(" ")
    chapter, _, verse = rest.partition(":")
    return book, int(chapter), int(verse)
