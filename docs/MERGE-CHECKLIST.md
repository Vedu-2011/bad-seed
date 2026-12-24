# Merge checklist: next → main

Updated Wed Dec 23 2026 (ck1 job 500, on top of ck2 job 200). Nothing here has been merged to main or deployed.

- **Ready to merge: YES.** Since the last list: the paste box and the extension read whole shop titles, and `/method` shows their own
  score. Before that: bigger tap targets on phones, and story numbers counted again from the data. The deploy still needs one extra build step (step 4 below).
- **Code reviewed:** `8b44cdb`, and ck2 210's changes on top of it (`/audit`, `/data`, `lib/audit.ts`, one script, tests, docs), each by a fresh
  Claude reviewer. No Codex review yet. At that point the name reader was still the one frozen at `eac9168`, the one ck3's real-title test
  scored. It has changed since (see the last line of this section).
- **Added since (ck1 job 600):** tests only, for titles like "Burning Bush (Euonymus alatus)". Now 737 of 737 tests in 39 files; typecheck,
  extension build and `next build` pass again. No app code changed.
- **Added since (ck2 job 210):** the write-up has the new reader's scores, and leads with the one on 100 real shop titles (15 right, 1 wrong,
  84 "Can't tell"). `/audit` says 5 of the 6 finds were sold out and shows the count without the biggest shop. `/data` quotes California's rule.
- **Fix on `/method` before the deploy:** it says the paste box and the extension "have no clean score yet". They have one now, the real-title
  score in `public/benchmark/shop-titles.json`. That page is ck1's, so I left it.
- **main today:** `e50bbf0`, live since Dec 24 (the home page says 457). next is the same commit. These ids change when the history is cleaned.
- **Preview:** https://next--bad-seed-previews.netlify.app (made before job 500, so it doesn't show the new reader)
- **Merging still needs Vedhanth to say "merge".**

`ck2-mobile`, `ck2-judge-bundle` and `shipped-reader` are now in next. Not in next: `ck8-store` (ck8), `ck3-research-3`
and `ck3-titles-test` (ck3). The name reader has changed since `eac9168` (new plant names, ck7 030; quantities and bare names, ck8 710), so the real-title score describes the older one. If next gets any more code, run the gate again.

## Gate, run for mb5 job 800 (branch rc-dec24: join-dec24, the two slow checks made fast, and clear answers for pasted text)

Release steps and undo for this one are in [RELEASE-RC.md](RELEASE-RC.md). Use those, not the older "Merge and deploy" steps below.

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | |
| Tests | PASS | 1,117 of 1,117 tests, 47 files, on the MacBook. The 2 checks that ran out of time in the job 800 table below now take 0.07 s (limit 5 s) and 4.4 s (limit 120 s). No limit was raised and no case was dropped |
| Page walk, phone and laptop | PASS | 0 problems, 0 console errors. Laptop home page 1.6 to 1.9 s alone, 2.2 s once with other checks running |
| Phone flows, 320 to 820 | PASS | Every stop clean at all six sizes |
| Extension from the zip, headless Chromium | PASS | 8 demo listings and the popup |
| Fresh Claude reviewer | DONE | Found a run of dashes that could hang the page, names that lost their answer with shop words after them, and a listed plant hidden behind another on the same line. Fixed, with tests. The last fix was checked by comparing answers, not reviewed again |

Not run for this one: the new times on the Mac mini, axe, the extension's real toolbar button in a headed browser, the real-title test, Codex review.

