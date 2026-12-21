# Sources

Every outside source Study uses, what its license says (quoted from the source itself), and the line the
site's About page shows to credit it.

Study uses only data that is in the public domain or openly licensed. Public domain and CC0 are in. CC BY is in,
with credit. CC BY-SA, non-commercial and no-derivatives licenses are not used, and neither is anything that is
only free to read. Each license was read at the address given, on the date given. Study downloads only the
files a source offers for download.

Each file's size and checksum are recorded, so Study notices if a publisher changes a file, and stops
until the new file has been looked at. [Building Study](building.md) says how.

## In use

### Berean Standard Bible translation tables

- **What:** the BSB with every Hebrew, Aramaic and Greek word, its Strong's number, its form and the English
  chosen for it. Also the BSB's section headings, cross-references and footnotes.
- **Address:** https://bereanbible.com/bsb_tables.tsv
- **License:** public domain. From https://berean.bible/terms.htm, read 2026-12-20: "The Berean Bible and
  Majority Bible texts are officially dedicated to the public domain as of April 30, 2023. All uses are freely
  permitted." and, in its clarification of 12-1-26: "All files offered for download via BereanBible.com,
  OpenBible.com, LiteralBible.com, InterlinearBible.com, ReadersBible.com, AnnotatedBible.com, and
  MajorityBible.com are dedicated to the public domain. This includes (but is not limited to) audio files,
  outlines, study resources, texts, ebooks, and translation tables."
- **Credit** ("appreciated but not required"): "The Holy Bible, Berean Standard Bible, BSB is produced in
  cooperation with Bible Hub, Discovery Bible, OpenBible.com, and the Berean Bible Translation Committee. This
  text of God's Word has been dedicated to the public domain."
- **Date read:** 2026-12-20.

### Majority Standard Bible New Testament tables, and the MSB text

- **What:** the same kind of table for the Majority Text New Testament, and the MSB as plain text.
- **Addresses:** https://majoritybible.com/msb_nt_tables.tsv and https://majoritybible.com/msb.txt
- **License:** public domain, by the same terms page as above (the sentences quoted above name
  MajorityBible.com and "translation tables").
- **Credit:** "The Majority Standard Bible, MSB, is produced by the Berean Bible Translation Committee. This
  text of God's Word has been dedicated to the public domain." (The terms page asks for no particular wording.)
- **Date read:** 2026-12-20.

### Berean Literal Bible text

- **What:** the BLB as plain text, for the second English translation of each verse.
- **Address:** https://literalbible.com/blb.txt
- **License:** public domain, by the same terms page (it names LiteralBible.com).
- **Credit:** "The Berean Literal Bible, BLB, is produced by the Berean Bible Translation Committee. This text
  of God's Word has been dedicated to the public domain."
- **Date read:** 2026-12-20.

### Strong's Greek Dictionary (1890), with real Greek letters

- **What:** James Strong's Greek dictionary, 5,624 numbers, as XML with the Greek in Unicode, prepared by Ulrik
  Sandborg-Petersen. Used for each Greek word's dictionary form, its definition, and (when STEPBible has none) a
  gloss.
- **Address:** https://github.com/morphgnt/strongs-dictionary-xml (file `strongsgreek.xml`, read at commit
  `dd6758b82f46b620804a8ea677d715844679eea1`)
- **License:** CC0. From the repository's `README.md`: "Released under the Creative Commons CC0 waiver."
  and "To the extent possible under law, Ulrik Sandborg-Petersen has waived all copyright and related or
  neighboring rights to *Strong's Dictionary in XML with real Greek*." The file's own preface says of the text:
  "Public Domain -- Copy Freely". The digital edition adds no terms of its own.
- **Credit** (not required, given as a courtesy): "Greek dictionary forms and definitions: Strong's Exhaustive
  Concordance (1890, public domain), as an XML text by Ulrik Sandborg-Petersen (CC0)."
- **Date read:** 2026-12-20.

### Strong's Hebrew Dictionary (1890), from the Open Scriptures Hebrew Lexicon

- **What:** James Strong's Hebrew and Aramaic dictionary, 8,674 numbers, as XML with the Hebrew in Unicode with
  vowel points. Used for each Hebrew and Aramaic word's dictionary form, its definition, and (when STEPBible has
  none) a gloss.
- **Address:** https://github.com/openscriptures/HebrewLexicon (file `HebrewStrong.xml`, read at commit
  `21c9add13bc727d3a951361778e97e3ff7afd1ce`)
- **License:** CC BY 4.0 over a public-domain text. From the repository's `readme.md`: "These files are released
  under the Creative Commons Attribution 4.0 International license. The actual text of Brown, Driver, Briggs and
  Strong's Hebrew dictionary remain in the public domain. For attribution purposes, credit the Open Scriptures
  Hebrew Bible Project." License text: https://creativecommons.org/licenses/by/4.0/
- **Credit:** "Hebrew dictionary forms and definitions: Strong's Hebrew Dictionary (1890, public domain) from
  the Open Scriptures Hebrew Lexicon, Open Scriptures Hebrew Bible Project, https://openscriptures.org,
  CC BY 4.0."
- **Date read:** 2026-12-20.

### STEPBible lexicons TBESG and TBESH (the short gloss and how each word sounds only)

