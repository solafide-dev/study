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
a changed source file stops the build with a plain message. Options: `--base /study` (the base path, empty by
default), `--out DIR` (default `dist/`) and `--web DIR` (the folder of templates, default `web/`). When a
template is not in `web/` the build says which and still writes the data. `uv run python -m pipeline check`
compares the verse text put together from the words with the publisher's text.

A full build takes about 40 seconds on a laptop (the BSB table is read once, in one pass). With the pages it
writes about 44,000 files and 206 MB (`dist/data/` is 133 MB, of which the chapters are 82 MB, the MSB 18 MB,
the words and their uses 31 MB and the search files 3 MB). The biggest files are `search/keys.json`
(880 KB), the chapter Psalm 119 (234 KB) and a word's page of 2,000 uses (about 130 KB). The limit for a
GitHub Pages site is 1 GB, so the shapes below are kept as they are.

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

- `hdg` is the section heading that starts at this verse, when there is one. A heading with two parts
  (Song of Solomon: `The Bride and Her Beloved` then `The Bridegroom`) is joined with ` / `. Headings in the
  middle of a verse (who is speaking) are not kept. `xr` is the BSB's own
  cross-references for that section (they come with the heading). Both are left out when empty.
- `t` is the verse as plain text in each translation: `bsb` and `blb` always, `msb` when the MSB has that
  verse. The MSB puts the doxology at Romans 14:24-26, where the BSB has it at 16:25-27, so `t.msb` is left
  out of Romans 16:25-27 and `msb/romans/14.json` has 26 verses (see "The MSB table" below). `t.bsb` is the
  publisher's own text, `bsb.txt` (see "Where `t.bsb` comes from").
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
  - `p`: punctuation after it, as the table has it (it can include a closing quote, `.’”`). `bq` / `eq`:
    quote marks before and after, only when present. `eq` is what the table's `endQ` and `End text` columns
    hold after the word: closing quote marks, and in a few places a dash, a question mark or a bracket.
    A bracketed quote the published text leaves out (`[’’]`) is not kept.
  - `l`: `"A"` only on an Aramaic word.

### `data/msb/<book>/<chapter>.json` (the MSB interlinear, New Testament only)

The same shape, from the MSB New Testament tables, without `t`, `x` and `xr` (the page takes those from the
BSB file). The chapters and verses are the MSB's own: Romans 14 has 26 verses and Romans 16 has 24. The long
form `pl` is written out by the build, to read as the BSB's, and `tr` is spelled from the Greek, because the table has neither in
the BSB's style; `ps` is the table's own short code, which is written differently from the BSB's (see "The
MSB table").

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
`r` is every way the BSB translates it with its count, most first (lower case, `-`, `. . .`, `vvv` and an
empty wording left out; brackets and braces stay, so `[when]` and `when` are two entries; entries with the
same count are in the order they first appear in the Bible). The uses are in `data/word/<key>.<page>.json`, pages from 1, at most 2,000 uses a page, in Bible order:

```json
[["John 1:1", 5, "Λόγος", "N-NMS", "Word"]]
```

(reference, the word's place in the verse in BSB order from 1, as written, short form, the BSB's wording.)

### `data/search/keys.json`

Every key, for the search box: `[["G3056", "λόγος", "logos", "word", 331]]` (key, dictionary form, sound in
plain English letters, gloss, count). Where the dictionary has no entry, the most common written form, its sound as the BSB table spells it, and
the most common translation stand in. Greek keys come first, then Hebrew, each in number order.

### `data/search/en/<letter>.json`

English words to the keys the BSB translates with them: `{"light": [["H216", 93], ["G5457", 67]]}`. Lower
case, one file per first letter, words of the wording split on spaces with brackets and braces removed and
quote marks and dashes taken off the ends of a word. A word starts with a letter a to z and may have `’`, `-`
or `…` in it; anything else is left out. A key is counted once for each time the word is in one of its
wordings, and the keys are most first. Verses for an English word are found through those keys' uses.

### Between the pipeline's parts

The dictionary and cross-reference modules each write one intermediate file that the main build reads when it
is there and skips when it is not:

- `.cache/build/lexicon.json`: `{"G3056": {"lemma": "λόγος", "tr": "logos", "gloss": "word", "def": "...", "src": "strongs"}}`
- `.cache/build/xrefs.json`: `{"John 1:1": ["Genesis 1:1", "Proverbs 8:22"]}` (best first, at most 20).

## The sources we start from

| What | Where | License |
| --- | --- | --- |
| BSB translation tables | https://bereanbible.com/bsb_tables.tsv (about 85 MB; sha256 `aa2a9a0f004d015738cd1839c7c56c3be2549e0d4f4537090c2017268c223c60` on 2026-12-20) | Public domain |
| BSB text | https://bereanbible.com/bsb.txt (4.3 MB; UTF-8 with a byte order mark; one verse a line; sha256 `2ac3af1de52d4e68261cba91d85c320b7eadc6560e830d99e591767b8ff5ca96` on 2026-12-20) | Public domain |
| MSB New Testament tables | https://majoritybible.com/msb_nt_tables.tsv (16.8 MB; sha256 `3a59f5633d28a0cc8c6c5ceca85531432837e7e8a377225e3280c7d42e48204a` on 2026-12-20) | Public domain |
| MSB text | https://majoritybible.com/msb.txt (Windows-1252, not UTF-8; sha256 `99ca452c23fb901a0f5a814b16d9a52fd61015e2e80987d9bf26dfb2ea850d24` on 2026-12-20) | Public domain |
| BLB text | https://literalbible.com/blb.txt (a draft, all 66 books; sha256 `b67993a8231a3043b0770cb265829270cade559f495a8fbb12825693762b95bf` on 2026-12-20; the publisher says it will be updated, and the build stops when it is) | Public domain |
| Dictionary | to be chosen (`docs/sources.md`) | must be public domain or CC BY |
| Cross-references | to be chosen (`docs/sources.md`) | must be public domain or CC BY |

The license for the first four: https://berean.bible/terms.htm ("officially dedicated to the public domain as
of April 30, 2023", and its later clarification names translation tables and files from LiteralBible.com and
MajorityBible.com).

What is known about the BSB table (23 tab-separated columns, 754,647 rows in BSB order, of which 443,625 have
a word and the rest are padding):

- Columns: `Heb Sort`, `Greek Sort`, `BSB Sort`, `Verse` (a running verse number), `Language` (`Hebrew`,
  `Aramaic`, `Greek`), the word, the word again with text-critical marks, `Translit`, `Parsing` (short),
  `Parsing` (long), `Str Heb`, `Str Grk`, `VerseId` (`Genesis 1:1`, **only on the first row of a verse**),
  `Hdg`, `Crossref`, `Par`, `Space`, `begQ`, ` BSB version `, `pnc`, `endQ`, `footnotes`, `End text`.
  The header repeats some names, so the build counts columns and does not look them up by name.
- Rows with an empty word column are padding; skip them. One row has language `z`. A verse can be all
  padding (Nehemiah 7:68): it then has no words in the chapter file.
- In the HTML columns (`Hdg`, `Crossref`, `Par`, `footnotes`), `|` stands for a double quote. `Hdg` can be an
  empty paragraph tag (`<p class=|list2|>`), which is no heading. `begQ` can hold a verse-number mark in
  Psalm superscriptions, which is dropped.
- The sort columns run through the whole Bible, not per verse; `o` is the rank within the verse.
- `Str Heb` / `Str Grk` are plain numbers; 5,940 Hebrew and 98 Aramaic words have none (no `k`).
- `End text` is mostly closing quote marks, but in two places (Exodus 38:28, Judges 16:14) it holds more of
  the English wording, which the build adds to `en`.

### The MSB table

Read in full (219,716 rows, 140,147 with a word, 7,957 verses). It has the same 23 columns, but:

- Column 5 (`MT Greek`) is a running number for the word and column 6 (also `MT Greek`) is the word, where
  the BSB has the word in column 5 and the word with marks in column 6. There are no text-critical marks,
  so there is no `wv`.