## Gate, run for ck8 job 800 (branch join-dec24: fable-crackle, fable-impact and fable-science joined on next e50bbf0)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | The rebuilt extension files have the same content as the ones in the branch |
| Tests | 989 PASS, 2 over the time limit | 991 tests, 46 files, run in pieces. The 2 are in `tests/shared-by-state.test.ts` ("a variety is left out only when…", limit 5 s, and "never adds a whole genus…", limit 120 s). They try every shared name in every state and took 7 to 13 s and 142 to 154 s on the busy Mac mini, on two runs. Both pass in a copy with a longer limit, so the answers are right and only the clock fails. No limit in the repo was changed. A full `vitest run` will show red until that file runs on a quiet computer or gets a longer limit |
| Page walk, 375 and 1440 | PASS | `e2e/walk.mjs`: every step worked, 0 problems, 0 console errors. Three slow page loads while the Mac was busy were gone when I ran it again |
| Phone flows, 320 and 375 | PASS | `e2e/phone-flows.mjs`: 23 of 23 stops clean at both sizes |
| Number recount, docs and served pages | PASS | 457, 268, 189, 76 and 6 of 74 didn't change. One line is flagged and is fine: "49 of 89" on `/method` is a count from a study I quote, not from my data |
| Fresh Claude reviewer | DONE | No merge damage. Fixed: three counts in `docs/impact/SHOP-RESULT.md` were off by one, `/audit` now says which lists the audit passed over, and the write-up says Claude read the selling rules |

Not run for this one: axe, the real extension in a headed browser, the real-title test, Codex review.

## Gate, run for ck8 job 720 (branch list-fixes-dec23: velvet mesquite, bare names, listed varieties, quantities)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | Run in a fresh copy with its own `npm ci`. `public/bad-seed-content.js` came out the same as the one in the branch |
| Tests | PASS | 942 of 942 tests, 44 files, run in pieces |
| Page walk, 375 and 1440 | PASS | `e2e/walk.mjs`: every step worked, 0 problems, 0 console errors |
| Cards, 375 and 1440 | PASS | Velvet mesquite (CA, AZ, PA), butterfly bush (CA, OR), Barberry, Alder and Spurge (NY). No console errors, no sideways scroll |
| Number recount, docs and served pages | PASS | 0 mismatches. 457, 268, 189 and 76 didn't change. 1,392 plants is now 1,390 |
| Fresh Claude reviewer | DONE | No serious bug. Fixed: a shared bare name said "fits 2 plants" when more plants share it (now "at least"), and Spiderwort didn't offer the one New York bans. A made-up mix of two listed ivy varieties counted as listed; now it depends. Older ones left are in the job 720 handoff |

Not run for this one: axe, the real extension in a headed browser, the real-title test, Codex review.

## Gate, run for ck2 job 220 (branch advice-wording: words about the 189, sugargum's name)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | The extension zip changed (sugargum, one study label) |
| Tests | PASS | 845 of 845 tests, 41 files, run in 14 pieces. The Mac mini stopped the test compiler in 5 pieces, and 3 speed tests went over their limit while the Mac was busy. Those 8 files ran again on their own and passed. No test or limit was changed |
| Smoke, 375 and 1440 | PASS | `/`, `/method`, `/audit`, the sugargum and tree of heaven cards in California. No console errors, no sideways scroll |
| Number recount, docs and served pages | PASS | 0 mismatches; 533, 268, 189, 76 and 457 didn't change |
| Fresh Claude reviewer | DONE | Found that "not named on a law list" was still wrong for 2 plants, whose old names are printed there. Now "no line of their own on a law list". Card 05 redrawn |

Not run for this one: axe, the real extension in a headed browser, the real-title test, Codex review.

## Gate, run for ck7 job 040 (branch headline-watch: 457 without watch-only plants)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | |
| Tests | PASS | 840 of 840 tests, 41 files, run in 14 pieces. Something on the Mac mini keeps stopping the test compiler (esbuild) in the middle of a run, so a piece ran again if that happened. No test failed, and no test or limit was changed |
| Smoke, 375 and 1440 | PASS | `/`, `/method`, `/audit`, `/demo-shop`, and the butterfly bush card in California |
| Number recount, docs and served pages | PASS | 0 mismatches |
| Fresh Claude reviewer on every number | DONE | Counted 533, 268, 189, 76 and 457 with its own script. 6 findings, all fixed: wording, one more clip to record, a port, a source note, two generated files |

Not run for this one: axe, the real extension in a headed browser, the real-title test, Codex review.

