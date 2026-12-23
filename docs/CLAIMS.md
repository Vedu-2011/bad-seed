# Claims audit: every claim in the write-up and video, checked against the repo

Checked Wed Dec 23 2026 on `next` @ `833b502` (branch `ck6-claims-audit`). Nothing else in the repo was changed.

**What I read:** `docs/story/DEVPOST.md` (the newest write-up), `docs/story/VIDEO.md` (script v3),
`docs/story/RECORDING-SCRIPT.md` and `video/narration.json`. These replace nothing in `docs/story/CLAIMS.md`, which is the older
map without a status.

**Status words**
- **PROVEN**: a file, test or cited link in this repo backs it, and I looked.
- **STALE**: the repo or the live site now says something different. Both versions are given.
- **NO PROOF**: nothing in this repo backs it. It may still be true. The row says where proof exists, if I found any.

**Where it appears:** D = line in DEVPOST.md, R = line number to record in RECORDING-SCRIPT.md, S = scene in VIDEO.md.
"Recount" means I counted `public-data/live/bundle.json` again with a small script. That file is one long line, so rows are
named by their fields instead of a line number.

**Totals: 111 claims. 93 PROVEN, 9 STALE, 9 NO PROOF.**

## Fix these first
1. **The live site is older than the write-up.** It shows 519, not 517, and `/data` is a 404 (checked Dec 23). The write-up links to
   `/data` three times. Oregon and Washington numbers aren't on `next` either; they are on `ck3-research-2`. The write-up's three pictures
   are broken too (404), because they aren't on `main` yet. Merge, then deploy, then check all of these again.
2. **"67 vs 12" can't be reproduced from this repo, and it isn't the app's score.** The 12 has no file here. The 67 is the shop
   audit's reader. The write-up says that near the end, but the app's own matcher scores much lower (see "Name test").
3. **"Every flagged answer shows its date" isn't true.** 2,348 of 6,088 rows (39%) have no printed date, and the card says
   "no date printed". That includes two of the four tree of heaven rows in Try-it steps 1 and 2, and one of them is Pennsylvania's
   sale ban.

## Counts and lists

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| 517 plants are listed noxious or invasive in California | D5, R1, S1 | Recount: 517 different plants on rows with state CA or US. `lib/stats.ts`. The live site still says 519 until the next deploy | PROVEN |
| 4 plant lists behind the 517, checked Dec 20, 2026 | S1 | Recount: 4 lists for CA + US; `as_of` 2026-12-20 in the bundle. 82 of the 517 are only on the federal list | PROVEN |
| 84 lists | D48, D77, D92, R25 | Recount: 84 different state + list names. README.md:16. `app/method/page.tsx:98` prints the same count | PROVEN |
| 6,088 list rows | D77, D94 | Recount: `entries` = 6,088 | PROVEN |
| 1,742 USDA plants | D94 | Recount: `taxa` = 1,742 | PROVEN |
| 48 states and Washington, D.C. | D78, D100, D211, R25 | Recount: 49 places, no AZ or MA. `tests/counts-and-dates.test.ts:15` | PROVEN |
| Arizona and Massachusetts get the federal list only, and the app says so | D78, D178 | `tests/federal-only.test.ts:20-22`; `app/method/page.tsx:102` | PROVEN |
| ...because I couldn't read their current official lists | D79 | `data/state-lists.json:395-407` (`not_loaded`, with the sites tried) | PROVEN |
| Federal list is 7 CFR 360.200 | D77-78 | Recount: US rows; `app/method/page.tsx:98` | PROVEN |
| Lists checked Dec 20 to 23, 2026 | D79, R25 | `as_of` 2026-12-20 in the bundle; `read_on` 2026-12-23 in `data/state-lists.json` for the 7 added later | PROVEN |
| 1,928 plant-and-state swap lists, 48 states and D.C. | D100 | Recount of `public-data/live/swaps_by_state.json`: 49 places, 1,928 lists | PROVEN |
| "Banned from sale" for 12 states, and only with a quoted line of law | D65-66, D150, R9, S4 | Recount: AR, CT, FL, ME, MS, MT, NH, NY, OH, PA, TX, UT. `lib/copy.ts:83-87`; `tests/live.test.ts:63` | PROVEN |
| The checker has only Minnesota's advisory council list, so it says "advice, not a law" there | D176-177 | Recount: all 311 MN rows are advisory. (D16-18 lead with Minnesota, so a judge may try it) | PROVEN |
| "Most lists are advice, not law" | D149 | Recount: 27 of the 84 lists are advice only. The other 57 are law or federal lists | STALE |
| Each row says what it legally does: sale ban, law list, advice, seed law | D93-94 | Recount: every row has `legal_effect` and `list_kind`; `lib/copy.ts:9-15` | PROVEN |
| Every plant has a USDA symbol, with synonyms and common names | D95-96 | Recount: `taxa` in the bundle, each keyed by its USDA symbol | PROVEN |
| Each list is linked in the README | D211 | README.md:49-142 "Sources": 84 list lines | PROVEN |
| Every flagged answer shows its list, link and **date** | D77, R6, S2 | List and link: yes. Date: 2,348 of 6,088 rows are `as_of` "not printed", shown as "no date printed" (`lib/copy.ts:92`). Repo: 3,740 of 6,088 rows have a date. Same words in README.md:18, `app/extension/page.tsx:26`, `app/method/page.tsx:98` | STALE |
| Each row keeps the date printed on it | D93 | Same count: true for 3,740 of 6,088. Say "the date printed on it, when there is one" | STALE |
| "The date on every answer already shows when they were checked" | D180 | The card shows the list's own printed date, not the day I checked (`extension/src/content.ts:246`, `components/verdict/VerdictCard.tsx:28`). The day checked is only in the site footer | STALE |

