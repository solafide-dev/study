# Sample data

`data/` here is a small, real sample of what the build writes to `dist/data/`, in the shapes given in
`docs/design.md`: every book in `books.json`, the chapters John 1 and Genesis 1, and a word file for every
word in those two chapters.

What the sample leaves out:

- There is no dictionary in it, so word files have no `lemma`, `tr`, `gloss` or `def`.
- There are no `x` cross-references on verses.
- There is no `data/msb/`.
- Words with more than 4,000 uses have only their first two pages of uses, though `pages` gives the real number.
- `search/keys.json` and `search/en/` cover only the words in the two chapters.
