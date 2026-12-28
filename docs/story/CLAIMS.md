# CLAIMS.md: every claim in the write-up and video, with where it comes from

G3 gap #21 (ck6 080, Dec 23 2026). Each row: a claim, where it is now, and the file that proves it. Numbers also have a row in `NUMBERS.md` (N#).
On Dec 25 2026 the write-up was cut to under 12,000 characters, so the first column names the section of `docs/story/DEVPOST.md` that has the claim,
or the page it moved to. Values in `public-data/live/bundle.json` were re-counted on Dec 23 by a throwaway Vitest probe that
called `loadBundle()`, `statsFor()` and `loadStates()` (not committed).

## Numbers

| Where it is now | Claim | Source (file:line or key) | NUMBERS |
|---|---|---|---|
| The problem; tagline in DEVPOST-FIELDS.md | 457 plants listed noxious or invasive in California | `public-data/live/bundle.json` via `statsFor("CA")` (lib/stats.ts): 457 plants on 4 lists (3 for California and the federal list), without 76 that are only on Cal-IPC's watch list; `scripts/california-count.mjs` | 457 note |
| Results, "The shop audit"; Full test numbers, the audit table (the video still says "Online shoppers can still buy some") | 3 plants on California's noxious weed list were for sale with shipping there | `data/research/stats.json`, California: `plants_counted` 3 of `listed_plants` 175, `sellers_counted` 2 of 19, read Dec 23, 2026 | — |
| The problem | About 80% of the invasive plants Morey and others looked at could be bought online | CBS Minnesota, Apr 24 2025 (link in line 15); wording checked in `docs/story/OPENER-OPTIONS.md:18` | — |
| Results, "The shop audit"; Full test numbers | 6 of 74 listings leave open a state where the sale ban is in force | `public/data/audit-public.json:8` (`page_confirms_species` 74) and `:12` (`open_and_sale_ban_in_force` 6) | N1 |
| /audit (cut from the write-up) | at 3 of 6 shops | `public/data/audit-public.json:18` (`sale_ban_listings_by_shop_count` 3), `:4` (`sellers_read` 6) | N1 |
| /audit (cut from the write-up) | Italian arum, butterfly bush, Scotch broom; CA, OR, WA | `public/data/audit-public.json:21` (headline sentence) | N1 |
| /audit (cut from the write-up) | 32 of 74 blocked by the seller in every listed state | `public/data/audit-public.json:9` (`page_blocks_every_listed_state` 32) | N4 |
| /method (cut from the write-up) | 15,465 listings read | `public/data/audit-public.json:5` | N2 |
| /method (cut from the write-up) | 2,181 matched a USDA plant; 112 of those on a state's law list, and only those pages were opened | `public/data/audit-public.json` → `matched_to_usda_plant`, `on_a_state_law_list_by_resolver` | N3 |
| Full test numbers, the first table; /method; /audit | Five sets of 200 real shop titles in the paste box, right / wrong / no answer yet: first 39 / 1 / 160; second 31 / 1 / 168; third 21 right, 1 wrong variety, 11 wrong, 167 no answer yet; fourth 42 / 13 / 145, then 36 / 8 / 156 after a fix, over the limit of 2; fifth, as scored, 64 / 0 / 136 | `public/benchmark/all-scores.json` → `title_sets`, made by `scripts/score-ranges.mjs` from `fresh-200-baselines.json`, `scripts/benchmark/live-reader-fix/{result,before-after}.json` and `scripts/benchmark/confirm-first/result.json` | N36, N37 |
| Results (the headline and the small table); Full test numbers; "Honest limits" | Fifth set, paste box, today: asks about 109 of 200 titles and says "Can't tell" for 91, first plant right for 135 (a recount on the same titles, not a new score). In the scored run 64 were answered at once from a printed scientific name, 64 right; the first plant it named was right for 136 of 200, the right one was in the first three for 152; 108 titles print the scientific name (11 in the fourth set); 0 wrong of 64 could mean up to 6 in 100; the draw skipped titles naming a variety or two plants; the exception is out, so 0 are answered at once now; 10 shops; half the titles picked because the plant is on a list. under "Can't tell" the first suggestion was wrong 61 of 89 times. Extension: 44 answers, 0 wrong (could mean up to 8 in 100), 0 at once now, asks about 74, first plant right for 100 | `public/benchmark/all-scores.json` → `ask_first`, from `scripts/benchmark/confirm-first/{result,manifest,after}.json` and `scripts/benchmark/live-reader-fix/manifest.json`; the plan and its limits: `docs/checks/confirm-first-plan.md` | N37 |
| Results, "Against plain AI" (39 and 171); Full test numbers; /method (the rates, the ranges and the newer paste box) | On the first 200 real shop titles: paste box live on Dec 25 1 wrong of 40 answered, 160 can't tell, 39 right (20%, 15 to 26); plain Claude 12 wrong of 188 answered, 5 wrong variety, 12 can't tell, 171 right (86%, 80 to 90); newer paste box 0 wrong of 69 answered, 1 wrong variety, 131 can't tell, 68 right (34%, 28 to 41), 119 of the 200 already seen as a draft | `public/benchmark/all-scores.json` (`fresh200-box`, `fresh200-claude`, `fresh200-newer-box`, `fresh81-newer-box`), made by `scripts/score-ranges.mjs` | — |
| /method (cut from the write-up) | 67 right, 15 wrong, 18 can't tell of 100 | `public/benchmark/resolver-heldout.json:4-7` | N5 |
| /method (cut from the write-up) | exact-name matching 12 / 0 / 88 | `scripts/benchmark/baseline-set1.json`; not shown on the site | N6 |
| /method (cut from the write-up) | sealed set 2: 88 right, 0 wrong, 12 can't tell | `public/benchmark/resolver-frozen-sealed-v2.json:4-7` | — |
| /method (cut from the write-up) | the app's own reader on 100 real shop titles: paste box 15 right, 1 wrong, 84 can't tell; extension 14, 1, 85 (147) | `public/benchmark/shop-titles.json` (`app_reader`, `extension_reader`), one run on reader commit eac9168 | N29 |
| /method (cut from the write-up); "an AI wrote the answer key" stays in "Older test" | 11 titles name no plant, 73 missed, right 15 of 16; AI answers; half picked because the shop's text names a listed plant (it read 13 of those 50 and 2 of the other 50); 8 shops | `public/benchmark/shop-titles.json` (`titles_that_name_no_single_plant`, `missed_resolvable`, `by_group`), `scripts/benchmark/shop-titles/README.md` | N29 |
| /method (cut from the write-up) | the app's own reader on the same 100 set 1 titles: paste box 64 right, 14 wrong, 22 can't tell | `public/benchmark/app-heldout.json` (`paste_box`), made by `scripts/score-app-reader.mjs` on reader commit f49d1ff (run again Dec 24 2026 after the shared-name fix, same totals); the set 1 titles aren't in the repo | N27 |
| /method (cut from the write-up) | the extension on the same titles: 59 right, 14 wrong, 27 can't tell | `public/benchmark/app-heldout.json` (`extension`) | N27 |
| /method (cut from the write-up) | before Dec 23 the paste box got 27 right and 9 wrong | `scripts/benchmark/results-app-set1.json` | N27 |
| How I built it | 6,317 list rows | `public-data/live/bundle.json` → `entries.length` (recount: 6317) | N7 |
| How I built it; Sources | 85 lists | `public-data/live/bundle.json` → distinct lists (recount: 85) | N8 |
| How I built it | 48 states and Washington, D.C. | `public-data/live/bundle.json` (probe: `loadStates()` = 49 places, no AZ or MA); /extension prints the same words | N9 |
| Honest limits; What's next | Arizona and Massachusetts get the federal list only | `/method` coverage table; probe: AZ and MA not in `loadStates()` | N21 |
| the home page (cut from the write-up) | Lists checked Dec 20 to 23, 2026 | `public-data/live/bundle.json` → `read_on` = 2026-12-20 for 77 lists, 2026-12-23 for the other 8 | N19 |
| cut from the write-up | 1,390 plants on the lists | `public-data/live/bundle.json` → distinct `entries[].usda_symbol` (recount: 1390) | N10 |
| What the warning card says, the 3 pictures; tagline, second sentence | The card on the demo shop (tree of heaven, CA), butterfly bush in CA (watch list) and OR (noxious weed list), Fix my cart on 3 plants (2 swapped, poppy stays) | `docs/screenshots/writeup-3/`, taken by `shoot.mjs` there from a local build of the `confirm-first` branch, after a yes on each plant, Dec 27 2026 | — |
| What the warning card says | "Banned from sale" for 13 states | recount: states with a sale_ban row that carries a quoted line = AR, CT, FL, ME, MN, MS, MT, NH, NY, OH, PA, TX, UT; label rule `lib/copy.ts:9` | N11 |
| What the warning card says | Office email filled in for 3 states (CA, OR, WA) | `lib/offices.ts:8-10` | N12 |
| cut from the write-up; "most listed plants don't have a swap yet" stays in What the warning card says | 1,928 plant-and-state swap lists | native-swap data in `public-data/live/` (probe: 49 keys, sum 1928) | N13 |
| cut from the write-up; the paste box says it | up to 50 plants at once | `lib/check.ts:12` (`MAX_LINES = 50`) | N14 |
| How I built it (10 shops' terms only) | Terms of 10 shops checked: 4 forbid bots, 2 wouldn't load | My Terms notes, kept private | N15 |
| How I built it | More than 1,200 automated tests (the video says more than 550, which is also true) | `npx vitest run` on `join-fixes`, Dec 25 2026: 59 files, 1,337 tests (1,335 passed, 2 skipped) | N16 |
| /method (cut from the write-up) | 61% of 1,285 invasive plants still sold, at 1,330 sellers | Beaury, Patrick & Bradley 2021 (doi link, line 62) + ESA press release (line 63) | N18 |
| How I built it | First commit Dec 20, 2026, 11:09 AM PT | `git log --reverse` first commit on the repo | — |
| cut from the write-up | Codex review of the comma parser ran 9 rounds | `~/Hackathons/_coord/handoffs/2026-12-21-0046--cracklehacks--codex--050-round-9-review.md` (round 9 of the job-050 review) | — |
| Results; Full test numbers (4 sellers: /data) | MN: 6 of 62 listed plants for sale with shipping to MN, 4 sellers; 4 prohibited or restricted, 2 specially regulated | `data/research/stats.json` → `states[MN]` (`plants_counted`, `listed_plants`, `sellers_counted`, `plants_counted_by_kind`). | N22 |
| Results; Full test numbers (2 sellers: /data) | CA: 3 of 175, 2 sellers | same file → `states[CA]` | N23 |
| The problem (268 and 189, "mostly there as advice" because of the 4 and the 35 here); the rest is on /method | The 457 split: 268 on a law list, 189 with no line of their own on a law list (one has a line for the species or genus of 4 of them; 35 are there only because of CDFA's weed ratings); 76 watch-only plants left out | `tests/california-count.test.ts` (the 4 and the 35), `scripts/california-count.mjs` and the recount script in `NUMBERS.md`, from `public-data/live/bundle.json` (CA and US rows by `legal_effect`) | 457 note |
| Results; Full test numbers (sold as seed); the three names are on /data | The plants I found for sale to California: joint-vetch, tree of heaven, Scotch broom, all on California's noxious weed list, all sold as seed | the three names in 3 CCR 4500 and in the bundle's CCR 4500 rows; `data/research/listings.csv` CA-001, CA-004, CA-018; seed: the saved pages, outside this repo | 457 note, N23 |
| /audit (cut from the write-up) | Without the shop with the most matches: 3 of 38 (7.9%), at 2 of 5 shops; that shop gave 36 of the 74 and 3 of the 6 | `public/data/audit-by-shop.json` | N1b |
| Results; Full test numbers | 5 of the 6 were sold out the day I read them | `public/data/audit-by-shop.json` → `of_those_in_stock` (adds up to 1) | N1c |
| /data (cut from the write-up) | 3 CCR 3060.3 bars selling plants on California's noxious weed list as nursery stock | the rule on Cornell LII and CDFA's page, both linked in the write-up, read Dec 23 2026 | N23 |
| /data (cut from the write-up) | OR: 1 to 3 of 133, 1 to 2 sellers, tree and shrub seed caveat | same file → `states[OR].open_question` (`plants_low`, `sellers_low`, `caveat`) and `plants_counted` | N24 |
| /data (cut from the write-up) | WA: 3 to 4 of 132, 3 to 4 sellers, fennel caveat | same file → `states[WA].open_question` and `plants_counted` | N25 |
| /data (cut from the write-up); Honest limits says the counts depend on how strictly I read shipping | MN would be 2 or 14 under other shipping rules | same file → `states[MN].if_exclusion_lists_not_counted`, `if_general_us_shipping_counted` | N22 |
| How I built it, State check; Links | Eight states' own lists, read Dec 23, 2026 | `data/research/stats.json` → 8 `states`, `read_date_pt` | N22–N25, N30–N33 |
| How AI helped (no AI in the app) | The reader has no AI, a check costs no AI fee (cut from the write-up), and each flagged answer links its list and says when I read it | no model calls in `lib/`, `app/` or `extension/src/`; `components/verdict/VerdictCard.tsx:30` and `extension/src/content.ts:265` print the list's link and `dateWords()`; every one of the 6,317 bundle rows has `source_url` and `read_on`. Left out: "runs on your computer" and "sends nothing" are true for the extension only (the paste box sends the list to my server), and not every list is an official one | N7 |
| /audit and /method (not in the write-up) | Second shop check, AI + rules, not checked by a person: 11 of 192, 5.7% (3.2 to 10.0), by shop 0.6 to 24.4 | `public/data/audit-second-check.json` → `headline`, `ranges_95.redraw_sellers` | N34 |
| /audit (not in the write-up) | California in that check: 0 of 192, plus 2 seed listings that are unclear. It said 2 of 192 until Dec 25, and the page says it was changed after the count | same file → `california_seed`; the rule in `docs/impact/audit-300/RULES.md`, last section | N35 |
| Results; Full test numbers (19); /data (87) | 19 sellers read, 87 skipped | same file → `sellers_checked`, sum of `sellers_skipped` | N26 |
| /method (cut from the write-up) | Minnesota's noxious weed list is in the checker; its separate water-plant list isn't | `public-data/live/bundle.json`: MN has 324 advisory rows plus 62 rows from the noxious weed list (56 sale ban, 6 regulated); `missing_lists.MN` names the water-plant rule | — |
| /method (cut from the write-up) | A Dec 23 check found at least 135 list entries the first import had left out, and they're in now; 41 Wisconsin plants that start Jan 1 2027 aren't | `docs/source-audit/dropped.json` (135 with `covered` false), `data/audit-fixes.json` (the added rows), `tests/audit-fixes.test.ts`; `missing_lists.WI` in the bundle | — |
| How I built it ("almost every plant") | 38 plants have no USDA page and keep the list's name | plants in `public-data/live/bundle.json` whose `usda_symbol` starts with `x-` (38, all on a list) | N10 |

## Word claims

| Where it is now | Claim | Source |
|---|---|---|
| Try it, step 1 | Tree of heaven in CA: "On California's noxious weed list" | `lib/copy.ts:10` (LAW label); walked on port 3056 Dec 23 (`docs/JUDGE-WALK.md`, Dec 23 entry) |
| Try it, step 2 | PA: "Banned from sale in Pennsylvania" + a quoted line from the state's agriculture department | `lib/copy.ts:9`; quoted line is the PA row's `sale_quote` (schema `lib/schema.ts:36`) in `public-data/live/bundle.json`, found word for word on the [department's page](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists) Dec 23 2026; walked Dec 23 |
| Try it, step 4 | Mystery Vine says "Can't tell"; typing "tree of heaven" and pressing "Check this name" gives that plant's answer (with California picked: on California's noxious weed list) | `lib/pick-rule.ts`, `lib/pick.ts`; walked on port 3062 Dec 25 (`e2e/name-pick.mjs` too) |
| What the warning card says | "On the invasive list (advice, not a law)", or "(a state rule may apply)" where Indiana's page cites one | `lib/copy.ts:13`, `lib/copy.ts:52-55`; 77 Indiana rows in the bundle |
| How I built it, Names | "Can't tell", with each possibility it finds | `lib/copy.ts:15`; Mystery Vine walked Dec 23 |
| Try it, step 3 | Fix my cart: 5 CA native trees + Dr. Huebner's note | USDA's [state-level map data](https://apps.geo.fpac.usda.gov/nrcs-geodata/rest/services/land_use_land_cover/plants/MapServer/4) labels all 5 "Native" in California (asked again Dec 23 2026); `lib/swap-notes.ts:29` (AIAL note), quote `lib/swap-notes.ts:15`; walked Dec 23 |
| What the warning card says | Report draft, never sent by the app | `lib/actions.ts` builds a `mailto:` draft; walked Dec 23 (To ipcinfo@cdfa.ca.gov = `lib/offices.ts:8`) |
| The answer depends on your state (RISCC only; the rest was cut) | RISCC's viewer lists the states and Canadian provinces that regulate a plant you pick, all at once; the Regulated Plants Database covers 13 countries and blocs; RISCC also links a sheet with the states' wording; Bad Seed's card shows a quoted sale line for 13 states and checks one state at a time | Both pages linked in line 67 and opened Dec 23 2026; the 13 countries and blocs is on the database's [method page](https://regulatedplants.unu.edu/method/). RISCC's [sheet](https://docs.google.com/spreadsheets/d/1XdmtsDxd4A3fURZixemEsAvCmYQ8_XM9d10WezWCWlg/edit), tab "Reg.Level Definitions", opened Dec 23; it has Pennsylvania's sentence. 13 states: distinct states with a `sale_quote` on a `sale_ban` row in `public-data/live/bundle.json` |
| How AI helped | No AI runs in the app or the extension | `lib/match.ts`, `lib/verdict.ts` are pure code; no model calls in `app/` or `extension/` |
| What experts told me | Clean result says a list check is not a guarantee; /method links HACCP | `lib/verdict.ts:67` (`NOT_A_GUARANTEE`), `app/method/page.tsx:137`, `lib/copy.ts:146` (`HACCP_URL`) |

## People and quotes

Every named expert has QUOTE YES in `~/Hackathons/_coord/experts/LEDGER.md` (checked Dec 23 2026; Valliere added Dec 27 2026).

| Where it is now | Who | Source |
|---|---|---|
| The problem | Amy Morey (public, named in the news) | CBS Minnesota article, line 15 |
| cut from the write-up | Jo Latimore (public, named in the news) | Bridge Michigan article, line 66; `docs/story/OPENER-OPTIONS.md:23` |
| What experts told me | Dr. Cynthia Huebner | `lib/experts.ts:30`, `docs/experts/EXPERTS.md`, the Huebner row in LEDGER |
| What experts told me | Plant-invasion researcher (by role, no name) | `lib/experts.ts:40-44` |
| What experts told me | Justin M. Valliere, PhD, by name and title, one exact quote; 225 rated plants show the rating, 139 pages say "not a sales ban" (139 names on 139 separate pages, counted Dec 27 2026); the not-listed note and his seven questions; he checked a few species on Dec 28 2026, with his words | `docs/experts/EXPERTS.md` (exact words, permission Dec 27 2026), `lib/nursery-questions.ts`, `tests/nursery-questions.test.ts`, `tests/calipc.test.ts`, `public-data/live/calipc.json`, `components/verdict/CalIpcNote.tsx` |
| Testers, and What experts told me | Two scientists who tried the live app on Dec 28 2026, by role only, no name and no quote | `lib/experts.ts` (ids `wisconsin-rule`, `six-plants`), `docs/experts/EXPERTS.md` |
| What experts told me, by name | Dr. Samuel Chan | `lib/experts.ts` (id `chan`), the Chan row in LEDGER |
| What experts told me, "Not in the app yet", by name | Prof. Nicholas Tippery, Dr. Bethany Bradley (not in the app yet) | `lib/experts.ts` (ids `tippery`, `bradley`, `notYet: true`), the Tippery and Bradley rows in LEDGER |
