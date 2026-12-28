# Ask before answering: the test plan

Written, committed and pushed before any title of this test was drawn. The result is added at the end, below the line, and nothing above the line changes after the draw.

## Why

Three sealed sets of real shop titles showed that the reader gives the wrong plant too often: 1 wrong of 200, then 11 of 200, then 8 of 200 after I fixed it.
Four of those last 8 would have shown a warning about the wrong plant. So Bad Seed now asks before it answers.

## The rule being tested

1. A shop title or a pasted line gets no verdict by itself. The page and the extension's card ask "Is this the plant?" and name the best match.
2. A verdict shows only after the shopper says yes, picks another plant, or types a name.
3. One exception: a full scientific name (genus and species) is printed, and it fits exactly one species in my data. That one is answered at once. It is counted on its own in every score.

## The titles

- **200 real titles of plants for sale**, from 10 online plant shops that gave no title to any test, audit or shop research of mine before. I read each shop's robots.txt and
  Terms on Dec 27 2026 and left out every shop that forbids automated reading or copying. Three of the 10 link no Terms from their home page. I saved only their public product lists, one request every 2 seconds.
- **Never seen.** A script takes out every title or page used before (all four earlier sets, their pools and practice titles, my old 100, the shop audits), also in another size, every title
  found in tests, code or docs on any branch, and every title in the saved pages the extension was built with. 6,551 saved listings, 6,083 left.
- **The answer comes from code**, not from me or an AI: the shop's own text has to print exactly one scientific name that the USDA list has. It is the same answer key as in the last test
  (`scripts/benchmark/live-reader-fix/key.mjs`).
- **The draw.** Seed `bad-seed-confirm-first-20261227`. Shops take turns, at most 2 titles per species, up to 100 plants on a list the app uses, then plants on no list, 200 in all. It runs once.
- Titles, shop names, answers and the salt stay in a private folder. The repo gets counts and keyed hashes.

## What is counted, once, for the paste box and for the extension

The page's title is all either one gets.

**(a) Verdicts nobody asked for**

- **Through the question path. Bar: 0.** `render.check.ts` draws the real result page and the real extension card for all 200 titles and looks for the words only an answer uses.
  A title fails if any of them shows without a yes and without the "scientific name is printed" note. The same check then presses yes, and has to see an answer every time. That shows it isn't blind.
  `tests/confirm-first.test.ts` does the same in the normal test run, so a later change can't undo it.
- **Through the scientific name. Bar: at most 1 of 200 answered for the wrong plant**, in each of the two. Any other species is wrong, whether the app would warn or say "not listed".
  If it misses, the exception is removed, every title asks, and I report the miss.

**(b) How good the suggestion is. No bar, reported as it comes out**

- The first plant named is the right one: n of 200.
- The right plant is in the first three: n of 200.
- Nothing is suggested: n of 200.

The first plant named is the one in the question, the first one offered under "Can't tell", or the one answered at once. If a title makes several cards, the first card counts.

## Checked before the draw

The same code ran on the 1,329 practice titles of the last test (`node scripts/benchmark/confirm-first/score.mjs --check`). They are not sealed and they are not part of any result.
On every 7th of them the check also draws the page and the card.

## Limits

- Only titles whose shop prints a scientific name somewhere on the page can be here. A shop can print the wrong name.
- The new shops print the scientific name in the title more often than the last ones. That is a harder test for the exception, and it makes the suggestions look better than they would on titles with everyday names only.
  So the result also shows how many titles were answered at once, asked about, and not recognized.
- This test can show that nothing is answered before a yes. It can't show whether shoppers say yes to the wrong plant.
- No change to the reader after the draw, and no second score. The only change allowed is to remove the exception.

---

## The result: both bars are met

Drawn at commit 61178db and scored once, on Dec 27 2026, at commit 251daf8 (`scripts/benchmark/confirm-first/manifest.json` and `result.json`). The exception stays in.

| 200 new titles | Paste box | Extension |
|---|---|---|
| Answers shown with no yes and no printed scientific name (bar: 0) | **0** | **0** |
| Answered at once because the scientific name is printed | 64 | 44 |
| ... for the wrong plant (bar: at most 1) | **0** | **0** |
| Asked "Is this the plant?" | 47 | 30 |
| ... naming the right plant | 47 | 30 |
| "Can't tell", with plants to pick from or a box to type in | 89 | 126 |
| **First plant named is right** | **136 of 200** | **100 of 200** |
| **Right plant in the first three** | **152 of 200** | **108 of 200** |
| Nothing suggested | 2 of 200 | 8 of 200 |

