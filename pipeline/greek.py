"""How a Greek word sounds, in the spelling the BSB table uses for its transliteration (`Iēsou`, `huiou`).

The MSB table's own transliteration is a plain-letter scheme with no accents or breathings (`ihsou`), so
the MSB words are spelled here from the Greek instead, so that both texts read the same way.
"""

import unicodedata

_LETTERS = {
    "α": "a", "β": "b", "γ": "g", "δ": "d", "ε": "e", "ζ": "z", "η": "ē", "θ": "th", "ι": "i",
    "κ": "k", "λ": "l", "μ": "m", "ν": "n", "ξ": "x", "ο": "o", "π": "p", "ρ": "r", "σ": "s",
    "ς": "s", "τ": "t", "υ": "y", "φ": "ph", "χ": "ch", "ψ": "ps", "ω": "ō",
}
_VOWELS = "αεηιουω"
_NASAL_BEFORE = "γκξχ"
_ROUGH = "\u0314"


def spell(word: str) -> str:
    """The word's sound in Latin letters. Marks other than the rough breathing are not sounded."""
    # (character, is it a letter, marks on it), with marks kept with their letter.
    parts: list[list] = []
    for ch in unicodedata.normalize("NFD", word):
        if unicodedata.combining(ch) and parts and parts[-1][1]:
            parts[-1][2].add(ch)
        else:
            parts.append([ch, ch.isalpha(), set()])
    letters = [p for p in parts if p[1]]
    first = letters[0] if letters else None
    out: list[str] = []
    aspirate = False
    seen = 0
    for ch, is_letter, marks in parts:
        if not is_letter:
            if ch != "\u203f":  # the tie mark joining two words is not sounded
                out.append(ch)
            continue
        low = ch.lower()
        index, seen = seen, seen + 1
        prev = letters[index - 1][0].lower() if index else ""
        nxt = letters[index + 1][0].lower() if index + 1 < len(letters) else ""
        if _ROUGH in marks and low != "ρ" and index <= 1:
            aspirate = True
        if low == "γ" and nxt and nxt in _NASAL_BEFORE:
            sound = "n"
        elif low == "υ" and (prev and prev in "αεηοω" or nxt == "ι"):
            sound = "u"  # the second vowel of au, eu, ou, ēu, ōu; the first of ui
        elif low == "ρ" and _ROUGH in marks:
            sound = "rh"
        else:
            sound = _LETTERS.get(low, low)
        if ch != low:
            sound = sound[:1].upper() + sound[1:]
        out.append(sound)
    text = "".join(out)
    if aspirate:
        # The h goes first; a capital moves to it.
        if text[:1].isupper():
            text = "H" + text[:1].lower() + text[1:]
        else:
            text = "h" + text
    return text
