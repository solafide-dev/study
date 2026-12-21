import test from "node:test";
import assert from "node:assert/strict";
import { books } from "./helpers.mjs";
import {
  parseReference, formatReference, referenceHref, dataReferenceHref, splitDataReference,
  parseHash, formatHash, neighbours, referenceOrder, findBook,
} from "../../web/assets/js/refs.js";

const get = (s) => {
  const r = parseReference(s, books);
  return r && formatReference(r);
};

test("all 66 books are found by their full name, any case", () => {
  assert.equal(books.length, 66);
  for (const b of books) {
    for (const form of [b.name, b.name.toLowerCase(), b.name.toUpperCase(), b.slug.replace(/-/g, " ")]) {
      const r = parseReference(`${form} 1`, books);
      assert.ok(r, `${form} 1`);
      assert.equal(r.slug, b.slug, form);
      assert.equal(r.chapter, 1);
      assert.equal(findBook(form, books), b.slug);
    }
  }
});

test("every book is found with a chapter and verse", () => {
  for (const b of books) {
    const r = parseReference(`${b.name} 1:1`, books);
    assert.equal(r.slug, b.slug);
    assert.equal(r.verse, 1);
    assert.equal(r.problem, undefined);
  }
});

test("common abbreviations", () => {
  const cases = {
    "gen 1": "Genesis 1", "ex 20": "Exodus 20", "lev 19:18": "Leviticus 19:18", "num 6:24-26": "Numbers 6:24-26",
    "deut 6:4": "Deuteronomy 6:4", "josh 1:9": "Joshua 1:9", "judg 6": "Judges 6", "1 sam 17": "1 Samuel 17",
    "2 sam 7": "2 Samuel 7", "1 kgs 18": "1 Kings 18", "2 ki 2": "2 Kings 2", "1 chr 16": "1 Chronicles 16",
    "2 chron 7:14": "2 Chronicles 7:14", "neh 8": "Nehemiah 8", "esth 4:14": "Esther 4:14",
    "ps 23": "Psalm 23", "psalms 119": "Psalm 119", "psa 1": "Psalm 1", "prov 3:5-6": "Proverbs 3:5-6",
    "eccl 3": "Ecclesiastes 3", "song of solomon 2": "Song of Solomon 2", "song of songs 2:1": "Song of Solomon 2:1",
    "sos 1": "Song of Solomon 1", "isa 53": "Isaiah 53", "jer 29:11": "Jeremiah 29:11", "lam 3:22": "Lamentations 3:22",
    "ezek 37": "Ezekiel 37", "dan 3": "Daniel 3", "hos 6": "Hosea 6", "mic 6:8": "Micah 6:8", "hab 2:4": "Habakkuk 2:4",
    "zech 9:9": "Zechariah 9:9", "mal 3:10": "Malachi 3:10",
    "matt 5": "Matthew 5", "mt 28:19": "Matthew 28:19", "mk 1": "Mark 1", "lk 2": "Luke 2", "jn 3:16": "John 3:16",
    "rom 8": "Romans 8", "1 cor 13": "1 Corinthians 13", "2 cor 5:17": "2 Corinthians 5:17", "gal 5:22-23": "Galatians 5:22-23",
    "eph 2:8": "Ephesians 2:8", "phil 4:13": "Philippians 4:13", "php 2": "Philippians 2", "col 3": "Colossians 3",
    "1 thess 5:16-18": "1 Thessalonians 5:16-18", "2 thess 3": "2 Thessalonians 3", "1 tim 4": "1 Timothy 4",
    "2 tim 3:16": "2 Timothy 3:16", "tit 2": "Titus 2", "heb 11": "Hebrews 11", "jas 1:2": "James 1:2",
    "1 pet 3:15": "1 Peter 3:15", "2 pet 1": "2 Peter 1", "1 jn 4:8": "1 John 4:8", "rev 21": "Revelation 21",
    "revelations 1": "Revelation 1",
  };
  for (const [typed, want] of Object.entries(cases)) assert.equal(get(typed), want, typed);
});