The drawn pages agree with the code on every count, and after a yes every question led to an answer (50 titles in the paste box and 30 in the extension; 3 of the 50 are titles
that make more than one card).

**What this does not show**

- **The exception had an easy test.** The answer key is the scientific name the shop prints, and the exception reads the scientific name in the title. It could only be wrong here if a shop's title and text
  named two plants, or if the app read a printed name wrong. A shop that prints the wrong name would fool both.
- **About half of the titles (108 of 200) print the scientific name.** On titles with everyday names only, the first suggestion is right less often. In the paste box, 72 of the 136 titles that got no answer at once had the right plant first.
- **Under "Can't tell" the first plant offered is often wrong:** 61 of 89 in the paste box and 91 of 126 in the extension. The card says so ("Can't tell"), offers up to three, and gives no answer until one is picked.
- 0 wrong of 64 still leaves room for up to about 6 in 100 (95% range 0 to 5.7%), and 0 of 44 for up to about 8 in 100.
- Nobody has measured how often a shopper says yes to the wrong plant.
- **The draw left out the hard cases for the exception:** 53 titles that name a variety, 62 with another plant in the text and 9 with a name that can mean two plants, because the answer key can't settle those.
  They are also the ones where an answer at once is most likely to be wrong.
- Only titles were tested. The extension can also answer from a page's "Botanical Name" line, and that has no test on new pages.

## After the score: the exception got stricter, twice

A fresh reviewer read the code and found a hole this set could not show. "Phragmites australis v. americanus" is a native plant, but the app read the first two words and answered at once for the invasive one.

The rules above allow one change after the draw: removing the exception. I removed part of it. An answer comes at once only if every other word next to the scientific name is one of the plant's own names or a
plain shop word. Any other word means the app asks.

A second fresh reviewer then got past that rule. "Phragmites australis, subsp. americanus" was still answered at once in the paste box, because a comma made it two items and each was read alone. Words in another
alphabet and signs like "≠" were dropped before I looked, and a variety named with a number or a shop word ('419', 'Tree') looked like a pot size. Now the whole typed line has to be explained, and any letter, sign or
quoted name that isn't the plant's own means the app asks. If the next line starts like the end of a plant name, it counts too. On a shop page the share title counts as well.

This change was made after the score, so the scored numbers above stay as they are and this is **not a new score**. `after.mjs` ran the same 200 titles again and only counted what changed (`after.json` as of commit b754ec0, reader at d68091b):

| The same 200 titles | Paste box, scored | Paste box, now | Extension, scored | Extension, now |
|---|---|---|---|---|
| Answered at once | 64 | 16 | 44 | 11 |
| Asked | 47 | 95 | 30 | 63 |
| "Can't tell" | 89 | 89 | 126 | 126 |

No title gets an answer at once that didn't have one before, no first plant changed, and no question changed. So on these titles it only asks more. That isn't true of every page: with "English ivy" in the product data and "Hedera helix" in the heading, the older version asked and this one answers, because it reads the heading too.

## The exception is out

A third fresh reviewer, who saw no code, tried about 3,500 different inputs in the paste box and on made-up shop pages, and found wrong plants answered at once. The clearest one: "Melaleuca leucadendra" in
Florida got the answer for *Melaleuca quinquenervia*, which is on the state's noxious weed list. USDA files the first name under the second plant, but GRIN keeps them as two species. No word on the line is
unexplained, so a stricter word rule can't catch it. What was tried and what came back: `docs/reviews/third-review-098.md`.

So I removed the exception, which is the one change the rules above allow. Every title and every pasted line now asks first. `after.mjs` ran the same 200 titles again and only counted (`after.json`, reader at 23ad3e4).
The scored numbers stay as they are, and this is **not a new score**:

| The same 200 titles | Paste box, scored | Paste box, now | Extension, scored | Extension, now |
|---|---|---|---|---|
| Answered at once | 64 | 0 | 44 | 0 |
| Asked | 47 | 109 | 30 | 74 |
| "Can't tell" | 89 | 91 | 126 | 126 |

The first card counts, as the plan says. Two titles hold a comma that splits them into two cards. The first card now says "Can't tell" and the second one asks about the right plant. For one of them the first plant offered is a
different one, so the first plant is right for 135 titles in the paste box, not 136. Every other title names the same plant first. The earlier recount (the table with 16 and 11) counted a card that asked about the same
plant even when it came second. I didn't count that one again by the plan's rule.

No question changed. What this doesn't fix: for a name like that, the question still names the other species, and a name typed into the box on the card is still answered straight from USDA's table.
