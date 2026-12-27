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