test("dots, no spaces, other separators", () => {
  const cases = {
    "John 3:16": "John 3:16", "john 3.16": "John 3:16", "john3:16": "John 3:16", "Jn.3:16": "John 3:16",
    "jn. 3:16": "John 3:16", "1cor13": "1 Corinthians 13", "1cor 13:4": "1 Corinthians 13:4",
    "  John   3 : 16  ": "John 3:16", "john 3 16": "John 3:16", "1 john 3 16": "1 John 3:16",
    "John 3 verse 16": "John 3:16", "john chapter 3 verse 16": "John 3:16", "John chapter 3": "John 3",
    "john 3 v 16": "John 3:16", "john 3 vs 16": "John 3:16", "John 1:1–5": "John 1:1-5", "John 1:1—5": "John 1:1-5",
    "John 1:1 to 5": "John 1:1-5", "john 1:1 through 5": "John 1:1-5", "John 1:1 - 5": "John 1:1-5",
    "John 1:1-2:3": "John 1:1-2:3", "john 1:1 - 2:3": "John 1:1-2:3", "Genesis 1:26-2:3": "Genesis 1:26-2:3",
  };
  for (const [typed, want] of Object.entries(cases)) assert.equal(get(typed), want, typed);
});

test("numbered books: digits, words and Roman numerals", () => {
  const cases = {
    "1 John 1": "1 John 1", "1John 1": "1 John 1", "I John 1": "1 John 1", "II Corinthians 5": "2 Corinthians 5",
    "iii john 4": "3 John 1:4", "First Corinthians 13": "1 Corinthians 13", "second peter 3:9": "2 Peter 3:9",
    "3rd John 1": "3 John 1", "1st Samuel 3": "1 Samuel 3", "2nd Kings 5": "2 Kings 5", "1 Sam 3": "1 Samuel 3",
    "the first book of Samuel 3": "1 Samuel 3", "1. Mose 1": null,
  };
  for (const [typed, want] of Object.entries(cases)) assert.equal(get(typed), want, typed);
});

test("book on its own, and 'book of'", () => {
  assert.equal(get("john"), "John");
  assert.equal(get("The Book of Isaiah"), "Isaiah");
  assert.equal(get("gospel of john 3"), "John 3");
  assert.equal(get("book of Psalms"), "Psalm");
  assert.equal(parseReference("john", books).chapter, null);
});

test("the start of a name works when it is only one book", () => {
  assert.equal(get("revel 3"), "Revelation 3");
  assert.equal(get("song of sol 1"), "Song of Solomon 1");
  assert.equal(get("philip 2"), "Philippians 2");
  assert.equal(get("thessalonians 1"), null); // 1 and 2 Thessalonians: not clear
  assert.equal(get("ph 1"), null);
  assert.equal(get("jo 1"), null);
});

test("things that are not references", () => {
  for (const s of ["", "   ", "light", "logos", "λόγος", "G3056", "3:16", "16", "hello world 3", "john 3:", "love", "the word"]) {
    const r = parseReference(s, books);
    assert.ok(r === null || r.chapter === null, s);
  }
  assert.equal(parseReference(null, books), null);
  assert.equal(parseReference(42, books), null);
});

test("ranges", () => {
  const r = parseReference("John 1:1-5", books);
  assert.deepEqual([r.chapter, r.verse, r.endChapter, r.endVerse], [1, 1, null, 5]);
  const c = parseReference("John 1:48-2:3", books);
  assert.deepEqual([c.chapter, c.verse, c.endChapter, c.endVerse], [1, 48, 2, 3]);
  const ch = parseReference("john 3-5", books);
  assert.deepEqual([ch.chapter, ch.verse, ch.endChapter], [3, null, 5]);
});

test("one-chapter books take a lone number as a verse", () => {
  for (const [typed, want] of [["jude 5", "Jude 1:5"], ["jude 3-5", "Jude 1:3-5"], ["jude 1", "Jude 1"], ["jude 1:5", "Jude 1:5"],
    ["obadiah 15", "Obadiah 1:15"], ["philemon 10", "Philemon 1:10"], ["2 john 6", "2 John 1:6"], ["3 john 4", "3 John 1:4"]]) {
    assert.equal(get(typed), want, typed);
  }
});

test("numbers past the end are flagged", () => {
  assert.equal(parseReference("John 22", books).problem, "chapter");
  assert.equal(parseReference("John 0", books).problem, "chapter");
  assert.equal(parseReference("John 21", books).problem, undefined);
  assert.equal(parseReference("John 1:52", books).problem, "verse");
  assert.equal(parseReference("John 1:51", books).problem, undefined);
  assert.equal(parseReference("Psalm 119:176", books).problem, undefined);
  assert.equal(parseReference("Psalm 119:177", books).problem, "verse");
  assert.equal(parseReference("John 1:1-60", books).problem, "verse");
  assert.equal(parseReference("Genesis 51", books).problem, "chapter");
});

