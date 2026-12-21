# The data files

Study is built from data files, and you can use them yourself. They are plain JSON (UTF-8), served from the
site under `/data/`, for example https://study.solafide.dev/data/ch/john/1.json. They are not an API with
promises about stability; the shapes are described here.

To make your own copy, run `uv run python -m pipeline build`. It writes `dist/data/`. [Building Study](building.md)
says how.

## Words and terms

- **A key** is a Strong's number with a letter for its language: `G3056` (Greek), `H7225` (Hebrew). Aramaic
  words have Hebrew numbers. In an address or file name a key is lower case: `g3056`.
- **A reference** is `Book C:V`, with the book's name as in `books.json`: `1 John 4:8`. A range is
  `John 1:1-5` or `John 1:1-2:3`.
- **A book's slug** is its name in lower case with hyphens for spaces: `1-john`, `song-of-solomon`.
- A word's **form** is its short and long grammar description: `N-NMS`, `Noun - Nominative Masculine
  Singular`.
- "In BSB order" means the order of the English of the Berean Standard Bible, which is not the order of the
  original. Each word also says its place in the original order.

## `books.json`

The 66 books in Bible order.

```json
[{"slug": "genesis", "name": "Genesis", "t": "OT", "verses": [31, 25, 24]}]
```

`t` is `OT` or `NT`. `verses[i]` is the number of verses in chapter `i + 1`.

## `ch/<book>/<chapter>.json`

One chapter of the BSB interlinear: `ch/john/1.json`. There are 1,189 of them.

```json
{
  "book": "John", "slug": "john", "chapter": 1,
  "verses": [
    {
      "v": 1,
      "hdg": "The Beginning",
      "xr": ["Genesis 1:1-2", "Hebrews 11:1-3"],
      "t": {"bsb": "In the beginning was the Word, ...", "blb": "In [the] beginning was the Word, ...", "msb": "..."},
      "fn": ["Or comprehended"],
      "x": ["Genesis 1:1", "Proverbs 8:22"],
      "w": [
        {"o": 1, "w": "Ἐν", "tr": "En", "ps": "Prep", "pl": "Preposition", "k": "G1722", "en": "In", "p": ""}
      ]
    }
  ]
}
```

For each verse:

| Field | What |
| --- | --- |
| `v` | The verse number. |
| `hdg` | The section heading that starts at this verse. Left out when there is none. |
| `xr` | The BSB's own cross-references for that section. Left out when there are none. |
| `t` | The verse as plain text: `bsb` (Berean Standard Bible), `blb` (Berean Literal Bible, a draft) and `msb` (Majority Standard Bible). `msb` is missing from Romans 16:25-27, because the MSB has that passage at Romans 14:24-26. |
| `fn` | The BSB's footnotes, as plain text. Left out when there are none. |
| `x` | Cross-references for the verse from an open cross-reference set, best first, at most 20. Left out when there are none. |
| `w` | The words, in BSB order. Empty for Nehemiah 7:68, which has no words in the source table. |

For each word:

| Field | What |
| --- | --- |
| `o` | Its place in the original order within the verse, from 1. |
| `w` | The word as written. |
| `wv` | The same with the marks that show where manuscripts differ. Only when it is different from `w`. |
| `tr` | How it sounds, in Latin letters. |
| `ps`, `pl` | Its form, short and long. |
| `k` | Its key. Left out for the few words with no Strong's number. |
| `en` | What the BSB made of it, as the table has it. `-` means not translated; `. . .` and `vvv` mean translated together with a neighbour. `[the]` is a word supplied by the translators and `{has}` is a word the translators added. |
| `p` | Punctuation after it. |
| `bq`, `eq` | Quote marks before and after it. Only when there are some. |
| `l` | `"A"` on an Aramaic word. |

To read a verse in English, join `bq`, `en` (without `-`, `. . .` and `vvv`, and without the brackets and
braces) and `p`, `eq` for each word in order. The verse's `t.bsb` is already that.

Hebrew and Aramaic are written right to left; a reader that shows the words of a Hebrew verse in original
order should run them from right to left.

## `msb/<book>/<chapter>.json`

The Majority Standard Bible interlinear, New Testament only (260 files). It is the same shape as the BSB
chapter file without `t`, `x` and `xr`. The words are the Greek of the majority of manuscripts; `en` is the
MSB's English. It has the MSB's own chapters and verses, so `msb/romans/14.json` has 26 verses and
`msb/romans/16.json` has 24.

The MSB table gives only a short form code, in a different style from the BSB's (`N-NSM`, where the BSB
writes `N-NMS`). `pl` is written out from that code so that it reads as the BSB's does for the same form (`Noun - Nominative Masculine Singular`), and `tr` is spelled from the Greek in the BSB's way.

## `word/<key>.json` and `word/<key>.<page>.json`

One word (one Strong's number): `word/g3056.json`.

```json
{
  "k": "G3056", "lemma": "λόγος", "tr": "logos", "gloss": "word",
  "def": "a word, speech, divine utterance, analogy", "src": "strongs",
  "n": 331, "verses": 318,
  "r": [["word", 124], ["words", 51], ["message", 30]],
  "pages": 1
}
```

`lemma`, `tr`, `gloss`, `def` and `src` come from a dictionary and are left out for a key it does not have. `src` says where they come from: `strongs+step` is Strong's definition with a short meaning and sound from STEP Bible, and `strongs` is Strong's alone.
`n` is how many times the word is used and `verses` is in how many verses. `r` is every way the BSB
translates it, with its count, most common first. `pages` is how many files of uses there are.

The uses are in `word/g3056.1.json`, `word/g3056.2.json` and so on, at most 2,000 to a file, in Bible order:

```json
[["John 1:1", 5, "Λόγος", "N-NMS", "Word"]]
```

Each is the reference, the word's place in the verse in BSB order (from 1), the word as written, its short
form, and the BSB's wording for it.

There are 13,876 keys (5,337 Greek and 8,539 Hebrew), and 27,807 files with their pages of uses.

## `search/keys.json`

Every key, to search by Strong's number or by an original word:

```json
[["G3056", "λόγος", "logos", "word", 331]]
```

The key, its dictionary form, how it sounds, a short meaning and how many times it is used. Greek keys come
first, then Hebrew, each in number order.

## `search/en/<letter>.json`

English words to the keys the BSB translates with them. One file for each first letter.

```json
{"light": [["H216", 91], ["G5457", 65]]}
```

The words are lower case, taken from the BSB's wording of each word with the brackets and braces removed.
Each pair is a key and how many times that key's wording contains the word, most first.

## Where the data came from

| Data | Source | License |
| --- | --- | --- |
| The words, their forms, Strong's numbers, wording, headings, footnotes and cross-references in `ch/` | Berean Standard Bible translation tables, https://bereanbible.com/bsb_tables.tsv | Public domain |
| `t.bsb` | Berean Standard Bible text, https://bereanbible.com/bsb.txt | Public domain |
| `t.blb` | Berean Literal Bible (draft), https://literalbible.com/blb.txt | Public domain |
| `msb/` | Majority Standard Bible New Testament tables, https://majoritybible.com/msb_nt_tables.tsv | Public domain |
| `t.msb` | Majority Standard Bible text, https://majoritybible.com/msb.txt | Public domain |
| `word/` and `search/` | Made by the build from the tables above | Public domain, with the sources |
| `lemma`, `tr`, `gloss`, `def` in `word/` | Strong's dictionary of 1890, with short meanings and how a word sounds from the STEP Bible lexicons; see [Sources and licenses](sources.md) | Public domain, CC0 and CC BY 4.0 |
| `x` in `ch/` | OpenBible.info cross-references; see [Sources and licenses](sources.md) | CC BY 4.0 |

The Berean and Majority texts and tables were dedicated to the public domain on April 30, 2023
(https://berean.bible/terms.htm). [Sources and licenses](sources.md) quotes each license with its address and the date it was
read.

## Size

A full build writes about 133 MB of data in about 29,000 files: the BSB chapters are 82 MB, the MSB chapters
18 MB, the word files 31 MB and the search files 3 MB. The largest single file is `search/keys.json`
(880 KB).
