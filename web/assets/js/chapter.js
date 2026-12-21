// The passage page: Desk, Cards and Table views of one chapter, and the study panel.
import { base, getBooks, getChapter, getMsb, getWord, getUses, getKeys, settings } from "./data.js";
import "./site.js";
import { esc, plainWording } from "./text.js";
import { neighbours, parseHash, formatHash, dataReferenceHref, useHref } from "./refs.js";

const app = document.getElementById("app");
const slug = document.documentElement.dataset.book;
const chapterNo = Number(document.documentElement.dataset.chapter);
const narrowQuery = window.matchMedia("(max-width: 720px)");

const state = {
  books: null,
  book: null,
  bsb: null,
  msb: undefined, // undefined: not asked for yet, null: not available
  text: "bsb",
  view: settings.get("view", "desk"),
  order: settings.get("order", "en"),
  sel: { v: null, i: null },
  range: null, // { from, to } for an address like #v1-5
  message: "",
  token: 0,
  counts: null, // key -> number of uses, loaded for the table's last column
};

if (!["desk", "cards", "table"].includes(state.view)) state.view = "desk";
if (!["en", "orig"].includes(state.order)) state.order = "en";

const panelEl = document.createElement("div");
panelEl.id = "panel";
panelEl.tabIndex = -1;
panelEl.setAttribute("role", "region");
panelEl.setAttribute("aria-label", "Study panel");
let slotRow = null;

// ---- small helpers -------------------------------------------------------------------------------

const isOT = () => state.book.t === "OT";
const bookLang = () => (isOT() ? "he" : "grc");
const languageName = { grc: "Greek", he: "Hebrew", arc: "Aramaic" };
const wordLang = (w) => (w.l === "A" ? "arc" : bookLang());
const effectiveView = () => (narrowQuery.matches ? "cards" : state.view);
const textName = () => state.text.toUpperCase();
const verseData = (v) => state.bsb.verses.find((x) => x.v === v);
const href = (path) => `${base}${path}`;

// "Hebrew", "Aramaic", "Hebrew and Aramaic" or "Greek" for the words of one verse, or of the whole chapter.
function languageOf(verses) {
  if (!isOT()) return "Greek";
  const flags = verses.flatMap((d) => wordsOf(d.v)).map((w) => w.l === "A");
  if (flags.length && flags.every(Boolean)) return "Aramaic";
  return flags.some(Boolean) ? "Hebrew and Aramaic" : "Hebrew";
}

function verseTag(v) {
  const l = languageOf([verseData(v)]);
  return l === "Hebrew" || l === "Greek" ? "" : `<span class="langtag">${l}</span>`;
}

function wordsOf(v) {
  if (state.text === "msb" && state.msb) {
    const m = state.msb.verses.find((x) => x.v === v);
    if (m && m.w && m.w.length) return m.w;
  }
  return verseData(v).w;
}

function displayWords(v) {
  const list = wordsOf(v).map((w, i) => ({ w, i }));
  if (state.order === "orig") list.sort((a, b) => (a.w.o || 0) - (b.w.o || 0));
  return list;
}

function currentWord() {
  const { v, i } = state.sel;
  if (v === null || i === null) return null;
  return wordsOf(v)[i] || null;
}

function wording(w) {
  const raw = (w.en ?? "").trim();
  if (raw === "-") return `<span class="none" title="Not translated in the BSB here">&mdash;</span>`;
  if (raw === ". . ." || raw === "vvv") return `<span class="none" title="Translated together with a neighbouring word">&hellip;</span>`;
  return esc((w.bq || "") + raw + (w.eq || "") + (w.p || ""));
}

function wordingText(w) {
  const raw = (w.en ?? "").trim();
  if (raw === "-") return "not translated here";
  if (raw === ". . ." || raw === "vvv") return "translated together with a neighbouring word";
  return plainWording(raw);
}

function xrefLinks(list) {
  return list
    .map((r) => {
      const h = dataReferenceHref(r, state.books, base);
      return h ? `<a href="${esc(h)}">${esc(r)}</a>` : esc(r);
    })
    .join(" · ");
}

function sectionFor(v) {
  for (let n = v; n >= 1; n--) {
    const d = verseData(n);
    if (d && (d.hdg || d.xr)) return d;
  }
  return null;
}

