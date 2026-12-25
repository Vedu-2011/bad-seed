# Release candidate: final-dec24

> **What actually shipped (Dec 24 2026, evening): branch `release-look-dec24`, not `final-dec24`.** It is `final-dec24` plus the new home page (`look-draft`). Vedhanth said both can go live.
> So these parts below are out of date: the home page does NOT look the same as the old one, `look-draft` IS in, and step 2 must switch to `release-look-dec24`.
> Gate for this release: 1,153 of 1,153 tests in 49 files, typecheck, build, judge walk on phone and laptop, phone flows at six widths, 51 home page clicks, axe 52 scans,
> the extension installed from its zip, and a fresh Claude reviewer. All clean after two home page sentences were corrected. Codex review not run.
> Undo is the same: `vercel rollback bad-seed-iatol9v5v-vedhanth.vercel.app`, and main was `e50bbf0`.

Written Thu Dec 24 2026 (mb5 job 810). Nothing here is merged to next or main, and nothing is deployed.
CrackleHacks is due Wed Dec 30 2026, 2:00 PM PT. No feature changes after 1:00 PM that day.

It replaces `rc-dec24`, which is inside it. The history on GitHub was not rewritten, so every commit id below is good.

## What is in it

The live site (`e50bbf0`), then `join-dec24` (`001220f`), then `rc-dec24` (`89f7b78`), then `science-full-text` (`c919ba6`), then this job. main can fast-forward to it.

From `science-full-text`:

- `/method` has ten sources on invasive plants for sale: eight studies and two government pages. Each says how much of it was read and what it does not show.
- Two sentences on the live `/method` page that the full papers proved wrong are fixed. Every change, old and new: `docs/biodiscovery/SENTENCE-CHECK.md`.

From this job:

- The BioDiscovery write-up checked against this release, in `docs/biodiscovery/CHECK-810.md`.
- Fixes from a fresh review, each with a test:
  - A very long list on one line was cut in the middle of a name without a word about it. Now it is cut between two names and the page says it only checked the start.
  - "1 Scotch broom 2 red maple" was answered as red maple, "not on any list". Now it offers both plants. In 107,306 checks before and after, only lines with two plants changed.
  - Every Wyoming answer said I don't have Wyoming's weed list. I do, all 32 rows, so that line is gone. This one is on the live site today.
  - `/method` and the cards give the reason a list is missing in plain words. "Its website would not open" was wrong for three states, so it now says I could not get it from its website.

From `join-dec24`:

- A shared name (Iris, Barberry) offers the plants your state lists first, never a whole genus and never a plant your state doesn't list.
- `/audit` says what "6 of 74" means in plain words, and which lists the audit passed over.

From `rc-dec24`:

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

**The home page looks the same as the live one.** Its page, styles, layout, globals and motion files match main exactly. Two component files differ, in behavior only:
`Hero.tsx` handles a long pasted list instead of opening a blank page, and `StatePicker.tsx` carries that list along when you switch states. I compared the home page and the
"Nothing is planted here" page with the live site at 375 and 1440, reduced motion on: every element has the same words, place, size and style, and the first-screen pictures are identical.

Known and left: a variety name that starts with a question word ("What a Peach butterfly bush", "Can Can Scotch broom") is read as a question. It says "Can't tell" and offers
the plant one tap away. My data can't tell those names from "Can I plant butterfly bush", so I kept the safe answer. The live site answers those lines directly.

Kept on purpose: "kudzoo" still says "Can't tell". It is two letters away from kudzu, and I only fix one.

## What is not in it

| Branch | What it is | When it is joined |
| --- | --- | --- |
| `look-draft` | the new home page, finished in mb1 job 330. Left out on purpose | One conflict, in `components/design/Hero.tsx`. Keep the `onSubmit={sendStart}` line from here, and send any new list box through `linkFor`, or 500 lines gives a blank page again |
| `pilot-middle` | the new middle of the home page. Left out on purpose | No conflict |
| `title-reading` | reads more shop titles. Still being built | Conflicts in `lib/data.ts`, `lib/match.ts`, `lib/title.ts` and `tests/site-ext-names.test.ts`. Rebuild the two extension files in `public/` instead of merging them. Keep the faster code from here, then run the full gate, because it changes answers |

I tested those joins on Dec 24 without saving them. Any join means running the gate again.

## Gate

| Check | Result |
| --- | --- |
| Extension build, typecheck, `next build` | PASS |
| Tests | 1,136 of 1,136 PASS, 48 files. No limit raised, no case dropped |
| "a variety is left out only when…" (limit 5 s) | 1.5 s before, 0.07 s now, same MacBook. It took 7 to 13 s on the Mac mini |
| "never adds a whole genus…" (limit 120 s) | 34.4 s before, 4.4 s now, same MacBook. It took 142 to 154 s on the Mac mini |
| Judge walk (`walk.mjs`), phone and laptop | PASS, 0 problems, 0 console errors. The laptop home page took 1.9 s; the check fails it at 2 s |
| Phone flows, 320, 360, 375, 390, 414 and 820 | PASS, every stop clean |
| Extension from the zip, headless Playwright Chromium | PASS, 8 demo listings and the popup |
| axe, 9 pages at 375 and 1440, home at 9 scroll depths | PASS, 52 scans, 0 problems |
| Home page against the live site, 375 and 1440 | PASS, nothing differs |
| Shop names in the diff from main | PASS, 0 hits |
| Fresh Claude reviewer (Opus) | Done: 6 findings. 5 fixed with tests, 1 small one left on purpose (see "Known and left"). The whole gate above was run again after the fixes |

Not run: the new times on the Mac mini, the extension's real toolbar button (a script can't press it), a real phone, the real-title test, Codex review.

## Release steps (planner, on the MacBook)

The Mac mini is not logged in to Vercel. Pushing main changes the repo only; step 6 changes the site.

1. Vedhanth says "merge". Check that `~/Hackathons/_coord/vercel-hold.txt` is not there. Take MAIN LOCK on the board.
2. Work in a clean folder on this branch:
   ```bash
   cd ~/Hackathons/_worktrees/cracklehacks--rc && git fetch origin
   git switch final-dec24 && git pull --ff-only && git status --short      # should print nothing
   ```
3. Check that main didn't move, and run the one Codex review:
   ```bash
   git log --oneline -1 origin/main      # e50bbf0, the live site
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
   - `/method` lists ten sources under "What studies say about invasive plants for sale".
   - Paste 500 lines: it says it checked the first 50. Ask "Is English ivy banned?": it offers English ivy.
   - Check red maple for Wyoming: nothing says a Wyoming list is missing.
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