## Gate, run for ck8 job 050 (branch story-merge, ck7 030 plus the line-checked text)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | The built extension files are the same as ck7 030's |
| Tests | PASS on rerun | 832 tests, 40 files, each file run on its own: 831 passed and 1 failed in the full run. The one that failed is a speed test in `extension/pages` (1.04 s, limit 1 s) while the Mac was very busy. Run alone, that file missed the limit once more by 0.04 s, then passed 36 of 36 four times (0.3 to 0.7 s as the Mac calmed down). Two other reruns were cut off when the test compiler was stopped from outside. No test or limit was changed. After the last wording fix, only the 10 test files that read pages or docs were run again: 240 of 240 |
| Smoke, 375 and 1440 | PASS | `/`, `/method`, `/audit` |
| Number recount, docs and served pages | PASS | 0 mismatches |
| Fresh Claude reviewer on the merged text | DONE | 3 findings: 2 fixed. The third is left: for a trade name I don't know, 15 plant rows say "allowed, with rules" instead of "Depends on the variety" |

Not run for this one: axe, the real extension in a headed browser, the real-title test, Codex review.

## Gate, run for ck7 job 030 (branch data-fixes)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | |
| Tests | PASS | 832 of 832 tests, 40 files, each file run on its own. In `extension/pages`, two speed tests went over their limit while the build was also running. That file passed 36 of 36 when run alone. No test or limit was changed |
| Smoke, 375 and 1440 | PASS | `/`, `/audit`, `/data`, `/method`, `/extension`, one plant page |
| Number recount, docs and served pages | PASS | 0 mismatches |
| Fresh Claude reviewer on every data change | DONE | Two rounds: 9 findings, then 4 on the fixes. All fixed. The last fixes changed code and words, not list data, and were checked by new tests, not by a third review |

Not run for this one: axe, the real extension in a headed browser, the real-title test, Codex review.

## Gate, run for ck2 job 210 (on top of ae71e17)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | |
| Tests | PASS | 738 of 738 tests, 39 files, two groups with one worker each. Files whose test compiler was stopped from outside ran again until each had a result. No test or limit was changed |
| Smoke, 375 and 1440 | PASS | `/`, `/audit`, `/data` |
| Axe, serious and critical | PASS | 52 scans, 0 problems |
| Number recount, docs and served pages | PASS | 0 mismatches (`docs/story/NUMBERS.md`) |

## Gate, run for 8b44cdb (ck1 500)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build, typecheck, `next build` | PASS | |
| Tests | PASS | 719 of 719 tests, 38 files, run in groups of 5 files because the test compiler stopped on a busy Mac. No limit was changed. The 5 files that touch `/method` ran again after its last change |
| Smoke and axe, 375 and 1440 | PASS | `/method`, `/result`, home and the demo shop only |
| Phone check, 320 to 414 wide, and a tablet | PASS | Every stop clean at every width, `/method` too |
| Real extension from the zip, headed Playwright Chromium | PASS | 8 demo listings, popup opens. A script can't press the real toolbar button |

Not run again for this one: Lighthouse, the judge walk, the other routes in the smoke test, a real phone, real Chrome, Codex review.

## Gate, run for 16b1404 (ck2 200)

