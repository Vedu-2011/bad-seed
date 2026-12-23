# Name benchmark

This scores a plant-name reader on made-up shop titles like `giant reed · #1 trade pot`. The answer is the plant's accepted name.
A blank answer means the reader should say "Can't tell".

## Run it
You need Python 3.10 or newer (nothing to install) and, for my name reader, Node 22 and `npm install`. From the repo root:

```bash
python3 -B scripts/benchmark/score.py scripts/benchmark/dev.csv -- node scripts/benchmark/app-names.mjs
```

That runs the paste box's own name reader on `dev.csv`. My last run is saved in `results-app-dev.json`.
To check the scorer itself: `cd scripts/benchmark && python3 -B -m unittest`.

## Files
- `dev.csv`: 100 titles with answers. 90 name a plant and 10 don't. I tuned on this set, so a score on it is not a fair test.
- `score.py`: the scorer. It counts right, wrong and "Can't tell".
- `baseline.py`: the simplest reader, exact names only. It needs a names file that isn't in this repo, so give it your own:
  `-- python3 -B scripts/benchmark/baseline.py --lists <file>`.
- `app-names.mjs`: runs the site's name reader in the format the scorer wants.
- `test_score.py`: tests for the scorer.

## Test your own reader
Put any command after `--`. It gets one title per line and must print one JSON object per line, in the same order, with `input`
(copied exactly), `usda_symbol`, `accepted_name` and `how`. Use `null` for "Can't tell".

## What isn't here
- The two test sets behind the scores on `/method` aren't in this repo, so nobody (me included) can tune on them. The score files are
  in `public/benchmark/`, and each one has the hash of the `score.py` it used.
- `public/benchmark/baseline-heldout.json` is the exact-name reader (`baseline.py`) on test set 1: 12 right, 0 wrong, 88 “Can't tell”.
  Its names file isn't in this repo, but its hash is in the result.
- `shop-titles/` has the plan, script and hashes for a third test, on 100 real shop titles with AI-written answers.
- The shop audit used another name reader, and `/method` shows its scores too. It is a separate Python program and isn't in this repo. The paste box
  and the extension use the reader that `app-names.mjs` runs.
