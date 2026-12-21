"""Download a source file once, and check it is the file we expect.

Every outside file is described by a `Source`: where it is, how big it should be and its sha256. The file is
kept in `.cache/`. When it is already there it is checked, not downloaded again. When the check fails the
build stops with a message that says what changed, because the readers in `pipeline/sources/` were written
for the file as it was.
"""

from __future__ import annotations

import hashlib
import urllib.request
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache"


class SourceChanged(Exception):
    """A source file is not the file the code was written for."""


@dataclass(frozen=True)
class Source:
    name: str
    url: str
    filename: str
    size: int
    sha256: str

    @property
    def path(self) -> Path:
        return CACHE / self.filename


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def check(source: Source, path: Path | None = None) -> None:
    """Stop with a plain message when the file is not the one recorded."""
    path = path or source.path
    size = path.stat().st_size
    if size != source.size:
        raise SourceChanged(_changed(source, f"is {size:,} bytes; it was {source.size:,} bytes"))
    found = sha256_of(path)
    if found != source.sha256:
        raise SourceChanged(_changed(source, f"has sha256 {found}; it was {source.sha256}"))


def _changed(source: Source, what: str) -> str:
    return (
        f"The {source.name} file has changed: {source.url} {what}.\n"
        f"The reader for it was written for the old file. Read the new one, then update the size and "
        f"sha256 in pipeline/sources/ and anything in the reader that no longer fits."
    )


def get(source: Source, *, quiet: bool = False) -> Path:
    """Return the path of the source file, downloading it first when it is not in `.cache/`."""
    path = source.path
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        if not quiet:
            print(f"Downloading {source.name} ({source.size / 1e6:.1f} MB) from {source.url}")
        part = path.with_name(path.name + ".part")
        request = urllib.request.Request(source.url, headers={"User-Agent": "study-build"})
        with urllib.request.urlopen(request, timeout=120) as response, open(part, "wb") as out:
            while block := response.read(1 << 20):
                out.write(block)
        try:
            check(source, part)
        except SourceChanged:
            part.unlink(missing_ok=True)
            raise
        part.replace(path)
    else:
        check(source)
    return path
