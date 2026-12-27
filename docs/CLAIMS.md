# Claims audit: every claim in the write-up and video, checked against the repo

Checked Wed Dec 23 2026 on `next` @ `833b502` (branch `ck6-claims-audit`). Nothing else in the repo was changed.

**What I read:** `docs/story/DEVPOST.md` (the newest write-up), `docs/story/VIDEO.md` (script v4),
`docs/story/RECORDING-SCRIPT.md` and `video/narration.json`. These replace nothing in `docs/story/CLAIMS.md`, which is the older
map without a status. The D line numbers below are for the write-up at `833b502`; `docs/story/CLAIMS.md` has the current ones.

**Status words**
- **PROVEN**: a file, test or cited link in this repo backs it, and I looked.
- **STALE**: the repo or the live site now says something different. Both versions are given.
- **NO PROOF**: nothing in this repo backs it. It may still be true. The row says where proof exists, if I found any.

**Where it appears:** D = line in DEVPOST.md, R = line number to record in RECORDING-SCRIPT.md, S = scene in VIDEO.md.
"Recount" means I counted `public-data/live/bundle.json` again with a small script. That file is one long line, so rows are
named by their fields instead of a line number.

**Totals: 120 claims. 114 PROVEN, 2 STALE, 4 NO PROOF.**

**Update, Dec 23 (job 500), against `next` plus ck1's number sync:** the counts are recounted (85 lists, 6,150 rows, 1,744 plants, 553 tests,
13 states), the finished word swaps are gone, and the range rows are new. Line numbers (D...) are from the first check, so search for the words.

**Update, Dec 23 (job 600):** the video opens on the demo shop now, the tagline has a new second sentence, and both match. Scene S1 is gone.
The times in the judge's map moved.

**Update, Dec 23 (job ck8 020):** the live site was checked again, and five STALE rows are PROVEN now. The write-up, README and `/method` were read
sentence by sentence; every line is in `docs/story/LINE-CHECK.md`.

**Update, Dec 23 (job ck7 030):** the source audit's fixes are in the data, so these counts moved: 517 to 533, 6,150 rows to 6,317, 1,345 plants to 1,392,
738 tests to 832. The live site shows the old numbers until the next deploy.

**Update, Dec 23 (job ck7 040):** the California number leaves out the 76 plants that are only on Cal-IPC's watch list, so 533 is now 457.

**Update, Dec 23 (jobs ck8 710 and 720):** velvet mesquite and two other plants came off the lists because the lists name a different plant, so 1,392 plants
is now 1,390, the plants on no list went from 403 to 405, and 37 with no USDA page is now 38. 845 tests are now 942. 457 didn't change.

## Fix these first
1. **The live site is older than `next`.** Checked again Dec 23 (job ck8 020): the home page says 517, and `/data` and the write-up's three
   pictures open. Three files that only `next` has are still a 404 there: `/benchmark/shop-titles.json`, `/benchmark/app-heldout.json` and
   `/data/audit-by-shop.json`. So the live `/method` doesn't show the app reader's scores yet, and the write-up says it does. Merge, then
   deploy, then check again.
