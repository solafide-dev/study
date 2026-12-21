import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from pipeline.sources import xrefs  # noqa: E402

# Sixty-six books, each with one chapter of ten verses, except Genesis (two chapters, 10 and 5 verses).
BOOKS = [{"name": n, "verses": [10]} for n in (
    "Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1_Samuel 2_Samuel 1_Kings 2_Kings 1_Chronicles "
    "2_Chronicles Ezra Nehemiah Esther Job Psalm Proverbs Ecclesiastes Song_of_Solomon Isaiah Jeremiah Lamentations "
    "Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi Matthew "
    "Mark Luke John Acts Romans 1_Corinthians 2_Corinthians Galatians Ephesians Philippians Colossians "
    "1_Thessalonians 2_Thessalonians 1_Timothy 2_Timothy Titus Philemon Hebrews James 1_Peter 2_Peter 1_John "
    "2_John 3_John Jude Revelation"
).split()]
for b in BOOKS:
    b["name"] = b["name"].replace("_", " ")
BOOKS[0]["verses"] = [10, 5]
BIBLE = xrefs.Bible(BOOKS)


def run(*lines):
    return xrefs.collect(["From Verse\tTo Verse\tVotes"] + list(lines), BIBLE)


def test_the_book_codes_line_up_with_the_names():
    assert len(xrefs.CODES) == 66
    assert BIBLE.names[xrefs.CODES.index("1John")] == "1 John"
    assert BIBLE.names[xrefs.CODES.index("Song")] == "Song of Solomon"
    assert BIBLE.names[xrefs.CODES.index("Ps")] == "Psalm"
    assert BIBLE.names[xrefs.CODES.index("Phlm")] == "Philemon"


def test_best_voted_first_and_names_as_in_books_json():
    out, _ = run("John.1.1\tGen.1.1\t300", "John.1.1\t1John.1.2\t500", "John.1.1\tRev.1.1\t100")
    assert out == {"John 1:1": ["1 John 1:2", "Genesis 1:1", "Revelation 1:1"]}


def test_ranges_are_written_in_the_design_form():
    out, _ = run("John.1.1\tGen.1.2-Gen.1.5\t9", "John.1.2\tGen.1.9-Gen.2.3\t9", "John.1.3\tGen.1.4-Gen.1.4\t9")
    assert out["John 1:1"] == ["Genesis 1:2-5"]
    assert out["John 1:2"] == ["Genesis 1:9-2:3"]
    assert out["John 1:3"] == ["Genesis 1:4"]


def test_references_to_verses_that_do_not_exist_are_dropped():
    out, counts = run(
        "John.1.1\tGen.1.11\t9",       # Genesis 1 has 10 verses
        "John.1.1\tGen.3.1\t9",        # no chapter 3
        "John.1.1\tXyz.1.1\t9",        # no such book
        "John.1.1\tGen.1.5-Gen.1.12\t9",  # the range runs off the end
        "John.1.1\tGen.1.5-Exod.1.2\t9",  # across books
        "John.1.1\tGen.1.3\t9",
        "John.11.1\tGen.1.1\t9",       # the source verse does not exist
    )
    assert out == {"John 1:1": ["Genesis 1:3"]}
    assert counts["not_in_books"] == 6


def test_pairs_without_yes_votes_are_dropped():
    out, counts = run("John.1.1\tGen.1.1\t0", "John.1.1\tGen.1.2\t-4", "John.1.1\tGen.1.3\t1")
    assert out == {"John 1:1": ["Genesis 1:3"]}
    assert counts["no_votes"] == 2


def test_at_most_twenty_for_each_verse():
    lines = [f"John.1.1\tGen.1.{n}\t{n}" for n in range(1, 11)] + [f"John.1.1\tExod.1.{n}\t{n}" for n in range(1, 11)]
    lines += [f"John.1.1\tLev.1.{n}\t{n}" for n in range(1, 6)]
    out, _ = run(*lines)
    assert len(out["John 1:1"]) == 20
    assert out["John 1:1"][0] in ("Genesis 1:10", "Exodus 1:10")


def test_a_tie_is_settled_by_the_order_of_the_bible():
    out, _ = run("John.1.1\tRev.1.1\t5", "John.1.1\tGen.1.1\t5")
    assert out["John 1:1"] == ["Genesis 1:1", "Revelation 1:1"]


def test_the_same_target_twice_is_kept_once():
    out, _ = run("John.1.1\tGen.1.1\t5", "John.1.1\tGen.1.1\t8")
    assert out["John 1:1"] == ["Genesis 1:1"]


def test_a_verse_does_not_refer_to_itself():
    out, _ = run("John.1.1\tJohn.1.1\t5")
    assert out == {}


def test_a_changed_file_stops_with_a_plain_message(tmp_path):
    folder = tmp_path / "xrefs"
    folder.mkdir()
    (folder / xrefs.SOURCE["name"]).write_bytes(b"not the file we expected")
    with pytest.raises(SystemExit) as stop:
        xrefs.fetch(tmp_path)
    assert "has changed" in str(stop.value)