function announce(text) {
  const el = document.getElementById("announce");
  if (el) el.textContent = text;
}

// ---- the page ------------------------------------------------------------------------------------

function seg(label, items, current, act) {
  return `<span class="seg" role="group" aria-label="${esc(label)}">${items
    .map(
      ([val, text, cls]) =>
        `<button type="button" class="${cls || ""}" data-act="${act}" data-val="${val}" data-fid="${act}-${val}" aria-pressed="${val === current}">${esc(text)}</button>`,
    )
    .join("")}</span>`;
}

function toolbarHtml() {
  const orig = `${languageOf(state.bsb.verses)} order`;
  let html = `<div class="toolbar" role="toolbar" aria-label="How to show this passage">`;
  html += `<span class="only-wide">${seg("View", [["desk", "Desk"], ["cards", "Cards"], ["table", "Table"]], state.view, "view")}</span>`;
  html += seg("Word order", [["en", "English order"], ["orig", orig]], state.order, "order");
  if (!isOT()) html += seg("Interlinear text", [["bsb", "BSB"], ["msb", "MSB"]], state.text, "text");
  if (state.message) html += `<span class="msg" role="status">${esc(state.message)}</span>`;
  return html + `</div>`;
}

function headHtml() {
  const { prev, next } = neighbours(state.books, slug, chapterNo);
  const link = (n, rel, arrow) =>
    n
      ? `<a class="btn" rel="${rel}" href="${href(`/${n.slug}/${n.chapter}/`)}" aria-label="${rel === "prev" ? "Previous chapter" : "Next chapter"}: ${esc(n.name)} ${n.chapter}">${arrow(`${esc(n.name)} ${n.chapter}`)}</a>`
      : "";
  const left = (t) => `&larr; ${t}`;
  const right = (t) => `${t} &rarr;`;
  return `<div class="crumbs"><a href="${href(`/${slug}/`)}">${esc(state.book.name)}</a> &middot; ${isOT() ? "Old" : "New"} Testament</div>
<div class="pagehead"><h1>${esc(state.book.name)} ${chapterNo}</h1><div class="nav">${link(prev, "prev", left)}${link(next, "next", right)}</div></div>`;
}

function pagerHtml() {
  const { prev, next } = neighbours(state.books, slug, chapterNo);
  const a = (n, rel, t) => (n ? `<a class="btn" rel="${rel}" href="${href(`/${n.slug}/${n.chapter}/`)}">${t(`${esc(n.name)} ${n.chapter}`)}</a>` : "<span></span>");
  return `<nav class="pager" aria-label="Chapters">${a(prev, "prev", (t) => `&larr; ${t}`)}${a(next, "next", (t) => `${t} &rarr;`)}</nav>`;
}

// The button's name is built from its own content, so the Greek or Hebrew is read in its own language:
// the word, how it sounds, its form in words, its Strong's number, and what the translation made of it.
function wordButton(v, w, i) {
  const lang = wordLang(w);
  return `<button type="button" class="w" data-v="${v}" data-i="${i}"${w.k ? ` data-k="${w.k}"` : ""} data-fid="w${v}.${i}" aria-pressed="false">
<span class="o" lang="${lang}" dir="${lang === "grc" ? "ltr" : "rtl"}">${esc(w.w)}</span><span class="sr">, sounds like </span><span class="t">${esc(w.tr || "")}</span><span class="sr">, form: ${esc(w.pl || w.ps || "")}. </span><span class="p" aria-hidden="true">${esc(w.ps || "")}</span>${w.k ? `<span class="sr">Strong's number </span><span class="s">${w.k}</span>` : ""}<span class="sr">, ${esc(textName())}: </span><span class="e">${wording(w)}</span></button>`;
}

function stripHtml(v) {
  const rtl = isOT() && state.order === "orig";
  return `<div class="strip${rtl ? " rtl" : ""}">${displayWords(v)
    .map(({ w, i }) => wordButton(v, w, i))
    .join("")}</div>`;
}

function headingHtml(d, tag = "h2") {
  return d.hdg ? `<${tag} class="sec">${esc(d.hdg)}</${tag}>` : "";
}

function verseNumber(v) {
  return `<button type="button" class="vn" data-v="${v}" data-verse="1" data-fid="vn${v}" aria-pressed="false" aria-label="Verse ${v}">${v}</button>`;
}

