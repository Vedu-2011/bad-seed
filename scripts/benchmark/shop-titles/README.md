# 100 real shop titles

A test of the paste box's name reader on titles copied from real plant and seed shops. I wrote this page, the scoring script and every
hash in `manifest.json` before any reader was run on the titles. The result is in `public/benchmark/shop-titles.json`.

**The answers are AI labels.** No botanist checked them.

## The result of the first test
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

## After the reader learned more names: one half, before and after
"Can't tell" on 84 of 100 was too many, so I split the 100 titles into two halves of 50 (`split.py`, seeded, plants of one genus kept together)
and saved the split in `split.json` before anyone read a title for this step. I worked on the `tune` half only. The `held_out` half was scored
once, on December 23, 2026, on reader commit `a0cfbbe`, against commit `470ea6b`. No held-out title was read, before or after the score.

| Held-out half, 50 titles | Right | Wrong | Can't tell |
|---|---|---|---|
| Paste box, before | 6 (6–24%) | 0 (0–7%) | 44 (76–94%) |
| Paste box, after | 14 (17–42%) | **2** (1–13%) | 34 (54–79%) |
| Extension, before | 6 (6–24%) | 0 (0–7%) | 44 (76–94%) |
| Extension, after | 9 (10–31%) | **2** (1–13%) | 39 (65–87%) |

- The goal was fewer "Can't tell" with no new wrong answers. The first part worked. The second didn't: wrong answers went from 0 to 2.
- The two wrong titles are the same in both readers, and both were "Can't tell" before. Checked by code, without reading the titles: one answer is
  the right species but the wrong subspecies or variety, and the other is a different species of the right genus. For both titles, the lists say the same about
  the plant I named and the right plant in every state, so neither hides a warning.
- 4 of the 50 titles name no single plant, so "Can't tell" is right for those.
- On the tuning half the paste box went from 9 right, 1 wrong, 40 "Can't tell" to 16, 1, 33. I worked on those titles, so that isn't a fair test.
- This half is used up. If the reader changes again because of these two answers, only new titles can test it fairly.
- Counts and ranges: `public/benchmark/shop-titles-halves.json`, made by `score_half.py`.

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
