import test from "node:test";
import assert from "node:assert/strict";
import { books, keys } from "./helpers.mjs";
import {
  parseStrongs, classifyQuery, buildKeyIndex, matchKeys, englishWords, englishFileFor, filterKeysByTestament,
} from "../../web/assets/js/search.js";

test("Strong's numbers", () => {
  assert.equal(parseStrongs("G3056"), "G3056");
  assert.equal(parseStrongs("g3056"), "G3056");
  assert.equal(parseStrongs(" H7225 "), "H7225");
  assert.equal(parseStrongs("g 3056"), "G3056");
  assert.equal(parseStrongs("G03056"), "G3056");
  assert.equal(parseStrongs("strong's G3056"), "G3056");
  assert.equal(parseStrongs("strongs h1"), "H1");
  assert.equal(parseStrongs("G"), null);
  assert.equal(parseStrongs("3056"), null);
  assert.equal(parseStrongs("G30560"), null);
  assert.equal(parseStrongs("God"), null);
  assert.equal(parseStrongs("h"), null);
});

test("what the box was given", () => {
  const c = (s) => classifyQuery(s, books);
  assert.equal(c("").type, "empty");
  assert.equal(c("   ").type, "empty");
  assert.equal(c("John 1:1-5").type, "reference");
  assert.equal(c("jn 3:16").type, "reference");
  assert.equal(c("1 cor 13").ref.slug, "1-corinthians");
  assert.equal(c("ps 23").ref.slug, "psalm");
  assert.equal(c("song of solomon 2").ref.chapter, 2);
  assert.equal(c("G3056").type, "strongs");
  assert.equal(c("G3056").key, "G3056");
  assert.equal(c("h7225").key, "H7225");
  assert.equal(c("light").type, "text");
  assert.equal(c("logos").type, "text");
  assert.equal(c("λόγος").type, "text");
  assert.equal(c("λόγος").text, "λόγος");
  assert.equal(c("the word").type, "text");
  assert.equal(c("john").type, "reference"); // a book on its own
  assert.equal(c("john").ref.chapter, null);
});

const index = buildKeyIndex([
  ["G3056", "λόγος", "logos", "word", 331],
  ["G3055", "λέγω", "legō", "say", 100],
  ["G30", "ἀγάπη", "agapē", "love", 116],
  ["G26", "ἀγάπη", "agapē", "love", 116],
  ["G25", "ἀγαπάω", "agapaō", "love", 142],
  ["H216", "אוֹר", "’ō·wr", "light", 121],
  ["H1697", "דָּבָר", "dā·ḇār", "word", 1441],
  ["H430", "אֱלֹהִים", "’ĕ·lō·hîm", "God", 2600],
  ["H7225", "רֵאשִׁית", "rê·šîṯ", "beginning", 51],
]);

test("a Greek word in its own letters, with or without accents or capitals", () => {
  for (const q of ["λόγος", "λογος", "Λόγος", "ΛΟΓΟΣ", "  λογος "]) {
    assert.equal(matchKeys(index, q)[0].k, "G3056", q);
  }
});

test("a Greek word in English letters", () => {
  assert.equal(matchKeys(index, "logos")[0].k, "G3056");
  assert.equal(matchKeys(index, "LOGOS")[0].k, "G3056");
    assert.deepEqual(matchKeys(index, "agape").map((e) => e.k).sort(), ["G26", "G30"]);
  assert.equal(matchKeys(index, "agapē")[0].tr, "agapē");
});

test("a Hebrew word in its own letters, ignoring points and final letters", () => {
  assert.equal(matchKeys(index, "דבר")[0].k, "H1697");
  assert.equal(matchKeys(index, "דָּבָר")[0].k, "H1697");
  assert.equal(matchKeys(index, "אור")[0].k, "H216");
  assert.equal(matchKeys(index, "אלהים")[0].k, "H430");
  assert.equal(matchKeys(index, "אלהימ")[0].k, "H430");
});

