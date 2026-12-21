# Design

This is the contract everyone building Study works to. If something here turns out wrong, change this
file in the same piece of work and say so in your report.

## What it is

Study is a free interlinear study tool at https://study.solafide.dev. You look up a passage or a word and
work with the Hebrew, Aramaic or Greek behind the English: each word's form, its Strong's number, every other
place it is used, how it is translated elsewhere, cross-references, and other translations of the verse.

Rules that do not bend:

- **A tool the whole time.** There is no clean reading mode. A passage is always shown as an interlinear with
  its data around it.
- **Only public-domain or openly licensed data.** Public domain and CC0 are in. CC BY is in, with credit.
  CC BY-SA is not added without the maintainer's word. Anything non-commercial, no-derivatives, or "free to
  read" only is out. No scraping. Each source's license is read at the source and quoted in
  `docs/sources.md` with its address and the date it was read.
- **A static site.** No server, no accounts, no ads, no tracking, no cookies beyond remembering the reader's
  own settings in the browser. Nothing is loaded from another site at run time (no CDN fonts or scripts).
- **Open.** MIT code. The built data files are documented so others can use them.

## The views

Approved mocks are in `design/mocks/` (open them in a browser; they are working pages with real data).

- **Desk** (`a-desk.html`): word cards on the left, the study panel always open on the right. The default
  on a wide screen.
- **Cards** (`b-cards.html`): one card per verse; the study panel opens inside the verse being worked on.
  Always used on a narrow screen (under about 720 px), whatever the setting.
- **Table** (`c-table.html`): one row per word with the form spelled out; the panel opens under the row.
- **Search** (`d-search.html`): the front door. One box that takes a reference (`John 1:1-5`, `jn 3:16`),
  an English word (`light`), a Strong's number (`G3056`, `H7225`), or an original word in its own letters or
  in English letters (`λόγος`, `logos`). The box is at the top of every page.

Every passage page has a switch between Desk, Cards and Table. The choice is remembered in the browser. Every
passage page also has: English order / original order; which interlinear text (BSB, or MSB in the New
Testament); and previous / next chapter.

All three views share one study panel with two parts:

- **Word:** the word as written here, its dictionary form, how it sounds, its Strong's number, its form in
  plain words, what the translation made of it here, its meaning (from the dictionary), how many times and in
  how many verses it is used, a bar for each way it is translated, and links to where. Selecting a word
  highlights every other use of the same word on the page.
- **Verse:** the verse in BSB, BLB and MSB, footnotes, and cross-references. A cross-reference opens that
  passage.