## What the app does

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| A Chrome extension that tells you on the shop page | D9, D63, R4 | `extension/src/content.ts`, `extension/manifest.json:6-8`; `tests/extension/pages.test.ts` (36 tests) | PROVEN |
| No sign-in anywhere | D26 | No login page or account code in `app/`; live pages open with no login (checked Dec 23) | PROVEN |
| Tree of heaven in California: "On California's noxious weed list", two list rows | D27-28, R5 | Recount: AIAL in CA has the CDFA CCR 4500 row (law) and the Cal-IPC row (advice). `lib/copy.ts:10`; `docs/JUDGE-WALK.md:83` | PROVEN |
| ...each with its source and **date** | D29 | The CDFA row says 2021-06-22. The Cal-IPC row is "not printed", so the card says "no date printed" | STALE |
| In Pennsylvania: "Banned from sale", with the quoted law | D30-31, R8, S3 | Recount: AIAL in PA, `sale_ban`, same words in `sale_quote`. `lib/verdict.ts:77`; `docs/JUDGE-WALK.md:84` | PROVEN |
| Fix my cart in California: boxelder, Pacific dogwood, ponderosa pine, quaking aspen, western redcedar | D32-33, S5 | Recount: AIAL swaps in CA = those 5. `docs/JUDGE-WALK.md:84-85` | PROVEN |
| A USDA Forest Service botanist's note about the cut wood is in the card | D33-34, R13-14 | `lib/swap-notes.ts:15,22-29`; `tests/swap-notes.test.ts:15` | PROVEN |
| Swaps are USDA-native to your state and never on your state's lists | D71-72, D100-101, R12 | `lib/actions.ts:26-31`; recount: 0 of 1,928 lists break it; `tests/live.test.ts:72` | PROVEN |
| Fix my cart never touches the shop's real cart | D72 | `lib/actions.ts:42` only makes text; `app/extension/page.tsx:25` | PROVEN |
| Report draft with the list row and page link, for plants on a law list | D34, D73-74, R15 | `lib/actions.ts:19` (law lists only), `:69`, `:76`; `tests/actions.test.ts:49,66` | PROVEN |
| The app never sends anything | D74, D80, R16, R28 | `lib/actions.ts:3`; the report is a `mailto:` link (`:107`); no network call in `extension/src` or `lib` (searched) | PROVEN |
| Office email filled in for California, Oregon, Washington only | D74-75, D155-156, D175 | `lib/offices.ts:8-10`; source pages in `docs/OFFICES.md:11-13` | PROVEN |
| In other states the draft links the list's source and you add the address | D156, D175 | `lib/actions.ts:99,103` (empty address, link falls back to the list's source) | PROVEN |
| Up to 50 plants per paste | D35, D76 | `lib/check.ts:11`; `tests/actions.test.ts:73` | PROVEN |
| Oregon example: butterfly bush and tree of heaven are listed, Pacific ninebark isn't | D36-37 | Recount: BUDA2 and AIAL have an Oregon law row, PHCA11 has none; `docs/JUDGE-WALK.md:87` | PROVEN |
| Extension install steps | D39-41 | `app/extension/page.tsx:18-21`; `extension/popup.html:26`; the zip downloads (200, Dec 23) | PROVEN |
| Four kinds of answer words, set by the kind of list | D65-68 | `lib/copy.ts:9-15`; `tests/verdict.test.ts:47` | PROVEN |
| Butterfly bush: advice in California, noxious weed list in Oregon | D69-70, R10 | `tests/live.test.ts:32` | PROVEN |
| Names that fit several plants get "Can't tell" and show each one | D67-68, D96-97, R17 | `tests/judge-walk.test.ts:46-47`; Mystery Vine: `tests/demo-shop.test.ts:18` | PROVEN |
| "It never guesses" | D68 | "Never" can't be shown. It does ask when it sees a name is unclear (row above). On set 1 the app's matcher gave 9 answers the scorer marked wrong; all 9 are the right plant under an older USDA name. Say "It asks instead of guessing" | NO PROOF |
| Strips sizes, pots and prices; handles "Barberry, Japanese" | D96 | `tests/verdict.test.ts:34,56`; `tests/review-050.test.ts:18` | PROVEN |
| "Barberry, Japanese" is one plant; "Burning bush, Scotch broom" is two | D151 | `tests/review-050.test.ts:18`; `tests/cultivars-comma.test.ts:25` | PROVEN |
| One verdict function, same code on the site and in the extension | D48, D76, D98 | `lib/verdict.ts:30`; `extension/src/content.ts:6`; `tests/site-ext-agree-1.test.ts` (and 2, 3) | PROVEN |
| Data is bundled, so checks happen on your computer | D98-99, R27 | `scripts/build-extension.mjs`; `extension/src/content.ts:15`; `tests/ext-bundle.test.ts`. This is about the extension; pasted lists are checked on the site | PROVEN |
| Reads only the open page; opens no other page, clicks nothing | D80, R28 | `extension/manifest.json:6` (no site-wide permission, no background script); `extension/popup.html:29`; `app/extension/page.tsx:25` | PROVEN |
| No AI runs in the app or the extension | D108 | No AI package in `package.json`; no AI call in `app/`, `lib/`, `components/`, `extension/` (searched) | PROVEN |
| Every clean result says a check isn't a guarantee | D200-201 | `lib/verdict.ts:67`; `tests/honesty.test.ts:43-44` | PROVEN |
| `/method` shows every rule and score | D48, D50 | `app/method/page.tsx:58-119`. It doesn't show the plain-matching score (12) | PROVEN |

