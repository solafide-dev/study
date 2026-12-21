// What every page does: the theme switch and the search box in the top bar.
import { base, getBooks } from "./data.js";
import { destinationFor, searchHref } from "./search.js";

const root = document.documentElement;
const themeButton = document.getElementById("theme");

function effectiveTheme() {
  const set = root.getAttribute("data-theme");
  if (set) return set;
  return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function paintThemeButton() {
  if (!themeButton) return;
  const now = effectiveTheme();
  themeButton.textContent = now === "dark" ? "Light" : "Dark";
  themeButton.setAttribute("aria-label", now === "dark" ? "Switch to the light theme" : "Switch to the dark theme");
}

if (themeButton) {
  paintThemeButton();
  themeButton.addEventListener("click", () => {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("study.theme", next);
    } catch (e) {}
    paintThemeButton();
  });
  if (window.matchMedia) {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintThemeButton);
  }
}

// Every search form on the page: a reference or a Strong's number goes straight there.
export async function go(query) {
  const q = String(query).trim();
  if (!q) return;
  const books = await getBooks();
  const to = books ? destinationFor(q, books, base) : null;
  location.assign(to || searchHref(q, base));
}

for (const form of document.querySelectorAll("form[role=search]")) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    go(new FormData(form).get("q"));
  });
}

// The top bar's box shows what was searched for.
const top = document.getElementById("q");
const wanted = new URLSearchParams(location.search).get("q");
if (top && wanted && /\/search\/$/.test(location.pathname)) top.value = wanted;

export const $ = (sel, from = document) => from.querySelector(sel);
