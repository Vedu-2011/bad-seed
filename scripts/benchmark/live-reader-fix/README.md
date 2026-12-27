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