## Name test

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| Set 1: 67 right, 15 wrong, 18 can't tell, of 100 | D20, D48, D118, D165, R19-20, S8 | `public/benchmark/resolver-heldout.json:4-7`. I also ran the reader again on Dec 23 (it's outside this repo): 67 / 15 / 18 | PROVEN |
| Plain exact-name matching: 12 right, 0 wrong, 88 can't tell | D21, D119, D165, R21, S8 | Not in this repo: no result file, not on `/method`. I ran `scripts/benchmark/baseline.py` with the names file and set 1 from my data folder and got 12 / 0 / 88, so it's right. Publish the result file | NO PROOF |
| Set 2 (sealed): 88 right, 0 wrong, 12 can't tell | D120, D165 | `public/benchmark/resolver-frozen-sealed-v2.json:4-7`. Not run again, to keep the set sealed | PROVEN |
| The 100 titles are made up, and it was the first run | D20, D118, R19 | `scripts/benchmark/README.md`; `app/method/page.tsx:79`. Note: `/method` calls set 1 "partly disclosed" | PROVEN |
| Tuned on a third set, not counted | D124-125 | `scripts/benchmark/README.md` (`dev.csv`); `app/method/page.tsx:77` | PROVEN |
| These tests scored the audit's reader, not the paste box or extension | D123-124, R19 | `app/method/page.tsx:84`; `scripts/benchmark/README.md`. The app's own matcher gets 36 / 1 / 63 on the tuning set (`scripts/benchmark/results-app-dev.json`) and 27 / 9 / 64 on set 1 (my run, Dec 23) | PROVEN |
| "A name reader tested on titles it never saw (67 vs 12)", listed as part of the app | D48 | The number is right, but the judge's map lists it next to the site and the extension, which use a different matcher. Add "the shop audit's" | PROVEN |
| The audit's reader has an optional Claude step, off for this test | D108-109 | `public/benchmark/resolver-heldout.json` (`ai_enabled` false, `mode` code_only) | PROVEN |

