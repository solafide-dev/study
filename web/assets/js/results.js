// The search page: what the box was given, and the matches.
import { getBooks, getKeys, getEnglish, getUses, getChapter, getWord, langOf, base } from "./data.js";
import "./site.js";
import { esc, splitHighlight, splitHighlightWords, wordingHasWord } from "./text.js";
import { phraseWords, distinct, planSearch, pickKeys, inOrderNear, scoreVerse, stillMatches, intersectVerses } from "./phrase.js";
import { hasOriginalLetters } from "./text.js";
import { classifyQuery, buildKeyIndex, matchKeys, englishWords, englishFileFor, filterKeysByTestament } from "./search.js";
import { referenceHref, formatReference, referenceOrder, splitDataReference, useHref } from "./refs.js";

const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const query = (params.get("q") || "").trim();
const VERSE_STEP = 25;

const state = { books: null, scope: ["OT", "NT"].includes(params.get("in")) ? params.get("in") : "", index: null, keyMap: null, tokens: [] };

const scopeSeg = () =>
  `<span class="seg" role="group" aria-label="Where to look">${[["", "Everything"], ["OT", "Old Testament"], ["NT", "New Testament"]]
    .map(([v, t]) => `<button type="button" data-scope="${v}" aria-pressed="${state.scope === v}">${t}</button>`)
    .join("")}</span>`;

function shell(inner) {
  return `<div class="pagehead"><h1>Search</h1></div><div class="toolbar"><span class="lab">Look in</span>${scopeSeg()}</div>${inner}`;
}

function wordRow(e, extra = "") {
  const lang = langOf(e.k);
  return `<div class="res"><span class="og" lang="${lang}">${esc(e.lemma)}</span><span class="gr"><b><i>${esc(e.tr)}</i></b> <a class="chip" href="${base}/word/${e.k.toLowerCase()}/">${e.k}</a>${e.gloss ? ` <span class="muted">&ldquo;${esc(e.gloss)}&rdquo;</span>` : ""}<br><span class="small muted">${extra || `${e.n.toLocaleString("en")} use${e.n === 1 ? "" : "s"}`}</span></span></div>`;
}

// ---- the parts -----------------------------------------------------------------------------------

function referenceCard(ref) {
  const name = ref.name;
  if (ref.problem) {
    const b = state.books.find((x) => x.slug === ref.slug);
    const msg =
      ref.problem === "chapter"
        ? `${name} has ${b.verses.length} chapter${b.verses.length === 1 ? "" : "s"}.`
        : `${name} ${ref.chapter} has ${b.verses[ref.chapter - 1]} verses.`;
    return `<div class="card"><h2 class="hd">Reference</h2><p>${esc(msg)} <a href="${base}/${ref.slug}/">Open ${esc(name)}</a></p></div>`;
  }
  return `<div class="card"><h2 class="hd">Book</h2><div class="res"><a class="ref" href="${referenceHref(ref, base)}">${esc(formatReference(ref))}</a><span>the chapters of ${esc(name)}</span></div></div>`;
}

async function strongsCard(key) {
  const info = await getWord(key);
  if (!info) return `<div class="card"><h2 class="hd">Strong&rsquo;s number</h2><p>There is no word numbered ${esc(key)} in the data.</p></div>`;
  const keys = await getKeys();
  const e = keys && keys.find((k) => k[0] === key);
  const form = info.lemma || (e && e[1]) || "";
  const tr = info.tr || (e && e[2]) || "";
  return `<div class="card"><h2 class="hd">Strong&rsquo;s number</h2>${wordRow(
    { k: key, lemma: form, tr, gloss: info.gloss || (e && e[3]) || "", n: info.n },
    `${info.n.toLocaleString("en")} uses in ${info.verses.toLocaleString("en")} verses`,
  )}</div>`;
}

function originalCard(text) {
  const hits = matchKeys(state.index, text, { limit: 40, testament: state.scope });
  if (!hits.length) return "";
  return `<div class="card"><h2 class="hd">Hebrew and Greek words matching &ldquo;${esc(text)}&rdquo;</h2>${hits.map((e) => wordRow(e)).join("")}</div>`;
}

