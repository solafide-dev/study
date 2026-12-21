// Working out what a search box entry means, and matching it. No browser features used.
import { fold, hasOriginalLetters } from "./text.js";
import { parseReference, referenceHref } from "./refs.js";

// "G3056", "g 3056", "H7225", "strong's g3056" -> "G3056". Otherwise null.
export function parseStrongs(input) {
  const m = /^\s*(?:strong'?s?\s*#?\s*)?([gh])\s*0*(\d{1,4})\s*$/i.exec(String(input));
  return m ? `${m[1].toUpperCase()}${Number(m[2])}` : null;
}

// What did the reader type?
//   { type: "reference", ref }      John 3:16, ps 23, 1 cor 13
//   { type: "strongs", key }        G3056
//   { type: "text", text }          light, logos, λόγος
//   { type: "empty" }
// A book's name on its own (ref.chapter === null) is also returned as a reference; the caller decides
// whether it is clear enough to go straight there.
export function classifyQuery(input, books) {
  const text = String(input ?? "").trim();
  if (!text) return { type: "empty" };
  const key = parseStrongs(text);
  if (key) return { type: "strongs", key };
  const ref = parseReference(text, books);
  if (ref) return { type: "reference", ref };
  return { type: "text", text };
}

// Prepare the list from search/keys.json for matching: folded copies of the form and the sound.
export function buildKeyIndex(keys) {
  return keys.map(([k, lemma, tr, gloss, n]) => ({
    k, lemma, tr, gloss, n,
    fl: fold(lemma),
    ft: fold(tr),
  }));
}

// Match an original word, typed in its own letters or in English letters.
// Exact matches first, then words that start with it, then words that contain it; most used first.
// `testament` is "OT", "NT" or anything else for both.
export function matchKeys(index, input, { limit = 50, testament = "" } = {}) {
  const q = fold(input);
  if (!q) return [];
  const own = hasOriginalLetters(input);
  const scored = [];
  for (const e of index) {
    if (testament === "OT" && e.k[0] !== "H") continue;
    if (testament === "NT" && e.k[0] !== "G") continue;
    const field = own ? [e.fl] : [e.ft];
    let rank = 9;
    for (const f of field) {
      if (f === q) rank = Math.min(rank, 0);
      else if (f.startsWith(q)) rank = Math.min(rank, 1);
      else if (q.length >= 3 && f.includes(q)) rank = Math.min(rank, 2);
    }
    if (rank < 9) scored.push([rank, e]);
  }
  scored.sort((a, b) => a[0] - b[0] || b[1].n - a[1].n);
  return scored.slice(0, limit).map((s) => s[1]);
}

// The words of an English query: lower case, letters only. "Let there be light!" -> [let, there, be, light]
export function englishWords(input) {
  return (String(input).toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g) || []);
}

// Which file in data/search/en/ holds this word: its first letter.
export function englishFileFor(word) {
  const c = String(word).charAt(0).toLowerCase();
  return /[a-z]/.test(c) ? c : null;
}

// Turn the entries for one English word ([[key, count], ...]) into the ones in the chosen part of the Bible.
export function filterKeysByTestament(entries, testament) {
  if (testament === "OT") return entries.filter(([k]) => k[0] === "H");
  if (testament === "NT") return entries.filter(([k]) => k[0] === "G");
  return entries;
}

// Where the search box should send the reader, or null when it should show results.
//   a reference with a chapter -> the passage;  a Strong's number -> the word;  anything else -> null
export function destinationFor(input, books, base = "") {
  const c = classifyQuery(input, books);
  if (c.type === "strongs") return `${base}/word/${c.key.toLowerCase()}/`;
  if (c.type === "reference" && c.ref.chapter !== null && !c.ref.problem) return referenceHref(c.ref, base);
  return null;
}

export function searchHref(input, base = "") {
  return `${base}/search/?q=${encodeURIComponent(String(input).trim())}`;
}
