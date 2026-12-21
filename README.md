# Study

**A free interlinear Bible study tool. [Open Study at study.solafide.dev](https://study.solafide.dev).**

The Bible was written in Hebrew, Aramaic and Greek. Study shows you those words, one at a time, under the
English you read. Pick a passage, and every word of the original sits in a small card with its English beside
it. Select a word and you see what it is, what it means, and every other place it is used.

You do not need to know Hebrew or Greek. Study explains each part in plain words.

## What you can do with it

- **Read a passage word by word.** Each word shows the original, how it sounds, its grammar spelled out
  ("Noun - Nominative Masculine Singular"), its Strong's number and the English the Berean Standard Bible used
  for it.
- **Look up a word.** Search for a Strong's number (`G3056`), a Greek or Hebrew word in its own letters or in
  English letters (`λόγος`, `logos`), or an English word (`light`), and see every place it is used and every way
  it is translated.
- **Follow a word through the Bible.** Each word has its own page that lists every use, book by book.
- **Compare translations.** Each verse is shown in the Berean Standard Bible, the Berean Literal Bible and the
  Majority Standard Bible. In the New Testament you can also read the Majority Standard Bible as its own
  interlinear.
- **Follow cross-references.** Each verse lists other passages that speak to it, best first.
- **Share a link** to a verse or a word, and read it in a light or a dark theme, on a computer or a phone.

## What it is built from

Everything in Study is public domain or openly licensed:

- The Berean Standard Bible, the Berean Literal Bible and the Majority Standard Bible, with the word-by-word
  tables behind them, are in the public domain.
- The dictionary is James Strong's of 1890 (public domain), with short meanings from STEP Bible (CC BY 4.0).
- The cross-references are from OpenBible.info (CC BY 4.0).

Each source, its license and its credit line are in [Sources and licenses](docs/sources.md).

## Free and open

There are no accounts, no ads and no tracking. Study loads nothing from other sites, not even fonts. The only
thing it remembers is your own settings, and they stay in your browser.

The code is open (MIT) and so is the data. The files the site reads are plain JSON, and
[The data files](docs/data.md) describes each one, so you can use them in your own project. The code is at
[github.com/solafide-dev/study](https://github.com/solafide-dev/study).

Study is a [Sola Fide](https://solafide.dev) project.

## The documentation

### Using it

| Guide | What it covers |
| --- | --- |
| [Using Study](docs/using.md) | Searching, reading a passage word by word, the three views, the study panel, translations, a word's own page, cross-references, sharing a link, and using Study on a phone. Two worked examples. |

### The data

| Guide | What it covers |
| --- | --- |
| [Sources and licenses](docs/sources.md) | Every source Study uses, what its license says, how it is credited, and the sources that were looked at and not used. |
| [The data files](docs/data.md) | Every JSON file the site reads, field by field, for anyone who wants to use the data. |

### Working on it

| Guide | What it covers |
| --- | --- |
| [Building Study](docs/building.md) | Running the tests, building the site on your own computer, how it is published, what to do when a source file changes, and how the repository is laid out. |
