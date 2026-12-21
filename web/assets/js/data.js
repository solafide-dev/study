// Fetching the data files. Every address goes through the one base path the page was given.
export const base = document.documentElement.dataset.base || "";

const cache = new Map();

// The parsed file, or null when it is missing or cannot be read. Each file is fetched once.
export function getJSON(path) {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(`${base}/data/${path}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    );
  }
  return cache.get(path);
}

export const getBooks = () => getJSON("books.json");
export const getKeys = () => getJSON("search/keys.json");
export const wordKey = (key) => String(key).toLowerCase();
export const getWord = (key) => getJSON(`word/${wordKey(key)}.json`);
export const getUses = (key, page) => getJSON(`word/${wordKey(key)}.${page}.json`);
export const getChapter = (slug, n) => getJSON(`ch/${slug}/${n}.json`);
export const getMsb = (slug, n) => getJSON(`msb/${slug}/${n}.json`);
export const getEnglish = (letter) => getJSON(`search/en/${letter}.json`);

// Settings the reader chose, kept in this browser only.
export const settings = {
  get(name, fallback) {
    try {
      const v = localStorage.getItem("study." + name);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  },
  set(name, value) {
    try {
      localStorage.setItem("study." + name, value);
    } catch (e) {}
  },
};

// The language of a key's words: Strong's H numbers are Hebrew (or Aramaic), G numbers Greek.
export const langOf = (key, aramaic = false) => (String(key)[0].toUpperCase() === "G" ? "grc" : aramaic ? "arc" : "he");