function deskHtml() {
  return state.bsb.verses
    .map((d) => `${headingHtml(d)}<div class="verse" id="v${d.v}"><div class="vside">${verseNumber(d.v)}${verseTag(d.v)}</div>${stripHtml(d.v)}</div>`)
    .join("");
}

function cardsHtml() {
  return state.bsb.verses
    .map((d) => {
      const text = (d.t && (d.t[state.text] || d.t.bsb)) || "";
      return `${headingHtml(d)}<div class="vcard" id="v${d.v}"><div class="top">${verseNumber(d.v)}<span class="ref">${esc(state.book.name)} ${chapterNo}:${d.v}</span>${verseTag(d.v)}</div>${stripHtml(d.v)}<p class="bsbline">${esc(text)}</p><div class="slot"></div></div>`;
    })
    .join("");
}

function tableHtml() {
  const head = languageOf(state.bsb.verses);
  let html = `<div class="tablewrap"><table class="g"><thead><tr><th scope="col" title="The word's number in the verse, as used in the address">#</th><th scope="col">${head}</th><th scope="col">How it sounds</th><th scope="col">Form</th><th scope="col">Strong&rsquo;s</th><th scope="col">${textName()} here</th><th scope="col" style="text-align:right">Uses</th></tr></thead><tbody>`;
  for (const d of state.bsb.verses) {
    if (d.hdg) html += `<tr class="sec"><td colspan="7"><h2 class="sec">${esc(d.hdg)}</h2></td></tr>`;
    const text = (d.t && (d.t[state.text] || d.t.bsb)) || "";
    html += `<tr class="v" id="v${d.v}"><td colspan="7" class="vh">${verseNumber(d.v)}<span class="ref">${esc(state.book.name)} ${chapterNo}:${d.v}</span>${verseTag(d.v)}${esc(text)}</td></tr>`;
    for (const { w, i } of displayWords(d.v)) {
      const lang = wordLang(w);
      html += `<tr class="r" data-v="${d.v}" data-i="${i}"${w.k ? ` data-k="${w.k}"` : ""}><td class="n">${i + 1}</td><td class="o"><button type="button" data-v="${d.v}" data-i="${i}" data-fid="w${d.v}.${i}" aria-pressed="false"><span lang="${lang}" dir="${lang === "grc" ? "ltr" : "rtl"}">${esc(w.w)}</span></button></td><td><i>${esc(w.tr || "")}</i></td><td>${esc(w.pl || w.ps || "")}</td><td class="m">${w.k || ""}</td><td>${wording(w)}</td><td class="n" data-count="${w.k || ""}"></td></tr>`;
    }
  }
  return html + `</tbody></table></div>`;
}

function render() {
  const view = effectiveView();
  const body = view === "desk" ? deskHtml() : view === "cards" ? cardsHtml() : tableHtml();
  const focusId = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fid : null;
  const scrollY = window.scrollY;
  slotRow = null;
  app.innerHTML = `${headHtml()}${toolbarHtml()}${keyHintHtml()}<div class="layout ${view}" id="layout"><div class="main" id="main">${body}</div><aside class="side" id="side"></aside></div>${pagerHtml()}<div class="sr" role="status" id="announce"></div>`;
  paintSelection();
  placePanel();
  updatePanel();
  paintRange();
  if (view === "table") fillCounts();
  setupRoving();
  if (focusId) {
    const el = app.querySelector(`[data-fid="${focusId}"]`);
    if (el) {
      el.focus({ preventScroll: true });
      window.scrollTo(0, scrollY);
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) el.scrollIntoView({ block: "center" });
    }
  }
}

// ---- keyboard ------------------------------------------------------------------------------------
// The words and verse numbers are one group with one tab stop; the arrow keys move between them.

const NAV = "#main .w, #main .vn, #main td.o button";
let navCurrent = null; // data-fid of the item that has the tab stop

function navItems() {
  return [...app.querySelectorAll(NAV)].filter((el) => el.offsetParent !== null);
}

function setupRoving() {
  const items = navItems();
  for (const el of items) el.tabIndex = -1;
  const sel = state.sel;
  const wanted =
    (navCurrent && items.find((el) => el.dataset.fid === navCurrent)) ||
    (sel.v !== null && items.find((el) => el.dataset.fid === (sel.i !== null ? `w${sel.v}.${sel.i}` : `vn${sel.v}`))) ||
    items[0];
  if (wanted) {
    wanted.tabIndex = 0;
    navCurrent = wanted.dataset.fid;
  }
}