// One English word: the original words the BSB translates that way, and the verses.
function englishCard(tok, entries, index) {
  const top = entries.slice(0, 12);
  const rows = top
    .map(([k, n]) => {
      const e = state.keyMap.get(k);
      const total = e ? e[4] : n;
      const view = { k, lemma: e ? e[1] : k, tr: e ? e[2] : "", gloss: "", n: total };
      return wordRow(view, `&ldquo;${esc(tok)}&rdquo; in ${n.toLocaleString("en")} of its ${total.toLocaleString("en")} uses<span data-first="${k}"></span>`);
    })
    .join("");
  const more = entries.length > top.length ? `<p class="small muted">and ${entries.length - top.length} more words, with fewer uses</p>` : "";
  return `<div class="card"><h2 class="hd">Hebrew and Greek words the BSB translates &ldquo;${esc(tok)}&rdquo;</h2>${rows}${more}</div>
<div class="card" id="verses-${index}"><h2 class="hd">Verses with &ldquo;${esc(tok)}&rdquo; in the BSB</h2><p class="empty">Looking&hellip;</p></div>`;
}

// ---- verses for an English word, found through the uses of its words -----------------------------

function startVerseSearch(tok, entries) {
  const sources = entries.slice(0, 12).map(([k]) => ({ k, page: 0, done: false, last: -1, hits: [] }));
  return { tok, sources, shown: VERSE_STEP, entries };
}

async function loadFrom(s, tok) {
  const rows = await getUses(s.k, s.page + 1);
  if (!rows) {
    s.done = true;
    return;
  }
  s.page += 1;
  if (rows.length < 2000) s.done = true;
  if (rows.length) s.last = referenceOrder(state.books, rows[rows.length - 1][0]);
  for (const r of rows) if (wordingHasWord(r[4], tok)) s.hits.push(r);
}

// The verses found so far that are certainly complete: no source that is not finished could still add an earlier one.
function visibleVerses(vs) {
  const open = vs.sources.filter((s) => !s.done);
  const horizon = open.length ? Math.min(...open.map((s) => s.last)) : Infinity;
  const byRef = new Map();
  for (const s of vs.sources) {
    for (const r of s.hits) {
      if (!byRef.has(r[0])) byRef.set(r[0], { ref: r[0], place: r[1], order: referenceOrder(state.books, r[0]), words: [] });
      byRef.get(r[0]).words.push(r[4]);
    }
  }
  return [...byRef.values()].filter((v) => v.order <= horizon).sort((a, b) => a.order - b.order);
}

async function ensureVerses(vs, want) {
  for (;;) {
    if (visibleVerses(vs).length >= want) return;
    const open = vs.sources.filter((s) => !s.done);
    if (!open.length) return;
    // load the next page for the source holding the horizon back
    open.sort((a, b) => a.last - b.last);
    await loadFrom(open[0], vs.tok);
  }
}

async function paintVerses(vs, index) {
  const el = document.getElementById(`verses-${index}`);
  if (!el) return;
  await ensureVerses(vs, vs.shown + 1);
  const all = visibleVerses(vs);
  const shown = all.slice(0, vs.shown);
  const chapters = new Map();
  await Promise.all(
    shown.map(async (v) => {
      const p = splitDataReference(v.ref);
      const b = p && state.books.find((x) => x.name === p.book);
      if (!b) return;
      const id = `${b.slug}/${p.chapter}`;
      if (!chapters.has(id)) chapters.set(id, await getChapter(b.slug, p.chapter));
    }),
  );
  const rows = shown
    .map((v) => {
      const p = splitDataReference(v.ref);
      const b = state.books.find((x) => x.name === p.book);
      const ch = chapters.get(`${b.slug}/${p.chapter}`);
      const d = ch && ch.verses.find((x) => x.v === p.verse);
      const text = d && d.t && d.t.bsb;
      const body = text
        ? splitHighlight(text, vs.tok).map(([s, hit]) => (hit ? `<mark>${esc(s)}</mark>` : esc(s))).join("")
        : `<span class="muted">The BSB words: ${esc([...new Set(v.words)].join(", "))}</span>`;
      return `<div class="res"><a class="ref" href="${esc(useHref(state.books, v.ref, v.place, base))}">${esc(v.ref)}</a><span class="gr">${body}</span></div>`;
    })
    .join("");
  const more = all.length > shown.length || vs.sources.some((s) => !s.done);
  const keep = el.contains(document.activeElement);
  el.innerHTML = `<h2 class="hd">Verses with &ldquo;${esc(vs.tok)}&rdquo; in the BSB</h2>${rows || `<p class="empty">No verses found.</p>`}${
    more && shown.length === vs.shown ? `<p class="loadmore"><button type="button" class="btn" data-more="${index}">Show more verses</button></p>` : ""
  }`;
  if (vs.focusFrom !== undefined) {
    const link = el.querySelectorAll(".res a.ref")[vs.focusFrom];
    if (link) link.focus();
    vs.focusFrom = undefined;
  }
}

