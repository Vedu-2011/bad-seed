# Ask before answering: the sealed test

The plan, the bars and the result are in [docs/checks/confirm-first-plan.md](../../../docs/checks/confirm-first-plan.md). No AI is used here, and it costs nothing.

| File | What it does |
|---|---|
| `pool.mjs` | the saved product lists of 10 new shops, minus every title I used or saw before |
| `draw.mjs` | draws and seals 200 titles, once, and writes `manifest.json`. `--count` only counts |
| `readings.mjs` | what the shopper sees first for each title, from the app's own code |
| `render.check.ts` | draws the real page and card for each title and looks for an answer nobody asked for |
| `score.mjs` | the one score, saved in `result.json`. `--check` runs it on practice titles |
| `after.mjs` | the same 200 titles after the exception got stricter, saved in `after.json`. Only counts what changed. Not a new score |

Shop titles and shop names are not in this repo, because they belong to the shops.