2. **"67 vs 12" isn't the app's score.** The 67 is the shop audit's reader. The app's own reader gets 64 right, 14 wrong and 22 can't tell
   on the same titles (`public/benchmark/app-heldout.json`, Dec 23; before that day's rewrite it got 27, 9 and 64), and 15, 1 and 84 on 100 real
   shop titles (`public/benchmark/shop-titles.json`). The 12 now has its result file (`scripts/benchmark/baseline-set1.json`).

## Counts and lists

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| 457 plants are listed noxious or invasive in California | D5, R1, S2 | Recount: 533 different plants on rows with state CA or US, less 76 that are only on Cal-IPC's watch list. `scripts/california-count.mjs`, `lib/stats.ts`. The live home page still says 517 until the next deploy | PROVEN in `next`, STALE on the live site |
| Online shoppers can still buy some of the 457 | D5, D19, R2, S2 | `data/research/stats.json:118,124,125`: 3 of the 175 plants on California's noxious weed list (joint-vetch, tree of heaven, Scotch broom) were for sale with shipping to California, from 2 of 19 sellers, Dec 23, 2026. Recount: all 3 are in the 457. Only 3 are proven, so keep the word "some". It doesn't say a sale is illegal | PROVEN |
| 4 plant lists behind the 457, checked Dec 20, 2026 | S2 | Recount: 4 lists for CA + US; `as_of` 2026-12-20 in the bundle. 84 of the 457 are only on the federal list, or on it and the watch list | PROVEN |
| 85 lists | D48, D77, D92, R25 | Recount: 85 different state + list names. README.md:16. `app/method/page.tsx` prints the same count | PROVEN |
| 6,317 list rows | D77, D94 | Recount: `entries` = 6,317 | PROVEN |
| 1,390 plants on the lists | D103 | Recount: distinct `usda_symbol` in `entries` = 1,390. The other 405 of the 1,795 in `taxa` are on no list, such as native swaps | PROVEN |
| 48 states and Washington, D.C. | D78, D100, D211, R25 | Recount: 49 places, no AZ or MA. `tests/counts-and-dates.test.ts:18` | PROVEN |
| Arizona and Massachusetts get the federal list only, and the app says so | D78, D178 | `tests/federal-only.test.ts:20-22`; `app/method/page.tsx:150` | PROVEN |
| ...because I couldn't read their current official lists | D79 | `data/state-lists.json:519-541` (`not_loaded`, with the sites tried) | PROVEN |
| Federal list is 7 CFR 360.200 | D77-78 | Recount: US rows; `app/method/page.tsx:146` | PROVEN |
| Lists checked Dec 20 to 23, 2026 | D79, R25 | `as_of` 2026-12-20 in the bundle; `read_on` there is 2026-12-20 for 77 lists and 2026-12-23 for the other 8, plus 20 Wisconsin rows read Dec 23 | PROVEN |
| 1,928 plant-and-state swap lists, 48 states and D.C. | D100 | Recount of `public-data/live/swaps_by_state.json`: 49 places, 1,928 lists | PROVEN |
| "Banned from sale" for 13 states, and only with a quoted line | D65-66, D150, R9, S4 | Recount: AR, CT, FL, ME, MN, MS, MT, NH, NY, OH, PA, TX, UT; no sale-ban row is missing its quote. The line can come from the rule or from an official page about it, and the write-up says so | PROVEN |
| Minnesota's noxious weed list is in the checker; its separate list of prohibited water plants isn't yet | D176-177 | `bundle.json` → `missing_lists.MN` (Minnesota Rules, part 6216.0250, not loaded); the noxious weed list is loaded: `tests/minnesota.test.ts` | PROVEN |
| "Many list entries are advice, not law" | D149 | Recount: 3,210 of the 6,317 rows are on advice lists (77 of them, all Indiana's, also cite a state rule I haven't read, so that list's line says "a state rule may apply"). The old wording, "most lists", was wrong: it is 27 of 85 lists | PROVEN |
| Each row says what it legally does: sale ban, law list, advice, seed law | D93-94 | Recount: every row has `legal_effect` and `list_kind`; `lib/copy.ts:9-15` | PROVEN |
| Almost every plant has a USDA symbol, with synonyms and common names; 38 have no USDA page | D95-96 | Recount: `taxa` in the bundle, each keyed by its USDA symbol, or by `x-` and the list's name for 38 | PROVEN |
| Each list is linked in the README | D211 | README.md "Sources": 85 list lines | PROVEN |
| Every flagged answer shows its list, link and **date** | D77, R6, S2 | All 6,317 rows have the day I read them (`read_on`), and the card prints it, plus the list's own date when there is one (`lib/copy.ts:107-110`, `tests/counts-and-dates.test.ts`). 2,320 rows have no printed date | PROVEN |
| Each row keeps the date the list prints (if it prints one) and the day I read it | D93 | Same proof as the row above | PROVEN |
| "Every flagged answer already shows the day I read its list" | D180 | It does (`lib/copy.ts:107-110`) | PROVEN |

## What the app does

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| A Chrome extension that tells you on the shop page | D9, D63, R3 | `extension/src/content.ts`, `extension/manifest.json:6-8`; `tests/extension/pages.test.ts` (36 tests) | PROVEN |
| The Bad Seed card flags a plant on screen by 0:03, with 457 in the same shot | R1, S2 | In the recorded clip (`s2-flag.mp4`, outside this repo) the card with the red chip is up at about 2.8 seconds. The 457 isn't on the picture yet: that's a change in `video/`, with steps in `docs/story/RECORDING-SCRIPT.md`, "For the planner". That clip has to be recorded again too, to fit the new lines | STALE |
| Bad Seed, my Chrome extension, flagged one on this demo shop | R3, S2 | The demo shop runs the extension's own file, `content.js`, on the page (`public/bad-seed-content.js`, copied by `npm run ext:build`), so the card shows without installing anything. If a judge asks, say that | PROVEN |
| No sign-in anywhere | D26 | No login page or account code in `app/`; live pages open with no login (checked Dec 23) | PROVEN |
| Tree of heaven in California: "On California's noxious weed list", two list rows | D27-28, R4-6, S2 | Recount: AIAL in CA has the CDFA CCR 4500 row (law) and the Cal-IPC row (advice). `lib/copy.ts:10`; `docs/JUDGE-WALK.md:83` | PROVEN |
| ...each with its source and **date** | D29 | Both rows now show the day I read them; the Cal-IPC row says "no date printed" first (`lib/copy.ts:100,107-110`) | PROVEN |
| In Pennsylvania: "Banned from sale", with the quoted law | D30-31, R8, S3 | Recount: AIAL in PA, `sale_ban`, same words in `sale_quote`. `lib/verdict.ts:77`; `docs/JUDGE-WALK.md:84` | PROVEN |
| Fix my cart in California: boxelder, Pacific dogwood, ponderosa pine, quaking aspen, western redcedar | D32-33, S5 | Recount: AIAL swaps in CA = those 5. `docs/JUDGE-WALK.md:84-85` | PROVEN |
| A USDA Forest Service botanist's note about the cut wood is in the card | D33-34, R13-14 | `lib/swap-notes.ts:15,22-29`; `tests/swap-notes.test.ts:15` | PROVEN |
| Swaps are USDA-native to your state and never on your state's lists | D71-72, D100-101, R12 | `lib/actions.ts:26-31`; recount: 0 of 1,928 lists break it; `tests/live.test.ts:73` | PROVEN |
| Fix my cart never touches the shop's real cart | D72 | `lib/actions.ts:46` only makes text; `app/extension/page.tsx:25` | PROVEN |
| Report draft with the list row and page link, for plants on a law list | D34, D73-74, R15 | `lib/actions.ts:23` (law lists only), `:81-84`, `:93`, `:96-97`; `tests/actions.test.ts:49,66` | PROVEN |
| The app never sends anything | D74, D80, R16, R28 | `lib/actions.ts:3`; the report is a `mailto:` link (`:112-113`); no network call in `extension/src` or `lib` (searched) | PROVEN |
| Office email filled in for California, Oregon, Washington only | D74-75, D155-156, D175 | `lib/offices.ts:8-10`; source pages in `docs/OFFICES.md:11-13` | PROVEN |
| In other states the draft links the list's source and you add the address | D156, D175 | `lib/actions.ts:99,103` (empty address, link falls back to the list's source) | PROVEN |
| Up to 50 plants per paste | D35, D76 | `lib/check.ts:11`; `tests/actions.test.ts:73` | PROVEN |
| Oregon example: butterfly bush and tree of heaven are listed, Pacific ninebark isn't | D36-37 | Recount: BUDA2 and AIAL have an Oregon law row, PHCA11 has none; `docs/JUDGE-WALK.md:87` | PROVEN |
| Extension install steps | D39-41 | `app/extension/page.tsx:18-21`; `extension/popup.html:26`; the zip downloads (200, Dec 23) | PROVEN |
| Four kinds of answer words, set by the kind of list | D65-68 | `lib/copy.ts:9-15`; `tests/verdict.test.ts:47` | PROVEN |
| Butterfly bush: watch list (advice) in California, noxious weed list in Oregon | D69-70, R10 | `tests/live.test.ts`, `tests/california-count.test.ts` | PROVEN |
| Names that fit several plants get "Can't tell" and show each one | D67-68, D96-97, R17 | `tests/judge-walk.test.ts:46-47`; Mystery Vine: `tests/demo-shop.test.ts:18` | PROVEN |
| When the reader sees that a name fits more than one plant, it says "Can't tell" | D68 | Row above. Since Dec 27 a name it does read gets a question first, "Is this the plant?" (`lib/confirm.ts`, `tests/confirm-first.test.ts`). The old wording, "It never guesses", is gone from the write-up | PROVEN |
| Strips sizes, pots and prices; handles "Barberry, Japanese" | D96 | `tests/verdict.test.ts:34,56`; `tests/review-050.test.ts:18` | PROVEN |
| "Barberry, Japanese" is one plant; "Burning bush, Scotch broom" is two | D151 | `tests/review-050.test.ts:18`; `tests/cultivars-comma.test.ts:25` | PROVEN |
| One verdict function, same code on the site and in the extension | D48, D76, D98 | `lib/verdict.ts:30`; `extension/src/content.ts:6`; `tests/site-ext-agree-1.test.ts` (and 2, 3) | PROVEN |
| Data is bundled, so checks happen on your computer | D98-99, R27 | `scripts/build-extension.mjs`; `extension/src/content.ts:17`; `tests/ext-bundle.test.ts`. This is about the extension; pasted lists are checked on the site | PROVEN |
| Reads only the open page; opens no other page, clicks nothing | D80, R28 | `extension/manifest.json:6` (no site-wide permission, no background script); `extension/popup.html:29`; `app/extension/page.tsx:25` | PROVEN |
| No AI runs in the app or the extension | D108 | No AI package in `package.json`; no AI call in `app/`, `lib/`, `components/`, `extension/` (searched) | PROVEN |
| Every clean result says a check isn't a guarantee | D200-201 | `lib/verdict.ts:67`; `tests/honesty.test.ts:43-44` | PROVEN |
| `/method` shows my rules and both readers' scores | D48, D50 | `app/method/page.tsx`. On branch `story-line-check` it also shows the score on 100 real shop titles (15 / 1 / 84). Still not there: the plain-matching score (12) | PROVEN |

## Name test

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| Set 1: 67 right, 15 wrong, 18 can't tell, of 100 | D20, D48, D118, D165, R19-20, S8 | `public/benchmark/resolver-heldout.json:4-7`. I also ran the reader again on Dec 23 (it's outside this repo): 67 / 15 / 18 | PROVEN |
| Plain exact-name matching: 12 right, 0 wrong, 88 can't tell | D21, D119, D165, R21, S8 | `scripts/benchmark/baseline-set1.json` (added Dec 23). I also ran `scripts/benchmark/baseline.py` again: 12 / 0 / 88. Not on `/method` yet | PROVEN |
| Set 2 (sealed): 88 right, 0 wrong, 12 can't tell | D120, D165 | `public/benchmark/resolver-frozen-sealed-v2.json:4-7`. Not run again, to keep the set sealed | PROVEN |
| 95% ranges: set 1, 67 (57 to 75) right and 15 (9 to 23) wrong; plain matching, 12 (7 to 20) right and 0 (0 to 4) wrong; set 2, 88 (80 to 93) right and 0 (0 to 4) wrong | Results table | Wilson ranges from the counts in the rows above; `scripts/benchmark/ranges.py` | PROVEN |
| Plant by plant, the range for set 1's 67 is about 49 to 83 | Under the results table | `scripts/benchmark/ranges-audit-set1.json` (18 plants, 5 titles each, plus 10 titles with no plant) | PROVEN |
| The 100 titles are made up, and it was the first run | D20, D118, R19 | `scripts/benchmark/README.md`; `app/method/page.tsx:121`. Note: `/method` calls set 1 "partly disclosed" | PROVEN |
| Tuned on a third set, not counted | D124-125 | `scripts/benchmark/README.md` (`dev.csv`); `app/method/page.tsx:101` | PROVEN |
| Which reader each test scored: the audit's, or the paste box and extension | D123-124, R19 | `app/method/page.tsx` ("How often I read the name right"); `scripts/benchmark/README.md`. The app's own reader gets 89 / 0 / 11 on the tuning set (`public/benchmark/app-dev.json`) and 64 / 14 / 22 on set 1 (`public/benchmark/app-heldout.json`, Dec 23). On 100 real shop titles it gets 15 / 1 / 84 (`public/benchmark/shop-titles.json`). On the fourth 200 (Dec 27) the live one got 42 / 13 / 145 and the fixed one 36 / 8 / 156 (`scripts/benchmark/live-reader-fix/result.json`). On the fifth 200, now that it asks first, 64 / 0 / 136 (`scripts/benchmark/confirm-first/result.json`). The write-up's results table shows the 200-title sets | PROVEN |
| "A shop-audit name reader tested on titles it never saw (67 vs 12)" | D48 | `public/benchmark/resolver-heldout.json:4-7` and `scripts/benchmark/baseline-set1.json`. The write-up now says whose reader it is | PROVEN |
| The audit's reader has an optional Claude step, off for this test | D108-109 | `public/benchmark/resolver-heldout.json` (`ai_enabled` false, `mode` code_only) | PROVEN |

