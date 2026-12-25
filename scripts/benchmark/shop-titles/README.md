# 100 real shop titles

A test of the paste box's name reader on titles copied from real plant and seed shops. I wrote this page, the scoring script and every
hash in `manifest.json` before any reader was run on the titles. The result is in `public/benchmark/shop-titles.json`.

**The answers are AI labels.** No botanist checked them.

## The first result, all 100 titles
One run on December 23, 2026, on reader commit `eac9168`. Ranges are 95%.

| Reader | Right | Wrong | Can't tell |
|---|---|---|---|
| Paste box | 15 (9–23) | 1 (0–5) | 84 (76–90) |
| Extension, title only | 14 (9–22) | 1 (0–5) | 85 (77–91) |
| Exact names, state lists (`baseline.py`) | 1 (0–5) | 0 (0–4) | 99 (95–100) |
| Exact names, the app's names (`exact_same_names.py`) | 2 (1–7) | 0 (0–4) | 98 (93–99) |

- When the paste box named a plant, it was right 15 of 16 times (72–99%).
- It gave up on 73 of the 89 titles that do name a plant. "Can't tell" was the right answer for the other 11 titles.
- It did better on the `listed-search` titles (13 right, 1 wrong, 36 "Can't tell") than on `any` (2, 0, 48).
- On my made-up practice titles the same reader got 89 of 100. Real shop titles are much harder for it, so 89 is not what to expect from a shop.

## 50 titles to work on, 50 locked away
I wrote this part before I changed any code on this branch (December 24, 2026).

- The 100 titles and their answers are in a private folder outside this repo (`titles-test`). `set.csv` has them, and its hash is in `split.json`.
- `split.py` cut them into two halves of 50 with a fixed seed (20261223). Titles whose plants share a genus are in the same half, and each half has 25 of each
  group. The halves were saved on December 23, before anyone read a title for this work. I use the same halves again. A new random cut would
  put titles I already worked on into the locked half.
- I only read the `tune` half. The `held_out` half stays shut until the reader is finished. Then `score_half.py` scores it one time, next to the reader
  this branch started from (`001220f`), and I publish what it says.
- **This is the second time the locked half is scored.** An earlier try at the same change was scored on it on December 23 and never merged: the paste box went
  from 6 right and 0 wrong to 14 right and 2 wrong. Nobody read the titles, but I know what kind the 2 mistakes were: one named the wrong
  subspecies or variety of the right species, and one named the wrong species of the right genus. So this is a weaker test than titles nobody has scored.

### The result
One run on December 24, 2026 (6:18 PM Pacific, which the file shows as 02:18 UTC on the 25th). The reader was committed first (`bd7dadc`). Ranges are 95%. Saved in
`public/benchmark/shop-titles-halves.json` as `held_out_2`.

| Locked 50 | Right | Wrong | Can't tell |
|---|---|---|---|
| Paste box, before (`001220f`) | 6 (6–24%) | 0 (0–7%) | 44 |
| Paste box, now | 18 (24–50%) | 2 (1–13%) | 30 |
| Extension, title only, before | 6 (6–24%) | 0 (0–7%) | 44 |
| Extension, title only, now | 12 (14–37%) | 2 (1–13%) | 36 |

- 4 of the 50 name no single plant, so "Can't tell" is the right answer for them.
- No title that was right before is wrong or lost now. The 2 wrong ones were "Can't tell" before. They are the same 2 titles in both readers.
- After the score was saved I opened those 2 titles and no others. One is the right plant under another scientific name. The other is the right species with
  a variety name that the answer doesn't have. They count as wrong. In all 50 states and D.C. the app's verdict is the same with the answer's name.
- On the half I worked on, the paste box went from 9 right, 1 wrong to 22 right, 0 wrong, and the extension from 8 and 1 to 19 and 0. That half is
  not a fair test, because I tuned on it.
- I changed nothing in the reader after this score.

## The titles
- They come from product lists that 8 U.S. shops publish. I saved those lists on December 23, 2026, for the shop research, after reading each
  shop's robots.txt and Terms. I didn't load any page again for this test.
- I took out every title and page I had used before: the shop audit, the research rows and the tuning set. That left 9,013 titles.
- A fixed random seed (20261228) put them in order, taking turns between shops. I went down the order and skipped things that aren't
  plants, seeds or bulbs, such as tools, soil and gift cards. An AI (Claude) made those choices by reading the titles, before any answer existed.
- 50 titles are `listed-search`: the shop's own text prints the scientific name of a plant on a list the app uses, with at most two
  titles per plant. The other 50 are `any`: any plant listing. I report the two groups apart, because the first is not a normal mix of plants.

## The answers
- Two AI labelers (Claude) each got only the titles, in a different order, with no web, no shop text and no reader output. They wrote
  the species, or left it blank when the title doesn't name one species. They gave the same answer on 97 of 100.
- A third AI (Claude) saw both answers and the shop's description, and could look plants up. It got 49 titles: the 3 where the
  labelers differed, the ones a labeler was unsure of, the ones left blank, and the ones where the shop's text didn't print the name.
  It changed 2 answers that both labelers had given.
- Code then turned each answer into the accepted name in the USDA list the app uses. If that list doesn't have the plant, the answer
  stays as written, so the reader can't get that title right. It should say "Can't tell". The result says how many there are.

## The score
- One run, on the reader's frozen commit. `manifest.json` names that commit, and `score_once.py` stops if anything pinned there has changed.
  If the run is cut off, it is finished from there, saved answers are never asked for again, and the result says so.
- The paste box is the main result. The extension's reader is scored in the same run, as if each title were a shop page's title. On a real
  page it also reads the page's own labels, so this is only part of what it does.
- Both run next to two exact-name matchers. Both need the whole title to equal a name:
  - `baseline.py` uses the names printed on the state lists. It knows fewer plants than the app, more old
    spellings, and some plants twice under two spellings, so part of any gap comes from the names, not the reading.
    Some of its "wrong" answers are the right plant under another spelling.
  - `exact_same_names.py` uses the app's own name data, so that gap comes mostly from the reading.
- Some titles with a comma could be one plant or two. When the page asks which one you mean, the title counts as "Can't tell" (`page-asks.mjs`).
  The result also says how many there were, and the score without that step.
- The page splits some other titles in two and checks each part as its own plant ("Barberry, Rosy Glow"). There is no single answer to score,
  so those count as "Can't tell" too, even when the page would name the right plant. The result says how many there were.
- Right: the reader's accepted name is the same as the answer. Wrong: any other name, including a name for a title that should be blank. The rest is "Can't tell".
- I also count answers with the right species but a different subspecies or variety, and report that as a second number, not the main one.
- Ranges are 95% Wilson ranges.

## Limits
- 100 titles from 8 shops, all saved on one night. Other shops write titles differently, and titles from one shop are alike, so the true range is wider than the one shown.
- The labelers and the settler are the same AI model, so they can share a mistake.
- The titles and shop names stay outside this repo. `manifest.json` has a hash of each title with its answer, made with a
  private key. Nobody outside can check those hashes until I share the key.
