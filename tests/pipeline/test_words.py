from pipeline.words import PAGE_SIZE, WordIndex


def word(key, w="x", en="a", ps="N", tr="x"):
    return {"k": key, "w": w, "en": en, "ps": ps, "tr": tr}


def test_counts_verses_and_renderings():
    index = WordIndex()
    index.add_verse("John 1:1", [word("G1", "a", "Word"), word("G2", "b", "-"), word("G1", "a", "word")])
    index.add_verse("John 1:2", [word("G1", "a", "Words")])
    summary = index.word_file("G1", None)
    assert summary == {
        "k": "G1", "n": 3, "verses": 2, "r": [["word", 2], ["words", 1]], "pages": 1,
    }
    # `-` is not a way of translating it
    assert index.word_file("G2", None)["r"] == []


def test_uses_have_place_form_short_form_and_wording():
    index = WordIndex()
    index.add_verse("John 1:1", [word("G2"), word("G1", "λόγος", "Word", "N-NMS")])
    (page, uses), = index.use_pages("G1")
    assert page == 1 and uses == [["John 1:1", 2, "λόγος", "N-NMS", "Word"]]


def test_uses_are_paged():
    index = WordIndex()
    for n in range(PAGE_SIZE + 5):
        index.add_verse(f"Psalm 1:{n + 1}", [word("H1")])
    assert index.word_file("H1", None)["pages"] == 2
    pages = list(index.use_pages("H1"))
    assert [len(uses) for _, uses in pages] == [PAGE_SIZE, 5]
    assert pages[1][1][0][0] == f"Psalm 1:{PAGE_SIZE + 1}"


def test_the_dictionary_fills_the_word_file_and_the_search_keys():
    index = WordIndex()
    index.add_verse("John 1:1", [word("G3056", "Λόγος", "the Word", tr="Logos")])
    entry = {"lemma": "λόγος", "tr": "logos", "gloss": "word", "def": "a word", "src": "strongs"}
    summary = index.word_file("G3056", entry)
    assert list(summary)[:6] == ["k", "lemma", "tr", "gloss", "def", "src"]
    assert index.search_keys({"G3056": entry}) == [["G3056", "λόγος", "logos", "word", 1]]
    # With no entry the most common written form, its sound and the commonest translation stand in.
    assert index.search_keys({}) == [["G3056", "Λόγος", "Logos", "the word", 1]]


def test_keys_are_greek_then_hebrew_in_number_order():
    index = WordIndex()
    index.add_verse("Genesis 1:1", [word("H430"), word("H7225"), word("H85")])
    index.add_verse("John 1:1", [word("G3056"), word("G18")])
    assert index.keys() == ["G18", "G3056", "H85", "H430", "H7225"]


def test_english_words_point_to_keys_most_first():
    index = WordIndex()
    index.add_verse("Genesis 1:3", [
        word("H216", en="light"), word("H216", en="the [light]"), word("H1", en="{do} not"),
        word("H2", en="light"), word("H3", en="“Look,” -"),
    ])
    files = index.english_files()
    assert files["l"]["light"] == [["H216", 2], ["H2", 1]]
    assert files["n"]["not"] == [["H1", 1]]
    assert files["d"]["do"] == [["H1", 1]]
    assert files["l"]["look"] == [["H3", 1]]  # quote marks are not part of the word
    assert "-" not in {w for words in files.values() for w in words}


def test_words_without_a_key_are_not_indexed():
    index = WordIndex()
    index.add_verse("Genesis 1:1", [{"w": "x", "en": "one", "ps": "N", "tr": "x"}])
    assert index.keys() == []