## Shop audit (6 shops)

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| 6 of 74 listings leave open a state where its sale ban is in force | D16, D121, D161, R23 | `public/data/audit-public.json:8,12,21` | PROVEN |
| 6 of 74 is 8.1%, range 3.8% to 16.6%, and the six shops are not a random sample | Results table and under it | Wilson range from `public/data/audit-public.json:8,12`. I picked the shops; nobody drew them at random | PROVEN |
| Without the shop with the most matches: 3 of 38 (7.9%), at 2 of 5 shops | Under the results table, Accomplishments, `/audit` | `public/data/audit-by-shop.json`; a test in `tests/review-050.test.ts` adds it up | PROVEN |
| At 3 of 6 shops | D121 | `public/data/audit-public.json:4,18` | PROVEN |
| Italian arum, butterfly bush, Scotch broom; CA, OR, WA | D121 | `public/data/audit-public.json:21`. A judge may ask why the app doesn't say "Banned from sale" for these: see the note under this table | PROVEN |
| 32 of 74 are blocked by the seller in every state where the plant is on a law list | D162 | `public/data/audit-public.json:9,23` | PROVEN |
| 15,465 listings read, 2,181 matched, Dec 20, 2026 | D102-103, D121 | `public/data/audit-public.json:2,5,6` | PROVEN |
| robots.txt obeyed, one request every 2 seconds, no logins, no orders | D102, R24 | `public/data/audit-public.json:26` says so. The crawler itself isn't in this repo, and the write-up says that (D105) | PROVEN |
| Pages on a state's law list were opened; for the 32 listings that left a listed state open, that state's selling rule was read too | D103-104 | `public/data/audit-public.json` (`method`, `limits`, `page_leaves_a_listed_state_open` = 32) | PROVEN |
| Claude did that rule reading, from official pages | Under the results table | ck1 job 140 put this in the write-up. The JSON and `app/audit/page.tsx:31` still say "I read". Make them match | NO PROOF |
| The app, the audit page and the write-up name no shop; anonymized counts are in the repo | D104-105, D154 | `public/data/audit-public.json` uses Shop A to F; `tests/data-page.test.ts:70` covers the research files | PROVEN |
| I checked the Terms of 10 shops: 4 forbid bots | D153 | True, but the proof isn't in this repo. My terms notes, kept outside it because they name shops: 4 of 10 have a quoted clause against bots or scraping (reread Dec 23). The audit read 6 shops, so have an answer ready | NO PROOF |
| ...and 2 wouldn't load | D153 | True, but the proof isn't in this repo. Same notes: 2 of the same 10 terms pages blocked me. The old wording, "2 more", sounded like 12 shops | NO PROOF |