app.addEventListener("focusin", (e) => {
  const el = e.target.closest && e.target.closest(NAV);
  if (!el) return;
  const old = navCurrent && app.querySelector(`[data-fid="${navCurrent}"]`);
  if (old && old !== el) old.tabIndex = -1;
  el.tabIndex = 0;
  navCurrent = el.dataset.fid;
});

function neighbour(from, dir) {
  const r = from.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let best = null;
  let bestScore = Infinity;
  for (const el of navItems()) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const dx = b.left + b.width / 2 - cx;
    const dy = b.top + b.height / 2 - cy;
    let score;
    if (dir === "left" || dir === "right") {
      if (b.top >= r.bottom || b.bottom <= r.top) continue; // not on the same row
      const d = dir === "right" ? dx : -dx;
      if (d <= 1) continue;
      score = d;
    } else {
      if (dir === "down" ? b.top < r.bottom - 1 : b.bottom > r.top + 1) continue; // not on another row
      score = Math.abs(dy) * 4 + Math.abs(dx);
    }
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

function focusPanel() {
  if (!panelEl.isConnected) {
    announce("Select a word or a verse number first.");
    return;
  }
  panelEl.focus();
  panelEl.scrollIntoView({ block: "nearest" });
}

function focusSelected() {
  const { v, i } = state.sel;
  const el = v === null ? null : app.querySelector(i !== null ? `[data-fid="w${v}.${i}"]` : `[data-fid="vn${v}"]`);
  (el || navItems()[0] || app).focus();
}

app.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const t = e.target;
  if (panelEl.contains(t) || t === panelEl) {
    if (e.key === "Escape") {
      e.preventDefault();
      focusSelected();
    }
    return;
  }
  if (!t.closest || !t.closest(NAV)) return;
  const dirs = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
  let next = null;
  if (dirs[e.key]) next = neighbour(t, dirs[e.key]);
  else if (e.key === "Home" || e.key === "End") {
    const verse = t.dataset.v;
    const inVerse = navItems().filter((el) => el.dataset.v === verse);
    next = e.key === "Home" ? inVerse[0] : inVerse[inVerse.length - 1];
  } else if (e.key === "PageDown" || e.key === "PageUp") {
    const nums = navItems().filter((el) => el.classList.contains("vn"));
    const here = Number(t.dataset.v);
    next = e.key === "PageDown" ? nums.find((el) => Number(el.dataset.v) > here) : [...nums].reverse().find((el) => Number(el.dataset.v) < here);
  } else if (e.key === "p" || e.key === "P") {
    e.preventDefault();
    focusPanel();
    return;
  } else return;
  e.preventDefault();
  if (next) {
    next.focus();
    next.scrollIntoView({ block: "nearest" });
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
    const box = document.getElementById("q");
    if (box) {
      e.preventDefault();
      box.focus();
      box.select();
    }
  }
});

function keyHintHtml() {
  return `<p class="keyhint small muted"><a class="skiplink" href="#panel" id="topanel">Skip to the study panel</a> Arrow keys move between words and verse numbers. Enter or Space selects. P goes to the panel, Escape comes back. / searches.</p>`;
}

// ---- selection -----------------------------------------------------------------------------------

function paintSelection() {
  const { v, i } = state.sel;
  const cur = currentWord();
  const key = cur && cur.k;
  for (const el of app.querySelectorAll("[data-i]")) {
    const isSel = v !== null && Number(el.dataset.v) === v && Number(el.dataset.i) === i;
    const same = !isSel && key && el.dataset.k === key;
    if (el.tagName === "BUTTON") el.setAttribute("aria-pressed", String(isSel));
    else if (el.tagName === "TR") {
      el.classList.toggle("sel", isSel);
      el.classList.toggle("same", !!same);
      const b = el.querySelector("button");
      if (b) b.setAttribute("aria-pressed", String(isSel));
      continue;
    }
    el.classList.toggle("same", !!same);
  }
  for (const el of app.querySelectorAll("[data-verse]")) {
    el.setAttribute("aria-pressed", String(v !== null && i === null && Number(el.dataset.v) === v));
  }
  for (const el of app.querySelectorAll(".vcard")) el.classList.toggle("open", v !== null && el.id === `v${v}`);
}

