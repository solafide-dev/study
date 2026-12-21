"""Spell out the short parsing codes of the MSB table (Robinson style: `N-NSM`, `V-PAI-3S`).

The MSB table has only the short code. This gives the long form in the wording the BSB table uses
(`Noun - Nominative Singular Masculine`). Where a part of a code is not known it is left as it is, so the
reader can still see it.
"""

_CASE = {"N": "Nominative", "G": "Genitive", "D": "Dative", "A": "Accusative", "V": "Vocative"}
_NUMBER = {"S": "Singular", "P": "Plural"}
_GENDER = {"M": "Masculine", "F": "Feminine", "N": "Neuter"}
_PERSON = {"1": "1st Person", "2": "2nd Person", "3": "3rd Person"}
_TENSE = {
    "P": "Present", "I": "Imperfect", "F": "Future", "A": "Aorist", "R": "Perfect", "L": "Pluperfect",
    "2F": "Second Future", "2A": "Second Aorist", "2R": "Second Perfect", "2L": "Second Pluperfect",
    "X": "",
}
_VOICE = {
    "A": "Active", "M": "Middle", "P": "Passive", "E": "Middle or Passive", "D": "Middle Deponent",
    "N": "Passive Deponent", "O": "Impersonal Active", "Q": "Impersonal Passive", "X": "",
}
_MOOD = {
    "I": "Indicative", "S": "Subjunctive", "O": "Optative", "M": "Imperative", "N": "Infinitive",
    "P": "Participle", "R": "Imperative-sense Participle",
}
_KIND = {
    "N": "Noun", "A": "Adjective", "T": "Article", "P": "Personal Pronoun", "D": "Demonstrative Pronoun",
    "R": "Relative Pronoun", "I": "Interrogative Pronoun", "X": "Indefinite Pronoun",
    "F": "Reflexive Pronoun", "K": "Correlative Pronoun", "S": "Possessive Pronoun",
    "C": "Reciprocal Pronoun", "Q": "Correlative / Interrogative Pronoun",
}
_WHOLE = {
    "CONJ": "Conjunction", "PREP": "Preposition", "ADV": "Adverb", "PRT": "Particle", "COND": "Conditional",
    "INJ": "Interjection", "HEB": "Hebrew Word", "ARAM": "Aramaic Word",
}
_SUFFIX = {
    "N": "Negative", "I": "Interrogative", "S": "Superlative", "C": "Comparative", "K": "Contracted with kai",
    "P": "Person", "T": "Title", "LI": "Location", "PRI": "Proper Noun, Indeclinable", "OI": "Indeclinable",
    "NUI": "Indeclinable", "ABB": "Abbreviation", "ATT": "Attic", "M": "Middle Significance",
    "A": "Attic",
}


def _ending(letters: str, order: str) -> list[str] | None:
    """Words for the letters of case, number and gender (in the order `order`, e.g. `CNG`)."""
    tables = {"C": _CASE, "N": _NUMBER, "G": _GENDER, "P": _PERSON}
    if len(letters) != len(order):
        return None
    words = [tables[o].get(ch) for o, ch in zip(order, letters)]
    return None if None in words else words


def long_form(code: str) -> str:
    """The long form of a short code, or the code itself when its main part is not known."""
    if not code:
        return ""
    parts = code.split("-")
    head = parts[0]
    if code in _WHOLE:
        return _WHOLE[code]
    if head in _WHOLE:
        return _join(_WHOLE[head], [_SUFFIX.get(s, s) for s in parts[1:]])
    if head == "V":
        return _verb(parts[1:]) or code
    if head in _KIND:
        words = _declined(head, parts[1:])
        if words:
            return words
        # Without a case, such as `N-PRI`, the name's whole description is in the suffix.
        return _join(_KIND[head], [_SUFFIX.get(s, s) for s in parts[1:]])
    return code


def _join(kind: str, rest: list[str]) -> str:
    return " - ".join([kind, *[r for r in rest if r]])


def _declined(head: str, rest: list[str]) -> str:
    if not rest:
        return ""
    form, extras = rest[0], rest[1:]
    # Personal, reflexive, possessive pronouns put the person first; possessives also give the owner's number.
    order = {
        "P": "PCN" if form[:1] in "123" else "CNG",
        "F": "PCNG", "S": "PNCNG",
    }.get(head, "CNG")
    words = _ending(form, order)
    if words is None:
        return ""
    if head == "S":
        words = [f"{words[0]} Possessor {words[1]}", *words[2:]]
    return _join(_KIND[head], [" ".join(words), *[_SUFFIX.get(e, e) for e in extras]])


def _verb(rest: list[str]) -> str:
    if not rest:
        return ""
    tvm = rest[0]
    tense = tvm[:2] if tvm[:1] == "2" else tvm[:1]
    tail = tvm[len(tense):]
    if len(tail) != 2 or tense not in _TENSE or tail[0] not in _VOICE or tail[1] not in _MOOD:
        return ""
    voice, mood = tail
    base = " ".join(w for w in (_TENSE[tense], _MOOD[mood] if mood != "N" else "Infinitive", _VOICE[voice]) if w)
    if mood in "PR":
        form = rest[1] if len(rest) > 1 else ""
        words = _ending(form, "CNG")
        if words:
            return _join("Verb", [base, " ".join(words), *[_SUFFIX.get(e, e) for e in rest[2:]]])
        return ""
    if len(rest) > 1 and len(rest[1]) == 2 and rest[1][0] in _PERSON and rest[1][1] in _NUMBER:
        who = f"{_PERSON[rest[1][0]]} {_NUMBER[rest[1][1]]}"
        return _join("Verb", [base, who, *[_SUFFIX.get(e, e) for e in rest[2:]]])
    return _join("Verb", [base, *[_SUFFIX.get(e, e) for e in rest[1:]]])
