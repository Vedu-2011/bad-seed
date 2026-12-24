# Release candidate: rc-dec24

Written Thu Dec 24 2026 (mb5 job 800). Nothing here is merged to next or main, and nothing is deployed.
CrackleHacks is due Wed Dec 30 2026, 2:00 PM PT. No feature changes after 1:00 PM that day.

**Commit ids are about to change.** The history of the repo is being cleaned (old commits held shop names), so every id below is the old one.
Look ids up again after that, and match commits by their message.

## What is in it

rc-dec24 is the live site (`e50bbf0`), then `join-dec24` (`001220f`), then this job. It is a straight line on top of main, so main can fast-forward.

From `join-dec24`:

- A shared name (Iris, Barberry) offers the plants your state lists first, never a whole genus and never a plant your state doesn't list.
- `/audit` says what "6 of 74" means in plain words, and which lists the audit passed over.
- `/method` has eight sources on invasive plants for sale, each with what it does not show.

From this job:

- **Speed.** The two checks that ran out of time now finish well inside their limits (table below). The speed change didn't change any answer: I compared 5,626 names in every
  state before and after, and the files match byte for byte. The name search got the same treatment and the same test.
- **Things a judge would paste.** Each one has a test in `tests/typed.test.ts`:

| Pasted | Before | Now |
| --- | --- | --- |
| 500 lines on the home page | a blank page | "You pasted 500 lines. I checked the first 50 plants." |
| A list in the one-line box, which joins the lines | couldn't find a plant | "That looks like 3 plants on one line", and a button to check all 3 |
| A shopping cart with prices, sizes and a total | the "Total" line got its own "Can't tell" card | reads the plants, skips the total |
| "Is English ivy banned?" | no plant found | offers English ivy, one tap to check it |
| A web link, HTML tags, a plural | no plant found | says what to type, or reads the plant name |
| Three plants on one line, one of them listed | could say "not on any list" | "That looks like 3 plants on one line", and each one to check |
| Spanish or Chinese | no plant found | asks for the full English or Latin name |

The extension changes too: "3 Indigo bush" is no longer read as 3 inches of "digo bush".

Kept on purpose: "kudzoo" still says "Can't tell". It is two letters away from kudzu, and I only fix one.

## What is not in it

| Branch | What it is | When it is joined |
| --- | --- | --- |
| `look-draft` | the new home page, finished in mb1 job 330. Its last commits are not pushed either: patches in `_coord/design/bad-seed-lookdraft/unpushed-patches/` | One conflict, in `components/design/Hero.tsx`. Keep the `onSubmit={sendStart}` line from here, and send any new list box through `linkFor`, or 500 lines gives a blank page again |
| `pilot-middle` | the new middle of the home page | No conflict |
| `science-full-text` | sources read in full. Joins in a later job | No conflict |
| `title-reading` | reads more shop titles. Still being built. Joins in a later job | Conflicts in `lib/data.ts`, `lib/match.ts`, `lib/title.ts` and `tests/site-ext-names.test.ts`. Keep the faster code from here, then run the full gate, because it changes answers |

I tested those joins on Dec 24 without saving them. Any join means running the gate again.

## Gate

| Check | Result |
| --- | --- |
| Extension build, typecheck, `next build` | PASS |
| Tests | 1,117 of 1,117 PASS, 47 files. No limit raised, no case dropped |
| "a variety is left out only when…" (limit 5 s) | 1.5 s before, 0.07 s now, same MacBook. It took 7 to 13 s on the Mac mini |
| "never adds a whole genus…" (limit 120 s) | 34.4 s before, 4.4 s now, same MacBook. It took 142 to 154 s on the Mac mini |
| Judge walk (`walk.mjs`), phone and laptop | PASS, 0 problems, 0 console errors. The laptop home page takes 1.6 to 1.9 s with nothing else running. One earlier run, with two other browser checks going, took 2.2 s, over the 2 s mark |
| Phone flows, 320, 360, 375, 390, 414 and 820 | PASS, every stop clean |
| Extension from the zip, headless Playwright Chromium | PASS, 8 demo listings and the popup |
| Odd things pasted in a real page at 375 | PASS |
| Fresh Claude reviewer | DONE. It found a line of 24 dashes that kept the server busy for 2 seconds (more dashes, longer), and names that lost their answer when "Zone 5", "x 2 - $19.98" or "?" came after them. All fixed, with tests. A second round found a listed plant hidden behind another one on the same line ("red maple kudzu live oak" said "not listed"), "4inPot", and a variety with a "?". Fixed, with tests. Nobody has reviewed that last fix; I checked it by comparing 61,263 answers before and after: one changed, to a question that offers both plants |

