import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from pipeline.sources import lexicon  # noqa: E402

GREEK = """<?xml version='1.0' encoding='utf-8'?>
<!DOCTYPE strongsdictionary [
 <!ELEMENT strongsdictionary (prologue, entries)>
 <!ELEMENT prologue (#PCDATA)>
 <!ELEMENT entries (entry)+>
 <!ELEMENT entry ANY>
]>
<strongsdictionary><prologue>text</prologue><entries>
<entry strongs="03056">
 <strongs>3056</strongs> <greek BETA="LO/GOS" unicode="λόγος" translit="lógos"/> <pronunciation strongs="log'-os"/>
 <strongs_derivation>from <strongsref language="GREEK" strongs="3004"/>;</strongs_derivation><strongs_def> something said
 (including the thought); by implication, a topic</strongs_def><kjv_def>:--account, word, work.</kjv_def>
</entry>
<entry strongs="03203">
 <strongs>3203</strongs>
</entry>
<entry strongs="09999">
 <strongs>9999</strongs> <greek BETA="X" unicode="ξ" translit="x"/>
 <strongs_def>out of range</strongs_def>
</entry>
</entries></strongsdictionary>
"""

HEBREW = """<?xml version="1.0" encoding="utf-8"?>
<lexicon xmlns="http://openscriptures.github.com/morphhb/namespace">
 <entry id="H1">
  <w pos="n-m" pron="awb" xlit="ʼâb" xml:lang="heb">אָב</w>
  <source>a primitive word;</source>
  <meaning><def>father</def>, in a literal and immediate application</meaning>
  <usage>chief, (fore-) father.</usage>
 </entry>
 <entry id="H2">
  <w pos="n-m" pron="ab" xlit="ʼab" xml:lang="arc">אַב</w>
  <source>(Aramaic) corresponding to <w src="H1">1</w></source>
  <usage>father.</usage>
 </entry>
 <entry id="H9000"><w xlit="x">א</w><meaning>beyond the last</meaning></entry>
</lexicon>
"""

STEP = (
    "TBESH - header text\nmore header\n\n"
    "eStrong#\tdStrong\tuStrong\tHebrew\tTransliteration\tMorph\tGloss\tMeaning\n"
    "H0001\tH0001G =\tH0001G\tאָב\tav\tH:N-M\tfather\t1) father of an individual\n"
    "H0001\tH0001H =\tH0001H\tאָב\tav\tH:N-M\t(Huram)-abi\tA man\n"
    "H2617a\tH2617A =\tH2617A\tחֶ֫סֶד\tche.sed\tH:N-M\tkindness\tgoodness\n"
    "H2617b\tH2617B =\tH2617B\tחֶ֫סֶד\tche.sed\tH:N-M\tshame\ta reproach\n"
)


def write(tmp_path, name, text):
    path = tmp_path / name
    path.write_text(text, encoding="utf-8")
    return path


def test_greek_entry_has_form_sound_and_plain_definition(tmp_path):
    entries = lexicon.parse_greek_strongs(write(tmp_path, "g.xml", GREEK))
    assert set(entries) == {"G3056", "G3203"}  # G9999 is out of range
    e = entries["G3056"]
    assert e["lemma"] == "λόγος"
    assert e["tr"] == "logos"
    assert e["def"] == "something said (including the thought); by implication, a topic"
    assert e["fallback_gloss"] == "account"
    assert entries["G3203"]["lemma"] == ""


def test_hebrew_entry_keeps_vowel_points_and_drops_markup(tmp_path):
    entries = lexicon.parse_hebrew_strongs(write(tmp_path, "h.xml", HEBREW))
    assert set(entries) == {"H1", "H2"}  # H9000 is out of range
    assert entries["H1"]["lemma"] == "אָב"
    assert entries["H1"]["def"] == "father, in a literal and immediate application"
    assert entries["H1"]["fallback_gloss"] == "father"
    assert "<" not in entries["H1"]["def"]


def test_hebrew_entry_without_meaning_uses_source_and_usage(tmp_path):
    entries = lexicon.parse_hebrew_strongs(write(tmp_path, "h.xml", HEBREW))
    assert entries["H2"]["def"] == "Aramaic corresponding to H1: father"


def test_step_takes_the_first_row_for_each_number(tmp_path):
    step = lexicon.parse_step(write(tmp_path, "s.txt", STEP), "H", lexicon.MAX_HEBREW)
    assert step["H1"] == {"tr": "av", "gloss": "father"}
    assert step["H2617"] == {"tr": "chesed", "gloss": "kindness"}


def test_combine_takes_gloss_from_step_and_definition_from_strongs():
    strongs = {
        "H1": {"lemma": "אָב", "tr": "ʼâb", "def": "father, in a literal sense", "fallback_gloss": "father-ish"},
        "H2": {"lemma": "אַב", "tr": "ab", "def": "Aramaic corresponding to H1: father", "fallback_gloss": "father"},
        "H3": {"lemma": "", "tr": "", "def": "", "fallback_gloss": ""},
    }
    step = {"H1": {"tr": "av", "gloss": "father"}}
    out = lexicon.combine(strongs, step)
    assert list(out) == ["H1", "H2"]  # H3 has nothing
    assert out["H1"] == {
        "lemma": "אָב", "tr": "av", "gloss": "father", "def": "father, in a literal sense", "src": "strongs+step",
    }
    assert out["H2"]["gloss"] == "father" and out["H2"]["src"] == "strongs"


def test_sound_is_plain_letters():
    assert lexicon._plain_sound("lógos") == "logos"
    assert lexicon._plain_sound("agápē") == "agapē"
    assert lexicon._plain_sound("che.sed") == "chesed"


def test_a_changed_file_stops_with_a_plain_message(tmp_path, monkeypatch):
    folder = tmp_path / "lexicon"
    folder.mkdir()
    (folder / "tbesg.txt").write_text("not the file we expected", encoding="utf-8")
    with pytest.raises(SystemExit) as stop:
        lexicon.fetch("tbesg.txt", tmp_path)
    assert "has changed" in str(stop.value)


def test_output_is_json_in_the_shape_the_design_gives():
    strongs = {"G1": {"lemma": "Α", "tr": "Alpha", "def": "the first letter", "fallback_gloss": "alpha"}}
    out = lexicon.combine(strongs, {})
    assert json.loads(json.dumps(out, ensure_ascii=False))["G1"].keys() == {"lemma", "tr", "gloss", "def", "src"}