- **What:** the "Translators Brief" lexicons of Extended Strong's for Greek and for Hebrew, by Tyndale House,
  Cambridge, curated by STEPBible. Study takes only two columns from them: the short **gloss** ("Gloss ... created
  by Tyndale scholars", so a clearer modern word than Strong's 1890 wording, for example G26 "love", H2617
  "kindness") and the **transliteration** (how the word sounds). The first row for each Strong's number is used.
- **Addresses:** https://github.com/STEPBible/STEPBible-Data, folder `Lexicons`, files
  `TBESG - Translators Brief lexicon of Extended Strongs for Greek - STEPBible.org CC BY.txt` and
  `TBESH - Translators Brief lexicon of Extended Strongs for Hebrew - STEPBible.org CC BY.txt` (read at commit
  `5de0a47f35f0fc13dfe1430d104e5db8a4285f9c`)
- **License:** CC BY 4.0. The repository's `README.md` begins "STEPBible Data Repository **CC BY 4.0**" and says:
  "Include any part of STEPBible-Data in any software or publications without requesting permission" and "And
  you should: Credit it to "STEP Bible" linked to www.STEPBible.org". Each file's own header says: "Data created
  by www.STEPBible.org based on work at Tyndale House Cambridge (CC BY 4.0)" and asks users to "Attribute the data
  to Tyndale House and STEPBible.org, and include a link to STEPBible.github.io/STEPBible-Data as the source of
  this data."
- **The part not used.** The Hebrew file's header says of its "Meaning" column: "These are based on the Abridged
  BDB by Online Bible, © Larry Pierce of OnlineBible.net ... They are for guidance only. Permission should be
  gained from Online Bible before these are applied in any project." Study does not use the Hebrew "Meaning"
  column. The Greek file's definitions come from Abbott-Smith (public domain) and are allowed, but Study uses
  Strong's wording for the definition and takes only the gloss from this file.
- **Credit:** "Short meanings and how words sound: STEP Bible, https://www.STEPBible.org (data created by
  STEPBible.org based on work at Tyndale House, Cambridge, CC BY 4.0), from
  https://STEPBible.github.io/STEPBible-Data."
- **Date read:** 2026-12-20.

How the two dictionary sources are combined: each entry's `lemma` and `def` are from Strong's; its `gloss` and
`tr` are from STEPBible's first row for the number. STEPBible writes some glosses as `sense: word` (for example
`first: beginning`, `to see: see`); Study keeps them as written. If STEPBible has no gloss for a number the
first word Strong's marks in the Hebrew definition, or the first of the King James renderings for Greek, stands in. The entry's `src` says which: `strongs+step` or
`strongs`. Numbers Strong never used (G2717, G3203 to G3302) have no entry.

### OpenBible.info cross-references

- **What:** about 340,000 pairs of passages that refer to one another, each with a vote count. The page says:
  "This data draws primarily from public-domain sources, especially the Treasury of Scripture Knowledge, which
  provides most of the data. It also includes data (to seed the initial votes) from my Topical Bible and Twitter
  Bible Search." Study keeps pairs with more than zero votes, best-voted first, at most 20 for each verse.
- **Address:** https://www.openbible.info/labs/cross-references/ (download:
  https://a.openbible.info/data/cross-references.zip, a tab-separated text file of `From Verse`, `To Verse`,
  `Votes`, dated 2026-12-14 in its header)
- **License:** CC BY 4.0. From the page: "Unless otherwise indicated, all content is licensed under a Creative
  Commons Attribution License" (linked to https://creativecommons.org/licenses/by/4.0/). The data file's first line
  reads "#www.openbible.info CC-BY 2026-12-14".
- **Credit:** "Cross-references: OpenBible.info, https://www.openbible.info/labs/cross-references/, CC BY 4.0,
  drawn mostly from the Treasury of Scripture Knowledge (public domain)."
- **Date read:** 2026-12-20.
- **Note:** OpenBible.info changes this file from time to time. The build stops with a message when it has
  changed, so the new file can be looked at before it is used.

## Looked at and not used

- **`openscriptures/strongs`** (https://github.com/openscriptures/strongs), the "Unified Strong's Dictionaries"
  in one XHTML file. The text is Strong's, but the file's header says "Freely released under GPL 3.0 license",
  and its footer "GPL 3.0 license". That is a copyleft license the rule does not allow. The Greek and Hebrew
  editions above carry the same text under CC0 and CC BY.
- **TBESH "Meaning" column** (STEPBible): needs Online Bible's permission, as quoted above.
- **TFLSJ** (STEPBible's full Liddell-Scott-Jones, CC BY): a very long classical Greek lexicon, 24 MB and 8 MB
  files. Allowed, but not needed for a short dictionary line, and its entries are far too long for the study panel.
- **Abbott-Smith's Greek lexicon** on its own: public domain, but only reachable here through TBESG (above),
  which already merges it with the extended numbers.
- **The Treasury of Scripture Knowledge** as a separate digital edition: the CrossWire module page
  (https://crosswire.org/sword/modules/ModInfo.jsp?modName=TSK) says "Distribution License Public Domain", but it
  is a binary Sword module with no vote counts. OpenBible.info's set is built mostly from it and ranks it.
- **berean.bible downloads** (https://berean.bible/downloads.htm): the files listed there are Bible texts, the
  concordance, the topical index, outlines and the translation tables. There is no dictionary and no set of
  cross-references.
