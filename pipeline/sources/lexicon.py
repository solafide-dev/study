"""The dictionary: one entry for each Strong's number, H1..H8674 and G1..G5624.

Three downloads, all read at their source (see docs/sources.md):

* Strong's Greek dictionary (1890) with real Greek letters, CC0, from morphgnt/strongs-dictionary-xml.
  Gives the Greek dictionary form, the definition, and a fallback gloss.
* Strong's Hebrew dictionary (1890) from the Open Scriptures Hebrew Lexicon, CC BY 4.0 on top of a
  public-domain text. Gives the Hebrew dictionary form (with vowel points), the definition, and a fallback gloss.
* The STEPBible TBESG and TBESH lexicons, CC BY 4.0. Only the short gloss and how the word sounds are
  taken from these. Their longer "Meaning" text for Hebrew is NOT used (it carries a separate permission
  condition from Online Bible).

Output: `.cache/build/lexicon.json`, `{"G3056": {"lemma", "tr", "gloss", "def", "src"}}`.

Run by itself with `uv run python -m pipeline.sources.lexicon`.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

# Each file is pinned to a commit of its repository, with the size and sha256 it had on 2026-12-20.
_STEP = "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/5de0a47f35f0fc13dfe1430d104e5db8a4285f9c/Lexicons/"
SOURCES = {
    "strongs-greek.xml": {
        "url": "https://raw.githubusercontent.com/morphgnt/strongs-dictionary-xml/"
        "dd6758b82f46b620804a8ea677d715844679eea1/strongsgreek.xml",
        "size": 2369537,
        "sha256": "91474213b208a4e487d35f85c10e5c90737acc69082dad15dec5431406003545",
    },
    "strongs-hebrew.xml": {
        "url": "https://raw.githubusercontent.com/openscriptures/HebrewLexicon/"
        "21c9add13bc727d3a951361778e97e3ff7afd1ce/HebrewStrong.xml",
        "size": 2749042,
        "sha256": "a628f4f89f8bdaf2483fd3faf1abc8653cc6717758dfc9f24beb7571d9bdd0c4",
    },
    "tbesg.txt": {
        "url": _STEP + urllib.parse.quote(
            "TBESG - Translators Brief lexicon of Extended Strongs for Greek - STEPBible.org CC BY.txt"
        ),
        "size": 4736983,
        "sha256": "734a5b64a1152f67604bf09d32f15c0ba537151961752fcf168087b41b4d93ea",
    },
    "tbesh.txt": {
        "url": _STEP + urllib.parse.quote(
            "TBESH - Translators Brief lexicon of Extended Strongs for Hebrew - STEPBible.org CC BY.txt"
        ),
        "size": 3288115,
        "sha256": "848eef2ac16753a43694897dbb9e8f266725e7cc9da4809f367ee5b990f05dbb",
    },
}

MAX_HEBREW = 8674
MAX_GREEK = 5624


# --- downloading ------------------------------------------------------------------------------------------


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def _check(path: Path, name: str, spec: dict) -> None:
    if path.stat().st_size != spec["size"] or _sha256(path) != spec["sha256"]:
        raise SystemExit(
            f"The source file {name} has changed from the one this build was written for.\n"
            f"  Address: {spec['url']}\n"
            f"  Expected: {spec['size']} bytes, sha256 {spec['sha256']}\n"
            f"  Found:    {path.stat().st_size} bytes, sha256 {_sha256(path)}\n"
            f"Read the source's license again, then update the size and sha256 in {Path(__file__).name}. "
            f"The file is kept at {path} for you to look at."
        )


def fetch(name: str, cache_dir: str | Path = ".cache") -> Path:
    """Download one source into `<cache_dir>/lexicon/` the first time, and check it every time."""
    spec = SOURCES[name]
    folder = Path(cache_dir) / "lexicon"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / name
    if not path.exists():
        print(f"Downloading {name} ...", file=sys.stderr)
        request = urllib.request.Request(spec["url"], headers={"User-Agent": "study-build"})
        part = path.with_suffix(path.suffix + ".part")
        with urllib.request.urlopen(request, timeout=120) as response, open(part, "wb") as out:
            while block := response.read(1 << 20):
                out.write(block)
        part.replace(path)
    _check(path, name, spec)
    return path


# --- reading the dictionaries -----------------------------------------------------------------------------


def _strip_ns(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _text(elem: ET.Element) -> str:
    """Plain text of an element: tags dropped, cross-references written as H24 / G25, Greek as letters."""
    parts: list[str] = []

    def walk(e: ET.Element) -> None:
        tag = _strip_ns(e.tag)
        if tag == "greek":
            parts.append(e.get("unicode", ""))
        elif tag == "pronunciation":
            parts.append(e.get("strongs", ""))
        elif tag == "strongsref":
            letter = "H" if e.get("language") == "HEBREW" else "G"
            parts.append(letter + str(int(e.get("strongs", "0") or 0)))
        elif tag == "w" and e.get("src"):
            parts.append(e.get("src", ""))
        else:
            parts.append(e.text or "")
            for child in e:
                walk(child)
        if e is not elem:
            parts.append(e.tail or "")

    walk(elem)
    return tidy(" ".join("".join(parts).split()))


def tidy(text: str) -> str:
    """Collapse white space, close up space before punctuation, drop a trailing semicolon or colon."""
    text = " ".join(text.split())
    text = re.sub(r"\s+([,;:.)])", r"\1", text)
    text = re.sub(r"\(\s+", "(", text)
    return text.strip().rstrip(";:").strip()


def _plain_sound(translit: str) -> str:
    """How a word sounds in plain letters: no stress marks, no syllable dots."""
    out = []
    for ch in unicodedata.normalize("NFD", translit):
        if ch in "\u0301\u0300\u0342":  # acute, grave, circumflex accents
            continue
        out.append(ch)
    text = unicodedata.normalize("NFC", "".join(out))
    return text.replace("\u02bc", "").replace("\u02bb", "").replace(".", "").replace("·", "").strip()


def parse_greek_strongs(path: Path) -> dict[str, dict]:
    entries: dict[str, dict] = {}
    for entry in ET.parse(path).getroot().iter("entry"):
        number = int(entry.get("strongs", "0"))
        if not 1 <= number <= MAX_GREEK:
            continue
        greek = entry.find("greek")
        lemma = greek.get("unicode", "") if greek is not None else ""
        translit = _plain_sound(greek.get("translit", "")) if greek is not None else ""
        definition = entry.find("strongs_def")
        derivation = entry.find("strongs_derivation")
        kjv = entry.find("kjv_def")
        kjv_text = _text(kjv).lstrip(":-").strip() if kjv is not None else ""
        d = _text(definition) if definition is not None else ""
        if not d and derivation is not None:
            d = _text(derivation)
        if not d:
            d = kjv_text
        entries[f"G{number}"] = {
            "lemma": lemma,
            "tr": translit,
            "def": d.rstrip("."),
            "fallback_gloss": _first_rendering(kjv_text),
        }
    return entries


def parse_hebrew_strongs(path: Path) -> dict[str, dict]:
    entries: dict[str, dict] = {}
    for entry in ET.parse(path).getroot().iter():
        if _strip_ns(entry.tag) != "entry":
            continue
        key = entry.get("id", "")
        m = re.fullmatch(r"H(\d+)", key)
        if not m or not 1 <= int(m.group(1)) <= MAX_HEBREW:
            continue
        kids = {_strip_ns(c.tag): c for c in entry}
        word = kids.get("w")
        lemma = "".join(word.itertext()).strip() if word is not None else ""
        translit = _plain_sound(word.get("xlit", "")) if word is not None else ""
        meaning = _text(kids["meaning"]) if "meaning" in kids else ""
        usage = _text(kids["usage"]) if "usage" in kids else ""
        source = _text(kids["source"]) if "source" in kids else ""
        if meaning:
            d = meaning
        elif source or usage:
            # Entries such as "(Aramaic) corresponding to H1: father" have no separate meaning.
            d = f"{source}: {usage}" if source and usage else (source or usage)
            if d.startswith("(Aramaic)"):
                d = "Aramaic" + d[len("(Aramaic)"):]
        else:
            d = ""
        gloss = None
        if "meaning" in kids:
            gloss = next((e for e in kids["meaning"].iter() if _strip_ns(e.tag) == "def"), None)
        fallback = _text(gloss) if gloss is not None else _first_rendering(usage)
        entries[key] = {
            "lemma": lemma,
            "tr": translit,
            "def": tidy(d).rstrip("."),
            "fallback_gloss": fallback,
        }
    return entries


def _first_rendering(text: str) -> str:
    """The first of the KJV's renderings, as a gloss of last resort: 'chief, (fore-)father' -> 'chief'."""
    first = re.split(r"[,;]", text, maxsplit=1)[0]
    first = re.sub(r"[()]|^\W+|[X×+]\s", "", first).strip(" .-")
    return first


