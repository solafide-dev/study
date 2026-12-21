// The front page: the search box, and the list of books.
import { getBooks, base } from "./data.js";
import "./site.js";
import { esc } from "./text.js";

(async function () {
  const books = await getBooks();
  const box = document.getElementById("booklist");
  if (!books || !box) return;
  const list = (t) =>
    `<h3>${t === "OT" ? "Old Testament" : "New Testament"}</h3><ul>${books
      .filter((b) => b.t === t)
      .map((b) => `<li><a href="${base}/${b.slug}/">${esc(b.name)}</a></li>`)
      .join("")}</ul>`;
  box.innerHTML = list("OT") + list("NT");
})();

// Start in the search box, unless a phone's keyboard would pop up over the page.
if (window.matchMedia && matchMedia("(pointer: fine)").matches) {
  const box = document.getElementById("q2");
  if (box) box.focus();
}
