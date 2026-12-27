# Live reader fix (job 080)

The live reader is the code that turns a shop title into a plant: the paste box (`lib/clean.ts`, `lib/typed.ts`, `lib/match.ts`) and
the Chrome extension (`lib/pagename.ts`, `lib/match.ts`, with a smaller name file). No AI is used here.
Titles stay out of this repo, because they come from shops. The examples below are plant names only.

## 1. What the live code did (commit 1b6f9b6), before the fix

200 plants and 30 things that are not plants in each set. "Can't tell" is the honest answer when a title is not clear.

| Set | Paste: right / variety / wrong / can't tell | Extension: right / variety / wrong / can't tell |
|---|---|---|
| fresh 200 | 39 / 0 / 1 / 160 | 29 / 0 / 1 / 170 |
| first sealed set | 31 / 0 / 1 / 168 | 16 / 0 / 1 / 183 |
| second sealed set | 21 / 1 / **11** / 167 | 15 / 0 / 7 / 178 |

None of the 30 other things was named in any set.

**Why the earlier sets showed only 1 wrong.** It was the titles, not a change that went live. The code from before the name fixes
(parent of fff990f, and parent of 8b1cd4f) gives the same answer to every title in all three sets. On the whole pool the three sets were
drawn from (1,423 titles with an answer key), live paste is right 108 times and wrong 12 times, so about 1 in 10 of the answers it gives
is wrong. The first two sets happened to miss most of those 12, and the third was drawn from what was left.
The first set also had 100 plants from the lists, which the reader knows best. The third had 32.

## 2. Which rule made each wrong answer

| Case (plant names only) | Read as | Rule |
|---|---|---|
| creeping phlox, two titles with a variety in front | Phlox stolonifera, was Phlox subulata | words in front read as a variety; the name is used for both plants |
| elephant ear, with Alocasia in front | Colocasia esculenta | words in front read as a variety, though one is another genus |
| Christmas cactus with a color in front | Cylindropuntia leptocaulis, was Schlumbergera | words in front; the name is used for both |
| Pacific wax myrtle | Morella cerifera, was Morella californica | a place word read as a variety |
| wandering jew with colors in front | Tradescantia zebrina, was T. fluminensis | words in front; the name is used for several plants |
| Hong Kong orchid tree | Bauhinia variegata, was Bauhinia ×blakeana | a place word read as a variety |
| red creeping thyme (variety, not counted as wrong) | Thymus praecox | words in front; the name is used for several plants |
| Joseph's coat | Amaranthus tricolor, was Alternanthera ficoidea | USDA gives the name to one plant, shops use it for others |
| star jasmine | Jasminum multiflorum, was Trachelospermum jasminoides | the same |
| lion's tail | Chaiturus marrubiastrum, was Leonotis leonurus | the same |
| perennial ryegrass | Lolium perenne | **the answer key is wrong here, not the reader**: the shop's text only says the grass can crowd out Poa annua |

Two more from the earlier sets: coast live oak (a place word) and Sedum "Blue Spruce" (another genus in front).

## 3. What changed

The rule behind every fix: when the words could mean a second plant, answer "Can't tell", show the plants it could be, and offer the name picker.

1. **A second opinion on everyday names.** My names come from USDA PLANTS, which gives many everyday names to one plant only. A second public
   list, GRIN Taxonomy (USDA Agricultural Research Service, public domain, download of Nov 23 2026), says when another plant has the name too.
   `scripts/unsure-names.mjs` compares the two and writes `lib/unsure-names.json`: 996 names that no longer name one plant ("star jasmine").
   Claude went through the names one by one and kept the ones US gardeners and the state lists use for one plant ("butterfly bush"), in
   `lib/shared-names.json` under `used`. No shop title was used to build either file.
2. **Words in front.** A word that makes the name another plant is no longer read as a variety: a place word ("coast live oak"), another
   genus ("Sedum Blue Spruce"), a word that either list has in front of that name for another plant, and any word at all when three or more
   other plants share the ending ("Hidcote St. John's wort").
3. **Two names in one title.** What comes before a comma or before "seeds" has to be the same plant ("Tomato Seeds, Black Cherry").
4. "Joseph's coat" and "vetch" are now names several plants share.

These three sets, and the pool of 1,423 titles they came from, are practice sets now. After the fix:

| Set | Paste: right / variety / wrong / can't tell | Extension: right / variety / wrong / can't tell |
|---|---|---|
| fresh 200 | 38 / 0 / 0 / 162 | 29 / 0 / 0 / 171 |
| first sealed set | 30 / 0 / 0 / 170 | 14 / 0 / 0 / 186 |
| second sealed set | 19 / 0 / 1 / 180 | 13 / 0 / 1 / 186 |
| all 1,423 titles | 104 / 0 / 1 / 1,318 (was 108 / 1 / 12 / 1,302) | 70 / 0 / 1 / 1,352 (was 74 / 0 / 9 / 1,340) |

The one still counted as wrong is the ryegrass title, where the answer key is wrong. I leave it as scored.
The cost here is 4 right answers in each reader (more on the newer titles, see section 5). These numbers say nothing about new titles: I looked at them while I fixed. That is what
the new sealed set is for.

