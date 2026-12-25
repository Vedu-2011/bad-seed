# 200 fresh shop titles, sealed

A one-time test of plant-name readers on real shop titles nobody has used before. These rules were pushed before any title was drawn
(`RUNS.md` has the order). The titles and answers stay outside this repo, because a search engine can turn a title back into a shop.

## Which titles can be drawn
- The pool is 9,013 product titles from 8 online plant shops, saved on Dec 23 2026 and read here by script only.
- Taken out: the 100 titles I tested on before, every title in `dev.csv`, the shop audit or my research rows, every title found in any
  branch of this repo, and every title a reader's build log printed. That leaves 8,506.
- My next reader was built while running it over 8,144 titles of this pool, so its builders may have met some titles here without writing
  them down. Each shop's titles that were never run go first, and every score is also given for those titles alone.

## The answer key: code only, no AI
- The code reads the shop's own text: the full description, the tags and the web address. It doesn't take the answer from the title.
- A title gets a key only if that text prints exactly one scientific name, at species level, and the name is in the USDA list the app uses.
  The key is that plant's USDA accepted name.
- No key if the text prints two plants, a variety, a scientific-looking name the USDA list doesn't have, or a name that can mean two plants.
  No key either if the name only comes right after words like "similar to" or "companion".
- The title can only take a listing out: when it prints another plant's scientific name, or a variety the text doesn't name.
- I tried this rule on my old 100 titles, whose answers AI labelers had written. It gave 49 of them a key: 47 agree, 1 differs, and 1 has no answer there.
- Nobody changes a key after the draw, even if it looks wrong.

## The draw
- Seed `bad-seed-fresh-200-20261225`. Shops take turns, at most 2 titles per species.
- 100 titles whose plant is on a list the app uses, and 100 whose plant is not. "On a list" means the species has a row, or its whole genus
  does with no exceptions. Titles where that isn't clear are left out.
- 30 things that are not plants (tools, soil, gift cards), picked by the shop's product type and scored apart. The right answer is "Can't tell".
- `draw.mjs` runs once and refuses a second time. `manifest.json` then holds the seed, the counts, a hash of the code, and a keyed hash of
  each title with its answer, so a changed title or answer shows.

## Scoring
- **Right**: the same accepted species. The same plant under another Latin name is right, and the USDA synonym list decides that in code.
- **Other variety**: the right species but another variety. It has its own column.
- **Wrong**: any other plant name, a genus alone, or a name the USDA list doesn't have. Those last two are also counted on their own.
- **Can't tell**: no answer, or a title the paste box asks about or splits into several plants.
- Every count has a 95% range two ways: title by title (Wilson), and by redrawing whole shops 10,000 times. With 8 shops the second one is rough, and at 0 right it says 0 to 0%, which looks surer than it is.
- Each reader sees the title only and runs once.

## Scoring the finished reader
Run once, from this folder's repo, after the reader is finished and committed (its checkout needs `npm ci` first):
```bash
node scripts/benchmark/fresh-200/score_after.mjs --reader READER_CHECKOUT --check   # every check, and a trial on titles that are not sealed
node scripts/benchmark/fresh-200/score_after.mjs --reader READER_CHECKOUT           # the one run
```
It stops if a title, an answer, this code (`pins.json`) or the USDA names changed, and it refuses the old reader, a flag it doesn't know, and a
second run. If it stops before it gives a score, `--resume` finishes it. Nobody has seen a score or a title then, so the reader may get a fix for
the crash first. The result lists every try with its reader commit. It writes `public/benchmark/fresh-200-after.json` with the counts, and code sorts each miss:
- the plant isn't in the app's names
- the title has the plant's own clear name, with other words around it (often a variety name)
- the title has only an everyday name that several plants share
- other, which a person reads after the score is saved

## Changed after the draw and the first scores
A fresh reviewer read this code on Dec 25. No title, answer, group or mark changed. These did:
- 18 of the 100 "listed" titles are plants that are only on lists of weed seeds in seed for sale. The app shows no verdict for those. The rule above
  still puts them in "listed", so I left the groups alone and added a second split that follows the app: `app_verdict_listed` (82) and `app_verdict_not_listed` (118).
  `app-verdict.mjs` asks the app's own verdict code, in every state.
- The count of wrong answers that are a genus alone missed answers like "Heuchera 'Palace Purple'". Plain Claude's went from 1 to 4.
- `score_after.mjs` and `check-push.mjs` got stricter.

## Limits
- Only titles whose shop prints a scientific name can be here, so this isn't every plant title a shopper meets.
- A shop can print the wrong name, and then the key is wrong too. A text that names only a neighbor ("plant it near Acer rubrum") would also give a wrong key.
- A title that prints a scientific name the USDA list doesn't have is kept. Only a name the list has can take a listing out.
- The titles come from 8 shops, and titles from one shop are alike.
- The USDA list is behind on some new Latin names. A reader that answers with one of those is marked wrong here, so those answers are counted on their own.
- Taking out titles that build logs printed may also take out some hard ones.

## Files
- `names.mjs`: turns a scientific name into the USDA accepted name and marks an answer · `key.mjs`: the key rule · `pool.mjs`: the unused titles
- `draw.mjs`: the draw · `count-pool.mjs`: counts before the draw · `check-key-rule.mjs`: the test on my old 100
- `ask-claude.mjs`: plain Claude Opus 5.6, one request per title with one plain question, medium effort. The prompt was pushed before the first request
- `score.mjs`: runs and marks a reader · `baselines.mjs`: the baselines and the live reader, once · `score_after.mjs`: the finished reader, once · `speed.mjs`: how long the reader takes
- `exact_same_names.py` and `page-asks.mjs`: from my last shop-title test, unchanged. The first is exact matching on the app's names, the second sees when the paste box asks or splits
- `app-verdict.mjs`: which sealed plants the app calls listed, added later · `check-overlap.mjs`: proves no sealed title was used before
- `check-push.mjs`: looks for shop names, links and titles in what I'm about to push · `fresh-200.test.mjs`: `node --test scripts/benchmark/fresh-200/*.test.mjs`