**The question to be ready for:** the audit says sale bans are in force in California, Oregon and Washington. The app's 13 "Banned
from sale" states don't include any of those three. All three plants show as "On the noxious weed list" there. `/data` also
says California has a separate rule, 3 CCR 3060.3: a plant on its noxious weed list "may not be produced, held or offered for sale as nursery stock".
Honest answer: for the audit, Claude read each open state's separate sale rule on official pages, and
the app only says "banned" once the rule's exact line is in its data. `/audit` already explains this
(`app/audit/page.tsx:29-31`, "Why the checker says less than this"). Adding those lines to the data would be better still.

## Listings in eight states (19 sellers)

The write-up line numbers (D…) below are from the Dec 23 write-up. Wisconsin, Michigan, New York and Pennsylvania were added Dec 25: N30 to N33 in `docs/story/NUMBERS.md`.

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| 19 sellers checked, read Dec 23, 2026 | D17, D129-131, D141 | `data/research/stats.json:3-4` | PROVEN |
| Minnesota: 6 of 62, from 4 sellers | D18, D136, D163 | `data/research/stats.json:19,28,29` | PROVEN |
| ...4 prohibited or restricted, 2 specially regulated | D136 | `data/research/stats.json:31-35`; `app/data/page.tsx:64` | PROVEN |
| Minnesota would be 2 or 14 under other shipping rules | D142-143 | `data/research/stats.json:105,111` | PROVEN |
| California: 3 of 175, from 2 sellers | D18, D137, D163 | `data/research/stats.json:118,124,125` | PROVEN |
| A separate California rule, 3 CCR 3060.3, bars selling plants on its noxious weed list as nursery stock. The 3 I found were sold as seed, and I couldn't settle whether the rule covers seed | Seller table, `/data` | The rule's text, read Dec 23 2026 at law.cornell.edu/regulations/california/3-CCR-3060.3, and CDFA's page pi.cdfa.ca.gov/pqm/manual/htm/107.htm. Both sides on seed: 3060.3 names no seed exception, and Food and Agricultural Code 5005 and 5007 (read on an unofficial copy) define nursery stock as plants for planting and count seed as a plant; but 3060.1 and 3060.2, the standards it builds on, say "other than seed". Seed: the saved listing pages, outside this repo | PROVEN |
| Oregon: 1 to 3 of 133, from 1 to 2 sellers, with the seed caveat | D138 | `data/research/stats.json:181-259` (on `next` now) | PROVEN |
| Washington: 3 to 4 of 132, from 3 to 4 sellers, with the fennel caveat | D139 | `data/research/stats.json:263-361` (on `next` now) | PROVEN |
| Eight states of data at `/data` (four until Dec 25) | D49, D146, D220 | `data/research/stats.json` has all eight, and `/data` and `/method` both print them from it. The live `/data` answers 200 (checked Dec 23, job ck8 020) | PROVEN |
| 87 sites skipped, mostly for their rules or because I couldn't read the rules | D144-145 | `data/research/stats.json:5-11`: 28 + 9 + 9 + 30 + 11 = 87; `data/research/CODEBOOK.md:25` | PROVEN |
| A plant counts only if the page prints the name, ships there, and could be ordered that day | D131-132 | `app/data/page.tsx:78`; `data/research/CODEBOOK.md` | PROVEN |
| One listing can count in more than one state | D141-142 | `data/research/listings.csv`: Seller 01 and Seller 05 each have a tree of heaven row for both CA and MN, at the same price | PROVEN |
| Claude read the pages; no botanist checked them; I bought nothing | D143-144 | `app/data/page.tsx:79,82` | PROVEN |
| People can download and recount the data | D163-164 | `app/data/page.tsx:56-62`; `tests/data-page.test.ts:17`. The live files answer 200 (Dec 23). The sellers' names aren't in them, so "recount", not "check" | PROVEN |

