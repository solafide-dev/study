"""What is collected about each Strong's number while the chapters go by, and the files made from it."""

from __future__ import annotations

import math
import re
from collections import Counter

from .util import book_slug, split_ref

PAGE_SIZE = 2000
SKIP_WORDINGS = {"-", ". . .", "vvv", ""}
_SUPPLIED = re.compile(r"[\[\]{}]")
_ENGLISH_WORD = re.compile(r"[a-z][a-z’'…-]*")
_EDGES = re.compile(r"^[^a-z]+|[^a-z…]+$")


class WordIndex:
    def __init__(self) -> None:
        self.uses: dict[str, list[tuple]] = {}
        self.renderings: dict[str, Counter] = {}
        self.forms: dict[str, Counter] = {}
        self.sounds: dict[str, dict[str, str]] = {}
        self.verse_counts: dict[str, int] = {}
        self._last_verse: dict[str, str] = {}
        self.english: dict[str, dict[str, Counter]] = {}

    def add_verse(self, ref: str, words: list[dict]) -> None:
        for place, word in enumerate(words, 1):
            key = word.get("k")
            if not key:
                continue
            wording = word["en"]
            self.uses.setdefault(key, []).append((ref, place, word["w"], word["ps"], wording))
            if self._last_verse.get(key) != ref:
                self._last_verse[key] = ref
                self.verse_counts[key] = self.verse_counts.get(key, 0) + 1
            if wording not in SKIP_WORDINGS:
                self.renderings.setdefault(key, Counter())[wording.lower()] += 1
            self.forms.setdefault(key, Counter())[word["w"]] += 1
            self.sounds.setdefault(key, {}).setdefault(word["w"], word["tr"])
            for token in _SUPPLIED.sub("", wording).lower().split():
                token = _EDGES.sub("", token)  # quote marks and dashes at either end are not part of the word
                if _ENGLISH_WORD.fullmatch(token):
                    counts = self.english.setdefault(token[0], {}).setdefault(token, Counter())
                    counts[key] += 1

    # ---- the files

    def keys(self) -> list[str]:
        """Every key, Greek first and then Hebrew, each in number order."""
        return sorted(self.uses, key=lambda k: (k[0] != "G", int(k[1:])))

    def pages(self, key: str) -> int:
        return math.ceil(len(self.uses[key]) / PAGE_SIZE)

    def common_form(self, key: str) -> str:
        return self.forms[key].most_common(1)[0][0]

    def top_rendering(self, key: str) -> str:
        top = self.renderings.get(key)
        return top.most_common(1)[0][0] if top else ""

    def word_file(self, key: str, entry: dict | None) -> dict:
        out: dict = {"k": key}
        for field in ("lemma", "tr", "gloss", "def", "src"):
            if entry and entry.get(field):
                out[field] = entry[field]
        out["n"] = len(self.uses[key])
        out["verses"] = self.verse_counts[key]
        out["r"] = [[w, n] for w, n in self.renderings.get(key, Counter()).most_common()]
        out["pages"] = self.pages(key)
        return out

    def use_pages(self, key: str):
        uses = self.uses[key]
        for page in range(self.pages(key)):
            yield page + 1, [list(u) for u in uses[page * PAGE_SIZE : (page + 1) * PAGE_SIZE]]

    def search_keys(self, lexicon: dict) -> list[list]:
        rows = []
        for key in self.keys():
            entry = lexicon.get(key) or {}
            form = self.common_form(key)
            rows.append([
                key,
                entry.get("lemma") or form,
                entry.get("tr") or self.sounds[key][form],
                entry.get("gloss") or self.top_rendering(key),
                len(self.uses[key]),
            ])
        return rows

    def english_files(self) -> dict[str, dict]:
        return {
            letter: {word: [[k, n] for k, n in counts.most_common()] for word, counts in sorted(words.items())}
            for letter, words in sorted(self.english.items())
        }


def use_link(base: str, ref: str, place: int) -> str:
    """The address of a use: the chapter at the verse with the word selected."""
    book, chapter, verse = split_ref(ref)
    return f"{base}/{book_slug(book)}/{chapter}/#v{verse}.{place}"
