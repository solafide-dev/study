from pipeline.pages import Pages

TEMPLATE = (
    '<html data-base="{{base}}" data-book="{{book}}" data-chapter="{{chapter}}" data-key="{{key}}">'
    "<title>{{title}}</title><meta name=description content=\"{{description}}\">"
    '<a href="{{base}}/john/1/">x</a><main>{{static}}</main></html>'
)


def web(tmp_path, names=("index", "search", "about", "book", "chapter", "word", "404")):
    folder = tmp_path / "web"
    (folder / "assets").mkdir(parents=True)
    (folder / "assets" / "app.js").write_text("// js", encoding="utf-8")
    for name in names:
        (folder / f"{name}.html").write_text(TEMPLATE, encoding="utf-8")
    return folder


CHAPTER = {
    "book": "John", "slug": "john", "chapter": 1,
    "verses": [{
        "v": 1, "hdg": "The Beginning", "t": {"bsb": "In the <beginning> & more."},
        "w": [
            {"o": 1, "w": "Ἐν", "tr": "En", "ps": "Prep", "pl": "Preposition", "k": "G1722", "en": "In", "p": ""},
            {"o": 2, "w": "ὁ", "tr": "ho", "ps": "Art", "pl": "Article", "k": "G3588", "en": "-", "p": ""},
        ],
    }],
}


def test_chapter_page_is_stamped_at_its_address_with_the_base_path(tmp_path):
    pages = Pages(web(tmp_path), tmp_path / "dist", "/study/")
    pages.chapter(CHAPTER, "NT")
    text = (tmp_path / "dist" / "john" / "1" / "index.html").read_text(encoding="utf-8")
    assert 'data-base="/study" data-book="john" data-chapter="1" data-key=""' in text
    assert "<title>John 1</title>" in text
    assert '<a href="/study/john/1/">x</a>' in text
    assert "{{" not in text


def test_static_text_has_the_reference_text_and_words_and_is_escaped(tmp_path):
    pages = Pages(web(tmp_path), tmp_path / "dist", "")
    pages.chapter(CHAPTER, "NT")
    text = (tmp_path / "dist" / "john" / "1" / "index.html").read_text(encoding="utf-8")
    assert '<a href="#v1">John 1:1</a> In the &lt;beginning&gt; &amp; more.' in text
    assert '<h2>The Beginning</h2>' in text
    assert '<span lang="grc">Ἐν</span> <i>En</i> In' in text
    assert '<span lang="grc">ὁ</span> <i>ho</i> </li>' in text  # `-` is not shown as a wording


def test_hebrew_words_are_marked_right_to_left(tmp_path):
    pages = Pages(web(tmp_path), tmp_path / "dist", "")
    assert 'lang="he" dir="rtl"' in pages._static_word({"w": "א", "tr": "a", "en": "x"}, "OT")
    assert 'lang="arc" dir="rtl"' in pages._static_word({"w": "א", "tr": "a", "en": "x", "l": "A"}, "OT")


def test_placeholders_in_the_static_text_are_not_filled_again(tmp_path):
    pages = Pages(web(tmp_path), tmp_path / "dist", "/b")
    pages.stamp("index", "/", static="{{base}} stays")
    assert "{{base}} stays" in (tmp_path / "dist" / "index.html").read_text(encoding="utf-8")


def test_word_page_and_book_page(tmp_path):
    pages = Pages(web(tmp_path), tmp_path / "dist", "")
    summary = {"k": "G3056", "lemma": "λόγος", "gloss": "word", "def": "a word", "n": 2, "verses": 2,
               "r": [["word", 2]], "pages": 1}
    pages.word(summary, [["John 1:1", 5, "Λόγος", "N-NMS", "Word"]], "Λόγος")
    text = (tmp_path / "dist" / "word" / "g3056" / "index.html").read_text(encoding="utf-8")
    assert "<title>λόγος (G3056)</title>" in text and 'data-key="G3056"' in text
    assert '<a href="/john/1/#v1.5">John 1:1</a>' in text
    pages.book({"slug": "john", "name": "John", "t": "NT", "verses": [51, 25]})
    book = (tmp_path / "dist" / "john" / "index.html").read_text(encoding="utf-8")
    assert '<a href="/john/2/">John 2</a>' in book


def test_word_page_without_a_dictionary_entry_uses_the_written_form(tmp_path):
    pages = Pages(web(tmp_path), tmp_path / "dist", "")
    pages.word({"k": "H7225", "n": 1, "verses": 1, "r": [], "pages": 1}, [], "רֵאשִׁית")
    text = (tmp_path / "dist" / "word" / "h7225" / "index.html").read_text(encoding="utf-8")
    assert "<title>רֵאשִׁית (H7225)</title>" in text


def test_missing_templates_are_listed_and_the_rest_are_written(tmp_path):
    pages = Pages(web(tmp_path, names=("index", "404")), tmp_path / "dist", "")
    assert pages.missing == ["search.html", "about.html", "book.html", "chapter.html", "word.html"]
    pages.site_pages()
    pages.chapter(CHAPTER, "NT")  # no chapter template: nothing is written, nothing fails
    assert (tmp_path / "dist" / "index.html").exists()
    assert (tmp_path / "dist" / "404.html").exists()
    assert not (tmp_path / "dist" / "search").exists()
    assert not (tmp_path / "dist" / "john").exists()


def test_an_empty_web_folder_is_not_an_error(tmp_path):
    folder = tmp_path / "web"
    folder.mkdir()
    pages = Pages(folder, tmp_path / "dist", "")
    assert len(pages.missing) == 7
    pages.site_pages()
    assert pages.copy_assets() == 0


def test_assets_are_copied_as_they_are(tmp_path):
    pages = Pages(web(tmp_path), tmp_path / "dist", "")
    assert pages.copy_assets() == 1
    assert (tmp_path / "dist" / "assets" / "app.js").read_text(encoding="utf-8") == "// js"