## Shop audit (6 shops)

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| 6 of 74 listings leave open a state where its sale ban is in force | D16, D121, D161, R23 | `public/data/audit-public.json:8,12,21` | PROVEN |
| At 3 of 6 shops | D121 | `public/data/audit-public.json:4,18` | PROVEN |
| Italian arum, butterfly bush, Scotch broom; CA, OR, WA | D121 | `public/data/audit-public.json:21`. A judge may ask why the app doesn't say "Banned from sale" for these: see the note under this table | PROVEN |
| 32 of 74 are blocked by the seller in every state where the plant is on a law list | D162 | `public/data/audit-public.json:9,23` | PROVEN |
| 15,465 listings read, 2,181 matched, Dec 20, 2026 | D102-103, D121 | `public/data/audit-public.json:2,5,6` | PROVEN |
| robots.txt obeyed, one request every 2 seconds, no logins, no orders | D102, R24 | `public/data/audit-public.json:26` says so. The crawler itself isn't in this repo, and the write-up says that (D105) | PROVEN |
| I opened each matching page and read each state's rule about selling | D103-104 | `public/data/audit-public.json:28-29` (method) | PROVEN |
| The app, the audit page and the write-up name no shop; anonymized counts are in the repo | D104-105, D154 | `public/data/audit-public.json` uses Shop A to F; `tests/data-page.test.ts:69` covers the research files | PROVEN |
| 4 of the 10 shops' Terms forbid bots | D153 | Only a planning note: `docs/prep/SPEC.md:182`. The same note says only one shop was clearly OK to read by program, and the audit read 6. Have an answer ready | NO PROOF |
| ...and I couldn't read 2 more | D153 | Nothing in this repo | NO PROOF |

**The question to be ready for:** the audit says sale bans are in force in California, Oregon and Washington. The app's 12 "Banned
from sale" states don't include any of those three. All three plants show as "On the noxious weed list" there. `/data` also says
California's list "is not by itself a ban on sales". Honest answer: the audit read each state's separate sale rule by hand, and
the app only says "banned" once the rule's exact line is in its data. `/audit` already explains this
(`app/audit/page.tsx:29-31`, "Why the checker says less than this"). Adding those lines to the data would be better still.