Not run: the new times on the Mac mini, axe, the extension's real toolbar button in a headed browser, a real phone, the real-title test, Codex review.

## Release steps (planner, on the MacBook)

The Mac mini is not logged in to Vercel. Pushing main changes the repo only; step 6 changes the site.

1. Vedhanth says "merge". The push hold is over, and no Vercel hold is on. Take MAIN LOCK on the board.
2. **Get this job's commits onto the cleaned history.** Only `90d3299` was pushed before the hold. Never push the old local branch: it would put the old
   history back.
   ```bash
   cd ~/Hackathons/CrackleHacks && git fetch origin
   git worktree add -b rc-clean ../_worktrees/cracklehacks--rc-clean origin/rc-dec24
   cd ../_worktrees/cracklehacks--rc-clean
   git log --oneline -1        # "perf: check a list without rebuilding the state rows each time"
   git am ~/Hackathons/_coord/rescued/2026-12-24/bad-seed-rc-dec24/*.patch
   git push git@github.com:Vedu-2011/bad-seed.git HEAD:rc-dec24
   ```
   I tried this on the cleaned copy on this Mac: every patch applied, and the files came out identical.
3. Check that main didn't move, and run the one Codex review:
   ```bash
   git fetch origin && git log --oneline -1 origin/main      # the same commit message as the live site
   git merge-base --is-ancestor origin/main HEAD && echo "fast-forward OK"
   ```
4. Write down what is live now. You need it for the undo:
   ```bash
   cp -R ~/Hackathons/CrackleHacks/.vercel .
   vercel inspect bad-seed.vercel.app        # Dec 24: bad-seed-iatol9v5v-vedhanth.vercel.app
   ```
5. Build the extension first, then check:
   ```bash
   npm ci
   npm run ext:build                              # makes extension/bundle.json; the site build needs it
   git restore public/bad-seed-extension.zip      # only its timestamps change
   npm run typecheck && npx vitest run && npm run build
   git restore tsconfig.tsbuildinfo next-env.d.ts && git status --short      # should print nothing
   ```
6. Push main, then deploy from this same folder:
   ```bash
   git push git@github.com:Vedu-2011/bad-seed.git HEAD:main      # never --force
   vercel deploy --prod
   ```
7. Check https://bad-seed.vercel.app:
   - Home says 457. A wrong address says "Nothing is planted here".
   - `/data`, `/method`, `/audit`, `/extension` and `/demo-shop` open, and the extension zip downloads.
   - Paste 500 lines: it says it checked the first 50. Ask "Is English ivy banned?": it offers English ivy.
8. Move next to the same commit, so the next job starts from what is live: `git push git@github.com:Vedu-2011/bad-seed.git HEAD:next`.
   If that is refused, next has moved: merge main into it, don't force it. Release MAIN LOCK.

## Undo

**The site, fast way:** use the address you wrote down in step 4.

```bash
vercel rollback bad-seed-iatol9v5v-vedhanth.vercel.app
```

**The site, if Vercel no longer has that deployment.** This can happen: on Dec 24 `vercel ls --prod` listed only the newest one. Deploy the old commit again:

```bash
cd ~/Hackathons/CrackleHacks && git fetch origin
git log --oneline origin/main                     # find the commit that was live before the release
git worktree add --detach ../_worktrees/cracklehacks--undo <that commit>
cp -R .vercel ../_worktrees/cracklehacks--undo/ && cd ../_worktrees/cracklehacks--undo
npm ci && npm run ext:build && vercel deploy --prod
```

After a rollback, Vercel stops putting new production deployments live by itself. When the fix is ready, deploy it, then run `vercel promote <new address>`.

**main:** put the old files back as one new commit, never `--force`. Run it in a clean folder that is on main:

```bash
git restore --source <old main commit> --staged --worktree :/
git commit -m "revert: put the Dec 24 release back"
git diff --quiet <old main commit> HEAD && echo "same files as before"
git push git@github.com:Vedu-2011/bad-seed.git HEAD:main
```

I tried this in a copy and the files came out the same as main's. `git revert` over the whole range stops at the three merge commits, so don't use it.

## Must not ship

Real shop names, seller links or raw audit files. Keys or `.env` files. AI voices. Videos that show old numbers.