Tests: `tests/live-reader-fix.test.ts`, one title for each kind of mistake, in both readers.

## 4. The fresh sealed set (these rules were pushed before the draw)

- **Shops.** The titles come from 6 online plant shops that gave no title to any test before. I read their robots.txt and Terms on Dec 23 2026 and saved
  their public product lists that day. Nothing was loaded again for this test. The first three sets came from 8 other shops.
- **Never seen.** Taken out by script: every title or page in my old 100, `dev.csv`, the shop research, the audit of 300, the three earlier sets and the whole
  old pool (also in another size), every title found in tests, code or docs on any branch, and every title in the saved pages the extension was built with.
- **The answer** comes from code, not from me or an AI: the shop's own text has to print exactly one scientific name that the USDA list has (`key.mjs`).
  One change from the first three sets, made before this draw: a name that only follows words like "crowds out", "controls" or "near" doesn't count.
  On my old 100 titles the new rule gives 48 of them a key: 47 agree with the old answers and 1 has no answer there. The old rule had one more key, and it was wrong.
- **The draw.** Seed `bad-seed-live-reader-fix-20261227`, shops take turns, at most 2 titles per species. Up to 100 plants on a list the app uses, then plants
  on no list, 200 in all. Then 30 things that aren't plants. `draw.mjs` runs once.
- **Marks.** Right, other variety, wrong and "Can't tell", as before. A **wrong-plant warning** is a wrong answer for which the app shows a warning in at least one state.
- **One score** (`score.mjs`), paste box and extension with the title only. The reader that is live today is scored on the same titles in the same run.
  The scorer stops if the reader or this code changed after the draw.
- **The bar, for each surface: at most 2 wrong of 200 and no wrong-plant warning.** No change to the reader after the score, and no second score.
- The titles, answers and the reader's answers stay in a private folder, so an AI reader can be scored on them later. Nobody may tune on them before that.

Limits: only titles whose shop prints a scientific name can be here. A shop can print the wrong name. Some of the 6 shops belong to the same company, so
their titles can be alike. The shop audit's own list of titles is kept on another computer. I could take out only the audit rows that are on this one.

## 5. The result: it misses the bar

Drawn and scored once on Dec 27 2026 at commit 57ca985 (`manifest.json`, `result.json`). The reader has not changed since.

| Reader | Right | Wrong | Can't tell | Wrong when it answers | Wrong-plant warnings |
|---|---|---|---|---|---|
| Paste box, live on Dec 27 | 42 | 13 | 145 | 13 of 55 | 7 |
| Paste box, after the fix | 36 | **8** | 156 | 8 of 44 | **4** |
| Extension, live on Dec 27 | 26 | 9 | 165 | 9 of 35 | 8 |
| Extension, after the fix | 24 | **5** | 171 | 5 of 29 | **4** |

No wrong varieties, and none of the 30 other things was named. The bar was 2 wrong and 0 warnings, so neither the paste box nor the extension passes. The fix is better than what was live.
200 titles are too few to say by how much. It also costs right answers: 6 in the paste box and 2 in the extension here, 14 and 1 on the practice pool below.

**Missed warnings** (`missed.mjs`, `missed.json`, counted after the score from the saved answers). Some wrong answers go the other way: the app would say
"not listed" in a state where the right plant is listed. In the paste box that is 4 of the 13 before the fix and 3 of the 8 after it. In the extension it is 2 of 9,
then 1 of 5. Each one is in 1 or 2 states. After the fix all of them hide an advice list, never a law or a sale ban. The bar did not count these. The next one should.

**Correction to section 4, added after a review.** The 6 shops gave no title to an earlier title test, but they were not new to me. They are the same 6 shops
as the first shop audit (both have 15,465 listings), which read them on Dec 20 with its own name reader, and some of their pages were saved while the extension
was built. The script took out every title it found in those saved pages. I found no sign that the paste box or the extension ran on these 200 before the score.

**Why it still misses.** All of the wrong answers are the reader's mistakes, not the key's. Two causes, in general words, because the sealed titles stay private:
an everyday name that both name lists give to one plant, sold with another plant's variety name in front of it (this one makes most of the warnings), and a color or
other describing word that is part of a different plant's everyday name.

**A practice pool for the next fix.** `practice.mjs` ran after the score, on the 1,329 titles that were not drawn (`practice-result.json`):

| Reader | Right | Wrong | Can't tell | Wrong when it answers | Wrong-plant warnings |
|---|---|---|---|---|---|
| Paste box, live on Dec 27 | 255 | 33 | 1,041 | 33 of 288 | 6 |
| Paste box, after the fix | 241 | 10 | 1,078 | 10 of 251 | 1 |
| Extension, live on Dec 27 | 128 | 13 | 1,188 | 13 of 141 | 6 |
| Extension, after the fix | 127 | 1 | 1,201 | 1 of 128 | 1 |

The names behind those wrong answers: honeysuckle, canna lily, yellow columbine, green phlox, mountain silverbell, blue penstemon, Dutch crocus, plains yucca and
blue sedge. The next fix can be built on this pool without opening the sealed titles. It then needs its own new sealed set.

`before-after.mjs` makes the counts for the three older sets (`before-after.json`), and `scripts/score-ranges.mjs` puts all of them on `/method`.
