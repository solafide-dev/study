"""Stamp the pages from the templates in `web/` (see "Pages" in docs/design.md).

A template is plain HTML with `{{placeholders}}`. Only those placeholders are filled and nothing else in the
template is changed. The text the build writes for `{{static}}` is never searched for placeholders itself.
"""

from __future__ import annotations

import html
import re
import shutil
from pathlib import Path

from .util import book_slug, split_ref, write_text

TEMPLATES = ["index", "search", "about", "book", "chapter", "word", "404"]
_PLACEHOLDER = re.compile(r"\{\{(base|title|description|book|book_name|chapter|key|static)\}\}")

SITE_TITLE = "Study"
SITE_DESCRIPTION = (
    "A free interlinear Bible: the Hebrew, Aramaic or Greek behind each English word, every other place it is "
    "used, cross-references and three translations. No accounts, no ads, no tracking."
)


def esc(text: str) -> str:
    return html.escape(str(text), quote=True)


class Pages:
    """Reads the templates once and writes stamped pages under `out`."""

    def __init__(self, web: Path, out: Path, base: str) -> None:
        self.out = out
        self.base = base.rstrip("/")
        self.web = web
        self.templates: dict[str, str] = {}
        self.missing: list[str] = []
        for name in TEMPLATES:
            path = web / f"{name}.html"
            if path.is_file():
                self.templates[name] = path.read_text(encoding="utf-8")
            else:
                self.missing.append(f"{name}.html")
        self.count = 0
        self.bytes = 0

    def has(self, name: str) -> bool:
        return name in self.templates

    def stamp(self, name: str, address: str, **fields: str) -> None:
        """Write the page made from template `name` at `address` (`/john/1/` or `/404.html`)."""
        if name not in self.templates:
            return
        values = {"base": self.base, "title": SITE_TITLE, "description": SITE_DESCRIPTION}
        values.update({"book": "", "book_name": "", "chapter": "", "key": "", "static": ""})
        values.update(fields)
        for field in ("title", "description", "book", "book_name", "chapter", "key"):
            values[field] = esc(values[field])
        text = _PLACEHOLDER.sub(lambda m: values[m.group(1)], self.templates[name])
        target = address.lstrip("/")
        path = self.out / (target if target.endswith(".html") else target + "index.html")
        self.bytes += write_text(path, text)
        self.count += 1

    def copy_assets(self) -> int:
        source = self.web / "assets"
        if not source.is_dir():
            return 0
        shutil.copytree(source, self.out / "assets", dirs_exist_ok=True)
        return sum(1 for p in source.rglob("*") if p.is_file())

    # ---- the fixed pages

    def site_pages(self) -> None:
        self.stamp("index", "/")
        self.stamp("search", "/search/", title="Search", description="Search the Bible by passage, English word, Strong's number or original word.")
        self.stamp("about", "/about/", title="About", description="What Study is, where its data comes from and the license of each source.")
        self.stamp("404", "/404.html", title="Page not found", description="That page is not here.")

    # ---- book, chapter, word

    def book(self, book: dict) -> None:
        base = self.base
        items = "".join(
            f'<li><a href="{base}/{book["slug"]}/{n}/">{esc(book["name"])} {n}</a></li>'
            for n in range(1, len(book["verses"]) + 1)
        )
        static = f"<ul>{items}</ul>"
        self.stamp(
            "book", f"/{book['slug']}/", title=book["name"], book=book["slug"], book_name=book["name"],
            description=f"The {len(book['verses'])} chapters of {book['name']}, each with the original words beside the English.",
            static=static,
        )

    def chapter(self, chapter: dict, testament: str) -> None:
        name, number = chapter["book"], chapter["chapter"]
        language = "Hebrew or Aramaic" if testament == "OT" else "Greek"
        parts = []
        for verse in chapter["verses"]:
            v = verse["v"]
            if verse.get("hdg"):
                parts.append(f"<h2>{esc(verse['hdg'])}</h2>")
            words = "".join(self._static_word(w, testament) for w in verse["w"])
            parts.append(
                f'<div id="v{v}"><p><a href="#v{v}">{esc(name)} {number}:{v}</a> {esc(verse["t"]["bsb"])}</p>'
                f"<ol>{words}</ol></div>"
            )
        self.stamp(
            "chapter", f"/{chapter['slug']}/{number}/", title=f"{name} {number}", book=chapter["slug"],
            book_name=name, chapter=str(number),
            description=f"{name} {number} in the Berean Standard Bible, with the {language} behind each English word.",
            static="".join(parts),
        )

    @staticmethod
    def _static_word(word: dict, testament: str) -> str:
        if word.get("l") == "A":
            lang, direction = "arc", ' dir="rtl"'
        elif testament == "OT":
            lang, direction = "he", ' dir="rtl"'
        else:
            lang, direction = "grc", ""
        wording = word["en"] if word["en"] not in ("-", ". . .", "vvv") else ""
        return (
            f'<li><span lang="{lang}"{direction}>{esc(word["w"])}</span> '
            f"<i>{esc(word['tr'])}</i> {esc(wording)}</li>"
        )

    def word(self, summary: dict, uses: list, title_form: str) -> None:
        key = summary["k"]
        lemma = summary.get("lemma") or title_form
        base = self.base
        sentence = f"{esc(lemma)} ({key}) is used {summary['n']:,} times in {summary['verses']:,} verses."
        parts = [f"<p>{sentence}</p>"]
        if summary.get("gloss") or summary.get("def"):
            parts.append(f"<p>{esc(summary.get('gloss', ''))}{': ' if summary.get('gloss') and summary.get('def') else ''}{esc(summary.get('def', ''))}</p>")
        if summary["r"]:
            items = "".join(f"<li>{esc(w)} ({n:,})</li>" for w, n in summary["r"][:20])
            parts.append(f"<h2>How it is translated</h2><ul>{items}</ul>")
        if uses:
            items = []
            for ref, place, form, _short, wording in uses[:100]:
                book, chapter, verse = split_ref(ref)
                link = f"{base}/{book_slug(book)}/{chapter}/#v{verse}.{place}"
                items.append(f'<li><a href="{link}">{esc(ref)}</a> {esc(form)} ({esc(wording)})</li>')
            parts.append(f"<h2>Uses</h2><ul>{''.join(items)}</ul>")
        gloss = f", {summary['gloss']}" if summary.get("gloss") else ""
        self.stamp(
            "word", f"/word/{key.lower()}/", title=f"{lemma} ({key})", key=key,
            description=f"{lemma} ({key}){gloss}: every place it is used in the Bible and how it is translated.",
            static="".join(parts),
        )
