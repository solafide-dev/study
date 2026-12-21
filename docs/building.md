# Building Study

This guide is for someone who wants to run Study on their own computer, change it, or understand how it is
published. If you only want to use Study, open [study.solafide.dev](https://study.solafide.dev) and read
[Using Study](using.md).

Study is a static website. A Python program (the **pipeline**) reads the sources, writes the pages and the
JSON data files, and the browser does the rest with plain JavaScript. There is no server and no framework.

## What you need

- [uv](https://docs.astral.sh/uv/), which runs Python for the project. The project needs Python 3.12 or newer,
  and uv fetches it. Use `uv run ...` for every Python command here, not `python`.
- [Node](https://nodejs.org/) 18 or newer, for the tests of the browser code. No packages are installed.
- About 150 MB of disk for the downloaded sources, and room for the built site. Its data files alone are about
  133 MB, in about 29,000 files.
- A network connection the first time, to download the sources.

Run every command from the top folder of the repository.

## Building the site

```sh
uv run python -m pipeline build
```

This downloads the source files into `.cache/` the first time and writes the whole site into `dist/`. It
takes about two minutes after the downloads. It writes 1,189 chapter pages, a page for each book and for each
of the 13,876 Strong's numbers, and about 29,000 data files.

To see it, serve `dist/` with any static file server, for example:

```sh
uv run python -m http.server 8000 --directory dist
```

and open http://127.0.0.1:8000/.

Useful options:

- `--base /study` writes the site for a sub-path, such as `https://solafide-dev.github.io/study/`. Every link
  and every data address goes through this one setting.
- `--out DIR` writes to a folder other than `dist/`.
- `--sample` builds from the small sample in `fixtures/data/` with no downloads. It has John 1 and Genesis 1,
  and no dictionary or cross-references. It takes a second.

```sh
uv run python -m pipeline build --sample
```

This command checks the build's work: it puts each verse's text back together from the words and compares it
with the publisher's own text.

```sh
uv run python -m pipeline check
```

It lists the verses that differ. At the moment that is one of 31,102, Nehemiah 7:68, which has no words in the
source table.

## Working on the site

The pages and scripts are in `web/`: plain HTML, CSS and JavaScript modules. To see them with the sample data
without building, run the development server:

```sh
uv run python web/dev_server.py
```

and open http://127.0.0.1:8000/john/1/. It fills the page placeholders for every address the site has, serves
`web/assets/` as it is, and serves `fixtures/data/` as `/data/`. It has options `--port`, `--host` and `--data`.
It is for working on the site only; the real site is made by `pipeline build`.

Each page is a template in `web/` with placeholders such as `{{base}}` and `{{title}}`. The build stamps a copy
of the template at every address. The addresses, the placeholders and the shape of every data file are in
[the design](https://github.com/solafide-dev/study/blob/main/docs/design.md), and the data files are described
in [The data files](data.md). If you change a shape or an address, change both in the same piece of work.

## The tests

```sh
uv run pytest
node --test tests/web/*.test.mjs
```

The first runs the tests of the pipeline. Some of them use the real downloaded sources and are skipped when
`.cache/` does not have them. The second runs the tests of the browser code that does not need a browser: reading
a reference such as `jn 3:16`, matching a search, and ignoring accents and vowel points. It needs the file names
spelled out as shown, not a folder name.

## How it is published

The site is published to GitHub Pages by `.github/workflows/site.yml`. A push to `main` does this:

1. Installs uv and Node, and restores the downloaded sources from GitHub's cache.
2. **Tests:** runs both test commands above.
3. **Builds:** runs `pipeline build` with the base path GitHub Pages gives it, and uploads `dist/`.
4. **Publishes** the upload to GitHub Pages, at https://study.solafide.dev.

A failed test or a failed build stops before the last step, so the live site stays as it was. The workflow can
also be started by hand from the repository's Actions page. A pull request or a push to another branch does not
publish anything.

The cache of downloaded sources is keyed on the files in `pipeline/sources/` and `pipeline/fetch.py`, so a
change to any reader or to a recorded size and checksum starts a fresh download.

## When a source file changes at its publisher

Every outside file Study builds from is recorded in the code with its address, its size and its sha256. The
code that reads the file was written for that one file, with its columns in a certain order. If the publisher
changes the file, reading it blindly could give wrong data, so the build stops.

When a file is downloaded, `pipeline/fetch.py` checks it. If the size or the sha256 is different, the build
stops with a message like this, and exits with a failure:

```
The BSB tables file has changed: https://bereanbible.com/bsb_tables.tsv has sha256 ...; it was ...
The reader for it was written for the old file. Read the new one, then update the size and sha256 in
pipeline/sources/ and anything in the reader that no longer fits.
```

The dictionary (`pipeline/sources/lexicon.py`) and the cross-references (`pipeline/sources/xrefs.py`) check
their own files in the same way, and stop with a message that names the file, its address, and the size and
sha256 expected and found.

On a computer that already has the file in `.cache/`, the build checks the saved copy and does not ask the
publisher again. On GitHub, the saved copy is kept until the cache key changes (see above). A change is found
the next time the file is downloaded.

What to do:

1. Read the message. It says which source and its address. On GitHub a failed build is not published, so the
   live site is as it was.
2. Download the new file yourself into an empty folder and look at it. Compare it with the old reader in
   `pipeline/sources/`: the columns, the format, the encoding.
3. **Read the license again** at the source, as `docs/sources.md` says it was read. If it is no longer public
   domain or openly licensed in the way the guide records, Study must stop using it.
4. If the file is fine, change the reader if it needs it, then put the new size and sha256 in the same
   module: `size=` and `sha256=` in the `Source(...)` for the tables and the texts, or in the table at the top
   of `lexicon.py` and `xrefs.py` for the dictionary and the cross-references. Update the date in
   `docs/sources.md`.
5. Delete the old copy from `.cache/` so the new one is downloaded and checked. Run the tests, then build.

You can find the size and checksum of a file with `sha256sum FILE` and `wc -c FILE`, or with
`Get-FileHash FILE` and `(Get-Item FILE).Length` in PowerShell.

The dictionary files from GitHub are pinned to a particular commit of their repositories, so they do not
change. OpenBible.info's cross-reference file is not versioned, and is the one most likely to change.

## How the repository is laid out

| Path | What |
| --- | --- |
| `README.md` | The front page. |
| `docs/` | These guides: `using.md`, `building.md`, `data.md`, `sources.md`, and `design.md`, the contract the builders work to. |
| `pipeline/` | The Python program that builds the site. `cli.py` is the command line, `build.py` the build, `fetch.py` the download and check. |
| `pipeline/sources/` | One module for each outside source: the BSB and MSB tables, the three texts, the dictionary and the cross-references. |
| `web/` | The site: one HTML template for each kind of page, `assets/` with the CSS and the JavaScript modules, and the development server. |
| `fixtures/data/` | A small real sample of the data files, in the exact shapes the site reads. |
| `tests/pipeline/` | Tests of the pipeline, run with pytest. |
| `tests/web/` | Tests of the browser code, run with Node. |
| `design/mocks/` | The approved page designs, as working HTML pages. |
| `.github/workflows/site.yml` | The test, build and publish steps. |
| `.cache/` | The downloaded sources and the working files. Not in the repository. |
| `dist/` | The built site. Not in the repository. |

Downloaded source files, `.cache/` and `dist/` are never committed.

## The rules the code keeps

- Only public-domain or openly licensed data goes in, and each license is read at its source and written in
  [Sources and licenses](sources.md).
- The site loads nothing from another site, and sets no cookies. There is no tracking.
- No JavaScript framework and no bundler.
- The pages and the documentation use plain words, for a reader who is learning.
