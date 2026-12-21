import hashlib

import pytest

from pipeline import fetch
from pipeline.sources import blb_text, bsb_tables, bsb_text, msb_tables, msb_text


def make_source(tmp_path, content: bytes, **changes):
    origin = tmp_path / "origin.txt"
    origin.write_bytes(content)
    values = dict(
        name="test file", url=origin.as_uri(), filename="test.txt", size=len(content),
        sha256=hashlib.sha256(content).hexdigest(),
    )
    values.update(changes)
    return fetch.Source(**values)


@pytest.fixture(autouse=True)
def cache_in_tmp(tmp_path, monkeypatch):
    monkeypatch.setattr(fetch, "CACHE", tmp_path / "cache")


def test_downloads_once_and_keeps_the_file(tmp_path):
    source = make_source(tmp_path, b"hello")
    path = fetch.get(source, quiet=True)
    assert path.read_bytes() == b"hello"
    (tmp_path / "origin.txt").unlink()  # the second time nothing is downloaded
    assert fetch.get(source, quiet=True) == path


def test_a_changed_file_stops_with_a_plain_message(tmp_path):
    source = make_source(tmp_path, b"hello", size=99)
    with pytest.raises(fetch.SourceChanged) as stop:
        fetch.get(source, quiet=True)
    assert "test file file has changed" in str(stop.value)
    assert "is 5 bytes; it was 99 bytes" in str(stop.value)
    assert not (tmp_path / "cache" / "test.txt").exists()  # a file that fails the check is not kept


def test_a_changed_file_in_the_cache_stops_too(tmp_path):
    source = make_source(tmp_path, b"hello")
    fetch.get(source, quiet=True)
    (tmp_path / "cache" / "test.txt").write_bytes(b"jello")
    with pytest.raises(fetch.SourceChanged) as stop:
        fetch.get(source, quiet=True)
    assert "sha256" in str(stop.value)


def test_every_source_is_recorded_with_a_size_and_sha256():
    for module in (bsb_tables, msb_tables, bsb_text, blb_text, msb_text):
        source = module.SOURCE
        assert source.url.startswith("https://")
        assert source.size > 1_000_000
        assert len(source.sha256) == 64
