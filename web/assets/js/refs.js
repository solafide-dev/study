// Bible references: reading what people type, and writing addresses for them.
// Works in the browser and under Node. `books` is the list from data/books.json.

// Other ways people write each book. The full names from books.json are always understood too.
const ALIASES = {
  genesis: ["gen", "ge", "gn"],
  exodus: ["ex", "exo", "exod", "exd"],
  leviticus: ["lev", "le", "lv"],
  numbers: ["num", "nu", "nm", "nb"],
  deuteronomy: ["deut", "dt", "de"],
  joshua: ["josh", "jos", "jsh"],
  judges: ["judg", "jdg", "jg", "jdgs"],
  ruth: ["rut", "ru", "rth"],
  "1-samuel": ["1 sam", "1 sa", "1 sm", "1 s", "1sam"],
  "2-samuel": ["2 sam", "2 sa", "2 sm", "2 s"],
  "1-kings": ["1 kgs", "1 ki", "1 kin", "1 k"],
  "2-kings": ["2 kgs", "2 ki", "2 kin", "2 k"],
  "1-chronicles": ["1 chron", "1 chr", "1 ch"],
  "2-chronicles": ["2 chron", "2 chr", "2 ch"],
  ezra: ["ezr", "ez"],
  nehemiah: ["neh", "ne"],
  esther: ["est", "esth", "es"],
  job: ["jb"],
  psalm: ["psalms", "ps", "psa", "psm", "pss", "pslm", "psl"],
  proverbs: ["prov", "pro", "prv", "pr", "proverb"],
  ecclesiastes: ["eccles", "eccl", "ecc", "ec", "qoh", "qoheleth"],
  "song-of-solomon": ["song", "song of songs", "songs", "sos", "so", "sng", "cant", "canticles", "canticle of canticles", "ss"],
  isaiah: ["isa", "is"],
  jeremiah: ["jer", "je", "jr"],
  lamentations: ["lam", "la"],
  ezekiel: ["ezek", "eze", "ezk"],
  daniel: ["dan", "da", "dn"],
  hosea: ["hos", "ho"],
  joel: ["joe", "jl"],
  amos: ["am", "amo"],
  obadiah: ["obad", "oba", "ob"],
  jonah: ["jon", "jnh"],
  micah: ["mic", "mc"],
  nahum: ["nah", "na"],
  habakkuk: ["hab", "hb"],
  zephaniah: ["zeph", "zep", "zp"],
  haggai: ["hag", "hg"],
  zechariah: ["zech", "zec", "zc"],
  malachi: ["mal", "ml"],
  matthew: ["matt", "mat", "mt"],
  mark: ["mrk", "mar", "mk", "mr"],
  luke: ["luk", "lk"],
  john: ["joh", "jhn", "jn"],
  acts: ["act", "ac", "acts of the apostles"],
  romans: ["rom", "ro", "rm"],
  "1-corinthians": ["1 cor", "1 co"],
  "2-corinthians": ["2 cor", "2 co"],
  galatians: ["gal", "ga"],
  ephesians: ["eph", "ephes", "ep"],
  philippians: ["phil", "php", "pp"],
  colossians: ["col"],
  "1-thessalonians": ["1 thess", "1 thes", "1 th"],
  "2-thessalonians": ["2 thess", "2 thes", "2 th"],
  "1-timothy": ["1 tim", "1 ti", "1 tm"],
  "2-timothy": ["2 tim", "2 ti", "2 tm"],
  titus: ["tit", "ti"],
  philemon: ["philem", "phlm", "phm", "pm"],
  hebrews: ["heb"],
  james: ["jas", "jam", "jm"],
  "1-peter": ["1 pet", "1 pe", "1 pt", "1 p"],
  "2-peter": ["2 pet", "2 pe", "2 pt", "2 p"],
  "1-john": ["1 jn", "1 jhn", "1 joh", "1 j"],
  "2-john": ["2 jn", "2 jhn", "2 joh", "2 j"],
  "3-john": ["3 jn", "3 jhn", "3 joh", "3 j"],
  jude: ["jud", "jd"],
  revelation: ["rev", "re", "rv", "revelations", "revelation of john", "revelation of jesus christ", "apocalypse"],
};

const ORDINALS = { first: "1", "1st": "1", i: "1", second: "2", "2nd": "2", ii: "2", third: "3", "3rd": "3", iii: "3" };

const aliasCache = new WeakMap();

function aliasMap(books) {
  let map = aliasCache.get(books);
  if (map) return map;
  map = new Map();
  for (const b of books) {
    map.set(squash(b.name), b.slug);
    for (const a of ALIASES[b.slug] || []) map.set(squash(a), b.slug);
  }
  aliasCache.set(books, map);
  return map;
}

