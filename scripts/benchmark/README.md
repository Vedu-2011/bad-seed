# Name benchmark

This scores a plant-name reader on made-up shop titles like `giant reed · #1 trade pot`. The answer is the plant's accepted name.
A blank answer means the reader should say "Can't tell".

## Run it
You need Python 3.10 or newer (nothing to install) and, for my name reader, Node 22 and `npm install`. From the repo root:

```bash
python3 -B scripts/benchmark/score.py scripts/benchmark/dev.csv -- node scripts/benchmark/app-names.mjs
```

That runs the paste box's own name reader on `dev.csv`. My last run is saved in `public/benchmark/app-dev.json`.
To check the scorer itself: `cd scripts/benchmark && python3 -B -m unittest`.

## Files
- `dev.csv`: 100 titles with answers. 90 name a plant and 10 don't. I tuned on this set, so a score on it is not a fair test.
- `score.py`: the scorer. It counts right, wrong and "Can't tell".
- `baseline.py`: the simplest reader, exact names only. It needs a names file that isn't in this repo, so give it your own:
  `-- python3 -B scripts/benchmark/baseline.py --lists <file>`.
- `baseline-set1.json`: its result on set 1, from Dec 20 2026 (12 right, 0 wrong, 88 "Can't tell"). The names file had 5,981 rows then.
- `app-names.mjs`: runs the site's name reader in the format the scorer wants.
- `results-app-set1.json` and `results-app-dev.json`: the OLD site reader, before it was rewritten on Dec 23 2026 (set 1: 27 right, 9 wrong,
  64 "Can't tell"). The Dec 24 reader is in `public/benchmark/app-heldout.json` (set 1: 64, 14, 22) and `app-dev.json`.
- `live-reader-fix/`: the newest test, on 200 real shop titles (Dec 27 2026), and the older real-title sets before and after that day's fix.
- `test_score.py`: tests for the scorer.
- `ranges.py`: 95% ranges for a score, counted title by title and plant by plant. Run it like `score.py`.
- `ranges-audit-set1.json`: its result for the shop audit's reader on set 1 (Dec 23 2026, AI off).

## Test your own reader
Put any command after `--`. It gets one title per line and must print one JSON object per line, in the same order, with `input`
(copied exactly), `usda_symbol`, `accepted_name` and `how`. Use `null` for "Can't tell".

## What isn't here
- The two test sets behind the scores on `/method` aren't in this repo, so nobody (me included) can tune on them. The score files are
  in `public/benchmark/`, and each one has the hash of the `score.py` it used.
- Those scores are for the name reader I built for the shop audit. It is a separate Python program and isn't in this repo. The paste box
  and the extension use the reader that `app-names.mjs` runs.