async function fillFirst(tok, entries) {
  for (const [k] of entries.slice(0, 12)) {
    const span = app.querySelector(`[data-first="${k}"]`);
    if (!span) continue;
    const rows = await getUses(k, 1);
    const hit = rows && rows.find((r) => wordingHasWord(r[4], tok));
    if (hit) span.innerHTML = ` &middot; first at <a href="${esc(useHref(state.books, hit[0], hit[1], base))}">${esc(hit[0])}</a>`;
  }
}

// ---- several English words ------------------------------------------------------------------------

const PHRASE_PAGE = 25;
const PHRASE_CHECK = 120; // how many chapters to read the text of, to look for the whole phrase
const phrase = { focusFrom: undefined, words: [], list: [], shown: PHRASE_PAGE, plan: null, chapters: new Map(), incomplete: [], capped: false };

async function mapPool(items, size, fn) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) await fn(items[next++]);
    }),
  );
}

async function verseText(ref) {
  const p = splitDataReference(ref);
  const b = p && state.books.find((x) => x.name === p.book);
  if (!b) return null;
  const id = `${b.slug}/${p.chapter}`;
  if (!phrase.chapters.has(id)) phrase.chapters.set(id, getChapter(b.slug, p.chapter));
  const ch = await phrase.chapters.get(id);
  const d = ch && ch.verses.find((x) => x.v === p.verse);
  return d && d.t ? d.t.bsb : null;
}

async function runPhrase(words) {
  const el = document.getElementById("phrase");
  const uniq = distinct(words);
  const say = (t) => { if (el) el.querySelector(".empty, .status") && (el.querySelector(".empty, .status").textContent = t); };
  const files = new Map();
  await Promise.all(distinct(uniq.map(englishFileFor).filter(Boolean)).map(async (l) => files.set(l, await getEnglish(l))));
  const infos = uniq.map((tok) => {
    const f = files.get(englishFileFor(tok));
    return { tok, entries: f && f[tok] ? filterKeysByTestament(f[tok], state.scope) : [] };
  });
  const plan = planSearch(infos);
  phrase.words = words;
  phrase.plan = plan;
  const head = `<h2 class="hd">Verses with &ldquo;${esc(words.join(" "))}&rdquo; in the BSB</h2>`;
  if (plan.missing.length) {
    el.innerHTML = head + `<p>The BSB has no verse with ${plan.missing.map((w) => "&ldquo;" + esc(w) + "&rdquo;").join(", ")}${state.scope ? " in that part of the Bible" : ""}, so no verse has all of these words. Words are matched as they are written: <i>love</i>, <i>loves</i> and <i>loved</i> are different words.</p>`;
    return;
  }
  // read the uses of the Hebrew and Greek words behind each word used to find verses
  const rowsByWord = new Map();
  phrase.incomplete = [];
  await Promise.all(
    plan.sources.map(async (src) => {
      const { keys, complete } = pickKeys(src.entries);
      if (!complete) phrase.incomplete.push(src.tok);
      const rows = [];
      await Promise.all(
        keys.map(async ([k]) => {
          for (let page = 1; page <= 3; page++) {
            const got = await getUses(k, page);
            if (!got) break;
            for (const r of got) rows.push(r);
            if (got.length < 2000) break;
          }
        }),
      );
      rowsByWord.set(src.tok, rows);
    }),
  );
  const found = intersectVerses(rowsByWord);
  const wordIndexes = new Map(words.map((w, i) => [w, words.indexOf(w)]));
  const cands = [...found.values()].map((c) => ({
    ref: c.ref,
    order: referenceOrder(state.books, c.ref),
    place: Math.min(...[...c.hits.values()].map((p) => p[0])),
    near: inOrderNear(c.hits, wordIndexes),
    text: undefined,
    hits: c.hits,
  }));
  cands.sort((a, b) => Number(b.near) - Number(a.near) || a.order - b.order);
  // read the text of the likeliest verses to find the whole phrase
  const toCheck = cands.slice(0, PHRASE_CHECK * 3);
  phrase.capped = cands.length > toCheck.length;
  let done = 0;
  const chapterIds = distinct(toCheck.map((c) => { const p = splitDataReference(c.ref); return p ? p.book + " " + p.chapter : c.ref; }));
  const wanted = new Set(chapterIds.slice(0, PHRASE_CHECK));
  const check = toCheck.filter((c) => { const p = splitDataReference(c.ref); return p && wanted.has(p.book + " " + p.chapter); });
  phrase.capped = phrase.capped || cands.length > check.length;
  await mapPool(check, 8, async (c) => {
    c.text = await verseText(c.ref);
    if (++done % 20 === 0) say(`Checking the verses\u2026 ${done} of ${check.length}`);
  });
  const kept = cands.filter((c) => stillMatches(c.text, words));
  for (const c of kept) c.score = scoreVerse({ near: c.near, text: c.text, words });
  kept.sort((a, b) => b.score - a.score || a.order - b.order);
  phrase.list = kept;
  phrase.shown = PHRASE_PAGE;
  paintPhrase();
}

