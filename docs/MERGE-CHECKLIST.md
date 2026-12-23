# Merge checklist: next → main

Reviewed Wed Dec 23 2026, about 5 AM PT (job 120). Nothing here has been merged or deployed.

- **Ready to merge: YES.** Nothing found is worse than what is live today. Two things to know first: the deploy needs one extra
  build step (step 4 below), and Minnesota's wording should be fixed before judges look (finding 1).
- **Code reviewed:** `93b02b9ef9513da4913c2904a621e040abf6bea2`. The commit on top of it adds only this file.
- **main today:** `5ebe3448bb2ffe397f73a95f5e6db050e1682f96`. It is an ancestor of next, so this is a fast-forward.
- **Preview:** https://next--bad-seed-previews.netlify.app
- **Merging still needs Vedhanth to say "merge".**

If next gets any more code (for example `ck2-judge-walk` or `ck3-research-2`), this page is out of date: run the gate again.

## Gate, run on 93b02b9

| Check | Result | Notes |
| --- | --- | --- |
| Extension build | PASS | Its files match the zip in the repo |
| Typecheck | PASS | After the extension build |
| Tests | PASS, in two parts | 445 of 445 tests, 29 files. In the full run 19 files passed (423 tests) and 10 files never loaded because esbuild stopped on a busy Mac. Those 10 passed when run one by one (22 tests) |
| `next build` | PASS | After the extension build |
| `next build` on a clean checkout, no extension build | **FAIL** | `extension/bundle.json` is missing (TS2307). main fails the same way, so it is not new. Step 4 handles it |
| Smoke, 375 and 1440 | PASS | 17 routes: all 200, no console errors, no axe problems, no sideways scroll |
| Smoke, 320 | **FAIL (small)** | The nav scrolls sideways by 21 px. Fixed on `ck2-judge-walk`, not in next |
| Real extension, headed Playwright Chromium | PASS | 4 demo plants gave the right answer. A real click on the toolbar button was not tested |
| Lighthouse, mobile | PASS | Home, /method, /data, /extension, /audit: 100 in all four scores |
| Lighthouse, desktop | PASS, home speed varies | All 100 except home performance: 78, 89, 99, 100 over four runs as the Mac got less busy |
| Search for shop names, keys, private emails, AI voice | PASS | None in next's files or in the zip |
| Old count "519" | PASS | One history note in `docs/story/NUMBERS.md` |

Not run: Codex review, a real phone, real Chrome.

## What changes on the live site

| | Live now (main) | After the merge |
| --- | --- | --- |
| Home number for California | 519 | 517 |
| Lists | 77 | 84 |
| States with their own list | 45 | 48 and Washington, D.C. |
| List rows / plants | 5,822 / 1,707 | 6,088 / 1,742 |
| `/data` page | 404 | works |

Also new: the first screen with the 3D seed pod, experts and the name-reading test on `/method`, the cultivar rule,
better reading of pasted lists, new swap notes, and a new extension zip.

## Where the numbers come from

Counted again from the files on Dec 23, not copied from other docs.

| Number | Source |
| --- | --- |
| 517 California plants on 4 lists | `public-data/live/bundle.json`: different plants on rows for CA plus the federal list. Home shows the same |
| 84 lists, 48 states and D.C., 6,088 rows, 1,742 plants | same file |
| 12 states with a quoted line that stops sales | the reviewer's recount of the bundle; `/method` prints the same |
| 6 of 74 listings, 3 of 6 shops | `public/data/audit-public.json` |
| Name test, set 1: 67 right, 15 wrong, 18 can't tell (rules, and with AI) | `public/benchmark/resolver-heldout.json`, `resolver-ai-heldout.json` |
| Name test, set 2: rules 88 / 0 / 12, with AI 89 / 0 / 11 | `resolver-frozen-sealed-v2.json`, `resolver-ai-sealed-v2.json` |
| /data: Minnesota 6 of 62 plants, 4 sellers; California 3 of 175, 2 sellers | `data/research/stats.json` |
| 445 tests | this gate. The story docs and the video still say 305 |

## What the reviewer found

A fresh Claude reviewer read the whole diff. No blockers. All of these are open; this job changes no code.

| # | Size | Finding | In main already? |
| --- | --- | --- | --- |
| 1 | High | Minnesota: the state noxious-weed list isn't loaded, so most of its banned or restricted plants show as "advice, not a law", and two show as "not on any list I check". A note says the list is missing, but `data/research/state-lists.csv` (used by the new /data page) has it. Fix: load it, or change the words and link /data | Yes. The clash with /data is new |
| 2 | High | Older research notes are still in main's files and in the public history. This merge takes the shop and judge notes out of main's files. It can't clean the history. Vedhanth decides: details are in the handoff, not here | Yes |
| 3 | Medium | "Eastern burning bush", a native plant's name, is read as the invasive burning bush (`lib/match.ts:310`) | The rule is in main; this name was not tried there |
| 4 | Medium | Home says "checked Dec 23, 2026", but most lists were read on Dec 20 (`lib/data.ts:32`) | No, new |
| 5 | Medium | README, `/method` and the write-up say every flag shows a date. 2,348 of 6,088 rows say "no date printed" | Yes, same words on /extension |
| 6 | Medium | `docs/AUTOPLAN.md` still has planning notes about people. Move them out of the repo | Yes |
| 7 | Low | "Official lists" also covers lists from nonprofits and councils | Yes, on the home page |
| 8 | Low | Old docs: 305 tests, links to removed files, "private" repo, old screenshots | Mixed |
| 9 | Low | `/method` fixes today's date when it is built, and nine Wisconsin rows end Jan 1, 2027. Deploy again after that | Not checked |
| 10 | Low | The repo is 54 MB, 44 MB of it screenshots | Not checked |

## Must NOT ship

- `ck2-judge-walk` (5aa593e) and `ck3-research-2` (66b6eee) without their own gate. Both merge into next, and into each other,
  with no text conflicts (tested without saving a merge). After `ck2-judge-walk`, rebuild the extension.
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
   git rev-parse origin/main                      # 5ebe344…
   git diff --name-only 93b02b9 origin/next       # only docs/MERGE-CHECKLIST.md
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
   I have not tested this deploy. `.vercelignore` does not skip `extension/bundle.json`, so it should upload. If the Vercel log
   says it can't find `bundle.json`, the build stops and the old site stays up.
6. Check https://bad-seed.vercel.app: home says 517, `/data` opens (404 today), `/method`, `/audit`, `/extension` and `/demo-shop`
   open, and the extension zip downloads.
7. Release MAIN LOCK.

The pictures in `docs/story/DEVPOST.md` load from main on GitHub. They work only after step 5, and only while the repo is public.

## If something goes wrong

- **Live site:** run `vercel rollback`, or in Vercel pick the production deployment from before step 5 and promote it.
- **main:** the old commit is `5ebe3448bb2ffe397f73a95f5e6db050e1682f96`. Fix forward with a new commit. Going back to it would also
  put the old research notes back in main's files.