def parse_step(path: Path, letter: str, top: int) -> dict[str, dict]:
    """STEPBible's lexicon: the first row for each number gives the gloss and how the word sounds."""
    entries: dict[str, dict] = {}
    pattern = re.compile(rf"{letter}(\d{{4}})[a-z]?")
    with open(path, encoding="utf-8-sig") as f:
        for line in f:
            cols = line.rstrip("\n").split("\t")
            if len(cols) < 7 or not pattern.fullmatch(cols[0]):
                continue
            number = int(cols[0][1:5])
            key = f"{letter}{number}"
            if key in entries or not 1 <= number <= top:
                continue
            entries[key] = {"tr": _plain_sound(cols[4]), "gloss": cols[6].strip()}
    return entries


# --- putting them together --------------------------------------------------------------------------------


def combine(strongs: dict[str, dict], step: dict[str, dict]) -> dict[str, dict]:
    """Definition and dictionary form from Strong's; gloss and sound from STEPBible when it has them."""
    out: dict[str, dict] = {}
    for key in sorted(strongs, key=lambda k: (k[0], int(k[1:]))):
        s = strongs[key]
        if not s["lemma"]:
            continue  # numbers Strong never used (G2717, G3203-G3302) have no entry
        t = step.get(key, {})
        gloss = t.get("gloss") or s["fallback_gloss"]
        entry = {
            "lemma": s["lemma"],
            "tr": t.get("tr") or s["tr"],
            "gloss": gloss,
            "def": s["def"] or gloss,
            "src": "strongs+step" if t.get("gloss") else "strongs",
        }
        out[key] = entry
    return out


def build(cache_dir: str | Path = ".cache") -> Path:
    """Download (once), check, and write `<cache_dir>/build/lexicon.json`. Returns that path."""
    cache = Path(cache_dir)
    strongs = parse_greek_strongs(fetch("strongs-greek.xml", cache))
    strongs.update(parse_hebrew_strongs(fetch("strongs-hebrew.xml", cache)))
    step = parse_step(fetch("tbesg.txt", cache), "G", MAX_GREEK)
    step.update(parse_step(fetch("tbesh.txt", cache), "H", MAX_HEBREW))
    lexicon = combine(strongs, step)
    target = cache / "build" / "lexicon.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    with open(target, "w", encoding="utf-8") as f:
        json.dump(lexicon, f, ensure_ascii=False, separators=(",", ":"))
    return target


if __name__ == "__main__":
    print(build())