async function paintPhrase() {
  const el = document.getElementById("phrase");
  if (!el) return;
  const { words, plan } = phrase;
  const shown = phrase.list.slice(0, phrase.shown);
  await Promise.all(shown.filter((c) => c.text === undefined).map(async (c) => { c.text = await verseText(c.ref); }));
  const label = (s) => (s >= 4 ? "The whole phrase" : s >= 2 ? "The words close together, in order" : "All the words, not together");
  let html = `<h2 class="hd">Verses with &ldquo;${esc(words.join(" "))}&rdquo; in the BSB</h2>`;
  const notes = [];
  if (plan.ignored.length) notes.push(`Very common words are not used to find verses: ${plan.ignored.map((w) => "<i>" + esc(w) + "</i>").join(", ")}. They are still checked in the verse text when it is read.`);
  if (phrase.incomplete.length) notes.push(`Most, not all, of the Hebrew and Greek words behind ${phrase.incomplete.map((w) => "<i>" + esc(w) + "</i>").join(", ")} were read.`);
  if (phrase.capped) notes.push("There are many matches; the text of the first ones was read to look for the whole phrase, so a few later verses may be listed lower than they belong.");
  if (notes.length) html += `<p class="small muted">${notes.join(" ")}</p>`;
  if (!phrase.list.length) html += `<p class="empty">No verse has all of these words.</p>`;
  let last = null;
  for (const c of shown) {
    const g = label(c.score);
    if (g !== last) html += `<h3 class="hd group">${g}</h3>`;
    last = g;
    const body = c.text
      ? splitHighlightWords(c.text, words).map(([s, hit]) => (hit ? `<mark>${esc(s)}</mark>` : esc(s))).join("")
      : `<span class="muted">Text not available</span>`;
    html += `<div class="res"><a class="ref" href="${esc(useHref(state.books, c.ref, c.place, base))}">${esc(c.ref)}</a><span class="gr">${body}</span></div>`;
  }
  if (phrase.list.length > shown.length) html += `<p class="loadmore"><button type="button" class="btn" data-morephrase="1">Show more verses</button> <span class="muted small">${shown.length} of ${phrase.list.length}</span></p>`;
  else if (phrase.list.length) html += `<p class="small muted">${phrase.list.length} verse${phrase.list.length === 1 ? "" : "s"}.</p>`;
  el.innerHTML = html;
  if (phrase.focusFrom !== undefined) {
    const link = el.querySelectorAll(".res a.ref")[phrase.focusFrom];
    if (link) link.focus();
    phrase.focusFrom = undefined;
  }
}

