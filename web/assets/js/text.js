// Plain-text helpers shared by the site and the tests. No browser features are used here.

// Fold a word so that accents, vowel points, capital letters and the different
// ways of writing the same sound do not matter when searching.
// "Λόγος", "λογος" and "ΛΟΓΟΣ" fold to the same text; so do "’ō·wr" and "owr".
export function fold(text) {
  return String(text)
    .normalize("NFC")
    .toLowerCase()
    .replace(/š/g, "sh")
    .replace(/ə/g, "e")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ς/g, "σ")
    .replace(/ך/g, "כ").replace(/ם/g, "מ").replace(/ן/g, "נ").replace(/ף/g, "פ").replace(/ץ/g, "צ")
    .replace(/[׃־’‘ʼʻʾʿ'`´·.\-‐‑–—]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// True when the text has Greek or Hebrew letters in it.
export function hasOriginalLetters(text) {
  return /[\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff]/.test(text);
}

// The words of a BSB wording: lower case, without the [ ] and { } marks that show supplied words.
export function wordingTokens(wording) {
  return String(wording)
    .toLowerCase()
    .replace(/[\[\]{}]/g, " ")
    .split(/[^a-z0-9'’-]+/)
    .map((t) => t.replace(/^['’-]+|['’-]+$/g, ""))
    .filter(Boolean);
}

// Does the BSB's wording for a word contain this English word?
export function wordingHasWord(wording, word) {
  const w = String(word).toLowerCase();
  return wordingTokens(wording).includes(w);
}

// The BSB's wording with its marks removed, and "-", ". . ." and "vvv" (no wording of its own) left empty.
export function plainWording(en) {
  if (en === undefined || en === null) return "";
  const s = String(en).trim();
  if (s === "-" || s === ". . ." || s === "vvv") return "";
  return s.replace(/[\[\]{}]/g, "").replace(/\s+/g, " ").trim();
}

// Cut text into pieces so an English word can be shown in bold.
// Returns [[text, isMatch], ...]. Matches whole words only, ignoring capitals.
export function splitHighlight(text, word) {
  return splitHighlightWords(text, [word]);
}

// The same for several words at once.
export function splitHighlightWords(text, words) {
  const s = String(text);
  const want = new Set(words.map((x) => String(x).toLowerCase()).filter(Boolean));
  if (!want.size) return s ? [[s, false]] : [];
  const out = [];
  const re = /[A-Za-z0-9'’-]+/g;
  let last = 0;
  let m;
  while ((m = re.exec(s))) {
    const tok = m[0].toLowerCase().replace(/^['’-]+|['’-]+$/g, "");
    if (want.has(tok)) {
      if (m.index > last) out.push([s.slice(last, m.index), false]);
      out.push([m[0], true]);
      last = m.index + m[0].length;
    }
  }
  if (last < s.length) out.push([s.slice(last), false]);
  return out;
}

// Escape text for putting inside HTML.
export function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
