# The 60-second judge path, walked as a stranger (job 701, Dec 24 2026)

Built from branch `fable-impact` and served on my own port. Playwright's own Chromium, headless, no sound, reduced motion. Two sizes: 375 and 1440.
Script: `scripts/impact/judge-walk.mjs` (it saves each page's words, a picture and every link, then opens every inside link to look for dead ends).

## Pages walked (12 pages x 2 sizes)

| Step | Page | Loaded | Sideways scroll | Console errors |
|---|---|---|---|---|
| 1 | `/` home | 200 | none | none |
| 2 | `/result?state=CA&list=Scotch broom` | 200 | none | none |
| 3 | `/demo-shop/scotch-broom` (the card on a made-up shop) | 200 | none | none |
| 4 | `/extension` | 200 | none | none |
| 5 | `/audit` | 200 | none | none |
| 6 | `/demo-shop` | 200 | none | none |
| 7 | `/data` | 200 | none | none |
| 8 | a "Can't tell" result (Mystery vine, Barberry) | 200 | none | none |
| 9 | a clean result (California poppy) | 200 | none | none |
| 10 | an empty list | 200 | none | none |
| 11 | an address that does not exist | 404, with two ways back | none | only the 404 itself |
| 12 | `/plant/CYSC4` | 200 | none | none |

Links: 35 inside links found on these pages; every one opened (no dead end). 29 outside links were listed, not opened by the script.

## What a stranger trips on, and what I did

| # | Where | What was unclear | What I did |
|---|---|---|---|
| 1 | Any result for Oregon, and the extension card | "I don't have Oregon's invasive plant council list yet **(roster unavailable)**". Builder words. The same slot printed "(no verified direct roster)" for 16 lists in 16 states and "(not fetched)" for 4 states | Fixed in `lib/copy.ts`: "(the link to it was broken)", "(I could not find the list itself to read)", "(its website would not open for me)". The extension was rebuilt so it says the same words |
| 2 | `/audit` | "leave open a state" is never explained above the fold. A stranger can read it as "the shop is open in that state" | Added one sentence to the small note under the headline: "Leave open" means the page names the states it won't ship to, and that state is not one of them. The approved headline sentence is unchanged |
| 3 | `/audit` | The page gives "6 of 74" with no word on how sure that is | Added one line at the top of "What this does and doesn't show": at least 6 and at most 18 of 74 if I read each state's rule right, 8.1% with its range (which counts the 12 unsettled pages as "no"), the wider range when pages are grouped by plant, and that I picked the shops. Every number is read from `docs/impact/shop-interval.json`; the build stops if that file disagrees with the published audit counts |

## Looked at and left alone

- Home, result, demo shop card, extension page, the empty list and the missing page all say what to do next in plain words. Nothing to fix.
- `/method` and the ecology section belong to another job (fable-science). I did not edit them. I read them only as link targets.
- No layout, color, spacing or motion was changed. The three fixes are words only.
- Still true for a judge: the extension must be installed by hand from a zip (4 steps); the demo shop is the no-install path and the extension page says so.

## After the fixes (Dec 24, 10:51 AM PT, build of commit f9d978c plus nothing else)

Same walk, same script (`node scripts/impact/judge-walk.mjs <out folder>`), new build: 12 pages at 375 and 1440, all 200 except the made-up address (404, on purpose),
35 inside links, none dead. `/audit` shows the new "Leave open" sentence under the headline at both sizes. The "how sure" line is the first line inside
"What this does and doesn't show", which is a fold that was already there and starts closed, so a judge sees it only after one tap. I left the fold alone (no layout change).
The Oregon result now says "(the link to it was broken)". No page text contains "roster" or "not fetched".
Pictures: `docs/screenshots/701/` (audit page, before and after, both sizes).
