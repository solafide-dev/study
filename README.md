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
