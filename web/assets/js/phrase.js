// Searching for several English words at once. No browser features used.
//
// How it works: every English word has the Hebrew and Greek words the BSB translates with it
// (data/search/en/), and every such word has its list of uses with the place of the word in the verse
// (data/word/<key>.<page>.json). A verse is a match when each word of the phrase is found in it.
// Very common words ("the", "and", "of") are not looked up that way: they would mean reading
// thousands of uses. They are checked in the verse's own text instead, when it is loaded.
import { wordingHasWord } from "./text.js";

// An English word with more uses than this is "very common" and is not used to find verses.
export const COMMON_USES = 2000;
// How much of an English word's uses to cover when looking through its Hebrew and Greek words.
export const COVER = 0.9;
export const MAX_KEYS_PER_WORD = 10;

// The words of what was typed, in order, as the BSB writes them: lower case, no punctuation.
export function phraseWords(input) {
  return (String(input).toLowerCase().replace(/[’‘]/g, "'").match(/[a-z]+(?:'[a-z]+)*/g) || []).filter((w) => w.length > 0);
}

// A verse's text as a list of words, for checking order.
export function textWords(text) {
  return phraseWords(String(text));
}

export function distinct(words) {
  return [...new Set(words)];
}

// infos: [{ tok, entries }] where entries is the data/search/en/ list for that word ([[key, count], ...]),
// or undefined/empty when the BSB never uses the word.
// Returns what to look up, what to leave to the verse's text, and what is not in the BSB at all.
export function planSearch(infos, common = COMMON_USES) {
  const rows = infos.map((i) => ({ tok: i.tok, entries: i.entries || [], total: (i.entries || []).reduce((a, e) => a + e[1], 0) }));
  const missing = rows.filter((r) => r.total === 0).map((r) => r.tok);
  const present = rows.filter((r) => r.total > 0);
  let sources = present.filter((r) => r.total < common);
  if (!sources.length && present.length) {
    // every word is common: use the rarest one or two
    sources = [...present].sort((a, b) => a.total - b.total).slice(0, 2);
  }
  const ignored = present.filter((r) => !sources.includes(r)).map((r) => r.tok);
  return { sources, ignored, missing };
}

// Which Hebrew and Greek words to read the uses of: the most used first, until most of the uses are covered.
export function pickKeys(entries, { cover = COVER, max = MAX_KEYS_PER_WORD } = {}) {
  const total = entries.reduce((a, e) => a + e[1], 0);
  const picked = [];
  let got = 0;
  for (const e of entries) {
    if (picked.length >= max || got >= cover * total) break;
    picked.push(e);
    got += e[1];
  }
  return { keys: picked, complete: got >= total };
}

// Do the words of the phrase come one after another in the text?
export function hasPhrase(text, words) {
  if (!words.length) return false;
  const t = ` ${textWords(text).join(" ")} `;
  return t.includes(` ${words.join(" ")} `);
}

export function hasAllWords(text, words) {
  const have = new Set(textWords(text));
  return words.every((w) => have.has(w));
}

// hits: Map word -> [place, ...] for one verse (the place of each use of that word in the verse).
// wordIndexes: Map word -> position of the word in the phrase.
// True when the words that were looked up appear in the verse in the phrase's order and close together.
export function inOrderNear(hits, wordIndexes) {
  const words = [...hits.keys()].sort((a, b) => wordIndexes.get(a) - wordIndexes.get(b));
  if (words.length < 2) return false;
  let ok = false;
  const walk = (i, prevPlace, prevIdx) => {
    if (ok) return;
    if (i === words.length) {
      ok = true;
      return;
    }
    const idx = wordIndexes.get(words[i]);
    for (const p of hits.get(words[i])) {
      if (i === 0 || (p >= prevPlace && p - prevPlace <= idx - prevIdx + 1)) walk(i + 1, p, idx);
    }
  };
  walk(0, 0, 0);
  return ok;
}

// A score for ordering results: higher is better.
//   4: the whole phrase is in the verse text, one word after another
//   2: the looked-up words are in order and close together in the verse
//   1: every word of the phrase is in the verse text (when the text is known)
export function scoreVerse({ near, text, words }) {
  let s = 0;
  if (near) s += 2;
  if (text !== undefined && text !== null) {
    if (hasPhrase(text, words)) s += 4;
    else if (hasAllWords(text, words)) s += 1;
  }
  return s;
}

// A verse whose text is known and lacks one of the phrase's words is not a match.
export function stillMatches(text, words) {
  return text === undefined || text === null || hasAllWords(text, words);
}

// Collect the verses found for each looked-up word. rowsByWord: Map word -> [[ref, place, written, form, wording], ...]
// Returns Map ref -> { ref, hits: Map word -> [place...] } for the verses that have every looked-up word.
export function intersectVerses(rowsByWord) {
  const perWord = [...rowsByWord.entries()].map(([w, rows]) => {
    const m = new Map();
    for (const r of rows) {
      if (!wordingHasWord(r[4], w)) continue;
      if (!m.has(r[0])) m.set(r[0], []);
      m.get(r[0]).push(r[1]);
    }
    return [w, m];
  });
  if (!perWord.length) return new Map();
  perWord.sort((a, b) => a[1].size - b[1].size);
  const out = new Map();
  for (const [ref, places] of perWord[0][1]) {
    const hits = new Map([[perWord[0][0], places]]);
    let all = true;
    for (let i = 1; i < perWord.length; i++) {
      const p = perWord[i][1].get(ref);
      if (!p) {
        all = false;
        break;
      }
      hits.set(perWord[i][0], p);
    }
    if (all) out.set(ref, { ref, hits });
  }
  return out;
}