Each word (Strong's number) also has its own page: everything in the Word part, plus every use, grouped by
book, each line showing the form, how it was translated, and the verse.

Hebrew and Aramaic are written right to left. In original order a Hebrew verse's cards run right to left; in
English order they run left to right. Each card's own contents stay upright and centred.

## Addresses

Pretty addresses, all static files, every one ending in `/`:

| Address | What |
| --- | --- |
| `/` | Search, the front door |
| `/<book>/<chapter>/` | A chapter, for example `/john/1/`, `/1-corinthians/13/`, `/psalm/23/`, `/song-of-solomon/2/` |
| `/<book>/<chapter>/#v16` | That chapter at verse 16 |
| `/<book>/<chapter>/#v16.3` | Verse 16 with its third word (BSB order, from 1) selected |
| `/<book>/<chapter>/#v1-5` | Verses 1 to 5 marked; `#v48-end` marks from verse 48 to the end of the chapter |
| `/<book>/<chapter>/?text=msb#v16.3` | The word is the third of the MSB interlinear. Without `?text=msb`, a word in the address is a BSB word. |
| `/<book>/` | A book's list of chapters |
| `/word/g3056/`, `/word/h7225/` | A word |
| `/search/?q=light` | Search results |
| `/about/` | What this is, the sources and their licenses |

A book's slug is its name in the BSB table, lower case, spaces to hyphens. The 66 names are in
`fixtures/data/books.json`.

The site may be served from a sub-path while it is being built (`https://solafide-dev.github.io/study/`), so
every link and every data fetch goes through one base-path setting. Nothing hard-codes `/`.

## Layout of the repository

| Folder | What | Who writes it |
| --- | --- | --- |
| `pipeline/` | Python (run with `uv`). Downloads the sources, checks them, writes `dist/data/`. | data |
| `pipeline/sources/` | One module per outside source (BSB tables, MSB tables, BLB text, dictionary, cross-references). | data, sources |
| `web/` | The site: HTML, CSS and plain JavaScript modules. No framework and no bundler. | web |
| `fixtures/data/` | A small sample of `dist/data/` in the exact shapes below, so the site can be built before the pipeline is done. | (given) |
| `tests/` | `tests/pipeline/` and `tests/web/`. | each their own |
| `docs/` | This file, `sources.md`, `data.md` (the data files, for people who want to use them). | all |
| `dist/` | The built site. Never committed. | the build |

One command builds everything: `uv run python -m pipeline build` writes `dist/` (the pages from `web/` plus
`dist/data/`). `uv run python -m pipeline build --sample` builds from `fixtures/data/` with no downloads, for
work on the site. Downloads go to `.cache/` (not committed), each checked against a recorded size and sha256;
a changed source file stops the build with a plain message.

## Pages

`web/` holds one template for each kind of page, and the build stamps a copy at every address:

| Template | Stamped at |
| --- | --- |
| `web/index.html` | `/` |
| `web/search.html` | `/search/` |
| `web/about.html` | `/about/` |
| `web/book.html` | `/<book>/` for each of the 66 books |
| `web/chapter.html` | `/<book>/<chapter>/` for each of the 1,189 chapters |
| `web/word.html` | `/word/<key>/` for each key |
| `web/404.html` | `/404.html` |
| `web/assets/` | copied to `/assets/` as it is (CSS, JavaScript modules, fonts, images) |

A template is plain HTML with these placeholders, which the build fills. Nothing else is rewritten.

| Placeholder | Filled with |
| --- | --- |
| `{{base}}` | The base path with no slash at the end: empty at a site's root, `/study` under a sub-path. Write every link as `{{base}}/john/1/` and every asset as `{{base}}/assets/app.js`. |
| `{{title}}` | The page's title, for example `John 1` or `λόγος (G3056)`. |
| `{{description}}` | One sentence for search engines and link previews. |
| `{{book}}`, `{{book_name}}`, `{{chapter}}` | On a book or chapter page: `john`, `John`, `1`. |
| `{{key}}` | On a word page: `G3056`. |
| `{{static}}` | Plain HTML of the page's substance, written by the build, for search engines and for a browser with JavaScript off: on a chapter page each verse's reference, BSB text and words (as written, how each sounds, its wording); on a word page the summary and the first uses; on a book page the links to its chapters. The template puts it inside the element the JavaScript takes over, so the JavaScript replaces it. |

The JavaScript reads the page's facts from attributes the template sets on `<html>`
(`data-base="{{base}}" data-book="{{book}}" data-chapter="{{chapter}}" data-key="{{key}}"`) and fetches its
data from `{{base}}/data/...`.

## The data files

All JSON, UTF-8, under `data/`. Short keys because there are about 750,000 words. `fixtures/data/` holds real
examples of each: read those alongside this.

**A key** is a Strong's number with its language letter: `G3056`, `H7225`. Aramaic words have Hebrew numbers
(`H`). In an address or file name it is lower case (`g3056`).

**A reference** is always written `Book C:V` with the book's name as in `books.json`, for example
`1 John 4:8`. A range is `John 1:1-5` or `John 1:1-2:3`.

### `data/books.json`

```json
[{"slug": "genesis", "name": "Genesis", "t": "OT", "verses": [31, 25, 24]}]
```

`verses[i]` is the number of verses in chapter `i + 1`. `t` is `OT` or `NT`.

### `data/ch/<book>/<chapter>.json` (the BSB interlinear for one chapter)

```json
{
  "book": "John", "slug": "john", "chapter": 1,
  "verses": [
    {
      "v": 1,
      "hdg": "The Beginning",
      "xr": ["Genesis 1:1-2", "Hebrews 11:1-3"],
      "t": {"bsb": "In the beginning was the Word, ...", "blb": "...", "msb": "..."},
      "fn": ["Or comprehended"],
      "x": ["Genesis 1:1", "Proverbs 8:22", "1 John 1:1"],
      "w": [
        {"o": 1, "w": "Ἐν", "tr": "En", "ps": "Prep", "pl": "Preposition", "k": "G1722", "en": "In", "p": ""}
      ]
    }
  ]
}
```

- `hdg` is the section heading that starts at this verse, when there is one. `xr` is the BSB's own
  cross-references for that section (they come with the heading). Both are left out when empty.
- `t` is the verse as plain text in each translation.
- `fn` is the BSB's footnotes for the verse, as plain text. Left out when there are none.
- `x` is cross-references for the verse from the open cross-reference set, best first, at most 20. Left out
  when there are none or the set is not built in.
- `w` is the words **in BSB order**. For each:
  - `o`: the word's place in the original order within this verse, from 1.
  - `w`: the word as written. `wv`: the same with text-critical marks, only when it differs from `w`.
  - `tr`: how it sounds (transliteration).
  - `ps` / `pl`: the form, short (`N-NMS`) and long (`Noun - Nominative Masculine Singular`).
  - `k`: the key. Left out for the few words with no Strong's number.
  - `en`: what the BSB made of this word, as in the table, trimmed. It can be `-` (not translated), `. . .`
    or `vvv` (translated together with a neighbour), have `[the]` (words supplied) or `{has}` in it.
  - `p`: punctuation after it. `bq` / `eq`: quote marks before and after, only when present.
  - `l`: `"A"` only on an Aramaic word.

### `data/msb/<book>/<chapter>.json` (the MSB interlinear, New Testament only)

The same shape, from the MSB New Testament tables, without `t`, `x` and `xr` (the page takes those from the
BSB file).

### `data/word/<key>.json`

```json
{
  "k": "G3056", "lemma": "λόγος", "tr": "logos", "gloss": "word",
  "def": "a word, speech, divine utterance, analogy", "src": "strongs",
  "n": 331, "verses": 318,
  "r": [["word", 124], ["words", 51], ["message", 30]],
  "pages": 1
}
```

`lemma`, `tr`, `gloss`, `def` and `src` come from the dictionary and are left out when it has no entry.
`r` is every way the BSB translates it with its count, most first (lower case, `-`, `. . .` and `vvv` left
out). The uses are in `data/word/<key>.<page>.json`, pages from 1, at most 2,000 uses a page, in Bible order:

```json
[["John 1:1", 5, "Λόγος", "N-NMS", "Word"]]
```

(reference, the word's place in the verse in BSB order from 1, as written, short form, the BSB's wording.)

### `data/search/keys.json`

Every key, for the search box: `[["G3056", "λόγος", "logos", "word", 331]]` (key, dictionary form, sound in
plain English letters, gloss, count). Where the dictionary has no entry, the most common written form and its
sound stand in.

### `data/search/en/<letter>.json`

English words to the keys the BSB translates with them: `{"light": [["H216", 93], ["G5457", 67]]}`. Lower
case, one file per first letter, words of the wording split on spaces with brackets and braces removed.
Verses for an English word are found through those keys' uses.

### Between the pipeline's parts

The dictionary and cross-reference modules each write one intermediate file that the main build reads when it
is there and skips when it is not:

- `.cache/build/lexicon.json`: `{"G3056": {"lemma": "λόγος", "tr": "logos", "gloss": "word", "def": "...", "src": "strongs"}}`
- `.cache/build/xrefs.json`: `{"John 1:1": ["Genesis 1:1", "Proverbs 8:22"]}` (best first, at most 20).

## The sources we start from

| What | Where | License |
| --- | --- | --- |
| BSB translation tables | https://bereanbible.com/bsb_tables.tsv (about 85 MB; sha256 `aa2a9a0f004d015738cd1839c7c56c3be2549e0d4f4537090c2017268c223c60` on 2026-12-20) | Public domain |
| MSB New Testament tables | https://majoritybible.com/msb_nt_tables.tsv (about 17 MB) | Public domain |
| MSB text | https://majoritybible.com/msb.txt (Windows-1252, not UTF-8) | Public domain |
| BLB text | https://literalbible.com/blb.txt (a draft, all 66 books) | Public domain |
| Dictionary | to be chosen (`docs/sources.md`) | must be public domain or CC BY |
| Cross-references | to be chosen (`docs/sources.md`) | must be public domain or CC BY |

The license for the first four: https://berean.bible/terms.htm ("officially dedicated to the public domain as
of April 30, 2023", and its later clarification names translation tables and files from LiteralBible.com and
MajorityBible.com).

