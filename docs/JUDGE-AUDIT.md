# Judge audit: clean start, eval, prizes

Checked Wed Dec 23 2026 on `next` @ `833b502` (branch `ck6-claims-audit`). Claim by claim: [CLAIMS.md](CLAIMS.md).

| Check | Verdict |
|---|---|
| (a) Clean start (row 1.16) | **OK** on dates and commits. **RISK** on two things a judge may misread. Both are quick to fix |
| (b) Eval (row 2.6) | **RISK**: no single command in this repo gives the headline score |
| (c) Bonus prizes (row 3.18) | 1st Place and Honourable Mention: in. Best Use of Graphify: still open, not started |

## (a) Clean start

| Question | Answer | Proof |
|---|---|---|
| Event start | Sun Dec 20 2026, 8:15 AM PT | `docs/AUTOPLAN.md:21` |
| First commit | Dec 20 2026, 11:09:46 AM PT (`5092d85`), about 3 hours after the start | `git log --reverse` |
| Commits inside the window | 158 of 158 on `next` (8 are merges): Dec 20 = 40, Dec 21 = 19, Dec 22 = 27, Dec 23 = 72 | `git log --format=%cd` |
| One single huge commit? | No. But two early ones look huge, because they hold generated files (below) | `git show --stat` |
| Pre-event date on screen in the video? | None in `docs/story/VIDEO.md` or `RECORDING-SCRIPT.md`. The project dates are all Dec 20 to 23, 2026. The cards also show the lists' own dates, like Jun 22, 2021 | read both |
| Pre-event dates in `docs/`? | Yes, in planning docs (below) | listed below |
| Is the idea reused? | No, it's new for this event. So a "New for this event" section isn't required, and there isn't one | `docs/PLAN.md`, `docs/AUTOPLAN.md` |

**The two big commits**
- `ea7729b` (Dec 20, 11:16 AM): 23,545 lines added. 19,972 are the built extension file, 3,312 are `package-lock.json`. About 260 were
  written by hand.
- `5d39d26` (Dec 20, 11:22 AM): 19,857 lines added. 19,828 are a generated list file.
- The next biggest is 1,357 lines.

**Docs with dates before the event**
- Dec 17: `docs/PREP.md:1`, `docs/RULES.md:1`
- Dec 18: `docs/prep/NAMES.md:3`, and rows in `docs/prep/STATE-LISTS-VERIFIED.csv`
- Dec 19: `docs/PLAN.md:1`, `docs/AUTOPLAN.md:1`, and `SPEC.md`, `COPY.md`, `TESTCASES.md` in `docs/prep/`

These are plans, not code. The write-up already says planning came first (DEVPOST.md lines 89-90), so this is honest.

**What to fix**
1. `docs/AUTOPLAN.md:16-17` says "Head start no rival has". The work it lists is allowed planning, but the words sound bad to a
   judge. Change it to "Planning done before the event: list index, test cases, spec. No code."
2. Add two lines to the README: "Before Dec 20: idea, state list index, test cases, spec (docs only). Dec 20 to 30: all code, data
   and tests." Say there that the first two big commits hold generated files.
3. `main` has 31 commits and the live site is old (519, and `/data` is a 404). A judge who opens the repo sees `main`, not the 158
   commits on `next`. Merge and deploy before submitting, with a normal merge. A squash would hide the small steps. The
   write-up's pictures also need this merge (404 today). Before it, settle finding 2 in `docs/MERGE-CHECKLIST.md:68`.
4. Small: `pixel-forge-settings.json`, `gitignore-extra` and `tsconfig.tsbuildinfo` are in the repo and have nothing to do with the
   app. Removing them looks tidier.

## (b) Eval

**Can one command reproduce the headline (67 right vs 12)? No.**

| Piece | In this repo? |
|---|---|
| Scoring script | Yes: `scripts/benchmark/score.py`, with its own tests |
| Plain-matching baseline script | Yes: `scripts/benchmark/baseline.py` |
| 100 tuning titles | Yes: `scripts/benchmark/dev.csv` |
| Set 1 (the 100 titles behind 67 and 12) | No |
| The names file the baseline needs | No |
| The baseline's saved result (12 / 0 / 88) | No, and it isn't on `/method` |
| The audit's name reader (the one that got 67) | No, it's in a separate data folder |
| Results table in the README | No |

