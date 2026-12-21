import test from "node:test";
import assert from "node:assert/strict";
import { fold, hasOriginalLetters, wordingTokens, wordingHasWord, plainWording, splitHighlight, esc } from "../../web/assets/js/text.js";

test("Greek: accents, breathings, capitals and final sigma do not matter", () => {
  assert.equal(fold("λόγος"), fold("λογος"));
  assert.equal(fold("Λόγος"), "λογοσ");
  assert.equal(fold("ΛΟΓΟΣ"), "λογοσ");
  assert.equal(fold("ἀρχῇ"), "αρχη");
  assert.equal(fold("Ἐν"), "εν");
  assert.equal(fold("ὁ"), "ο");
  assert.equal(fold("ᾠδή"), "ωδη");
  assert.equal(fold("ϊ"), "ι");
});

test("Hebrew: vowel points, accents and final letters do not matter", () => {
  assert.equal(fold("בְּרֵאשִׁ֖ית"), "בראשית");
  assert.equal(fold("אֱלֹהִ֑ים"), fold("אלהים"));
  assert.equal(fold("אֱלֹהִ֑ים"), "אלהימ");
  assert.equal(fold("אֽוֹר׃"), "אור");
  assert.equal(fold("דָּבָר"), fold("דבר"));
  assert.equal(fold("שָׁלוֹם"), fold("שלומ"));
  assert.equal(fold("עֶרֶךְ"), fold("ערכ"));
});

test("English letters: marks and punctuation inside sounds are dropped", () => {
  assert.equal(fold("’ō·wr"), "owr");
  assert.equal(fold("bə·rê·šîṯ"), "bereshit");
  assert.equal(fold("agapē"), "agape");
  assert.equal(fold("LOGOS"), "logos");
  assert.equal(fold("  phōs  "), "phos");
  assert.equal(fold("hā·’ă·ḏā·māh"), "haadamah");
});

test("fold of nothing", () => {
  assert.equal(fold(""), "");
  assert.equal(fold("   "), "");
});

test("tells Greek and Hebrew letters from English", () => {
  assert.equal(hasOriginalLetters("λόγος"), true);
  assert.equal(hasOriginalLetters("דבר"), true);
  assert.equal(hasOriginalLetters("logos"), false);
  assert.equal(hasOriginalLetters("ēn"), false);
});

test("words of a wording", () => {
  assert.deepEqual(wordingTokens("[the] Word"), ["the", "word"]);
  assert.deepEqual(wordingTokens("{has} not"), ["has", "not"]);
  assert.deepEqual(wordingTokens("in [his] words"), ["in", "his", "words"]);
  assert.deepEqual(wordingTokens("God's"), ["god's"]);
  assert.deepEqual(wordingTokens("well-being"), ["well-being"]);
  assert.deepEqual(wordingTokens(""), []);
  assert.equal(wordingHasWord("[the] Light", "light"), true);
  assert.equal(wordingHasWord("lighted", "light"), false);
  assert.equal(wordingHasWord("a light", "Light"), true);
});

test("plain wording hides marks and empty wordings", () => {
  assert.equal(plainWording("[the] beginning"), "the beginning");
  assert.equal(plainWording("{has} not"), "has not");
  assert.equal(plainWording("-"), "");
  assert.equal(plainWording(". . ."), "");
  assert.equal(plainWording("vvv"), "");
  assert.equal(plainWording(undefined), "");
});

test("bold an English word in a verse", () => {
  assert.deepEqual(splitHighlight("The Light shines in the light.", "light"), [
    ["The ", false], ["Light", true], [" shines in the ", false], ["light", true], [".", false],
  ]);
  assert.deepEqual(splitHighlight("lighten", "light"), [["lighten", false]]);
  assert.deepEqual(splitHighlight("none here", ""), [["none here", false]]);
  assert.deepEqual(splitHighlight("", "light"), []);
});

test("escape for HTML", () => {
  assert.equal(esc(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
});