What is known about the BSB table (23 tab-separated columns, about 754,000 rows, one per original word, in
BSB order):

- Columns: `Heb Sort`, `Greek Sort`, `BSB Sort`, `Verse` (a running verse number), `Language` (`Hebrew`,
  `Aramaic`, `Greek`), the word, the word again with text-critical marks, `Translit`, `Parsing` (short),
  `Parsing` (long), `Str Heb`, `Str Grk`, `VerseId` (`Genesis 1:1`, **only on the first row of a verse**),
  `Hdg`, `Crossref`, `Par`, `Space`, `begQ`, ` BSB version `, `pnc`, `endQ`, `footnotes`, `End text`.
- Rows with an empty word column are padding; skip them. One row has language `z`.
- In the HTML columns (`Hdg`, `Crossref`, `Par`, `footnotes`), `|` stands for a double quote.
- The sort columns run through the whole Bible, not per verse; `o` is the rank within the verse.
- The MSB table has the same columns under different names (`MT Greek`, `MSB Sort`, ` MSB version `); its
  parsing and transliteration columns are written differently from the BSB's. Read it before trusting this.

## Writing

Everything a reader sees is in plain words. A learner should understand the page: say "form" and spell it out
("Noun - Nominative Masculine Singular"), say "how it sounds", not "transliteration", in labels. Do not say
anywhere on the site or in the README what has or has not been tested.
