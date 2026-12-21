"""The whole build on the small made-up tables, with its pages stamped from small templates."""

import json

import pytest

from pipeline import build as build_module
from pipeline import steps
from pipeline.sources import blb_text, bsb_tables, bsb_text, msb_tables, msb_text

from conftest import BSB_TEXT
from test_pages import web

BLB_TEXT = {ref: text + " (BLB)" for ref, text in BSB_TEXT.items()}
MSB_TEXT = {ref: text + " (MSB)" for ref, text in BSB_TEXT.items()}


@pytest.fixture
def built(tmp_path, bsb_table, msb_table, monkeypatch):
    monkeypatch.setattr(bsb_tables, "path", lambda: bsb_table)
    monkeypatch.setattr(msb_tables, "path", lambda: msb_table)
    monkeypatch.setattr(bsb_text, "verses", lambda: BSB_TEXT)
    monkeypatch.setattr(blb_text, "verses", lambda: BLB_TEXT)
    monkeypatch.setattr(msb_text, "verses", lambda: MSB_TEXT)
    monkeypatch.setattr(steps, "run_optional_steps", lambda: None)
    monkeypatch.setattr(steps, "LEXICON", tmp_path / "none" / "lexicon.json")
    monkeypatch.setattr(steps, "XREFS", tmp_path / "none" / "xrefs.json")
    out = tmp_path / "dist"
    build_module.build(out, "/study", web=web(tmp_path))
    return out


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def test_books_and_chapters(built):
    books = load(built / "data" / "books.json")
    assert books == [
        {"slug": "genesis", "name": "Genesis", "t": "OT", "verses": [2, 1]},
        {"slug": "john", "name": "John", "t": "NT", "verses": [1]},
    ]
    chapter = load(built / "data" / "ch" / "genesis" / "1.json")
    assert chapter["book"] == "Genesis" and chapter["slug"] == "genesis" and chapter["chapter"] == 1
    first = chapter["verses"][0]
    assert first["hdg"] == "The Creation" and first["xr"] == ["John 1:1-5", "Hebrews 11:1-3"]
    assert first["t"] == {
        "bsb": BSB_TEXT["Genesis 1:1"], "blb": BLB_TEXT["Genesis 1:1"], "msb": MSB_TEXT["Genesis 1:1"],
    }
    assert "x" not in first  # no cross-reference file, so none are written
    assert chapter["verses"][1]["fn"] == ["Or was formless"]


def test_msb_chapters_are_the_msb_tables_own(built):
    chapter = load(built / "data" / "msb" / "john" / "1.json")
    assert [v["v"] for v in chapter["verses"]] == [1]
    assert "t" not in chapter["verses"][0] and "x" not in chapter["verses"][0]
    assert chapter["verses"][0]["hdg"] == "The Beginning"
    assert not (built / "data" / "msb" / "genesis").exists()  # New Testament only
    assert (built / "data" / "msb" / "matthew" / "23.json").exists()


def test_word_files_and_search_files(built):
    word = load(built / "data" / "word" / "g3056.json")
    assert word == {"k": "G3056", "n": 1, "verses": 1, "r": [["the word", 1]], "pages": 1}
    assert load(built / "data" / "word" / "g3056.1.json") == [["John 1:1", 2, "Λόγος", "N-NMS", "the Word"]]
    keys = load(built / "data" / "search" / "keys.json")
    assert ["G3056", "Λόγος", "Logos", "the word", 1] in keys
    assert [k[0] for k in keys][:3] == ["G746", "G1722", "G3056"]
    assert load(built / "data" / "search" / "en" / "w.json")["word"] == [["G3056", 1]]


def test_pages_are_stamped_for_everything_with_the_base_path(built):
    for address in ["index.html", "search/index.html", "about/index.html", "404.html", "genesis/index.html",
                    "genesis/1/index.html", "genesis/2/index.html", "john/1/index.html",
                    "word/g3056/index.html", "word/h7225/index.html", "assets/app.js"]:
        assert (built / address).exists(), address
    page = (built / "john" / "1" / "index.html").read_text(encoding="utf-8")
    assert 'data-base="/study"' in page and "In the beginning the Word," in page