| Check | Result | Notes |
| --- | --- | --- |
| Extension build | PASS | 48 states and Washington, D.C. |
| Typecheck | PASS | After the extension build |
| Tests | PASS | 559 of 559 tests, 36 files, run in small groups because the test compiler kept stopping on a busy Mac; every file ran and passed. Some slow tests hit their time limits at first and passed when run again; no limit was changed |
| `next build` | PASS | After the extension build. Without it the build fails (`extension/bundle.json` is missing), on main too. Step 4 handles it |
| Smoke, 375 and 1440 | PASS | 18 routes: right status, no console errors, no broken images, no sideways scroll |
| Axe, serious and critical | PASS | 52 scans, 0 problems |
| Judge walk, phone and laptop | PASS, one slow step | Every tap worked and every number matched. On the laptop size the first load took 2.2 to 2.5 s (over the 2 s mark) on a busy Mac, with no graphics chip in the test browser |
| Real extension, headed Playwright Chromium | PASS | 8 demo listings. A script can't press the real toolbar button, so that is not tested |
| Phone check, 320 to 414 wide, and a tablet | PASS, one page left | `e2e/phone-flows.mjs`: 22 of 23 stops clean at every width. The tablet is clean. The one left is `/method`, where two small links sit too close (ck1's file) |
| Lighthouse, middle of 3 runs | PASS | Every real page 97 to 100 on phone and laptop, and 100 for accessibility, best practices and SEO. The wrong-address page gets 96 and 50 on the last two because it is a real 404 that asks not to be listed |

Not run this time: Codex review (saved for the final merge), a real phone, real Chrome.

## What changes on the live site

The live site already has 85 lists and `/data`, and it says 517. These are new since main:

- The source audit's 14 fixes (ck7 030): 169 list rows added, two dropped, and wrong matches like cantaloupe fixed. California goes from 517 to 533, and to **457** without the 76 plants that are only on a watch list (ck7 040).
  So line 1 of the video, the tagline, the thumbnail and gallery card 1 change too.

- Phones and tablets: every link and button takes a tap over 44 px (all pages but `/method`), and the menu, card and lists fit at 320 px.
- A wrong address gets a real page with a way back, instead of the plain error.
- The card and the site say "The state says" before a quote, not "The law says", because some quotes come from the state's web page.
- The paste box and the extension read whole shop titles, and `/method` shows their own test scores next to the shop audit reader's.
- A new extension zip with the card changes. People who already loaded the old one must load it again.
- The write-up, video script, claims and judge answers in `docs/story/`, with a script that recounts their numbers.

## Where the numbers come from

Counted again from the files on Dec 23, not copied from other docs.

| Number | Source |
| --- | --- |
| 457 California plants on 4 lists | `scripts/california-count.mjs`: different plants on rows for CA plus the federal list, without the 76 that are only on a watch list. Home shows the same |
| 85 lists, 48 states and D.C., 6,317 rows, 1,390 plants on a list (1,795 in the file) | same file |
| 77 lists read Dec 20, 8 read Dec 23 (and 20 Wisconsin rows) | same file, `read_on` on every row. 2,320 rows come from lists that print no date |
| 13 states with a quoted line that stops sales | same file; `/method` prints the same |
| 6 of 74 listings, 3 of 6 shops | `public/data/audit-public.json` |
| Name test, set 1 (the shop audit's name reader, not the matcher in the app; see the ck6 140 handoff): 67 right, 15 wrong, 18 can't tell (rules, and with AI) | `public/benchmark/resolver-heldout.json`, `resolver-ai-heldout.json` (run earlier, not rerun after the job 130 name fixes) |
| Name test, set 2: rules 88 / 0 / 12, with AI 89 / 0 / 11 | `resolver-frozen-sealed-v2.json`, `resolver-ai-sealed-v2.json` (same) |
| /data: Minnesota 6 of 62 plants, 4 sellers; California 3 of 175, 2 sellers; Oregon 1 to 3 of 133; Washington 3 to 4 of 132 | `data/research/stats.json` |
| 991 tests | the ck8 800 run |

## Findings from job 120

| # | Finding | Now |
| --- | --- | --- |
| 1 | Minnesota's noxious weed list wasn't loaded | **Fixed.** 53 of the 55 prohibited or restricted plants say "Banned from sale"; Japanese barberry and wild parsnip say "Depends on the variety", because the state lists only some kinds. The separate water-plant list is still not loaded, and the site says so |
| 2 | Old research notes in main's files and in the public history | **Open.** The merge takes them out of main's files. It can't clean the history. Vedhanth decides |
| 3 | "Eastern burning bush" was read as the invasive one | **Fixed** on the site and in the extension, with "wahoo burning bush" too. "Native" or "American burning bush" says "Can't tell" |
| 4 | "Checked Dec 23" on lists read Dec 20 | **Fixed.** Each state shows its own days; the footer says "Dec 20 to 23, 2026" |
| 5 | "Every flag shows a date" wasn't true | **Fixed** on the site, extension and README. The write-up is fixed too (ck1 140) |
| 6 | People notes in `docs/AUTOPLAN.md` | **Fixed** in the file. Older branches still hold them (list in the handoff) |
| 7 | "Official lists" also covers lists from nonprofits and councils | **Fixed** on the home page (ck2 220): it no longer says "official", and California's line says who keeps its 4 lists |
| 8 | Old docs: old test counts, links to removed files, old screenshots | Open, low. The numbers in `docs/story/*` were recounted and fixed (ck1 140: 85 lists, 6,150 rows, 1,744 plants, 13 sale-ban states). `video/narration.json` was brought up to date in ck2 200; the video itself still needs a new render |
| 9 | `/method` fixes today's date when it is built, and 10 Wisconsin rows end Jan 1, 2027 (41 other plants join the list that day and have to be added) | Open, low. Deploy again after that |
| 10 | The repo is 54 MB, 44 MB of it screenshots | Open, low |

Found and fixed while clearing these: a variety that Minnesota exempts was called banned when a shop title had both of its names
('NCEA1' Fire Ball Seedless), a ™ or a patent number. A title that names an exempt variety next to words I can't place now says
"Depends on the variety".

Fixed in job 500: a title with the common name first and the Latin name in brackets, like "Burning Bush (Euonymus alatus)", gets an answer
when I know both names.

## Must NOT ship

- Real shop names, seller links, or raw audit files.
- Any AI voice. Any video or gallery picture that says 519 plants or 305 tests.
- `.env` files or keys.

## Merge and deploy (planner, on the MacBook)

GitHub does not deploy this site: it shows no deployments and no Vercel checks. Pushing main changes the repo only. The live
site needs step 5. The Mac mini is not logged in to Vercel.

1. Vedhanth says "merge". Take MAIN LOCK on the board.
2. Check that nothing moved:
   ```bash
   cd ~/Hackathons/CrackleHacks && git fetch origin
   git rev-parse origin/main                      # af8dcb0…
   git log --oneline ae71e17..origin/next         # only ck2 210's commits, or run the gate again
   git merge-base --is-ancestor origin/main origin/next && echo "fast-forward OK"
   ```
3. Make a clean folder at that exact commit:
   ```bash
   git worktree add --detach ../_worktrees/cracklehacks--release origin/next
   cp -R .vercel ../_worktrees/cracklehacks--release/
   cd ../_worktrees/cracklehacks--release && npm ci
   ```
4. **Build the extension first**, then check:
   ```bash
   npm run ext:build          # makes extension/bundle.json; without it the site build fails
   git restore public/bad-seed-extension.zip      # only its timestamps change
   npm run typecheck && npx vitest run && npm run build
   ```
5. Push main, then deploy from this same folder:
   ```bash
   git push git@github.com:Vedu-2011/bad-seed.git HEAD:main      # never --force
   vercel deploy --prod
   ```
   I did not run this deploy myself. `.vercelignore` does not skip `extension/bundle.json`, so it should upload. If the Vercel log
   says it can't find `bundle.json`, the build stops and the old site stays up.
6. Check https://bad-seed.vercel.app: home says 457, a wrong address shows "Nothing is planted here", and `/data`, `/method`, `/audit`, `/extension` and `/demo-shop`
   open, and the extension zip downloads.
7. Release MAIN LOCK.

Three pictures in `docs/story/DEVPOST.md` load from main on GitHub: `docs/screenshots/080/2-card-pennsylvania.jpg`,
`3-fix-my-cart.jpg` and `4-accuracy-test.jpg`. They work only after step 5, and only while the repo is public.

## If something goes wrong

- **Live site:** run `vercel rollback`, or in Vercel pick the production deployment from before step 5 and promote it.
- **main:** the old commit is `af8dcb0`. Fix forward with a new commit.
