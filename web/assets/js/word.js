// A word's page: the summary, how it is translated, and every use grouped by book.
import { getBooks, getWord, getUses, langOf, base } from "./data.js";
import "./site.js";
import { esc } from "./text.js";
import { useHref, splitDataReference } from "./refs.js";

const app = document.getElementById("app");
const key = (document.documentElement.dataset.key || "").toUpperCase();

const state = { info: null, books: null, rows: [], loaded: 0, filter: null, open: new Set(), failed: false, showAllBars: false };

function heading() {
  const info = state.info;
  const first = state.rows[0];
  const form = info.lemma || (first && first[2]) || key;
  const lang = langOf(key);
  const meaning = [info.gloss && `<b>${esc(info.gloss)}</b>`, info.def && esc(info.def)].filter(Boolean).join(" &mdash; ");
  return `<div class="crumbs">${key[0] === "G" ? "Greek" : "Hebrew or Aramaic"} word</div>
<div class="summary"><h1 class="big" lang="${lang}" dir="${lang === "grc" ? "ltr" : "rtl"}">${esc(form)}</h1><span class="chip">${key}</span>${info.tr ? `<i class="muted">${esc(info.tr)}</i>` : ""}</div>
${meaning ? `<p>${meaning}</p>` : ""}
<p class="stats">Used ${info.n.toLocaleString("en")} time${info.n === 1 ? "" : "s"} in ${info.verses.toLocaleString("en")} verse${info.verses === 1 ? "" : "s"}.</p>`;
}

function barsHtml() {
  const r = state.info.r || [];
  if (!r.length) return "";
  const shown = state.showAllBars ? r : r.slice(0, 15);
  const max = r[0][1] || 1;
  return `<h2 class="hd">How the BSB translates it</h2><div class="bars">${shown
    .map(
      ([text, n]) =>
        `<button type="button" class="br" data-r="${esc(text)}" aria-label="${esc(text)}: ${n} use${n === 1 ? "" : "s"}" aria-pressed="${state.filter === text}" title="Show only the uses translated &ldquo;${esc(text)}&rdquo;"><span class="t">${esc(text)}</span><i style="width:${Math.max(3, Math.round((100 * n) / max))}%"></i><span class="n">${n}</span></button>`,
    )
    .join("")}</div>${
    r.length > shown.length ? `<button type="button" class="btn small" id="allbars">Show all ${r.length} wordings</button>` : ""
  }`;
}

function usesHtml() {
  const rows = state.filter ? state.rows.filter((u) => u[4].toLowerCase() === state.filter) : state.rows;
  const groups = [];
  for (const u of rows) {
    const p = splitDataReference(u[0]);
    const name = p ? p.book : u[0];
    let g = groups[groups.length - 1];
    if (!g || g.name !== name) {
      g = { name, rows: [] };
      groups.push(g);
    }
    g.rows.push(u);
  }
  const lang = langOf(key);
  let html = `<h2 class="hd" id="useshead" tabindex="-1">Every use</h2>`;
  if (state.filter) {
    html += `<div class="filterbar">Showing uses translated &ldquo;${esc(state.filter)}&rdquo; <button type="button" class="btn small" id="clearfilter">Show all</button></div>`;
  }
  if (!groups.length) html += `<p class="empty">No uses with that wording in the ${state.loaded === state.info.pages ? "uses" : "uses loaded so far"}.</p>`;
  html += groups
    .map((g, gi) => {
      const open = state.open.has(g.name) || (state.open.size === 0 && gi === 0) || !!state.filter;
      return `<details class="book" data-book="${esc(g.name)}"${open ? " open" : ""}><summary><span>${esc(g.name)}</span><span class="count">${g.rows.length}</span></summary><table class="uses"><thead class="sr"><tr><th scope="col">Verse</th><th scope="col">As written</th><th scope="col">Form</th><th scope="col">BSB wording</th></tr></thead><tbody>${g.rows
        .map((u) => {
          const h = useHref(state.books, u[0], u[1], base);
          return `<tr><td class="f">${h ? `<a href="${esc(h)}">${esc(u[0])}</a>` : esc(u[0])}</td><td class="o" lang="${lang}">${esc(u[2])}</td><td class="f">${esc(u[3])}</td><td>${esc(u[4])}</td></tr>`;
        })
        .join("")}</tbody></table></details>`;
    })
    .join("");
  const pages = state.info.pages || 1;
  if (state.failed) html += `<p class="empty">The rest of the uses could not be loaded.</p>`;
  else if (state.loaded < pages) {
    html += `<p class="loadmore"><button type="button" class="btn" id="more">Load more uses</button> <span class="muted small">${state.rows.length.toLocaleString("en")} of ${state.info.n.toLocaleString("en")} loaded</span></p>`;
  }
  return html;
}

function render(focus) {
  for (const d of app.querySelectorAll("details.book")) {
    if (d.open) state.open.add(d.dataset.book);
    else state.open.delete(d.dataset.book);
  }
  app.innerHTML = `${heading()}<div class="cols"><div>${barsHtml()}</div><div id="uses">${usesHtml()}</div></div>`;
  if (typeof focus === "function") {
    const el = focus();
    if (el) el.focus();
  }
}

async function loadNext() {
  const page = state.loaded + 1;
  const rows = await getUses(key, page);
  if (!rows) {
    state.failed = true;
    return;
  }
  state.rows = state.rows.concat(rows);
  state.loaded = page;
}

app.addEventListener("click", async (e) => {
  const bar = e.target.closest("[data-r]");
  if (bar) {
    const r = bar.dataset.r;
    state.filter = state.filter === r ? null : r;
    state.open.clear();
    render(() => [...app.querySelectorAll("[data-r]")].find((b) => b.dataset.r === r));
    return;
  }
  if (e.target.closest("#clearfilter")) {
    state.filter = null;
    render(() => document.getElementById("useshead"));
  } else if (e.target.closest("#allbars")) {
    state.showAllBars = true;
    render(() => app.querySelectorAll("[data-r]")[15]);
  } else if (e.target.closest("#more")) {
    e.target.closest("#more").disabled = true;
    await loadNext();
    render(() => document.getElementById("more") || document.getElementById("useshead"));
  }
});

(async function () {
  if (!/^[GH]\d{1,4}$/.test(key)) {
    app.innerHTML = `<h1>Not found</h1><p>That is not a Strong&rsquo;s number. They look like G3056 or H7225.</p>`;
    return;
  }
  const [info, books] = await Promise.all([getWord(key), getBooks()]);
  if (!info || !books) {
    app.innerHTML = `<h1>${key}</h1><p class="note">There is no page for this word in the data.</p>`;
    return;
  }
  state.info = info;
  state.books = books;
  await loadNext();
  document.title = `${info.lemma || (state.rows[0] && state.rows[0][2]) || key} (${key}) · Study`;
  render();
})();
