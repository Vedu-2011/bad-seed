# Reader 2: why the reader said "Can't tell", and what I changed

## Step 1: the diagnosis (dev set only)

`node scripts/benchmark/reader-2/diagnose.mjs` replays the saved answers on the fresh 200 and sorts every "Can't tell" by what caused it. It costs nothing. The table is `diagnosis.json`, made with the code of commit 1ca39cf. Today's code gives other counts.

| Cause | Paste box | Extension |
|---|---|---|
| a: the AI gave no plant name | 4 | 4 |
| b: the AI gave a name my plant data doesn't have | 11 | 11 |
| c: the AI named more than one plant, or was not sure | 28 | 28 |
| d: one of my own checks stopped the AI's name | 113 | 117 |

I expected b. It is d. The USDA names of plants on no list were already loaded, so an ordinary plant is known. In group d the AI's name was right 103 times out of 113 in the paste box, and 107 times out of 117 in the extension.

## Step 2: what I changed

- The checks that needed every word of a title explained are gone. So are the "AI's guess" answers. What is left turns the AI's plant down only for a real reason:
  the AI wasn't sure or named more than one plant, its words aren't in the title, the name isn't one plant in the USDA list, the title holds a listed plant's name that isn't the AI's plant,
  or the title says something that goes against it (another plant's species word or everyday name, another plant's group name with no name of this one, a second plant, or a word for goods such as "canvas" or "spray"). `lib/ai-reader/decide.ts` has the order, `title-says.ts` the last one.
- The AI still never gives a verdict. Code looks the plant up in the law lists. A name that isn't in the USDA list stays "Can't tell".
- The reader asks Claude Sonnet 5.6 at medium effort instead of Haiku 5.5. One title costs about 0.15 cents. The visitor's daily money limit went from 4 to 40 cents and the connection's from 10 to 50, because the most a title can cost is held until its real cost is known. The site's limit is still $1 a day.
- Dev set (the fresh 200, which I tuned on, so these numbers are too kind):

| | Right | Other variety | Wrong | Can't tell |
|---|---|---|---|---|
| Paste box, live today | 39 | 0 | 1 | 160 |
| Paste box with the AI | 134 | 0 | 2 | 64 |
| Extension, live today | 29 | 0 | 1 | 170 |
| Extension with the AI | 138 | 0 | 2 | 60 |
| Plain Claude Opus 5.6 | 171 | 5 | 12 | 12 |

  On the 30 things that aren't plants my reader named 0 and plain Claude 2.
- What this gives up: if the AI mixes up two plants and nothing printed in the title speaks against it, the wrong plant is shown. A second plant without a comma, a dash or a size between the two ("Eastern Redbud Holly") can also be missed. A listed plant's printed name still can't be talked away.

## Step 3: the second sealed set (these rules were pushed before the draw)

- The first sealed set was scored once, so its count is known. It isn't used again. This is the next part of the same draw: same pool, same code, same seed, same order, from the titles that are left (`draw.mjs`).
  At most 2 titles per species. All listed plants the rule allows, then plants on no list that the fresh 200 didn't have, up to 200. Then 30 things that aren't plants.
- Taken out by script: the fresh 200 and the first sealed set (also in other sizes), my old 100, `dev.csv`, my research rows, and every title found in tests, code or docs on any branch.
- Two lists are on another computer and can't be checked here. The shop audit's titles were already taken out when the pool was made. The other is what the builders of a different reader (`title-reading`) printed while they worked:
  363 of the 9,013 pool titles. A few of those can be in this set. That reader isn't part of this one, and I haven't seen those printouts here.
- A plant can be in the first sealed set and in this one, with another title. Most listed plants here were in the fresh 200 too.
- Right, other variety, wrong and "Can't tell" mean the same as in `../fresh-200/README.md`. Paste box and extension (title only) are scored apart. The extension counts a reading as if the shopper pressed "Check".
- Next to them, on the same titles: the reader live today without AI, and plain Claude Opus 5.6 with the same question as before.
- **Keep rule, for each surface: wrong on the 200 plants at most plain Claude's own count on these titles, and more than 100 right.** Things that aren't plants are reported next to it.
- The site stops waiting for the AI after 8 seconds, so a slower answer of my reader counts as "Can't tell". A busy server, a dropped connection or a reply that isn't in the asked form is asked again, up to 6 times, for my reader and for plain Claude alike. The site doesn't ask again.
- One score. No second run and no change to the reader before it. If a surface fails, the AI stays off there.
- `../sealed-ai/score.mjs` and `made-up.mjs` are kept as the record of the first score. They refuse to run again, and their "every guess accepted" rows belong to the older reader.

## Step 3: the result (Dec 27 2026, one run, `result.json`)

| | Right | Other variety | Wrong | Can't tell | Goods named (of 30) |
|---|---|---|---|---|---|
| Paste box, live today | 21 | 1 | 11 | 167 | 0 |
| Paste box with the AI | 110 | 1 | 14 | 75 | 0 |
| Extension, live today | 15 | 0 | 7 | 178 | 0 |
| Extension with the AI | 126 | 0 | 11 | 63 | 0 |
| Plain Claude Opus 5.6 | 172 | 7 | 9 | 12 | 1 |

**It fails the keep rule on both surfaces: 14 and 11 wrong, and plain Claude had 9. The AI stays off.**

Where the wrong ones come from: 11 of the 14 and 7 of the 11 are answers the reader without AI gives today, before the AI is asked. The AI added 89 right and 3 wrong in the paste box, and 111 right and 4 wrong in the extension.
The wrong ones are spread over several shops. The set is used up now, so it can't score another version.