**What does run today, with one command:**

```
python3 -B scripts/benchmark/score.py scripts/benchmark/dev.csv -- node scripts/benchmark/app-names.mjs
```

Result on Dec 23: 89 right, 0 wrong, 11 can't tell. That's the app's own reader on the tuning titles. It's the same as
`public/benchmark/app-dev.json`.

**What I ran using the pieces outside the repo (Dec 23, no AI calls), all on set 1:**

| Reader | Right | Wrong | Can't tell | Where a judge meets it |
|---|---|---|---|---|
| Shop audit's reader | 67 | 15 | 18 | Only the audit |
| Plain exact-name matching | 12 | 0 | 88 | Nowhere, it's the baseline |
| **The app's own reader, before Dec 23** | **27** | **9** | **64** | **Nowhere now, it was rewritten** |
| **The app's own reader now (paste box)** | **64** | **14** | **22** | **Paste box; the extension gets 59 / 14 / 27 (scored again Dec 23 on the new names)** |

So 67 and 12 are both right. The problem is what they describe: a judge who tries the app is using the app's own reader. The write-up now names
both readers everywhere it gives a score, and the video says "from my shop audit".
All 9 "wrong" answers of the old reader were the right plant under an older USDA name, so they'd count as right if the scorer accepted USDA synonyms.

**Smallest plan to fix it (about 1 to 2 hours, $0)**
1. Add set 1 as `scripts/benchmark/set1.csv`. It has already been used and looked at, so nothing is lost. Keep set 2 sealed.
2. Add the names file, or build it from `public-data/live/bundle.json` if that still gives 12 / 0 / 88.
3. Add `"eval"` to `package.json`. Outline of the script:
   ```
   for reader in [plain matching, app matcher, audit reader if its code is added]:
       run score.py on set1.csv
       print one row: right | wrong | can't tell
   exit with an error if a row differs from the saved result
   ```
4. Put the table in the README and on `/method`, with the app's own row in it.
5. Then pick one. Best: move the better reader into the app and test it again. Quick: say "the shop audit's name reader" in the
   write-up at lines 20, 48 and 165.

**A second eval that's nearly ready:** `docs/prep/TESTCASES.md` has 40 inputs with the expected answer for each state, traced to
the lists. Skip the cells marked UNV (not verified). A script could run them through `lib/verdict.ts` and print "N of 40". That tests what the app is for: the right words for the
right state. I didn't run it, so I don't know the score. Check any difference by hand first, because the table was written before the
final data.

## (c) Bonus prizes

From `docs/RULES.md:14-18` (prizes read live on Devpost Dec 23, 2:15 AM PT). I didn't open Devpost again.

| Prize | Winners | What you get | Can Bad Seed enter? |
|---|---|---|---|
| 1st Place Overall | 1 | $20 Amazon gift card per team | **Yes.** This is the prize to aim at |
| Honourable Mention | 10 | A free .xyz domain for the first year, redeem by Jan 31 2027 | **Yes.** The notes list no separate entry |
| Best Use of Graphify | 1 | 1 month of Graphify Pro and swag | **Only with new work.** Nothing uses it today |

- **Tracks:** none in the notes. The theme is plants, and Bad Seed fits it.
- **Other sponsor prizes:** none in the notes.
- **Graphify:** its rules want it to do a real job judges can see, during the event. Naming it in the README isn't enough
  (`docs/prep/SPEC.md:344-347`). The plan at `docs/prep/SPEC.md:348-352` takes 1 to 2 hours and $0: map the repo, show that the site
  and the extension share one verdict function, and add `docs/graphify.md`.
- **My advice:** do the live site, the eval and the date wording first. Then try Graphify if there's time before the freeze (Wed Dec 30,
  1:00 PM PT). Don't mention it in the write-up unless it's really used.