## Tests, build and history

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| More than 550 automated tests | D48, D106, R26 | I ran all 35 test files on Dec 23, one file at a time: 553 passed. One file timed out on the busy Mac and passed when run again alone | PROVEN |
| "including tests for bugs the reviews found" | D106 | The old wording said every review bug. Tests from the reviews: `tests/review-040.test.ts`, `review-050`, `review-060`, `review-070` | PROVEN |
| Codex's review of the comma parser ran 9 rounds | D113, D151-152 | Git history: "codex review 050" round 2 to round 9 fixes (`4b41e9c`, `489dff1`, `fc44367`, `c296fc2`, `0996a3e`, `572b714`, `be2bfe6`, `679aa11`); `tests/cultivars-comma.test.ts:17` | PROVEN |
| First commit Dec 20, 2026, 11:09 AM PT | D90 | `git log --reverse`: 2026-12-20 11:09:46 -0800 | PROVEN |
| Planning happened before Dec 20; all code and data work during the event | D89-90 | Planning docs are dated Dec 17 to 19 (`docs/PREP.md:1`, `docs/PLAN.md:1`); every commit on this branch is Dec 20 to 23. But a state list index was also ready before (`docs/prep/STATE-LISTS-VERIFIED.csv`), and D89 says so | PROVEN |
| Claude Code wrote most of the code, in several parallel lanes | D112, D211-212 | README.md:147; the merge commits in `git log --merges` | PROVEN |
| Codex did code reviews, some data scripts and tests | D112, D212 | README.md:148 says the same. The old wording left out the scripts and tests | PROVEN |
| I designed the app, chose the rules and checked the results | D111 | README.md:147 says the same. It's a personal statement, so no file can prove it. Fine to keep | NO PROOF |
| Built with: Next.js 16, React 19, Zod, esbuild, Vitest, Manifest V3 | D209-210 | `package.json:14-29`; `extension/manifest.json:2` | PROVEN |
| Python for data and audit scripts | D210 | README.md:145; `scripts/benchmark/score.py`. The audit scripts are outside this repo (D105 says so) | PROVEN |
| Site, demo shop, method, audit, zip and code links open | D27, D35, D39, D48-50, D215-221 | All answered 200 on Dec 23, `/data` too (job ck8 020). The live build is `main` at `af8dcb0`, older than `next` | PROVEN |
| The write-up's three pictures load | D23, D83, D127 | They link to `main`. All three answered 200 on Dec 23 (job ck8 020) | PROVEN |