def test_dictionary_and_cross_references_are_used_when_their_files_are_there(tmp_path, bsb_table, msb_table, monkeypatch):
    lexicon = tmp_path / "lexicon.json"
    lexicon.write_text(json.dumps({"G3056": {"lemma": "λόγος", "tr": "logos", "gloss": "word", "def": "d", "src": "strongs"}}), encoding="utf-8")
    xrefs = tmp_path / "xrefs.json"
    xrefs.write_text(json.dumps({"John 1:1": [f"Genesis 1:{n}" for n in range(1, 30)]}), encoding="utf-8")
    monkeypatch.setattr(bsb_tables, "path", lambda: bsb_table)
    monkeypatch.setattr(msb_tables, "path", lambda: msb_table)
    monkeypatch.setattr(bsb_text, "verses", lambda: BSB_TEXT)
    monkeypatch.setattr(blb_text, "verses", lambda: BLB_TEXT)
    monkeypatch.setattr(msb_text, "verses", lambda: MSB_TEXT)
    monkeypatch.setattr(steps, "run_optional_steps", lambda: None)
    monkeypatch.setattr(steps, "LEXICON", lexicon)
    monkeypatch.setattr(steps, "XREFS", xrefs)
    out = tmp_path / "dist"
    build_module.build(out, web=web(tmp_path))
    word = load(out / "data" / "word" / "g3056.json")
    assert word["lemma"] == "λόγος" and word["src"] == "strongs" and word["gloss"] == "word"
    verse = load(out / "data" / "ch" / "john" / "1.json")["verses"][0]
    assert len(verse["x"]) == 20 and verse["x"][0] == "Genesis 1:1"
    assert ["G3056", "λόγος", "logos", "word", 1] in load(out / "data" / "search" / "keys.json")


def test_the_build_with_no_templates_writes_the_data_and_says_what_is_missing(tmp_path, bsb_table, msb_table, monkeypatch, capsys):
    monkeypatch.setattr(bsb_tables, "path", lambda: bsb_table)
    monkeypatch.setattr(msb_tables, "path", lambda: msb_table)
    monkeypatch.setattr(bsb_text, "verses", lambda: BSB_TEXT)
    monkeypatch.setattr(blb_text, "verses", lambda: BLB_TEXT)
    monkeypatch.setattr(msb_text, "verses", lambda: MSB_TEXT)
    monkeypatch.setattr(steps, "run_optional_steps", lambda: None)
    empty = tmp_path / "web"
    empty.mkdir()
    build_module.build(tmp_path / "dist", web=empty)
    said = capsys.readouterr().out
    assert "Templates not in web/ yet" in said and "chapter.html" in said and "The data files were written" in said
    assert (tmp_path / "dist" / "data" / "ch" / "john" / "1.json").exists()


def test_sample_build_copies_the_fixtures_and_stamps_their_pages(tmp_path):
    out = tmp_path / "dist"
    build_module.build(out, "", sample=True, web=web(tmp_path))
    assert (out / "data" / "ch" / "john" / "1.json").exists()
    assert (out / "john" / "1" / "index.html").exists()
    assert (out / "genesis" / "1" / "index.html").exists()
    assert not (out / "john" / "2" / "index.html").exists()  # only the chapters in the sample
    assert (out / "word" / "g3056" / "index.html").exists()
    assert (out / "psalm" / "index.html").exists()  # all 66 books


def test_optional_steps_are_skipped_when_their_modules_are_not_there(capsys, monkeypatch, tmp_path):
    monkeypatch.setattr(steps.importlib.util, "find_spec", lambda name: None)
    steps.run_optional_steps()
    said = capsys.readouterr().out
    assert "skipping the lexicon step" in said and "skipping the xrefs step" in said


def test_optional_steps_run_each_module_that_is_there(monkeypatch, tmp_path, capsys):
    import types

    called = []
    for name in ("lexicon", "xrefs"):
        module = types.SimpleNamespace(build=lambda name=name: called.append(name) or tmp_path / f"{name}.json")
        monkeypatch.setitem(__import__("sys").modules, f"pipeline.sources.{name}", module)
    monkeypatch.setattr(steps.importlib.util, "find_spec", lambda name: object())
    steps.run_optional_steps()
    assert called == ["lexicon", "xrefs"]
