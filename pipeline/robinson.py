"""Spell out the short parsing codes of the MSB table (Robinson style: `N-NSM`, `V-PAI-3S`).

The MSB table has only the short code. This gives the long form in exactly the wording and order the BSB
table uses for the same form: `Noun - Nominative Masculine Singular` (case, gender, number), `Verb - Aorist
Indicative Active - 3rd Person Singular`, `Personal / Possessive Pronoun - Genitive Masculine 3rd Person
Singular`. Where a part of a code is not known it is left as it is, so the reader can still see it.
"""

from __future__ import annotations

from collections import Counter
from typing import Callable

_CASE = {"N": "Nominative", "G": "Genitive", "D": "Dative", "A": "Accusative", "V": "Vocative"}
_NUMBER = {"S": "Singular", "P": "Plural"}
_GENDER = {"M": "Masculine", "F": "Feminine", "N": "Neuter"}
_PERSON = {"1": "1st Person", "2": "2nd Person", "3": "3rd Person"}
# The BSB does not tell a second aorist from an aorist, and so on.
_TENSE = {
    "P": "Present", "I": "Imperfect", "F": "Future", "A": "Aorist", "R": "Perfect", "L": "Pluperfect",
    "2F": "Future", "2A": "Aorist", "2R": "Perfect", "2L": "Pluperfect", "X": "",
}
# The BSB writes `Middle or Passive` for the passive forms of the present, imperfect, perfect and
# pluperfect, which look the same as the middle, and `Passive` or `Middle` for the aorist and future.
_VOICE = {"A": "Active", "M": "Middle", "D": "Middle", "X": ""}
_VOICE_LOOK_ALIKE = {"P": "Middle or Passive", "N": "Middle or Passive", "E": "Middle or Passive",
                     "O": "Middle or Passive", "Q": "Middle or Passive"}
_VOICE_DISTINCT = {"P": "Passive", "N": "Middle", "E": "Middle or Passive", "O": "Passive", "Q": "Passive"}
_MOOD = {
    "I": "Indicative", "S": "Subjunctive", "O": "Optative", "M": "Imperative", "N": "Infinitive",
    "P": "Participle", "R": "Participle",
}
_KIND = {
    "N": "Noun", "A": "Adjective", "T": "Article", "P": "Personal / Possessive Pronoun",
    "S": "Personal / Possessive Pronoun", "D": "Demonstrative Pronoun", "R": "Personal / Relative Pronoun",
    "K": "Personal / Relative Pronoun", "I": "Interrogative / Indefinite Pronoun",
    "X": "Interrogative / Indefinite Pronoun", "Q": "Interrogative / Indefinite Pronoun",
    "F": "Reflexive Pronoun", "C": "Personal / Reciprocal Pronoun",
}
# Words that do not change. Where the BSB names them by what the word is (`Adverb`) and not by the
# code, the code's own name is used here.
_WHOLE = {
    "CONJ": "Conjunction", "PREP": "Preposition", "ADV": "Adverb", "PRT": "Particle", "COND": "Conjunction",
    "INJ": "Interjection", "HEB": "Hebrew Word", "ARAM": "Aramaic Word", "PRT-N": "Adverb",
    "ADV-I": "Adverb", "ADV-N": "Adverb", "ADV-K": "Adverb", "ADV-S": "Adverb - Superlative",
    "ADV-C": "Adverb - Comparative", "CONJ-N": "Conjunction", "COND-K": "Conjunction",
    "PRT-I": "Interrogative Particle",
}
# These codes cover words that the BSB names in different ways, so for them the BSB's own name for the same
# Strong's number is used when there is one.
NAMED_BY_BSB = {"PRT", "PRT-I", "ADV", "ADV-K", "COND-K", "CONJ-N"}
_DEGREE = {"C": "Comparative", "S": "Superlative"}


class BsbNames:
    """Collects, from BSB words, the long form the BSB gives each Greek key whose words do not change."""

    def __init__(self) -> None:
        self._counts: dict[str, Counter] = {}

    def add(self, words) -> None:
        for word in words:
            key, long_ = word.get("k", ""), word.get("pl", "")
            if key.startswith("G") and long_ and " - " not in long_:
                self._counts.setdefault(key, Counter())[long_] += 1

    def names(self) -> dict[str, str]:
        return {key: c.most_common(1)[0][0] for key, c in self._counts.items()}


