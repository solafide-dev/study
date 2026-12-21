from pipeline import tables
from pipeline.greek import spell
from pipeline.robinson import BsbNames, long_form, make_long_form
from pipeline.sources import bsb_tables, msb_tables


def read(path):
    return list(tables.read_verses(path, bsb_tables.COLUMNS))


def test_verses_are_grouped_and_padding_and_other_languages_are_skipped(bsb_table):
    verses = read(bsb_table)
    assert [v.ref for v in verses] == ["Genesis 1:1", "Genesis 1:2", "Genesis 2:1", "John 1:1"]
    assert [len(v.words) for v in verses] == [5, 3, 2, 3]


def test_original_order_is_the_rank_within_the_verse(bsb_table):
    first = read(bsb_table)[0]
    assert [w["o"] for w in first.words] == [1, 3, 4, 2, 5]
    assert [w["w"] for w in first.words][:2] == ["בְּרֵאשִׁית", "אֱלֹהִים"]
    greek = read(bsb_table)[3]
    assert [w["o"] for w in greek.words] == [1, 3, 2]


def test_keys_and_language_marks(bsb_table):
    verses = read(bsb_table)
    assert [w.get("k") for w in verses[0].words] == ["H7225", "H430", "H853", "H1254", "H776"]
    assert [w.get("k") for w in verses[3].words] == ["G1722", "G3056", "G746"]
    aramaic = verses[2].words
    assert aramaic[0]["l"] == "A" and aramaic[0]["k"] == "H3026"
    assert "k" not in aramaic[1]  # no Strong's number: no key


def test_marked_word_only_when_it_differs(bsb_table):
    greek = read(bsb_table)[3].words
    assert "wv" not in greek[0]
    assert greek[1]["wv"] == "‹Λόγος›"


def test_heading_cross_references_and_footnotes(bsb_table):
    verses = read(bsb_table)
    assert verses[0].hdg == "The Creation"
    assert verses[0].xr == ["John 1:1-5", "Hebrews 11:1-3"]
    assert verses[1].fn == ["Or was formless"]
    assert verses[1].hdg == "" and verses[1].xr == []


def test_wording_punctuation_and_quotes(bsb_table):
    verses = read(bsb_table)
    assert verses[0].words[0]["en"] == "In the beginning"
    assert verses[0].words[2]["en"] == "-"
    assert verses[0].words[4]["p"] == "."
    heap = verses[2].words[0]
    assert (heap["bq"], heap["p"], heap["eq"]) == ("“", ".", "”")
    assert "bq" not in verses[0].words[0]


def test_text_from_words_drops_markers_and_brackets(bsb_table):
    verses = read(bsb_table)
    assert tables.text_from_words(verses[0].words) == "In the beginning God created the earth."
    assert tables.text_from_words(verses[2].words) == "“Heap.” the has"


def test_clean_cell():
    assert tables.clean("<p class=|hdg|>He said |hi|") == 'He said "hi"'
    assert tables.clean('<span class=|reftext|><a href=|#|><b>1</b></a></span>Surely') == "Surely"
    assert tables.clean("a &amp; b") == "a & b"


def test_msb_table_is_read_with_its_own_columns(msb_table):
    verses = list(
        tables.read_verses(msb_table, msb_tables.COLUMNS, long_form=make_long_form(), spell=spell)
    )
    assert [v.ref for v in verses] == ["John 1:1", "Matthew 23:14"]
    john = verses[0].words
    assert [w["w"] for w in john] == ["Ἐν", "Λόγος", "ἀρχῇ"]
    assert [w["o"] for w in john] == [1, 3, 2]
    # The MSB gives only a short code; the long form is written out, and the sound is spelled from the Greek.
    assert john[1]["ps"] == "N-NSM"
    assert john[1]["pl"] == "Noun - Nominative Masculine Singular"
    assert john[1]["tr"] == "Logos"
    assert john[2]["tr"] == "archē"


def test_the_shifted_msb_row_has_no_key_and_no_note_for_a_sound(msb_table):
    woe = list(tables.read_verses(msb_table, msb_tables.COLUMNS, long_form=make_long_form(), spell=spell))[1].words[0]
    assert "k" not in woe
    assert woe["tr"] == "Ouai"


