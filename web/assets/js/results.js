// The search page: what the box was given, and the matches.
import { getBooks, getKeys, getEnglish, getUses, getChapter, getWord, langOf, base } from "./data.js";
import "./site.js";
import { esc, splitHighlight, wordingHasWord } from "./text.js";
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
    return `<div class="card"><p class="hd">Reference</p><p>${esc(msg)} <a href="${base}/${ref.slug}/">Open ${esc(name)}</a></p></div>`;
  }
  return `<div class="card"><p class="hd">Book</p><div class="res"><a class="ref" href="${referenceHref(ref, base)}">${esc(formatReference(ref))}</a><span>the chapters of ${esc(name)}</span></div></div>`;
}

async function strongsCard(key) {
  const info = await getWord(key);
  if (!info) return `<div class="card"><p class="hd">Strong&rsquo;s number</p><p>There is no word numbered ${esc(key)} in the data.</p></div>`;
  const keys = await getKeys();
  const e = keys && keys.find((k) => k[0] === key);
  const form = info.lemma || (e && e[1]) || "";
  const tr = info.tr || (e && e[2]) || "";
  return `<div class="card"><p class="hd">Strong&rsquo;s number</p>${wordRow(
    { k: key, lemma: form, tr, gloss: info.gloss || (e && e[3]) || "", n: info.n },
    `${info.n.toLocaleString("en")} uses in ${info.verses.toLocaleString("en")} verses`,
  )}</div>`;
}

function originalCard(text) {
  const hits = matchKeys(state.index, text, { limit: 40, testament: state.scope });
  if (!hits.length) return "";
  return `<div class="card"><p class="hd">Hebrew and Greek words matching &ldquo;${esc(text)}&rdquo;</p>${hits.map((e) => wordRow(e)).join("")}</div>`;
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
  return `<div class="card"><p class="hd">Hebrew and Greek words the BSB translates &ldquo;${esc(tok)}&rdquo;</p>${rows}${more}</div>
<div class="card" id="verses-${index}"><p class="hd">Verses with &ldquo;${esc(tok)}&rdquo; in the BSB</p><p class="empty">Looking&hellip;</p></div>`;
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
  el.innerHTML = `<p class="hd">Verses with &ldquo;${esc(vs.tok)}&rdquo; in the BSB</p>${rows || `<p class="empty">No verses found.</p>`}${
    more && shown.length === vs.shown ? `<p class="loadmore"><button type="button" class="btn" data-more="${index}">Show more verses</button></p>` : ""
  }`;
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

// ---- the page ------------------------------------------------------------------------------------

async function run() {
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

function paint(html, searches) {
  app.innerHTML = shell(html);
  state.tokens = searches.map((s) => startVerseSearch(s.tok, s.entries));
  searches.forEach((s, i) => {
    fillFirst(s.tok, s.entries);
    paintVerses(state.tokens[i], i);
  });
}

app.addEventListener("click", (e) => {
  const sc = e.target.closest("[data-scope]");
  if (sc) {
    state.scope = sc.dataset.scope;
    const u = new URL(location.href);
    if (state.scope) u.searchParams.set("in", state.scope);
    else u.searchParams.delete("in");
    history.replaceState(null, "", u);
    run();
    return;
  }
  const more = e.target.closest("[data-more]");
  if (more) {
    const i = Number(more.dataset.more);
    state.tokens[i].shown += VERSE_STEP;
    more.disabled = true;
    paintVerses(state.tokens[i], i);
  }
});

run();