def make_long_form(names: dict[str, str] | None = None) -> Callable[[str, str], str]:
    """A function giving the long form of a short code (and the word's key, when known)."""

    def long_form_of(code: str, key: str = "") -> str:
        if names and key and code in NAMED_BY_BSB and key in names:
            return names[key]
        return long_form(code)

    return long_form_of


def _ending(letters: str, order: str) -> list[str] | None:
    tables = {"C": _CASE, "N": _NUMBER, "G": _GENDER, "P": _PERSON}
    if len(letters) != len(order):
        return None
    words = [tables[o].get(ch) for o, ch in zip(order, letters)]
    return None if None in words else words


def _join(kind: str, *rest: str) -> str:
    return " - ".join([kind, *[r for r in rest if r]])


def long_form(code: str) -> str:
    """The long form of a short code, or the code itself when its main part is not known."""
    if not code:
        return ""
    if code in _WHOLE:
        return _WHOLE[code]
    parts = code.split("-")
    head = parts[0]
    if head in _WHOLE:
        return _WHOLE[head]
    if head == "V":
        return _verb(parts[1:]) or code
    if head in _KIND:
        return _declined(head, parts[1:]) or _undeclined(head, parts[1:]) or code
    return code


def _undeclined(head: str, rest: list[str]) -> str:
    """Nouns and adjectives with no case in the code (`N-PRI`, `A-NUI`): the BSB gives them a case from the
    verse, which the code does not have."""
    if not rest:
        return ""
    names = {"PRI": "Proper Noun, Indeclinable", "LI": "Indeclinable", "NUI": "Indeclinable",
             "OI": "Indeclinable", "ABB": "Abbreviation"}
    return _join(_KIND[head], *[names.get(r, r) for r in rest])


def _declined(head: str, rest: list[str]) -> str:
    if not rest:
        return ""
    form, extras = rest[0], rest[1:]
    if head == "P" and form[:1] in "123":  # P-1GS: person, case, number (no gender)
        words = _ending(form, "PCN")
        if not words:
            return ""
        person, case, number = words
        fields = [case, person, number]
    elif head == "P":  # P-GSM: a third person pronoun
        words = _ending(form, "CNG")
        if not words:
            return ""
        case, number, gender = words
        fields = [case, gender, "3rd Person", number]
    elif head == "F":  # F-3ASM: person, case, number, gender
        words = _ending(form, "PCNG")
        if not words:
            return ""
        person, case, number, gender = words
        fields = [case, gender, person, number]
    elif head == "S":  # S-1SASF: owner's person and number, then case, number, gender
        words = _ending(form, "PNCNG")
        if not words:
            return ""
        person, _owner, case, number, gender = words
        fields = [case, gender, person, number]
    else:
        words = _ending(form, "CNG")
        if not words:
            return ""
        case, number, gender = words
        fields = [case, gender, number]
    degree = [_DEGREE[e] for e in extras if e in _DEGREE]
    return _join(_KIND[head], " ".join(fields), *degree)


def _verb(rest: list[str]) -> str:
    if not rest:
        return ""
    tvm = rest[0]
    tense = tvm[:2] if tvm[:1] == "2" else tvm[:1]
    tail = tvm[len(tense):]
    if len(tail) != 2 or tense not in _TENSE or tail[1] not in _MOOD:
        return ""
    voice, mood = tail
    if tense.lstrip("2") in "PILR":
        words = {**_VOICE, **_VOICE_LOOK_ALIKE}
    else:
        words = {**_VOICE, **_VOICE_DISTINCT}
    if voice not in words:
        return ""
    base = " ".join(w for w in (_TENSE[tense], _MOOD[mood], words[voice]) if w)
    if mood in "PR":
        words = _ending(rest[1], "CNG") if len(rest) > 1 else None
        if not words:
            return ""
        case, number, gender = words
        return _join("Verb", base, f"{case} {gender} {number}")
    if len(rest) > 1 and len(rest[1]) == 2 and rest[1][0] in _PERSON and rest[1][1] in _NUMBER:
        return _join("Verb", base, f"{_PERSON[rest[1][0]]} {_NUMBER[rest[1][1]]}")
    return _join("Verb", base)
