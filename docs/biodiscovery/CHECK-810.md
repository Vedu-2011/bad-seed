# Does the BioDiscovery write-up match this release? (job 810, Dec 24 2026)

I compared `~/Hackathons/_data/biodiscovery/devpost.md` with `/method`, the files in this repo and the result files in `_data/biodiscovery/results/`.
I did not edit the write-up. **No number is wrong.** One date goes out of date when this release goes live, and three other lines are worth knowing about.

## Change these

| Where | Old words | New words | Why |
| --- | --- | --- | --- |
| "What is new", Reused list | "and updates to them through Dec 23" | "and updates to them through Dec 24" | Only once this release is live: it holds changes made Dec 24 |
| Section 1 table, the S16 row | "States regulate from **0 to 162** kinds of plants each." | "The lower 48 states regulate anywhere from **0 to 162** kinds of plants each." | `/method` says "the lower 48". The number is the same |

## Not wrong, but the two pages differ

- **Dr. Jacob Barney** is named and quoted in section 5 and is not on `/method`. The expert ledger has Dr. Barney's written yes to being quoted (Dec 21).
- **The botanist at a federal agency** has no name in section 5, and is named on `/method`. That is on purpose (planner note 7). Prof. Tippery is on `/method` only.
- **List sizes.** The write-up counts from the saved Dec 20 file: 77 lists, 5,981 rows, 45 states. `/method` shows today's file: 85 lists, 6,317 rows, 48 states and
  Washington, D.C. The write-up says so itself.

## What I checked, and it matches

- Every count in "What it is" and section 3, against `new-result.json`, `shop-range.json` and `species-table.md`: all five tables, the ranges, the chance figures and the seed-law count.
- The same count run on this release's list file. No yes or no in the 16-plant table changes, Japanese barberry is at 21 states, and the baseline is 19.6%, as limit 8 says.
- The shop check: 15,465 / 112 / 74, 32 / 6 / 21 / 1 / 14, 64 of 74 with a state list, 3.8% to 16.6%, 6 to 18.
- Name reading: 64 / 14 / 22 and 15 / 1 / 84, against `public/benchmark/`. If `title-reading` is ever joined, read both files again.
- California: 11 of the 457 plants have a swap, English ivy and Scotch broom among them, and the five Scotch broom swaps are the ones named.
- All ten sources, what each found, what it does not show and how much was read, against `lib/evidence.ts`.
- The quotes from Dr. Bradley and Dr. Chan, against `lib/experts.ts`. "Fix my cart" is the button's real label. Red and tan are the right colors.

Not checked: the source web pages themselves (job fx4 800 did that), the pictures and the video.