test("a Hebrew word in English letters", () => {
  assert.equal(matchKeys(index, "owr")[0].k, "H216");
  assert.equal(matchKeys(index, "’ō·wr")[0].k, "H216");
  assert.equal(matchKeys(index, "elohim")[0].k, "H430");
  assert.equal(matchKeys(index, "davar").length, 0);
  assert.equal(matchKeys(index, "dabar")[0].k, "H1697");
  assert.equal(matchKeys(index, "reshit")[0].k, "H7225");
  assert.equal(matchKeys(index, "reshit").length, 1);
  assert.equal(matchKeys(index, "dāḇār")[0].k, "H1697");
});

test("exact matches come before starts, and starts before the rest; ties by use", () => {
  const got = matchKeys(index, "leg").map((e) => e.k);
  assert.deepEqual(got, ["G3055"]);
  const g = matchKeys(index, "agap").map((e) => e.k);
  assert.deepEqual(g, ["G25", "G30", "G26"]);
  const c = matchKeys(index, "gap").map((e) => e.k);
  assert.ok(c.includes("G25") && c.includes("G30"));
  assert.deepEqual(matchKeys(index, "ap").length, 0); // two letters: only the start counts
});

test("narrowing to one testament and a limit", () => {
  assert.deepEqual(matchKeys(index, "l", { testament: "NT" }).map((e) => e.k), ["G3056", "G3055"]);
  assert.deepEqual(matchKeys(index, "l", { testament: "OT" }), []);
  assert.equal(matchKeys(index, "a", { limit: 2 }).length, 2);
  assert.deepEqual(matchKeys(index, ""), []);
});

test("matches words in the sample's own list", () => {
  const idx = buildKeyIndex(keys);
  assert.ok(keys.length > 100);
  const hit = matchKeys(idx, "logon");
  assert.ok(hit.some((e) => e.k === "G3056"));
  const first = keys.find((k) => /^[a-z]+$/.test(k[2]));
  assert.ok(matchKeys(idx, first[2], { limit: 5000 }).some((e) => e.k === first[0]));
  assert.ok(matchKeys(idx, first[1], { limit: 5000 }).some((e) => e.k === first[0]));
});

test("English words in a query", () => {
  assert.deepEqual(englishWords("Light"), ["light"]);
  assert.deepEqual(englishWords("Let there be light!"), ["let", "there", "be", "light"]);
  assert.deepEqual(englishWords("God's love"), ["god's", "love"]);
  assert.deepEqual(englishWords("123"), []);
  assert.equal(englishFileFor("light"), "l");
  assert.equal(englishFileFor("Zeal"), "z");
  assert.equal(englishFileFor("’tis"), null);
  assert.equal(englishFileFor(""), null);
});

test("an English word's keys narrowed to one testament", () => {
  const e = [["H216", 93], ["G5457", 67]];
  assert.deepEqual(filterKeysByTestament(e, "OT"), [["H216", 93]]);
  assert.deepEqual(filterKeysByTestament(e, "NT"), [["G5457", 67]]);
  assert.deepEqual(filterKeysByTestament(e, ""), e);
});

test("where the search box sends the reader", async () => {
  const { destinationFor, searchHref } = await import("../../web/assets/js/search.js");
  assert.equal(destinationFor("John 3:16", books, "/study"), "/study/john/3/#v16");
  assert.equal(destinationFor("jn 3", books), "/john/3/");
  assert.equal(destinationFor("g3056", books), "/word/g3056/");
  assert.equal(destinationFor("john", books), null);
  assert.equal(destinationFor("john 99", books), null);
  assert.equal(destinationFor("light", books), null);
  assert.equal(searchHref(" light ", "/study"), "/study/search/?q=light");
  assert.equal(searchHref("λόγος"), "/search/?q=%CE%BB%CF%8C%CE%B3%CE%BF%CF%82");
});