test("addresses", () => {
  const h = (s, base = "") => referenceHref(parseReference(s, books), base);
  assert.equal(h("John 3:16"), "/john/3/#v16");
  assert.equal(h("John 3"), "/john/3/");
  assert.equal(h("John"), "/john/");
  assert.equal(h("John 1:1-5"), "/john/1/#v1-5");
  assert.equal(h("John 1:48-2:3"), "/john/1/#v48-end");
  assert.equal(h("1 Corinthians 13"), "/1-corinthians/13/");
  assert.equal(h("ps 23:1"), "/psalm/23/#v1");
  assert.equal(h("Song of Solomon 2"), "/song-of-solomon/2/");
  assert.equal(h("John 3:16", "/study"), "/study/john/3/#v16");
  assert.equal(h("John 3:16-16"), "/john/3/#v16");
});

test("references as the data files write them", () => {
  assert.equal(dataReferenceHref("1 John 4:8", books, "/study"), "/study/1-john/4/#v8");
  assert.equal(dataReferenceHref("Genesis 1:1-2", books), "/genesis/1/#v1-2");
  assert.equal(dataReferenceHref("Genesis 1:1–2", books), "/genesis/1/#v1-2");
  assert.equal(dataReferenceHref("Hebrews 11:1-3", books), "/hebrews/11/#v1-3");
  assert.equal(dataReferenceHref("Nowhere 1:1", books), null);
  assert.equal(dataReferenceHref("John 99:1", books), null);
  assert.deepEqual(splitDataReference("Song of Solomon 2:10"), { book: "Song of Solomon", chapter: 2, verse: 10 });
  assert.equal(splitDataReference("John"), null);
});

test("the part of the address after the #", () => {
  assert.deepEqual(parseHash("#v16"), { verse: 16, word: null, end: null });
  assert.deepEqual(parseHash("#v16.3"), { verse: 16, word: 3, end: null });
  assert.deepEqual(parseHash("v16.3"), { verse: 16, word: 3, end: null });
  assert.deepEqual(parseHash("#v1-5"), { verse: 1, word: null, end: 5 });
  assert.deepEqual(parseHash("#v48-end"), { verse: 48, word: null, end: Infinity });
  for (const bad of ["", "#", "#16", "#v", "#vx", "#v1.", "#v1.2.3", "#top", null, undefined]) assert.equal(parseHash(bad), null, String(bad));
  assert.equal(formatHash(16), "#v16");
  assert.equal(formatHash(16, 3), "#v16.3");
});

test("previous and next chapter run across books", () => {
  assert.deepEqual(neighbours(books, "john", 1), {
    prev: { slug: "luke", name: "Luke", chapter: 24 },
    next: { slug: "john", name: "John", chapter: 2 },
  });
  assert.deepEqual(neighbours(books, "genesis", 50).next, { slug: "exodus", name: "Exodus", chapter: 1 });
  assert.equal(neighbours(books, "genesis", 1).prev, null);
  assert.equal(neighbours(books, "revelation", 22).next, null);
  assert.deepEqual(neighbours(books, "malachi", 4).next, { slug: "matthew", name: "Matthew", chapter: 1 });
  assert.deepEqual(neighbours(books, "matthew", 1).prev, { slug: "malachi", name: "Malachi", chapter: 4 });
  assert.deepEqual(neighbours(books, "jude", 1), {
    prev: { slug: "3-john", name: "3 John", chapter: 1 },
    next: { slug: "revelation", name: "Revelation", chapter: 1 },
  });
  assert.deepEqual(neighbours(books, "nowhere", 1), { prev: null, next: null });
});

test("every chapter of the Bible has the right neighbours", () => {
  let total = 0;
  let prev = null;
  for (const b of books) {
    for (let c = 1; c <= b.verses.length; c++) {
      total++;
      const n = neighbours(books, b.slug, c);
      assert.deepEqual(n.prev, prev);
      prev = { slug: b.slug, name: b.name, chapter: c };
    }
  }
  assert.equal(total, 1189);
});

test("Bible order of data references", () => {
  const o = (s) => referenceOrder(books, s);
  assert.ok(o("Genesis 1:1") < o("Genesis 1:2"));
  assert.ok(o("Genesis 50:26") < o("Exodus 1:1"));
  assert.ok(o("Malachi 4:6") < o("Matthew 1:1"));
  assert.ok(o("John 1:9") < o("John 1:10"));
  assert.ok(o("John 2:1") > o("John 1:51"));
  assert.equal(o("nonsense"), Infinity);
});