- The two `Parsing` columns are the same short code, in the Robinson style: `N-NSM` (case, number, gender),
  `T-NSM` for the article, `V-PAI-3S`, `V-2AAI-3S`, `CONJ`, `PREP`. The BSB's short codes put gender before
  number (`N-NMS`, `Art-NMS`). The MSB has no long form, so the build writes it from the code with
  `pipeline/robinson.py`, in the BSB's words and order for the same form: `Noun - Nominative Masculine
  Singular`, `Verb - Aorist Indicative Active - 3rd Person Singular`, `Personal / Possessive Pronoun -
  Genitive Masculine 3rd Person Singular` (no gender for a first or second person). Where the BSB's way is a
  choice and not just a spelling it is followed: a second aorist is `Aorist`; the passive of the present,
  imperfect, perfect and pluperfect is `Middle or Passive`, and of the aorist and future `Passive`; a
  deponent is `Middle`; `PRT-N` and `COND` are `Adverb` and `Conjunction`. The unchanging words the MSB
  calls `PRT`, `PRT-I`, `ADV`, `ADV-K`, `COND-K` and `CONJ-N` take the name the BSB gives that Strong's
  number most often (`Particle`, `Conjunction`, `Preposition`, `Adverb`). All 1,055 codes in the table are
  written out.
- Checked against the BSB: in the 121,647 places where both tables have the same Greek word with the same
  Strong's number in a verse, the MSB long form is exactly the BSB's in 119,320 (98.1%). Before the order
  and wording were matched it was 39,848 (32.8%). In none of the other 2,327 are the same words written in
  another order; they differ because the two tables analyse the word differently: no case in the MSB code
  for names and adjectives that do not change (880; the BSB gives a case from the verse), unchanging words
  named differently (308), voice, tense or mood (249), case, number or gender of a noun or adjective (245),
  pronouns (240), a comparative or superlative marked by only one table (235) and the article, where the
  BSB has a vocative the MSB code does not (170).
- `Translit` is a plain-letter scheme: lower case, no accents or breathings, one letter to each Greek letter
  (`η` is `h`, `ω` is `w`, `χ` is `c`, `θ` is `q`, a final `ς` is `v`): `Ἰησοῦ` is `ihsou`, `γενέσεως` is
  `genesewv`. The BSB writes `Iēsou`, `geneseōs`. The build spells every MSB word from its Greek in the BSB's
  way (`pipeline/greek.py`; it agrees with the BSB's own spelling for all but 15 of 19,685 different Greek
  words in the BSB table, and those 15 are words the BSB table writes with odd capitals).
- One row (Matthew 23:14) is shifted: its `Translit` cell holds the note `(23:13)` and its `Str Grk` cell
  holds `ouai`. The word is kept, without a key.
- The last row has the language `31051` where it should say `Greek`; it is padding.
- Where the MSB differs from the BSB in verses: it puts the doxology at Romans 14:24-26 and has nothing at
  16:25-27. The MSB text file (`msb.txt`) does the same. All other verse addresses are the same in the BSB
  table, the MSB table and the three text files (31,102 each).

### Where `t.bsb` comes from

The BSB table is in pieces, so the verse can be put together from its words: leave out `-`, `. . .` and
`vvv`, take the brackets and braces off supplied words, and put the quote marks and punctuation where they
go. `python -m pipeline check` does this and compares with the publisher's text, `bsb.txt`: **31,101 of
31,102 verses are exactly the same.** The one verse that is not is Nehemiah 7:68, which has no words in the
table. Before the `End text` column was read, 29,252 matched, because closing quote marks are there.

So the text could come from either. `t.bsb` is taken from `bsb.txt`: it is the publisher's own text, it is
right for every verse including the one with no words, and the BLB and MSB texts are read the same way. The
words-from-the-table text is kept only as the check.

## Writing

Everything a reader sees is in plain words. A learner should understand the page: say "form" and spell it out
("Noun - Nominative Masculine Singular"), say "how it sounds", not "transliteration", in labels. Do not say
anywhere on the site or in the README what has or has not been tested.
