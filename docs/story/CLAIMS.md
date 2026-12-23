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
| 16, 120, 141 | 6 of 74 listings leave open a state where the sale ban is in force | `public/data/audit-public.json:9` (`page_confirms_species` 74) and `:12` (`open_and_sale_ban_in_force` 6) | N1 |
| 120 | at 3 of 6 shops | `public/data/audit-public.json:17` (`sale_ban_listings_by_shop_count` 3), `:4` (`sellers_read` 6) | N1 |
| 120 | Italian arum, butterfly bush, Scotch broom; CA, OR, WA | `public/data/audit-public.json:21` (headline sentence) | N1 |
| 142 | 32 of 74 blocked by the seller in every listed state | `public/data/audit-public.json:10` (`page_blocks_every_listed_state` 32) | N4 |
| 101 | 15,465 listings read | `public/data/audit-public.json:5` | N2 |
| 102 | 2,181 matched a USDA plant | `public/data/audit-public.json:6` | N3 |
| 19, 117, 143 | 67 right, 15 wrong, 18 can't tell of 100 | `public/benchmark/resolver-heldout.json:4-7` | N5 |
| 20, 118, 143 | exact-name matching 12 / 0 / 88 | `~/Hackathons/_data/cracklehacks/tests/` (score.py, NOTES.md; outside the repo); also shown on /method | N6 |
| 119, 143 | sealed set 2: 88 right, 0 wrong, 12 can't tell | `public/benchmark/resolver-frozen-sealed-v2.json:4-7` | — |
| 76, 93 | 6,088 list rows | `public-data/live/bundle.json` → `entries.length` (probe: 6088) | N7 |
| 47, 76, 91 | 84 lists | `public-data/live/bundle.json` → distinct lists (probe: 84) | N8 |
| 77, 99, 187 | 48 states and Washington, D.C. | `public-data/live/bundle.json` (probe: `loadStates()` = 49 places, no AZ or MA); /extension prints the same words | N9 |
| 77, 154 | Arizona and Massachusetts get the federal list only | `/method` coverage table; probe: AZ and MA not in `loadStates()` | N21 |
| 78 | Lists checked Dec 20, 2026 | `public-data/live/bundle.json` → `as_of` = 2026-12-20 | N19 |
| 93 | 1,742 USDA plants | `public-data/live/bundle.json` → `taxa.length` (probe: 1742) | N10 |
| 65, 130 | "Banned from sale" for 12 states | probe: states with a sale_ban row that carries a quoted line = AR, CT, FL, ME, MS, MT, NH, NY, OH, PA, TX, UT; label rule `lib/copy.ts:9` | N11 |
| 74, 135, 153 | Office email filled in for 3 states (CA, OR, WA) | `lib/offices.ts:8-10` | N12 |
| 99 | 1,928 plant-and-state swap lists | native-swap data in `public-data/live/` (probe: 49 keys, sum 1928) | N13 |
| 75 | up to 50 plants at once | `lib/check.ts:11` (`MAX_LINES = 50`) | N14 |
| 133 | 4 of 10 shops' Terms forbid bots, 2 more unreadable | `docs/prep/SELLER-TERMS.md` | N15 |
| 47, 105 | 305 automated tests | `npx vitest run` on story (rebased on next @ 76ca2a5), Dec 23 2026: 25 files, 305 passed | N16 |
| 53-55 | 61% of 1,285 invasive plants still sold, at 1,330 sellers | Beaury, Patrick & Bradley 2021 (doi link, line 54) + ESA press release (line 55) | N18 |
| 89 | First commit Dec 20, 2026, 11:09 AM PT | `git log --reverse` first commit on the repo | — |
| 112, 132 | Codex review of the comma parser ran 9 rounds | `~/Hackathons/_coord/handoffs/2026-12-21-0046--cracklehacks--codex--050-round-9-review.md` (round 9 of the job-050 review) | — |

## Word claims

| DEVPOST line | Claim | Source |
|---|---|---|
| 27 | Tree of heaven in CA: "On California's noxious weed list" | `lib/copy.ts:10` (LAW label); walked on port 3056 Dec 23 (`docs/JUDGE-WALK.md`, Dec 23 entry) |
| 29-30 | PA: "Banned from sale in Pennsylvania" + quoted law line | `lib/copy.ts:9`; quoted line is the PA row's `sale_quote` (schema `lib/schema.ts:34`) in `public-data/live/bundle.json`; walked Dec 23 |
| 66 | "On the invasive list (advice, not a law)" | `lib/copy.ts:13` |
| 66, 67 | "Can't tell", never guesses | `lib/copy.ts:15`; Mystery Vine walked Dec 23 |
| 173 | "Depends on the variety" | `lib/copy.ts:11` |
| 31-33 | Fix my cart: 5 CA native trees + Dr. Huebner's note | `lib/swap-notes.ts:29` (AIAL note), quote `lib/swap-notes.ts:15`; walked Dec 23 |
| 33, 72 | Report draft, never sent by the app | `lib/actions.ts` builds a `mailto:` draft; walked Dec 23 (To ipcinfo@cdfa.ca.gov = `lib/offices.ts:8`) |
| 107 | No AI runs in the app or the extension | `lib/match.ts`, `lib/verdict.ts` are pure code; no model calls in `app/` or `extension/` |
| 176-178 | Clean result says a list check is not a guarantee; /method links HACCP | `lib/verdict.ts:66` (`NOT_A_GUARANTEE`), `app/method/page.tsx:85-88`, `lib/copy.ts:116` |

## People and quotes

Every named expert has QUOTE YES in `~/Hackathons/_coord/experts/LEDGER.md` (checked Dec 23 2026).

| DEVPOST line | Who | Source |
|---|---|---|
| 12-15 | Amy Morey (public, named in the news) | CBS Minnesota article, line 15 |
| 56-58 | Jo Latimore (public, named in the news) | Bridge Michigan article, line 58; `docs/story/OPENER-OPTIONS.md:23` |
| 160-167 | Dr. Cynthia Huebner | `lib/experts.ts:30`, `docs/experts/EXPERTS.md`, LEDGER line 40 |
| 169-173 | UF/IFAS researcher (by role, no name) | `lib/experts.ts:40-44` |
| 175-178 | Dr. Samuel Chan | `lib/experts.ts:52-53`, LEDGER line 46 |
| 180-182 | Prof. Nicholas Tippery, Dr. Bethany Bradley (not in the app yet) | `lib/experts.ts:60-72` (`notYet: true`), LEDGER lines 34 and 60 |
