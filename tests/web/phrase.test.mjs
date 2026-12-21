import test from "node:test";
import assert from "node:assert/strict";
import {
  phraseWords, planSearch, pickKeys, hasPhrase, hasAllWords, inOrderNear, scoreVerse, stillMatches, intersectVerses,
} from "../../web/assets/js/phrase.js";
import { splitHighlightWords } from "../../web/assets/js/text.js";

test("the words of a phrase", () => {
  assert.deepEqual(phraseWords("In the beginning"), ["in", "the", "beginning"]);
  assert.deepEqual(phraseWords("the LORD is my shepherd"), ["the", "lord", "is", "my", "shepherd"]);
  assert.deepEqual(phraseWords("God’s love, one-another!"), ["god's", "love", "one", "another"]);
  assert.deepEqual(phraseWords("  "), []);
});

test("very common words are left to the verse text", () => {
  const e = (n) => [["G1", n]];
  const plan = planSearch([
    { tok: "in", entries: e(10841) }, { tok: "the", entries: e(57397) }, { tok: "beginning", entries: e(91) },
  ]);
  assert.deepEqual(plan.sources.map((s) => s.tok), ["beginning"]);
  assert.deepEqual(plan.ignored, ["in", "the"]);
  assert.deepEqual(plan.missing, []);
});

test("when every word is common the rarest two are used", () => {
  const e = (n) => [["G1", n]];
  const plan = planSearch([{ tok: "to", entries: e(19517) }, { tok: "be", entries: e(4795) }, { tok: "the", entries: e(57397) }]);
  assert.deepEqual(plan.sources.map((s) => s.tok), ["be", "to"]);
  assert.deepEqual(plan.ignored, ["the"]);
});

test("a word the BSB never uses is reported", () => {
  const plan = planSearch([{ tok: "love", entries: [["G26", 5]] }, { tok: "zzz", entries: undefined }]);
  assert.deepEqual(plan.missing, ["zzz"]);
  assert.deepEqual(plan.sources.map((s) => s.tok), ["love"]);
});

test("which Hebrew and Greek words to read", () => {
  const entries = [["G26", 114], ["H157", 96], ["G25", 79], ["H160", 34], ["G5368", 13], ["H1730", 8], ["G846", 2]];
  const r = pickKeys(entries);
  assert.deepEqual(r.keys.map((k) => k[0]), ["G26", "H157", "G25", "H160"]);
  assert.equal(r.complete, false);
  assert.equal(pickKeys([["G1", 5]]).complete, true);
  assert.equal(pickKeys(entries, { max: 2 }).keys.length, 2);
  assert.equal(pickKeys(entries, { max: 2 }).complete, false);
});

test("the phrase in a verse's text", () => {
  const t = "In the beginning was the Word, and the Word was with God.";
  assert.equal(hasPhrase(t, ["in", "the", "beginning"]), true);
  assert.equal(hasPhrase(t, ["the", "beginning", "in"]), false);
  assert.equal(hasPhrase(t, ["the", "word"]), true);
  assert.equal(hasPhrase(t, ["begin"]), false);
  assert.equal(hasAllWords(t, ["word", "god", "in"]), true);
  assert.equal(hasAllWords(t, ["word", "love"]), false);
  assert.equal(hasPhrase("Beginning. In the", []), false);
});

test("words found in order and close together", () => {
  const idx = new Map([["love", 0], ["another", 2]]);
  assert.equal(inOrderNear(new Map([["love", [4]], ["another", [5]]]), idx), true);
  assert.equal(inOrderNear(new Map([["love", [4]], ["another", [6]]]), idx), true);
  assert.equal(inOrderNear(new Map([["love", [4]], ["another", [12]]]), idx), false);
  assert.equal(inOrderNear(new Map([["love", [9]], ["another", [4]]]), idx), false);
  assert.equal(inOrderNear(new Map([["love", [2, 9]], ["another", [10]]]), idx), true);
  assert.equal(inOrderNear(new Map([["love", [4]]]), idx), false);
});

test("scores put the whole phrase first", () => {
  const words = ["love", "one", "another"];
  const exact = scoreVerse({ near: true, text: "love one another, as I have loved you", words });
  const together = scoreVerse({ near: true, text: undefined, words });
  const apart = scoreVerse({ near: false, text: "one will love, another will not; one another", words });
  assert.ok(exact > together && together > apart);
  assert.equal(stillMatches("no such words", words), false);
  assert.equal(stillMatches(undefined, words), true);
});

test("verses that have every looked-up word", () => {
  const rows = new Map([
    ["love", [["John 13:34", 4, "ἀγαπᾶτε", "V", "love"], ["John 3:16", 5, "ἠγάπησεν", "V", "loved"], ["1 John 4:7", 3, "x", "V", "love"]]],
    ["another", [["John 13:34", 5, "ἀλλήλους", "x", "one another"], ["1 John 4:7", 4, "y", "z", "one another"], ["Acts 1:1", 1, "", "", "another"]]],
  ]);
  const out = intersectVerses(rows);
  assert.deepEqual([...out.keys()].sort(), ["1 John 4:7", "John 13:34"]);
  assert.deepEqual(out.get("John 13:34").hits.get("love"), [4]);
  assert.equal(intersectVerses(new Map()).size, 0);
});

test("bold several words", () => {
  assert.deepEqual(splitHighlightWords("Love one another.", ["love", "another"]), [["Love", true], [" one ", false], ["another", true], [".", false]]);
  assert.deepEqual(splitHighlightWords("x", []), [["x", false]]);
});
