# Study

A free interlinear study tool for the Bible, at [study.solafide.dev](https://study.solafide.dev).

Look up a passage or a word and work with the Hebrew, Aramaic or Greek behind the English: each word's form,
its Strong's number, every other place it is used, how it is translated elsewhere, cross-references, and the
verse in three translations (the Berean Standard Bible, the Berean Literal Bible and the Majority Standard
Bible).

It is a static website. There are no accounts, no ads and no tracking. Everything in it is public domain or
openly licensed, and so is the site: the code is MIT, and the data files it builds are documented for anyone
to use.

Study is a [Sola Fide](https://solafide.dev) project.

## Building it

```sh
uv run python -m pipeline build
```

`docs/design.md` says how it is put together.

Options: `--base /study` builds for a site served from a sub-path, `--out DIR` writes somewhere other than
`dist/`, and `--sample` builds from the small sample in `fixtures/data/` with no downloads. A full build takes
under a minute and downloads the sources into `.cache/` the first time.

```sh
uv run python -m pipeline build --sample   # the sample only, no downloads
uv run python -m pipeline check            # how the verse text built from the words compares with the publisher's
uv run pytest                              # the tests
```

The data files are written up in [`docs/data.md`](docs/data.md).

## Working on the site

The site is plain HTML, CSS and JavaScript modules in `web/`, with no framework and no bundler. To see it on
this computer, with the sample data and no build:

```sh
uv run python web/dev_server.py
```

then open http://127.0.0.1:8000/john/1/. The server fills the page placeholders for any address in
`docs/design.md`. It is for development only; the real site is built by the command above.

The logic that does not need a browser (reading a reference such as `jn 3:16` or `1 cor 13`, matching a search,
ignoring accents and vowel points) is in `web/assets/js/refs.js`, `search.js` and `text.js`, which run in the
browser and under Node. Run its tests with Node 18 or newer, no packages needed:

```sh
node --test tests/web/*.test.mjs
```
