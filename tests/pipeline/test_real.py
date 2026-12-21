"""The real build compared with the sample in `fixtures/data/`.

Skipped when the real BSB table is not in `.cache/`. The build takes about half a minute. What the sample
leaves out (see `fixtures/README.md`) is left out of the comparison: it has no dictionary, no
cross-references and no MSB files, and its search files cover only the words of its two chapters.
"""

import json
from pathlib import Path

import pytest

from pipeline import build as build_module
from pipeline import steps
from pipeline.fetch import CACHE, ROOT
from pipeline.sources import bsb_tables

FIXTURES = ROOT / "fixtures" / "data"

pytestmark = pytest.mark.skipif(
    not (CACHE / bsb_tables.SOURCE.filename).exists(), reason="the real BSB table is not in .cache/"
)


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def real(tmp_path_factory):
    out = tmp_path_factory.mktemp("real") / "dist"
    empty_web = tmp_path_factory.mktemp("web")
    # Without the dictionary and the cross-references, as the sample is.
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(steps, "run_optional_steps", lambda: None)
        patch.setattr(steps, "LEXICON", out.parent / "no-lexicon.json")
        patch.setattr(steps, "XREFS", out.parent / "no-xrefs.json")
        build_module.build(out, web=empty_web)
    return out / "data"


@pytest.mark.parametrize(
    "name",
    ["books.json", "ch/john/1.json", "ch/genesis/1.json", "word/g3056.json", "word/g3056.1.json",
     "word/h7225.json", "word/h7225.1.json"],
)
def test_file_equals_the_sample(real, name):
    assert load(real / name) == load(FIXTURES / name)


def test_every_chapter_and_the_new_testament_msb_chapters_are_there(real):
    books = load(real / "books.json")
    assert len(books) == 66
    assert sum(len(b["verses"]) for b in books) == 1189
    assert sum(sum(b["verses"]) for b in books) == 31102
    for book in books:
        for chapter in range(1, len(book["verses"]) + 1):
            assert (real / "ch" / book["slug"] / f"{chapter}.json").exists()
    assert sum(1 for _ in (real / "msb").glob("*/*.json")) == 260
    assert not (real / "msb" / "genesis").exists()


def test_the_search_files_agree_with_the_sample(real):
    keys = {row[0]: row for row in load(real / "search" / "keys.json")}
    for row in load(FIXTURES / "search" / "keys.json"):
        assert keys[row[0]] == row
    for path in (FIXTURES / "search" / "en").glob("*.json"):
        built = load(real / "search" / "en" / path.name)
        for word, uses in load(path).items():
            assert dict(map(tuple, uses)).items() <= dict(map(tuple, built[word])).items()


def test_every_word_file_in_the_sample_matches(real):
    for path in sorted((FIXTURES / "word").glob("*.json")):
        summary = path.stem.count(".") == 0
        data = load(path)
        if summary and data["n"] > 4000:
            continue  # the sample keeps only the first two pages of these
        assert load(real / "word" / path.name) == data, path.name


def test_msb_long_forms_read_as_the_bsbs_do(real):
    """Where the BSB and the MSB have the same Greek word with the same Strong's number in a verse, the MSB's
    long form is the BSB's for nearly all of them, and where it is not the two disagree about the grammar,
    never about how it is written."""
    aligned = exact = same_words_other_order = 0
    for msb_path in sorted((real / "msb").glob("*/*.json")):
        bsb_path = real / "ch" / msb_path.parent.name / msb_path.name
        if not bsb_path.exists():
            continue
        bsb_verses = {v["v"]: v for v in load(bsb_path)["verses"]}
        for verse in load(msb_path)["verses"]:
            pool = {}
            for w in bsb_verses.get(verse["v"], {"w": []})["w"]:
                if w.get("k", "").startswith("G"):
                    pool.setdefault((w["w"], w["k"]), []).append(w)
            for w in verse["w"]:
                match = pool.get((w["w"], w.get("k")))
                if not match:
                    continue
                theirs = match.pop(0)["pl"]
                aligned += 1
                if w["pl"] == theirs:
                    exact += 1
                elif sorted(w["pl"].replace(" - ", " ").split()) == sorted(theirs.replace(" - ", " ").split()):
                    same_words_other_order += 1
    assert aligned > 100_000
    assert same_words_other_order == 0
    assert exact / aligned > 0.975