function paintRange() {
  for (const el of app.querySelectorAll(".inrange")) el.classList.remove("inrange");
  if (!state.range) return;
  for (const d of state.bsb.verses) {
    if (d.v >= state.range.from && d.v <= state.range.to) {
      const el = document.getElementById(`v${d.v}`);
      if (el) el.classList.add("inrange");
    }
  }
}

function select(v, i, { announceIt = true, anchor = null } = {}) {
  const before = anchor ? anchor.getBoundingClientRect().top : null;
  state.sel = { v, i };
  state.range = null;
  paintSelection();
  paintRange();
  placePanel();
  updatePanel();
  writeAddress();
  if (before !== null) {
    // keep what was tapped where it was, when a panel opens or closes above it
    const moved = anchor.getBoundingClientRect().top - before;
    if (Math.abs(moved) > 1) window.scrollBy(0, moved);
    if (effectiveView() === "cards" && panelEl.isConnected && panelEl.getBoundingClientRect().top > innerHeight - 60) {
      window.scrollBy({ top: panelEl.getBoundingClientRect().top - innerHeight * 0.5, behavior: "smooth" });
    }
  }
  if (announceIt) {
    const w = currentWord();
    announce(w ? `${w.w}${w.k ? ", " + w.k : ""}. ${wordingText(w)}.` : `Verse ${v}.`);
  }
}

function writeAddress() {
  const { v, i } = state.sel;
  let q = "";
  if (i !== null && state.text === "msb") q = "?text=msb";
  const hash = v === null ? "" : formatHash(v, i === null ? null : i + 1);
  history.replaceState(null, "", location.pathname + q + hash);
}

// ---- the study panel -----------------------------------------------------------------------------

function placePanel() {
  const view = effectiveView();
  const { v, i } = state.sel;
  if (slotRow) {
    slotRow.remove();
    slotRow = null;
  }
  if (view === "desk") {
    const side = document.getElementById("side");
    side.appendChild(panelEl);
    panelEl.className = "";
    return;
  }
  panelEl.className = "drawer";
  if (v === null) {
    panelEl.remove();
    return;
  }
  if (view === "cards") {
    const slot = document.querySelector(`#v${v} .slot`);
    if (slot) slot.appendChild(panelEl);
  } else {
    const anchor =
      i !== null ? app.querySelector(`tr.r[data-v="${v}"][data-i="${i}"]`) : document.getElementById(`v${v}`);
    if (anchor) {
      slotRow = document.createElement("tr");
      slotRow.innerHTML = `<td colspan="7" class="slotcell"></td>`;
      anchor.after(slotRow);
      slotRow.firstChild.appendChild(panelEl);
    }
  }
}

function verseBlock() {
  const v = state.sel.v ?? (state.range ? state.range.from : 1);
  const d = verseData(v);
  if (!d) return "";
  const t = d.t || {};
  const rows = [["bsb", "BSB"], ["blb", "BLB"], ["msb", "MSB"]]
    .filter(([k]) => t[k])
    .map(([k, label]) => `<b>${label}</b><span>${esc(t[k])}</span>`)
    .join("");
  let html = `<section class="panel" aria-label="Verse"><h3 class="hd">Verse &middot; ${esc(state.book.name)} ${chapterNo}:${v}</h3>`;
  html += rows ? `<div class="trs">${rows}</div>` : "";
  if (d.fn && d.fn.length) {
    html += `<p class="hd">Footnote${d.fn.length > 1 ? "s" : ""}</p><div>${d.fn.map((f) => `<div>${esc(f)}</div>`).join("")}</div>`;
  }
  const sec = sectionFor(v);
  if (sec && sec.xr && sec.xr.length) {
    html += `<p class="hd" style="margin-top:12px">Cross-references in the BSB${sec.hdg ? ` for &ldquo;${esc(sec.hdg)}&rdquo;` : ""}</p><div class="xrefs">${xrefLinks(sec.xr)}</div>`;
  }
  if (d.x && d.x.length) {
    html += `<p class="hd" style="margin-top:12px">More cross-references</p><div class="xrefs">${xrefLinks(d.x)}</div>`;
  }
  if (!(sec && sec.xr && sec.xr.length) && !(d.x && d.x.length)) {
    html += `<p class="empty" style="margin-top:10px">No cross-references for this verse.</p>`;
  }
  return html + `</section>`;
}