## Listings in four states (19 sellers)

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| 19 sellers checked, read Dec 23, 2026 | D17, D129-131, D141 | `data/research/stats.json:3-4` | PROVEN |
| Minnesota: 6 of 62, from 4 sellers | D18, D136, D163 | `data/research/stats.json:19,28,29` | PROVEN |
| ...4 prohibited or restricted, 2 specially regulated | D136 | `data/research/stats.json:31-35`; `app/data/page.tsx:64` | PROVEN |
| Minnesota would be 2 or 14 under other shipping rules | D142-143 | `data/research/stats.json:105,111` | PROVEN |
| California: 3 of 175, from 2 sellers | D18, D137, D163 | `data/research/stats.json:117,123,124` | PROVEN |
| California's list is not by itself a ban on sales | D137 | `app/data/page.tsx:71` | PROVEN |
| Oregon: 1 to 3 of 133, from 1 to 2 sellers, with the seed caveat | D138 | Not on `next`: `data/research/stats.json` has only MN and CA. It matches `ck3-research-2:data/research/stats.json:180-259` | NO PROOF |
| Washington: 3 to 4 of 132, from 3 to 4 sellers, with the fennel caveat | D139 | Not on `next`. It matches `ck3-research-2:data/research/stats.json:262-361` | NO PROOF |
| Four states of data at `/data` | D49, D146, D220 | `next` has two states, and `app/method/page.tsx:99` says "Minnesota and California". The live `/data` is a 404 | STALE |
| 87 sites skipped, mostly for their rules or because I couldn't read the rules | D144-145 | `data/research/stats.json:5-11`: 28 + 9 + 9 + 30 + 11 = 87; `data/research/CODEBOOK.md:25` | PROVEN |
| A plant counts only if the page prints the name, ships there, and could be ordered that day | D131-132 | `app/data/page.tsx:76`; `data/research/CODEBOOK.md` | PROVEN |
| One listing can count in more than one state | D141-142 | `data/research/listings.csv`: Seller 01 and Seller 05 each have a tree of heaven row for both CA and MN, at the same price | PROVEN |
| Claude read the pages; no botanist checked them; I bought nothing | D143-144 | `app/data/page.tsx:77,82` | PROVEN |
| People can download and check the data | D163-164 | `app/data/page.tsx:55-61`; `tests/data-page.test.ts:13`. Not live yet (row above) | PROVEN |

## Tests, build and history

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| 445 automated tests | D48, D106, R26 | I ran all 29 test files on this commit, one file at a time: 445 passed, 0 failed. Count again after the next merge | PROVEN |
| "including every review bug turned into a test" | D106 | Many are (`tests/review-040.test.ts`, `review-050`, `review-060`, `review-070`). Nothing shows that every one is. Say "including tests for bugs the reviews found" | NO PROOF |
| Codex's review of the comma parser ran 9 rounds | D113, D151-152 | Git history: "codex review 050" round 2 to round 9 fixes (`4b41e9c`, `489dff1`, `fc44367`, `c296fc2`, `0996a3e`, `572b714`, `be2bfe6`, `679aa11`); `tests/cultivars-comma.test.ts:17` | PROVEN |
| First commit Dec 20, 2026, 11:09 AM PT | D90 | `git log --reverse`: `5092d85`, 2026-12-20 11:09:46 -0800 | PROVEN |
| Planning happened before Dec 20; all code and data work during the event | D89-90 | Planning docs are dated Dec 17 to 19 (`docs/PREP.md:1`, `docs/PLAN.md:1`); all 158 commits are Dec 20 to 23. But a state list index was also ready before (`docs/prep/STATE-LISTS-VERIFIED.csv`), and D89 says so | PROVEN |
| Claude Code wrote most of the code, in several parallel lanes | D112, D211-212 | README.md:147; 8 merge commits | PROVEN |
| Codex did code reviews (only) | D112, D212 | README.md:148 says Codex also "wrote some of the data scripts and tests". Use the README's words | STALE |
| I designed the app, chose the rules and checked the results | D111 | README.md:147 says the same. It's a personal statement, so no file can prove it. Fine to keep | NO PROOF |
| Built with: Next.js 16, React 19, Zod, esbuild, Vitest, three.js, GSAP, Lenis, Manifest V3 | D209-210 | `package.json:14-29`; `extension/manifest.json:2` | PROVEN |
| Python for data and audit scripts | D210 | README.md:145; `scripts/benchmark/score.py`. The audit scripts are outside this repo (D105 says so) | PROVEN |
| Site, demo shop, method, audit, zip and code links open | D27, D35, D39, D48-50, D215-221 | All answered 200 on Dec 23, except `/data` (404, row above). They show the old build until the next deploy | PROVEN |
| The write-up's three pictures load | D23, D83, D127 | They link to `main`, but `docs/screenshots/080/` is only on `next`. All three were 404 on Dec 23. The merge to `main` fixes it | STALE |

## Other people's facts and words

