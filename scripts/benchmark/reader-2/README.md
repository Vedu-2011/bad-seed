# Reader 2: why the reader said "Can't tell", and what I changed

## Step 1: the diagnosis (dev set only)

`node scripts/benchmark/reader-2/diagnose.mjs` replays the saved answers on the fresh 200 and sorts every "Can't tell" by what caused it. It costs nothing. The table is `diagnosis.json`.

| Cause | Paste box | Extension |
|---|---|---|
| a: the AI gave no plant name | 4 | 4 |
| b: the AI gave a name my plant data doesn't have | 11 | 11 |
| c: the AI named more than one plant, or was not sure | 28 | 28 |
| d: one of my own checks stopped the AI's name | 113 | 117 |

I expected b. It is d. The USDA names of plants on no list were already loaded, so an ordinary plant is known. In group d the AI's name was right 103 times out of 113 in the paste box, and 107 times out of 117 in the extension.