function wordBlock() {
  const w = currentWord();
  if (!w) {
    return `<section class="panel" aria-label="Word"><h3 class="hd">Word</h3><p class="hint">Select a word to see its form, how it is translated, and every other place it is used.</p></section>`;
  }
  const lang = wordLang(w);
  let html = `<section class="panel" aria-label="Word"><h3 class="hd">Word</h3><div class="wordhead"><span class="big" lang="${lang}" dir="${lang === "grc" ? "ltr" : "rtl"}">${esc(w.w)}</span>`;
  if (w.k) html += `<a class="chip" href="${href(`/word/${w.k.toLowerCase()}/`)}" title="Open the page for this word">${w.k}</a>`;
  html += `</div>`;
  if (w.tr) html += `<div class="small muted">sounds like <i>${esc(w.tr)}</i></div>`;
  html += `<dl class="kv">`;
  html += `<dt>Language</dt><dd>${languageName[lang]}</dd>`;
  if (w.pl) html += `<dt>Form</dt><dd>${esc(w.pl)}</dd>`;
  html += `<dt>${textName()} here</dt><dd><b>${wording(w)}</b>${w.en && w.en.trim() === "-" ? ` <span class="muted">(not translated)</span>` : ""}</dd>`;
  html += `</dl>`;
  if (w.k) html += `<div id="wordmore" data-key="${w.k}"><p class="empty">Loading&hellip;</p></div>`;
  return html + `</section>`;
}

function updatePanel() {
  panelEl.innerHTML = wordBlock() + verseBlock();
  const w = currentWord();
  if (w && w.k) fillWordMore(w.k, ++state.token);
  else state.token++;
}

async function fillWordMore(key, token) {
  const info = await getWord(key);
  if (token !== state.token) return;
  const el = panelEl.querySelector("#wordmore");
  if (!el) return;
  if (!info) {
    el.innerHTML = `<p class="empty">The details for ${esc(key)} could not be loaded.</p>`;
    return;
  }
  let html = "";
  const dict = [];
  if (info.lemma) dict.push(`<dt>Dictionary form</dt><dd><span lang="${key[0] === "G" ? "grc" : "he"}">${esc(info.lemma)}</span>${info.tr ? ` <i class="muted">${esc(info.tr)}</i>` : ""}</dd>`);
  if (info.gloss || info.def) {
    const meaning = [info.gloss && `<b>${esc(info.gloss)}</b>`, info.def && esc(info.def)].filter(Boolean).join(" &mdash; ");
    dict.push(`<dt>Meaning</dt><dd>${meaning}</dd>`);
  }
  if (dict.length) html += `<dl class="kv">${dict.join("")}</dl>`;
  html += `<p class="hd" style="margin-top:12px">Used ${info.n.toLocaleString("en")} time${info.n === 1 ? "" : "s"} in ${info.verses.toLocaleString("en")} verse${info.verses === 1 ? "" : "s"}</p>`;
  if (info.r && info.r.length) {
    const top = info.r.slice(0, 8);
    const max = top[0][1] || 1;
    html += `<div class="bars" role="group" aria-label="How it is translated">${top
      .map(([text, n]) => `<div class="br"><span class="t" title="${esc(text)}">${esc(text)}</span><i style="width:${Math.max(3, Math.round((100 * n) / max))}%"></i><span class="n">${n}</span></div>`)
      .join("")}</div>`;
    if (info.r.length > top.length) html += `<div class="small muted">and ${info.r.length - top.length} other wordings</div>`;
  }
  html += `<p class="hd" style="margin-top:12px">Where</p><div class="where small" id="where"></div>`;
  el.innerHTML = html;
  const uses = await getUses(key, 1);
  if (token !== state.token) return;
  const where = panelEl.querySelector("#where");
  if (!where) return;
  const here = `${state.book.name} ${chapterNo}:`;
  const shown = (uses || []).filter((u) => !u[0].startsWith(here)).slice(0, 6);
  where.innerHTML =
    shown
      .map((u) => {
        const h = useHref(state.books, u[0], u[1], base);
        return h ? `<a href="${esc(h)}">${esc(u[0])}</a>` : esc(u[0]);
      })
      .join(" · ") +
    `${shown.length ? " · " : ""}<a href="${href(`/word/${key.toLowerCase()}/`)}">all ${info.verses.toLocaleString("en")} verses</a>`;
}