// Lower case with every space removed: "1 Cor", "1cor" and "1 cor" all become "1cor".
function squash(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Tidy what was typed: lower case, one kind of dash, "3.16" as "3:16", no stray dots.
function tidy(input) {
  let s = String(input).toLowerCase().normalize("NFC");
  s = s.replace(/[\u2010-\u2015\u2212]/g, "-");
  s = s.replace(/\s+(?:to|through|thru)\s+/g, "-");
  s = s.replace(/(\d)\.(\d)/g, "$1:$2");
  s = s.replace(/[.,;]/g, " ");
  s = s.replace(/(\d)\s*(?:verses?|vv|vs|v)\s*(\d)/g, "$1:$2");
  s = s.replace(/\b(first|second|third|1st|2nd|3rd)\b/g, (o) => ORDINALS[o]);
  s = s.replace(/\b(?:chapters?|chap)\b/g, " ");
  s = s.replace(/\b(?:verses?|vv|vs|v)\b/g, " ");
  s = s.replace(/([a-z])(\d)/g, "$1 $2").replace(/(\d)([a-z])/g, "$1 $2");
  s = s.replace(/\s*:\s*/g, ":").replace(/\s*-\s*/g, "-");
  return s.replace(/\s+/g, " ").trim();
}

// The book part of what was typed -> a book slug, or null.
export function findBook(text, books) {
  let s = String(text).toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/^(?:the\s+)?(?:(\d|first|second|third|1st|2nd|3rd|iii|ii|i)\s+)?(?:book|books|epistle|gospel)(?:\s+of|\s+according\s+to)?\s+/, (_, o) => (o ? (ORDINALS[o] || o) + " " : ""));
  s = s.replace(/^the\s+/, "");
  s = s.replace(/^(first|second|third|1st|2nd|3rd|iii|ii|i)\s+(?=[a-z])/, (_, o) => ORDINALS[o] + " ");
  s = s.replace(/^(\d)(?=[a-z])/, "$1 ");
  const q = squash(s);
  if (!q) return null;
  const map = aliasMap(books);
  if (map.has(q)) return map.get(q);
  if (q.length < 2) return null;
  // A start of a name, if it points to only one book: "song of sol", "1 cor", "revel".
  const found = new Set();
  for (const b of books) {
    if (squash(b.name).startsWith(q)) found.add(b.slug);
  }
  if (found.size === 1) return [...found][0];
  return null;
}

// Read a reference the way people type it.
// Returns null when it is not one. Otherwise:
//   { slug, name, chapter, verse, endChapter, endVerse }
// `chapter` is null for a book on its own. `verse` is null for a whole chapter.
// `endChapter` and `endVerse` are only set for a range.
// `problem` is set to "chapter" or "verse" when the number is past the end of the book or chapter.
export function parseReference(input, books) {
  if (typeof input !== "string") return null;
  const s = tidy(input);
  if (!s || !/[a-z]/.test(s)) return null;
  let m;
  let bookText;
  let c1 = null, v1 = null, c2 = null, v2 = null;
  if ((m = s.match(/^(.+?) (\d+):(\d+)-(\d+):(\d+)$/))) {
    [, bookText, c1, v1, c2, v2] = m;
  } else if ((m = s.match(/^(.+?) (\d+):(\d+)-(\d+)$/))) {
    [, bookText, c1, v1, v2] = m;
  } else if ((m = s.match(/^(.+?) (\d+):(\d+)$/))) {
    [, bookText, c1, v1] = m;
  } else if ((m = s.match(/^(.+?) (\d+)-(\d+)$/))) {
    [, bookText, c1, v2] = m; // a run of chapters, or of verses in a one-chapter book
    c2 = v2; v2 = null;
  } else if ((m = s.match(/^(.+?) (\d+) (\d+)$/)) && findBook(m[1], books)) {
    [, bookText, c1, v1] = m;
  } else if ((m = s.match(/^(.+?) (\d+)$/))) {
    [, bookText, c1] = m;
  } else {
    bookText = s;
  }
  let slug = findBook(bookText, books);
  if (!slug) return null;
  const book = books.find((b) => b.slug === slug);
  const chapters = book.verses.length;
  let chapter = c1 === null ? null : Number(c1);
  let verse = v1 === null ? null : Number(v1);
  let endChapter = null;
  let endVerse = null;

  if (chapter !== null && verse === null && c2 !== null) {
    // "john 3-5" is chapters 3 to 5; "jude 3-5" is verses 3 to 5 of the only chapter
    if (chapters === 1) {
      verse = chapter; endVerse = Number(c2); chapter = 1;
    } else {
      endChapter = Number(c2);
    }
  } else if (chapter !== null && verse === null && chapters === 1 && chapter > 1) {
    verse = chapter; chapter = 1; // "jude 5" is verse 5
  } else if (verse !== null) {
    if (c2 !== null) { endChapter = Number(c2); endVerse = Number(v2); }
    else if (v2 !== null) endVerse = Number(v2);
  }
  const ref = { slug, name: book.name, chapter, verse, endChapter, endVerse };
  if (chapter !== null && (chapter < 1 || chapter > chapters)) ref.problem = "chapter";
  else if (verse !== null && (verse < 1 || verse > book.verses[chapter - 1])) ref.problem = "verse";
  else if (endChapter !== null && (endChapter < 1 || endChapter > chapters || (verse === null && endChapter < chapter))) ref.problem = "chapter";
  if (endVerse !== null && !ref.problem) {
    const last = book.verses[(endChapter || chapter) - 1];
    if (endVerse < 1 || endVerse > last) ref.problem = "verse";
  }
  return ref;
}