// ---- the page ------------------------------------------------------------------------------------

async function run() {
  if (query) document.title = `${query} · Search · Study`;
  state.books = await getBooks();
  if (!state.books) {
    app.innerHTML = `<h1>Search</h1><p class="note">The search data could not be loaded.</p>`;
    return;
  }
  const c = classifyQuery(query, state.books);
  if (c.type === "empty") {
    app.innerHTML = shell(`<p class="note">Type a reference (John 3:16), an English word (light), a Strong&rsquo;s number (G3056), or a Greek or Hebrew word.</p>`);
    return;
  }
  if (c.type === "reference" && c.ref.chapter !== null && !c.ref.problem) {
    location.replace(referenceHref(c.ref, base));
    return;
  }
  app.innerHTML = shell(`<p class="note">Searching&hellip;</p>`);
  refocus();
  let html = "";
  if (c.type === "reference") {
    html += referenceCard(c.ref);
    if (c.ref.problem) return paint(html, []);
  }
  if (c.type === "strongs") return paint(await strongsCard(c.key), []);

  const text = c.type === "text" ? c.text : query;
  const keys = await getKeys();
  state.index = keys ? buildKeyIndex(keys) : [];
  state.keyMap = new Map((keys || []).map((k) => [k[0], k]));
  html += originalCard(text);
  const searches = [];
  if (!hasOriginalLetters(text) && distinct(phraseWords(text)).length >= 2) {
    html += `<div class="card" id="phrase"><h2 class="hd">Verses with &ldquo;${esc(phraseWords(text).join(" "))}&rdquo; in the BSB</h2><p class="empty">Looking&hellip;</p></div>`;
    paint(html, []);
    runPhrase(phraseWords(text));
    return;
  }
  const seen = new Set();
  for (const tok of englishWords(text).filter((t) => t.length > 1)) {
    if (seen.has(tok) || seen.size >= 3) continue;
    seen.add(tok);
    const letter = englishFileFor(tok);
    const file = letter && (await getEnglish(letter));
    const entries = file && file[tok] ? filterKeysByTestament(file[tok], state.scope) : [];
    if (!entries.length) continue;
    html += englishCard(tok, entries, searches.length);
    searches.push({ tok, entries });
  }
  if (!html) html = `<div class="card"><p>Nothing was found for &ldquo;${esc(text)}&rdquo;${state.scope ? " in the " + (state.scope === "OT" ? "Old" : "New") + " Testament" : ""}. Try another spelling, or a part of the word.</p></div>`;
  paint(html, searches);
}

function refocus() {
  if (state.focusScope === undefined) return;
  const el = app.querySelector(`[data-scope="${state.focusScope}"]`);
  if (el) el.focus();
}

function paint(html, searches) {
  app.innerHTML = shell(html);
  refocus();
  state.tokens = searches.map((s) => startVerseSearch(s.tok, s.entries));
  searches.forEach((s, i) => {
    fillFirst(s.tok, s.entries);
    paintVerses(state.tokens[i], i);
  });
}

app.addEventListener("focusin", (e) => {
  if (!e.target.closest("[data-scope]")) state.focusScope = undefined;
});

app.addEventListener("click", (e) => {
  const sc = e.target.closest("[data-scope]");
  if (sc) {
    state.scope = sc.dataset.scope;
    state.focusScope = sc.dataset.scope;
    const u = new URL(location.href);
    if (state.scope) u.searchParams.set("in", state.scope);
    else u.searchParams.delete("in");
    history.replaceState(null, "", u);
    run();
    return;
  }
  if (e.target.closest("[data-morephrase]")) {
    phrase.focusFrom = phrase.shown;
    phrase.shown += PHRASE_PAGE;
    paintPhrase();
    return;
  }
  const more = e.target.closest("[data-more]");
  if (more) {
    const i = Number(more.dataset.more);
    state.tokens[i].focusFrom = state.tokens[i].shown;
    state.tokens[i].shown += VERSE_STEP;
    more.disabled = true;
    paintVerses(state.tokens[i], i);
  }
});

run();