async function fillCounts() {
  if (!state.counts) {
    const keys = await getKeys();
    if (!keys) return;
    state.counts = new Map(keys.map((k) => [k[0], k[4]]));
  }
  for (const td of app.querySelectorAll("td[data-count]")) {
    const n = state.counts.get(td.dataset.count);
    if (n !== undefined) td.textContent = n.toLocaleString("en");
  }
}

// ---- the address ---------------------------------------------------------------------------------

function applyAddress({ scroll }) {
  const h = parseHash(location.hash);
  if (!h || !verseData(h.verse)) return false;
  const words = wordsOf(h.verse);
  const i = h.word && h.word <= words.length ? h.word - 1 : null;
  state.sel = { v: h.verse, i };
  state.range = null;
  if (h.end !== null && i === null) {
    const last = state.bsb.verses[state.bsb.verses.length - 1].v;
    state.sel = { v: h.verse, i: null };
    state.range = { from: h.verse, to: Math.min(h.end, last) };
  }
  return { scroll };
}

function scrollToSelection() {
  if (state.sel.v === null) return;
  const el = document.getElementById(`v${state.sel.v}`);
  if (el) el.scrollIntoView({ block: "start" });
}

// ---- events --------------------------------------------------------------------------------------

app.addEventListener("click", async (e) => {
  if (e.target.closest("#topanel")) {
    e.preventDefault();
    focusPanel();
    return;
  }
  const act = e.target.closest("[data-act]");
  if (act) {
    const { act: kind, val } = act.dataset;
    if (kind === "view") {
      state.view = val;
      settings.set("view", val);
    } else if (kind === "order") {
      state.order = val;
      settings.set("order", val);
    } else if (kind === "text") {
      state.message = "";
      if (val === "msb" && state.msb === undefined) state.msb = await getMsb(slug, chapterNo);
      if (val === "msb" && !state.msb) {
        state.message = "The MSB interlinear is not available for this chapter.";
        state.text = "bsb";
      } else {
        state.text = val;
        settings.set("text", val);
      }
      state.sel.i = null;
      writeAddress();
    }
    render();
    return;
  }
  const verseBtn = e.target.closest("[data-verse]");
  if (verseBtn) {
    select(Number(verseBtn.dataset.v), null, { anchor: verseBtn });
    return;
  }
  const word = e.target.closest("[data-i]");
  if (word && !e.target.closest("a")) {
    select(Number(word.dataset.v), Number(word.dataset.i), { anchor: word });
  }
});

window.addEventListener("hashchange", () => {
  if (applyAddress({ scroll: true })) {
    paintSelection();
    paintRange();
    placePanel();
    updatePanel();
    scrollToSelection();
  }
});

narrowQuery.addEventListener("change", render);

// ---- start ---------------------------------------------------------------------------------------

async function start() {
  const [books, bsb] = await Promise.all([getBooks(), getChapter(slug, chapterNo)]);
  state.books = books;
  state.book = books && books.find((b) => b.slug === slug);
  if (!state.book) {
    app.innerHTML = `<h1>Not found</h1><p>This book is not in the data.</p>`;
    return;
  }
  if (!bsb) {
    state.bsb = null;
    const { prev, next } = neighbours(books, slug, chapterNo);
    app.innerHTML = `${headHtml()}<p class="note">The data for this chapter could not be loaded.</p><p><a href="${href(`/${slug}/`)}">All chapters of ${esc(state.book.name)}</a></p>${pagerHtml()}`;
    return;
  }
  state.bsb = bsb;
  const params = new URLSearchParams(location.search);
  const h = parseHash(location.hash);
  // An address that names a word means that word of the text in the address: the BSB unless it says msb.
  let wanted = settings.get("text", "bsb");
  if (h && h.word) wanted = params.get("text") === "msb" ? "msb" : "bsb";
  if (!isOT() && wanted === "msb") {
    state.msb = await getMsb(slug, chapterNo);
    if (state.msb) state.text = "msb";
  }
  applyAddress({ scroll: true });
  render();
  scrollToSelection();
}

start();