// "John 3:16", "John 1:1-5", "John 1:1-2:3", "John 3", "John".
export function formatReference(ref) {
  if (ref.chapter === null) return ref.name;
  let s = `${ref.name} ${ref.chapter}`;
  if (ref.verse === null) return ref.endChapter ? `${s}-${ref.endChapter}` : s;
  s += `:${ref.verse}`;
  if (ref.endChapter) s += `-${ref.endChapter}:${ref.endVerse}`;
  else if (ref.endVerse && ref.endVerse !== ref.verse) s += `-${ref.endVerse}`;
  return s;
}

// The address of a reference: /john/3/#v16, /john/1/#v1-5, /john/ for a book alone.
// `base` is the site's base path with no slash at the end.
export function referenceHref(ref, base = "") {
  if (ref.chapter === null) return `${base}/${ref.slug}/`;
  let s = `${base}/${ref.slug}/${ref.chapter}/`;
  if (ref.verse !== null) {
    s += `#v${ref.verse}`;
    if (ref.endChapter && ref.endChapter !== ref.chapter) s += "-end";
    else if (ref.endVerse && ref.endVerse !== ref.verse) s += `-${ref.endVerse}`;
  }
  return s;
}

// A reference as the data files write it ("1 John 4:8", "John 1:1-5") -> its address, or null.
export function dataReferenceHref(text, books, base = "") {
  const ref = parseReference(text, books);
  return ref && !ref.problem ? referenceHref(ref, base) : null;
}

// "John 1:5" -> { book: "John", chapter: 1, verse: 5 }. Only for the exact form the data uses.
export function splitDataReference(text) {
  const m = /^(.+) (\d+):(\d+)$/.exec(text);
  return m ? { book: m[1], chapter: Number(m[2]), verse: Number(m[3]) } : null;
}

// Reads the part of an address after "#": "v16", "v16.3", "v16-20", "v1-end".
// Returns null for anything else.
export function parseHash(hash) {
  const m = /^#?v(\d+)(?:\.(\d+)|-(\d+|end))?$/.exec(hash || "");
  if (!m) return null;
  const out = { verse: Number(m[1]), word: null, end: null };
  if (m[2]) out.word = Number(m[2]);
  if (m[3]) out.end = m[3] === "end" ? Infinity : Number(m[3]);
  return out;
}

export function formatHash(verse, word = null) {
  return word ? `#v${verse}.${word}` : `#v${verse}`;
}

// The chapters on either side of this one, running across books.
// Returns { prev, next }, each { slug, name, chapter } or null at the ends of the Bible.
export function neighbours(books, slug, chapter) {
  const i = books.findIndex((b) => b.slug === slug);
  if (i < 0) return { prev: null, next: null };
  const here = books[i];
  let prev = null, next = null;
  if (chapter > 1) prev = { slug, name: here.name, chapter: chapter - 1 };
  else if (i > 0) prev = { slug: books[i - 1].slug, name: books[i - 1].name, chapter: books[i - 1].verses.length };
  if (chapter < here.verses.length) next = { slug, name: here.name, chapter: chapter + 1 };
  else if (i < books.length - 1) next = { slug: books[i + 1].slug, name: books[i + 1].name, chapter: 1 };
  return { prev, next };
}

// Sort key for "Book C:V" strings so uses can be put in Bible order.
export function referenceOrder(books, text) {
  const p = splitDataReference(text);
  if (!p) return Infinity;
  const i = books.findIndex((b) => b.name === p.book);
  return i * 1e7 + p.chapter * 1e3 + p.verse;
}

// The address of one use of a word, with that word selected: "John 1:1", place 5 -> /john/1/#v1.5
export function useHref(books, text, place, base = "") {
  const p = splitDataReference(text);
  const b = p && books.find((x) => x.name === p.book);
  if (!b) return null;
  return `${base}/${b.slug}/${p.chapter}/#v${p.verse}${place ? "." + place : ""}`;
}
