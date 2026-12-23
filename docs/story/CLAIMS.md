# CLAIMS.md: every claim in the write-up and video, with where it comes from

G3 gap #21 (ck6 080, Dec 23 2026). Each row: the claim as it appears in `docs/story/DEVPOST.md` (line) → the file and line that
proves it. Numbers also have a row in `NUMBERS.md` (N#). Line numbers were found again on Dec 23 2026 (ck2 200); if a file moves,
search for the quoted words. Values in `public-data/live/bundle.json` were re-counted on Dec 23 by a throwaway Vitest probe that
called `loadBundle()`, `statsFor()` and `loadStates()` (not committed).

## Numbers

| DEVPOST line | Claim | Source (file:line or key) | NUMBERS |
|---|---|---|---|
| 5 | 517 plants listed noxious or invasive in California | `public-data/live/bundle.json` via `statsFor("CA")` (lib/stats.ts): 517 plants on 4 lists (3 for California and the federal list) | 517 note |
| 5 | Online shoppers can still buy some of them | `data/research/stats.json`, California: `plants_counted` 3 of `listed_plants` 175, `sellers_counted` 2 of 19, read Dec 23, 2026 | — |
| 13 | About 80% of the invasive plants Morey and others looked at could be bought online | CBS Minnesota, Apr 23 2025 (link in line 15); wording checked in `docs/story/OPENER-OPTIONS.md:18` | — |
| 16, 129, 185 | 6 of 74 listings leave open a state where the sale ban is in force | `public/data/audit-public.json:8` (`page_confirms_species` 74) and `:12` (`open_and_sale_ban_in_force` 6) | N1 |
| 129 | at 3 of 6 shops | `public/data/audit-public.json:18` (`sale_ban_listings_by_shop_count` 3), `:4` (`sellers_read` 6) | N1 |
| 129 | Italian arum, butterfly bush, Scotch broom; CA, OR, WA | `public/data/audit-public.json:21` (headline sentence) | N1 |
| 186 | 32 of 74 blocked by the seller in every listed state | `public/data/audit-public.json:9` (`page_blocks_every_listed_state` 32) | N4 |
| 109 | 15,465 listings read | `public/data/audit-public.json:5` | N2 |
| 110 | 2,181 matched a USDA plant; 112 of those on a state's law list, and only those pages were opened | `public/data/audit-public.json` → `matched_to_usda_plant`, `on_a_state_law_list_by_resolver` | N3 |
| 24, 126, 189 | 67 right, 15 wrong, 18 can't tell of 100 | `public/benchmark/resolver-heldout.json:4-7` | N5 |
| 25, 127, 189 | exact-name matching 12 / 0 / 88 | `scripts/benchmark/baseline-set1.json`; not shown on the site | N6 |
| 128, 189 | sealed set 2: 88 right, 0 wrong, 12 can't tell | `public/benchmark/resolver-frozen-sealed-v2.json:4-7` | — |
| 25, 143 | the app's own matcher (paste box) on the same 100 set 1 titles: 27 right, 9 wrong, 64 can't tell | `scripts/benchmark/app-names.mjs` run through `scripts/benchmark/score.py`, saved in `scripts/benchmark/results-app-set1.json`, Dec 23 2026; the set 1 titles aren't in the repo | N27 |
| 83, 101 | 6,150 list rows | `public-data/live/bundle.json` → `entries.length` (recount: 6150) | N7 |
| 53, 84, 99 | 85 lists | `public-data/live/bundle.json` → distinct lists (recount: 85) | N8 |
| 84, 107, 235 | 48 states and Washington, D.C. | `public-data/live/bundle.json` (probe: `loadStates()` = 49 places, no AZ or MA); /extension prints the same words | N9 |
| 84, 202 | Arizona and Massachusetts get the federal list only | `/method` coverage table; probe: AZ and MA not in `loadStates()` | N21 |
| 85 | Lists checked Dec 20 to 23, 2026 | `public-data/live/bundle.json` → `read_on` = 2026-12-20 for 77 lists, 2026-12-23 for the other 8 | N19 |
| 101 | 1,744 USDA plants | `public-data/live/bundle.json` → `taxa.length` (recount: 1744) | N10 |
| 71, 174 | "Banned from sale" for 13 states | recount: states with a sale_ban row that carries a quoted line = AR, CT, FL, ME, MN, MS, MT, NH, NY, OH, PA, TX, UT; label rule `lib/copy.ts:9` | N11 |
| 81, 179, 200 | Office email filled in for 3 states (CA, OR, WA) | `lib/offices.ts:8-10` | N12 |
| 107 | 1,928 plant-and-state swap lists | native-swap data in `public-data/live/` (probe: 49 keys, sum 1928) | N13 |
| 82 | up to 50 plants at once | `lib/check.ts:11` (`MAX_LINES = 50`) | N14 |
| 177 | Terms of 10 shops checked: 4 forbid bots, 2 wouldn't load | `~/Hackathons/_data/cracklehacks/private-prep/SELLER-TERMS.md` (moved out of the repo) | N15 |
| 53, 114 | More than 550 automated tests | `npx vitest run` on `ck2-judge-bundle`, Dec 23 2026: 36 files, 559 tests | N16 |
| 59-61 | 61% of 1,285 invasive plants still sold, at 1,330 sellers | Beaury, Patrick & Bradley 2021 (doi link, line 60) + ESA press release (line 61) | N18 |
| 97 | First commit Dec 20, 2026, 11:09 AM PT | `git log --reverse` first commit on the repo | — |
| 121, 175 | Codex review of the comma parser ran 9 rounds | `~/Hackathons/_coord/handoffs/2026-12-21-0046--cracklehacks--codex--050-round-9-review.md` (round 9 of the job-050 review) | — |
| 18, 160, 187 | MN: 6 of 62 listed plants for sale with shipping to MN, 4 sellers; 4 prohibited or restricted, 2 specially regulated | `data/research/stats.json` → `states[MN]` (`plants_counted`, `listed_plants`, `sellers_counted`, `plants_counted_by_kind`). | N22 |
| 18, 161, 187 | CA: 3 of 175, 2 sellers | same file → `states[CA]` | N23 |
| 20-21 | The 517 split: 265 on a law list, 252 only on advice lists | recount script in `NUMBERS.md`, from `public-data/live/bundle.json` (CA and US rows by `legal_effect`) | 517 note |
| 21-22 | The "some": joint-vetch, tree of heaven, Scotch broom, all on California's noxious weed list, all sold as seed | the three names in 3 CCR 4500 and in the bundle's CCR 4500 rows; `data/research/listings.csv` CA-001, CA-004, CA-018; seed: the saved pages, outside this repo | 517 note, N23 |
| 139-140, 186 | Without the biggest shop: 3 of 38 (7.9%), at 2 of 5 shops; that shop gave 36 of the 74 and 3 of the 6 | `public/data/audit-by-shop.json` | N1b |
| 147-149, 161 | 3 CCR 3060.3 bars selling plants on California's noxious weed list as nursery stock | the rule on Cornell LII and CDFA's page, both linked in the write-up, read Dec 23 2026 | N23 |
| 162 | OR: 1 to 3 of 133, 1 to 2 sellers, tree and shrub seed caveat | same file → `states[OR].open_question` (`plants_low`, `sellers_low`, `caveat`) and `plants_counted` | N24 |
| 163 | WA: 3 to 4 of 132, 3 to 4 sellers, fennel caveat | same file → `states[WA].open_question` and `plants_counted` | N25 |
| 166-167 | MN would be 2 or 14 under other shipping rules | same file → `states[MN].if_exclusion_lists_not_counted`, `if_general_us_shipping_counted` | N22 |
| 17, 155, 168 | 19 sellers read, 87 skipped | same file → `sellers_checked`, sum of `sellers_skipped` | N26 |
| 201 | Minnesota's noxious weed list is in the checker; its separate water-plant list isn't | `public-data/live/bundle.json`: MN has 311 advisory rows plus 62 rows from the noxious weed list (56 sale ban, 6 regulated); `missing_lists.MN` names the water-plant rule | — |

## Word claims

| DEVPOST line | Claim | Source |
|---|---|---|
| 33 | Tree of heaven in CA: "On California's noxious weed list" | `lib/copy.ts:10` (LAW label); walked on port 3056 Dec 23 (`docs/JUDGE-WALK.md`, Dec 23 entry) |
| 35-36 | PA: "Banned from sale in Pennsylvania" + a quoted line from the state's agriculture department | `lib/copy.ts:9`; quoted line is the PA row's `sale_quote` (schema `lib/schema.ts:35`) in `public-data/live/bundle.json`; walked Dec 23 |
| 72 | "On the invasive list (advice, not a law)" | `lib/copy.ts:13` |
| 72, 73 | "Can't tell", with each possibility it finds | `lib/copy.ts:15`; Mystery Vine walked Dec 23 |
| 221 | "Depends on the variety" | `lib/copy.ts:11` |
| 37-39 | Fix my cart: 5 CA native trees + Dr. Huebner's note | `lib/swap-notes.ts:29` (AIAL note), quote `lib/swap-notes.ts:15`; walked Dec 23 |
| 39, 79 | Report draft, never sent by the app | `lib/actions.ts` builds a `mailto:` draft; walked Dec 23 (To ipcinfo@cdfa.ca.gov = `lib/offices.ts:8`) |
| 116 | No AI runs in the app or the extension | `lib/match.ts`, `lib/verdict.ts` are pure code; no model calls in `app/` or `extension/` |
| 224-226 | Clean result says a list check is not a guarantee; /method links HACCP | `lib/verdict.ts:67` (`NOT_A_GUARANTEE`), `app/method/page.tsx:88-92`, `lib/copy.ts:137` (`HACCP_URL`) |

## People and quotes

Every named expert has QUOTE YES in `~/Hackathons/_coord/experts/LEDGER.md` (checked Dec 23 2026).

| DEVPOST line | Who | Source |
|---|---|---|
| 12-15 | Amy Morey (public, named in the news) | CBS Minnesota article, line 15 |
| 62-64 | Jo Latimore (public, named in the news) | Bridge Michigan article, line 64; `docs/story/OPENER-OPTIONS.md:23` |
| 208-215 | Dr. Cynthia Huebner | `lib/experts.ts:30`, `docs/experts/EXPERTS.md`, the Huebner row in LEDGER |
| 217-221 | UF/IFAS researcher (by role, no name) | `lib/experts.ts:40-44` |
| 223-226 | Dr. Samuel Chan | `lib/experts.ts:52-53`, the Chan row in LEDGER |
| 228-230 | Prof. Nicholas Tippery, Dr. Bethany Bradley (not in the app yet) | `lib/experts.ts:60-72` (`notYet: true`), the Tippery and Bradley rows in LEDGER |