"In repo" means the repo records that the page was opened and read. I didn't open the outside pages again.

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| About 80% of the invasive plants Amy Morey's group looked at could be bought online | D12-15 | CBS Minnesota link at D15; exact words in `docs/story/OPENER-OPTIONS.md:18` | PROVEN |
| 61% of 1,285 invasive plants still for sale | D54-55 | DOI link at D55; abstract words in `docs/story/RUBRIC.md:54` | PROVEN |
| 1,330 nurseries, garden centers and online retailers | D55-56 | ESA link at D56; `docs/story/RUBRIC.md:57` | PROVEN |
| Shops still sell plants that the buyer's own state bans; a plant can ship to a state that bans its sale | D53, D56 | `public/data/audit-public.json:12,21`: 6 listings leave such a state open. Nobody placed an order, so say "can be offered to" | PROVEN |
| "Nobody at the checkout tells you" / "The shop page selling one won't tell you" | D53, R2, S1 | No checkout was tested. The audit found the seller blocks every listed state on 32 of 74 listings, so some shops do act on it | NO PROOF |
| Rules differ by state, and lists are spread over dozens of websites, PDFs and laws | D57, R7, S3 | README.md:49-142: 84 lists from 48 states, D.C. and the federal government | PROVEN |
| Jo Latimore: "a lot to ask of a consumer" | D57-59 | Bridge Michigan link at D59; `docs/story/OPENER-OPTIONS.md:22-31` ("Exact lines") | PROVEN |
| Dr. Cynthia Huebner's three quotes | D184-188, R13 | `docs/experts/EXPERTS.md:9` (exact words), `:4` (permission) | PROVEN |
| Her study is from 2025 | D188 | `lib/swap-notes.ts:17`; the DOI has 2025 in it | PROVEN |
| What I changed after her advice | D189-191 | `lib/swap-notes.ts:22-29` | PROVEN |
| The UF/IFAS researcher's advice, by role only | D193-195 | `lib/experts.ts:39-44`; `docs/experts/EXPERTS.md:18-21` | PROVEN |
| The cultivar rule that came from it | D195-197 | `tests/cultivars.test.ts:21-96`; `lib/cultivars.ts:40` | PROVEN |
| Dr. Samuel Chan's quote, and the HACCP link | D199-202 | `docs/experts/EXPERTS.md:29-32`; `app/method/page.tsx:86-89` | PROVEN |
| Prof. Tippery's and Dr. Bradley's advice isn't built yet, and `/method` says so | D204-206 | `lib/experts.ts:56-72` (`notYet`); `tests/experts.test.ts:47` | PROVEN |
| Five experts, three changed the app within days | D166 | `lib/experts.ts:27-75`: five, two marked `notYet`; emails dated Dec 20 to 22 | PROVEN |

## The event and the video

| Claim | Where it appears | Proof | Status |
|---|---|---|---|
| Four criteria, 25% each | D44 | `docs/RULES.md:11-12,19` | PROVEN |
| The video times in the judge's map | D47-49 | `docs/story/VIDEO.md`, script table (0:10 to 0:50, 1:30, 0:50 to 2:07) | PROVEN |
| The video is 2:37 | VIDEO.md:3 | `video/narration.json`: line lengths, gaps and pads add up to 2:37. This is the plan; the final video isn't rendered yet | PROVEN |
| The picture matches the words | S1-S11 | `docs/story/VIDEO.md` says the last mp4 still shows old numbers, and S6 shows a `localhost` address. Render again after the deploy | STALE |

## Words to swap in

| Where | Now | Say instead |
|---|---|---|
| D77 | Every flagged answer shows its list, link and date. | Every flagged answer shows its list and link, and the list's own date when it prints one. |
| D29 | each with its source and date | each with its source |
| D93 | the date printed on it | the date printed on it (when there is one) |
| D180 | the date on every answer already shows when they were checked | the site footer shows the last day I checked |
| D48 | a name reader tested on titles it never saw (67 vs 12) | a shop-audit name reader tested on titles it never saw (67 vs 12) |
| D68 | It never guesses. | It asks instead of guessing. |
| D149 | Most lists are advice, not law | Many lists are advice, not law (27 of my 84) |
| D53 | nobody at the checkout tells you | the shop page often doesn't tell you |
| R2 | The shop page selling one won't tell you. | The shop page selling one may not tell you. |
| D106 | including every review bug turned into a test | including tests for bugs the reviews found |
| D212 | OpenAI Codex (code reviews) | OpenAI Codex (code reviews, some data scripts and tests) |
| R6 | with the source and the date | with the source |