def test_greek_sounds():
    assert spell("Ἰησοῦ") == "Iēsou"
    assert spell("υἱοῦ") == "huiou"
    assert spell("Ῥαχάβ") == "Rhachab"
    assert spell("ἐγέννησεν") == "egennēsen"
    assert spell("ἄγγελος") == "angelos"
    assert spell("Μωϋσῆς") == "Mōusēs"
    assert spell("κατ’") == "kat’"


def test_long_forms_read_as_the_bsbs_do():
    assert long_form("CONJ") == "Conjunction"
    assert long_form("T-NSM") == "Article - Nominative Masculine Singular"
    assert long_form("N-GSF") == "Noun - Genitive Feminine Singular"
    assert long_form("A-NPN") == "Adjective - Nominative Neuter Plural"
    assert long_form("A-NSM-C") == "Adjective - Nominative Masculine Singular - Comparative"
    assert long_form("V-PAI-3S") == "Verb - Present Indicative Active - 3rd Person Singular"
    assert long_form("V-2AAI-3S") == "Verb - Aorist Indicative Active - 3rd Person Singular"
    assert long_form("V-PAP-NSM") == "Verb - Present Participle Active - Nominative Masculine Singular"
    assert long_form("V-AAN") == "Verb - Aorist Infinitive Active"
    assert long_form("V-AAM-2P") == "Verb - Aorist Imperative Active - 2nd Person Plural"
    # present, imperfect, perfect: the passive looks like the middle; aorist and future: it does not
    assert long_form("V-PPI-3S") == "Verb - Present Indicative Middle or Passive - 3rd Person Singular"
    assert long_form("V-PNI-3S") == "Verb - Present Indicative Middle or Passive - 3rd Person Singular"
    assert long_form("V-RPP-NSM") == "Verb - Perfect Participle Middle or Passive - Nominative Masculine Singular"
    assert long_form("V-API-3S") == "Verb - Aorist Indicative Passive - 3rd Person Singular"
    assert long_form("V-ADI-3S") == "Verb - Aorist Indicative Middle - 3rd Person Singular"
    assert long_form("V-FPI-3S") == "Verb - Future Indicative Passive - 3rd Person Singular"
    # pronouns: case, gender, person, number; no gender for the first and second person
    assert long_form("P-GSM") == "Personal / Possessive Pronoun - Genitive Masculine 3rd Person Singular"
    assert long_form("P-1GS") == "Personal / Possessive Pronoun - Genitive 1st Person Singular"
    assert long_form("P-2DP") == "Personal / Possessive Pronoun - Dative 2nd Person Plural"
    assert long_form("F-3ASM") == "Reflexive Pronoun - Accusative Masculine 3rd Person Singular"
    assert long_form("S-1SASF") == "Personal / Possessive Pronoun - Accusative Feminine 1st Person Singular"
    assert long_form("R-NSM") == "Personal / Relative Pronoun - Nominative Masculine Singular"
    assert long_form("X-NSM") == "Interrogative / Indefinite Pronoun - Nominative Masculine Singular"
    assert long_form("D-ASN") == "Demonstrative Pronoun - Accusative Neuter Singular"
    assert long_form("C-APM") == "Personal / Reciprocal Pronoun - Accusative Masculine Plural"
    assert long_form("PRT-N") == "Adverb"
    assert long_form("COND") == "Conjunction"
    assert long_form("ADV-S") == "Adverb - Superlative"
    assert long_form("N-PRI") == "Noun - Proper Noun, Indeclinable"  # the BSB gives a case from the verse
    assert long_form("") == ""
    assert long_form("QQQ") == "QQQ"  # not known: left as it is


def test_words_that_do_not_change_are_named_as_the_bsb_names_them():
    names = BsbNames()
    names.add([{"k": "G1063", "pl": "Conjunction"}, {"k": "G3303", "pl": "Particle"}, {"k": "G3056", "pl": "Noun - Nominative Masculine Singular"}])
    long_form_of = make_long_form(names.names())
    assert long_form_of("PRT", "G1063") == "Conjunction"
    assert long_form_of("PRT", "G3303") == "Particle"
    assert long_form_of("PRT", "G9999") == "Particle"  # the BSB has no word with that number
    assert long_form_of("CONJ", "G1063") == "Conjunction"
    assert long_form_of("N-NSM", "G3056") == "Noun - Nominative Masculine Singular"