## Other people's facts and words

"In repo" means the repo records that the page was opened and read. I didn't open the outside pages again.

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| About 80% of the invasive plants Amy Morey's group looked at could be bought online | D12-15 | CBS Minnesota link at D15; exact words in `docs/story/OPENER-OPTIONS.md:18` | PROVEN |
| 61% of 1,285 invasive plants still for sale | D54-55 | DOI link at D55; abstract words in `docs/story/RUBRIC.md:54` | PROVEN |
| 1,330 nurseries, garden centers and online retailers | D55-56 | ESA link at D56; `docs/story/RUBRIC.md:57` | PROVEN |
| Some shops still offer plants to buyers in states that ban their sale | D53, D56 | `public/data/audit-public.json:12,21`: 6 listings leave such a state open. Nobody placed an order | PROVEN |
| "The shop page may not tell you" | D53 | The old wording said nobody tells you. The audit found the seller blocks every listed state on 32 of 74 listings, and 6 of 74 leave a sale-ban state open. No checkout was tested | PROVEN |
| Rules differ by state, and lists are spread over dozens of websites, PDFs and laws | D57, R7, S3 | README.md "Sources": 85 lists from 48 states, D.C. and the federal government | PROVEN |
| Lookups like this already exist: RISCC's viewer lists the states and Canadian provinces that regulate a plant, and the Regulated Plants Database covers 13 countries and blocs | After the Latimore quote | Both pages are linked there and were opened on Dec 23. The 13 is on the database's [method page](https://regulatedplants.unu.edu/method/) | PROVEN |
| Jo Latimore: "a lot to ask of a consumer" | D57-59 | Bridge Michigan link at D59; `docs/story/OPENER-OPTIONS.md:22-31` ("Exact lines") | PROVEN |
| Dr. Cynthia Huebner's three quotes | D184-188, R13 | `docs/experts/EXPERTS.md:9` (exact words), `:4` (permission) | PROVEN |
| Her study is from 2025 | D188 | `lib/swap-notes.ts:17`; the DOI has 2025 in it | PROVEN |
| What I changed after her advice | D189-191 | `lib/swap-notes.ts:22-29` | PROVEN |
| The plant-invasion researcher's advice, by role only | D193-195 | `lib/experts.ts:39-44`; `docs/experts/EXPERTS.md:18-21` | PROVEN |
| The cultivar rule that came from it | D195-197 | `tests/cultivars.test.ts:21-96`; `lib/cultivars.ts:40` | PROVEN |
| Dr. Samuel Chan's quote, and the HACCP link | D199-202 | `docs/experts/EXPERTS.md:29-32`; `app/method/page.tsx:135, 137` | PROVEN |
| Prof. Tippery's and Dr. Bradley's advice isn't built yet, and `/method` says so | D204-206 | `lib/experts.ts:56-72` (`notYet`); `tests/experts.test.ts:47` | PROVEN |
| Five experts, three changed the app within days | D166 | `lib/experts.ts:27-75`: five, two marked `notYet`; emails dated Dec 20 to 22 | PROVEN |

## The event and the video

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| Four criteria, 25% each | D44 | `docs/RULES.md:11-12,19` | PROVEN |
| The video times in the judge's map | D47-49 | `docs/story/VIDEO.md`, script table (0:00 to 0:43, 1:23, 0:43 to 2:00), changed Dec 23 with the new opening | PROVEN |
| The video is 2:30 | VIDEO.md:3 | The target lengths in RECORDING-SCRIPT.md, plus the gaps and pads in `video/narration.json`, add up to 2:30. That file still has the old opening (2:37). This is the plan; the final video isn't rendered yet | PROVEN |
| The picture matches the words | S2-S11 | `docs/story/VIDEO.md` says the last mp4 still shows old numbers, and S6 shows a `localhost` address. The new opening isn't in `video/` yet. Render again after the deploy | STALE |

## Words to swap in

None left in the write-up or the recording script. The Dec 23 number sync and this job put them in. The captions file
(`video/narration.json`, lines 1 to 6, 8, 9, 25 and 26) still has the old words or the old scenes and must be changed before the video is
rendered.
