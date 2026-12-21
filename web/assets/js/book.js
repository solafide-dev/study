// A book's page: its chapters.
import { getBooks, base } from "./data.js";
import "./site.js";
import { esc } from "./text.js";

(async function () {
  const app = document.getElementById("app");
  const slug = document.documentElement.dataset.book;
  const books = await getBooks();
  const i = books ? books.findIndex((b) => b.slug === slug) : -1;
  if (i < 0) {
    app.innerHTML = `<h1>Not found</h1><p>This book is not in the data.</p>`;
    return;
  }
  const b = books[i];
  const prev = books[i - 1];
  const next = books[i + 1];
  const total = b.verses.reduce((a, n) => a + n, 0);
  const chapters = b.verses
    .map((n, c) => `<li><a href="${base}/${slug}/${c + 1}/" aria-label="Chapter ${c + 1}, ${n} verses"><b>${c + 1}</b><span>${n} verses</span></a></li>`)
    .join("");
  app.innerHTML = `<div class="crumbs">${b.t === "OT" ? "Old" : "New"} Testament</div>
<h1>${esc(b.name)}</h1>
<p class="stats">${b.verses.length} chapter${b.verses.length === 1 ? "" : "s"}, ${total.toLocaleString("en")} verses. ${b.t === "NT" ? "Written in Greek." : ["ezra", "daniel"].includes(b.slug) ? "Written in Hebrew and Aramaic." : "Written in Hebrew."}</p>
<ul class="chapters">${chapters}</ul>
<nav class="pager" aria-label="Books">${prev ? `<a class="btn" rel="prev" href="${base}/${prev.slug}/">&larr; ${esc(prev.name)}</a>` : "<span></span>"}${next ? `<a class="btn" rel="next" href="${base}/${next.slug}/">${esc(next.name)} &rarr;</a>` : "<span></span>"}</nav>`;
})();
