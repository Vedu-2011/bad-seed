**Entered for: 1st Place Overall, CrackleHacks (theme: Plants).**

**Bad Seed is a Chrome extension for anyone buying plants online. It tells you, right on the shop page, if a plant is banned or
on an invasive list in your state.**

I'm a high school student and I entered this on my own.

## The problem
Amy Morey, a research associate at the Minnesota Invasive Terrestrial Plants and Pest Center, wanted to see how easy it is to buy
invasive plants online and have them shipped to Minnesota. About 80% of the invasive plants she and other researchers looked at
could be bought online, including many that are regulated in Minnesota. That 80% is the news story's number, not mine
([CBS Minnesota, Apr 24 2025](https://www.cbsnews.com/minnesota/news/dangers-buying-invasive-plants-online)).

The 457 in my tagline counts plants on four lists for California, one of them federal. Being listed doesn't always mean
banned: 268 have their own line on a law list, and the other 189 are mostly there as advice.

I built Bad Seed because people shouldn't have to know their state's weed law just to buy a plant.

## What the warning card says
You open a plant page and press "Check this page". A card asks "Is this the plant?" Say yes, or pick another, and it checks your
state's lists. If the title or page prints one plant's full scientific name, and nothing I can't explain, it answers right away. A flagged plant's card also shows the list it came from and the day I read it.

![The card on a shop page](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/writeup-3/1-card.jpg)
*The card after a yes, on my made-up demo shop.*

**Design & Presentation:** Finding plain words was the hardest part, because a plant can be on a list and still be legal to sell.
- **The words follow the kind of list.** It says "Banned from sale" only when I have a quoted line that bars or limits sales, which is 13 states so far. A state weed list that's law gets "On the noxious weed list", and a council's list usually gets "advice, not a law".
- **The answer depends on your state.** Butterfly bush is only on a watch list in California, but it's on Oregon's noxious weed list.

![Two cards for one plant](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/writeup-3/2-two-states.jpg)
*Same plant, two states.*

**Impact & Sustainability:** "Fix my cart" swaps a flagged plant for one USDA lists as native to your state, but most listed plants don't have a swap yet. For most plants on a law list, "Report this listing" writes a note to the state agriculture office that you send yourself. The office's address is filled in for 3 states (CA, OR and WA).

![Fix my cart](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/writeup-3/3-fix-my-cart.jpg)
*A 3-plant list: two swapped, the poppy stays.*

## Try it in 60 seconds
No sign-in.
1. **Open the demo shop and click "Tree of Heaven 5 Gal."** (https://bad-seed.vercel.app/demo-shop, a made-up shop). The card asks "Is this the plant?" Press "Yes, check it". It says "On California's noxious weed list".
2. **Change "Your state" to Pennsylvania.** Now it says "Banned from sale in Pennsylvania" and quotes the state's own words.
3. **Switch back to California and press "Fix my cart".** You'll see 5 trees USDA lists as native to California, with a botanist's note about the cut wood.
4. **Go back and click "Mystery Vine 2 Gal."** It says "Can't tell". Type "tree of heaven" in the box and press "Check this name".
5. **Paste your own list:** on the home page, press "Check my own list" and say yes to each plant.

**The real extension:** download https://bad-seed.vercel.app/bad-seed-extension.zip, unzip it, open `chrome://extensions`, turn on
Developer mode, click "Load unpacked" and pick the folder. On a plant page, click the Bad Seed icon, pick your state, press
"Check this page" and say yes if it names the right plant.

## Results
**The reader guessed wrong too often, so it now asks before it answers.** Every set of 200 I tested, in order:

| 200 real titles in each set | Right | Wrong | No answer yet |
|---|---|---|---|
| First set, Dec 25 | 39 | 1 | 160 |
| Second set, Dec 27 | 31 | 1 | 168 |
| Third set, Dec 27 | 21 | 11, plus 1 wrong variety | 167 |
| Fourth set, Dec 27 | 42 | 13 | 145 |
| Fourth set again, after a fix | 36 | 8 | 156 |
| **Fifth set, now that it asks first** | 64 | 0 | 136 |
| First set, **plain Claude** instead | 171 | 12, plus 5 wrong variety | 12 |

"No answer yet" means it said "Can't tell" or asked first. "Wrong variety" is the right plant in the wrong variety, so not right.

In the fifth set, all 64 answers came from a printed scientific name. Zero wrong could still mean up to 6 in 100. The first plant it named was right for 136 of 200 titles, and the right one was in its first three for 152. This set is easier: 108 titles print the scientific name (11 did in the fourth), and the script skipped titles that name a variety or two plants. When it said "Can't tell", its first suggestion was wrong 61 of 89 times. My rule is stricter now: it would answer 16 of those 64 at once and ask about the other 48. The extension gave 44 answers, 0 wrong (up to 8 in 100), and would give 11 now. Its first plant was right for 100.

Plain Claude named far more plants, but my reader uses no AI, so there's no AI fee.

**What the shop audit found.** A 95% range shows how far a result could move just from which pages I used.

| What I counted | Found | Percent (95% range) |
|---|---|---|
| Shop pages naming a regulated plant that leave open a state with a sale ban in force (at 6 shops I picked; 5 of the 6 pages were sold out on Dec 20) | 6 of 74 | 8.1% (3.8 to 16.6) |
| Minnesota's listed plants I found for sale with shipping there, out of 19 sellers I checked (2 of the 6 plants can still be sold, with extra rules) | 6 of 62 | 9.7% (4.5 to 19.5) |
| Plants on California's own noxious weed list I found the same way (all 3 sold as seed, and I couldn't settle whether the sales rule covers seed) | 3 of 175 | 1.7% (0.6 to 4.9) |

**Creativity & Innovation:** Good lookups exist, like [RISCC's viewer](https://www.riscctools.org/regulatory-visualization/), which shows every state at once. Mine answers on the shop page.

**Older test.** On 100 earlier real titles, where an AI wrote the answer key, the paste box got 15 right, 1 wrong and 84 "Can't tell". `/method` has every test.

## How I built it
**Technical Implementation:** The app has to turn a title like "Butterfly Bush #2 container" into one plant, then look it up
on your state's lists.

Before Dec 20 I planned the app, with Claude's help: I read state rules and 10 shops' terms, chose the idea, and wrote
down where each state's list is and how the app should work. On Dec 19 the federal list and 7 states' lists were also
downloaded and searched to write 40 test cases. The code and the app's list data were made during the event. My first commit was
on Dec 20, 2026 at 11:09 AM PT, after the 8:15 AM start.

- **Lists.** 85 lists, 6,317 rows: the federal noxious weed list and lists for 48 states and Washington, D.C. Each row keeps its source link, the day I read it and what it legally does.
- **Names.** Almost every plant is matched to its [USDA PLANTS](https://plants.usda.gov) symbol, with synonyms and common names. A name that fits several plants gets "Can't tell" and up to three to pick from.
- **Verdicts.** The website and the extension run the same code. The extension checks on your computer and sends nothing. The website's paste box sends your list to my server, but not to an AI.
- **Shop audit.** A crawler read 6 shops on Dec 20. It obeyed robots.txt and never logged in or ordered. For the pages that left a listed state open, Claude also read that state's selling rule. I name no shop, and `/audit` has the counts.
- **State check.** On Dec 23 I checked online sellers against eight states' own lists.
- **Tests.** More than 1,200 automated tests.

## What experts told me, and what I changed
**Dr. Cynthia Huebner, Research Botanist, USDA Forest Service (Northern Research Station).** I asked where and
when to plant the native swap after cutting down a tree of heaven. She told me its effect on the soil fades once it's gone, and how fast depends on rain, soil type and soil microbes. She suggested: "The wood from the tree(s) could be mulched and moved to a spot where the compounds can be allowed to leach
out and then used as mulch for the planting area." [Her 2025 study](https://doi.org/10.1017/inp.2025.10034).
**What I changed:** the tree-of-heaven swap note now says this, and that the timing is still being studied.

**A plant-invasion researcher at a university** told me a cultivar should spread less
than its parent plant and be easy to tell apart from it. **What I changed:** a cultivar name I know, or one in quotes, now gets its
parent plant's verdict, unless an official assessment says it is sterile and easy to tell apart, or the state's list
leaves it out.

**Justin M. Valliere, PhD, Assistant Professor of Cooperative Extension, Invasive Weed & Restoration Ecology, University of California, Davis.** On California's weed lists, he wrote: "these lists are primarily intended for regulatory purposes and do not include many of the species that are invasive in natural areas." He pointed me to the California Invasive Plant Council's inventory (he's on its board), which Bad Seed already used.
**What I changed:** the pages of all 225 plants it rates now show that rating, and 139 say "Invasive in wild areas, not a sales ban in California." An unlisted plant now gets a note that not listed doesn't mean safe, plus his seven questions about nursery plants. He hasn't seen the app.

**An invasive species specialist at a university Sea Grant program** told me a list only fully works as part of a bigger defense. **What I changed:** every clean result now says a
list check is not a guarantee, because it can't catch bugs, snails or weed seeds in the pot.

**Not in the app yet.** A university professor told me knotweeds and their hybrids are hard to tell apart without DNA, and liked
treating them as one group. An invasion ecologist said to check the states next door too.

## Honest limits
- You can still say yes to the wrong plant. I haven't measured how often people do, or if the warning changes what they buy.
- The fifth set comes from 10 shops, and half its titles were picked because the plant is on a list. Code made the answer key from the scientific name each shop prints, and no botanist checked it.
- I picked the 6 audit shops, so that result isn't the rate for all plant shops. It says which states a page leaves open, not what someone could have ordered.
- Claude read the pages for the state check by written rules, and the counts depend on how strictly I read shipping. None of this means a seller broke a law.
- Arizona and Massachusetts get the federal list only, because I couldn't read their current lists. The app says so.
- The lists go out of date.

## What's next
- Put the extension on the Chrome Web Store.
- Add more report offices, and lists for Arizona and Massachusetts.

## How AI helped
**No AI runs in the app or the extension.** Code makes every match and every verdict. (The shop audit's name reader has an
optional Claude step.)

Claude helped me plan the app and wrote most of the code. A script, Claude or OpenAI Codex did most of the
list and shop-page reading. Codex also wrote some data
scripts and tests and did reviews.

## Links
- Demo video (2:19): https://youtu.be/_MNdHv0tTf0
- Site: https://bad-seed.vercel.app
- Also: `/method` (how it decides), `/audit` and `/data`
- Code: https://github.com/Vedu-2011/bad-seed

## Sources
- [California's noxious weed list](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf)
- The README links all 85 lists and credits everything I used.

Not legal advice. Check with your state agriculture office before you buy or sell.
