# CLAIMS.md: every claim in the write-up and video, with where it comes from

G3 gap #21 (ck6 080, Dec 23 2026). Each row: the claim as it appears in `docs/story/DEVPOST.md` (line) → the file and line that
proves it. Numbers also have a row in `NUMBERS.md` (N#). Line numbers are for branch `story` on Dec 23 2026; if a file moves,
search for the quoted key. Values in `public-data/live/bundle.json` were re-counted on Dec 23 by a throwaway Vitest probe that
called `loadBundle()`, `statsFor()` and `loadStates()` (not committed).

## Numbers

| DEVPOST line | Claim | Source (file:line or key) | NUMBERS |
|---|---|---|---|
| 5 | 517 plants listed noxious or invasive in California | `public-data/live/bundle.json` via `statsFor("CA")` (lib/stats.ts): 517 plants on 4 CA lists | 517 note |
| 13 | About 80% of the invasive plants Morey and others looked at could be bought online | CBS Minnesota, Apr 23 2025 (link in line 15); wording checked in `docs/story/OPENER-OPTIONS.md:18` | — |
| 16, 121, 161 | 6 of 74 listings leave open a state where the sale ban is in force | `public/data/audit-public.json:8` (`page_confirms_species` 74) and `:12` (`open_and_sale_ban_in_force` 6) | N1 |
| 121 | at 3 of 6 shops | `public/data/audit-public.json:18` (`sale_ban_listings_by_shop_count` 3), `:4` (`sellers_read` 6) | N1 |
| 121 | Italian arum, butterfly bush, Scotch broom; CA, OR, WA | `public/data/audit-public.json:21` (headline sentence) | N1 |
| 162 | 32 of 74 blocked by the seller in every listed state | `public/data/audit-public.json:9` (`page_blocks_every_listed_state` 32) | N4 |
| 102 | 15,465 listings read | `public/data/audit-public.json:5` | N2 |
| 103 | 2,181 matched a USDA plant | `public/data/audit-public.json:6` | N3 |
| 20, 118, 165 | 67 right, 15 wrong, 18 can't tell of 100 | `public/benchmark/resolver-heldout.json:4-7` | N5 |
| 21, 119, 165 | exact-name matching 12 / 0 / 88 | `~/Hackathons/_data/cracklehacks/tests/` (score.py, NOTES.md; outside the repo); not shown on the site | N6 |
| 120, 165 | sealed set 2: 88 right, 0 wrong, 12 can't tell | `public/benchmark/resolver-frozen-sealed-v2.json:4-7` | — |
| 77, 94 | 6,088 list rows | `public-data/live/bundle.json` → `entries.length` (probe: 6088) | N7 |
| 48, 77, 92 | 84 lists | `public-data/live/bundle.json` → distinct lists (probe: 84) | N8 |
| 78, 100, 211 | 48 states and Washington, D.C. | `public-data/live/bundle.json` (probe: `loadStates()` = 49 places, no AZ or MA); /extension prints the same words | N9 |
| 78, 178 | Arizona and Massachusetts get the federal list only | `/method` coverage table; probe: AZ and MA not in `loadStates()` | N21 |
| 79 | Lists checked Dec 20 to 23, 2026 | `public-data/live/bundle.json` → `as_of` = 2026-12-20 (77 of the 84 lists); `data/state-lists.json` → `read_on` = 2026-12-23 (the other 7) | N19 |
| 94 | 1,742 USDA plants | `public-data/live/bundle.json` → `taxa.length` (probe: 1742) | N10 |
| 66, 150 | "Banned from sale" for 12 states | probe: states with a sale_ban row that carries a quoted line = AR, CT, FL, ME, MS, MT, NH, NY, OH, PA, TX, UT; label rule `lib/copy.ts:9` | N11 |
| 75, 155, 175 | Office email filled in for 3 states (CA, OR, WA) | `lib/offices.ts:8-10` | N12 |
| 100 | 1,928 plant-and-state swap lists | native-swap data in `public-data/live/` (probe: 49 keys, sum 1928) | N13 |
| 76 | up to 50 plants at once | `lib/check.ts:11` (`MAX_LINES = 50`) | N14 |
| 153 | 4 of 10 shops' Terms forbid bots, 2 more unreadable | `~/Hackathons/_data/cracklehacks/private-prep/SELLER-TERMS.md` (moved out of the repo) | N15 |
| 48, 106 | 445 automated tests | `npx vitest run` on next @ b1bd488, Dec 23 2026: 29 files, 445 tests. Recount after the planner merges more branches | N16 |
| 54-56 | 61% of 1,285 invasive plants still sold, at 1,330 sellers | Beaury, Patrick & Bradley 2021 (doi link, line 55) + ESA press release (line 56) | N18 |
| 90 | First commit Dec 20, 2026, 11:09 AM PT | `git log --reverse` first commit on the repo | — |
| 113, 152 | Codex review of the comma parser ran 9 rounds | `~/Hackathons/_coord/handoffs/2026-12-21-0046--cracklehacks--codex--050-round-9-review.md` (round 9 of the job-050 review) | — |
| 18, 136, 163 | MN: 6 of 62 listed plants for sale with shipping to MN, 4 sellers; 4 prohibited or restricted, 2 specially regulated | `origin/ck3-research-2:data/research/stats.json` → `states[MN]` (`plants_counted`, `listed_plants`, `sellers_counted`, `plants_counted_by_kind`). **Not on next yet** | N22 |
| 18, 137, 163 | CA: 3 of 175, 2 sellers; the list is not by itself a sale ban | same file → `states[CA]`; the list wording is from `data/research/methods-note.md` | N23 |
| 138 | OR: 1 to 3 of 133, 1 to 2 sellers, tree and shrub seed caveat | same file → `states[OR].open_question` (`plants_low`, `sellers_low`, `caveat`) and `plants_counted` | N24 |
| 139 | WA: 3 to 4 of 132, 3 to 4 sellers, fennel caveat | same file → `states[WA].open_question` and `plants_counted` | N25 |
| 142-143 | MN would be 2 or 14 under other shipping rules | same file → `states[MN].if_exclusion_lists_not_counted`, `if_general_us_shipping_counted` | N22 |
| 17, 131, 144 | 19 sellers read, 87 skipped | same file → `sellers_checked`, sum of `sellers_skipped` | N26 |
| 176-177 | The checker has only Minnesota's advisory council list | `public-data/live/bundle.json`: all 311 MN rows are "Minnesota Invasive Species Advisory Council Ratings", `legal_effect` advisory | — |

## Word claims

| DEVPOST line | Claim | Source |
|---|---|---|
| 28 | Tree of heaven in CA: "On California's noxious weed list" | `lib/copy.ts:10` (LAW label); walked on port 3056 Dec 23 (`docs/JUDGE-WALK.md`, Dec 23 entry) |
| 30-31 | PA: "Banned from sale in Pennsylvania" + quoted law line | `lib/copy.ts:9`; quoted line is the PA row's `sale_quote` (schema `lib/schema.ts:34`) in `public-data/live/bundle.json`; walked Dec 23 |
| 67 | "On the invasive list (advice, not a law)" | `lib/copy.ts:13` |
| 67, 68 | "Can't tell", never guesses | `lib/copy.ts:15`; Mystery Vine walked Dec 23 |
| 197 | "Depends on the variety" | `lib/copy.ts:11` |
| 32-34 | Fix my cart: 5 CA native trees + Dr. Huebner's note | `lib/swap-notes.ts:29` (AIAL note), quote `lib/swap-notes.ts:15`; walked Dec 23 |
| 34, 73 | Report draft, never sent by the app | `lib/actions.ts` builds a `mailto:` draft; walked Dec 23 (To ipcinfo@cdfa.ca.gov = `lib/offices.ts:8`) |
| 108 | No AI runs in the app or the extension | `lib/match.ts`, `lib/verdict.ts` are pure code; no model calls in `app/` or `extension/` |
| 200-202 | Clean result says a list check is not a guarantee; /method links HACCP | `lib/verdict.ts:67` (`NOT_A_GUARANTEE`), `app/method/page.tsx:86-89`, `lib/copy.ts:123` (`HACCP_URL`) |

## People and quotes

Every named expert has QUOTE YES in `~/Hackathons/_coord/experts/LEDGER.md` (checked Dec 23 2026).

| DEVPOST line | Who | Source |
|---|---|---|
| 12-15 | Amy Morey (public, named in the news) | CBS Minnesota article, line 15 |
| 57-59 | Jo Latimore (public, named in the news) | Bridge Michigan article, line 59; `docs/story/OPENER-OPTIONS.md:23` |
| 184-191 | Dr. Cynthia Huebner | `lib/experts.ts:30`, `docs/experts/EXPERTS.md`, LEDGER line 40 |
| 193-197 | UF/IFAS researcher (by role, no name) | `lib/experts.ts:40-44` |
| 199-202 | Dr. Samuel Chan | `lib/experts.ts:52-53`, LEDGER line 46 |
| 204-206 | Prof. Nicholas Tippery, Dr. Bethany Bradley (not in the app yet) | `lib/experts.ts:60-72` (`notYet: true`), LEDGER lines 34 and 60 |
