I built Bad Seed because people shouldn't have to know their state's weed law just to buy a plant.

**Bad Seed is a Chrome extension for anyone buying plants online. It tells you, right on the shop page, if a plant is banned or
on an invasive list in your state.**

I'm a high school student. I entered this on my own, for 1st Place Overall at CrackleHacks (theme: Plants).

## The problem
Amy Morey, a research associate at the Minnesota Invasive Terrestrial Plants and Pest Center, wanted to see how easy it is to buy
invasive plants online. About 80% of the ones she and other researchers looked at could be bought
([CBS Minnesota, Apr 24 2025](https://www.cbsnews.com/minnesota/news/dangers-buying-invasive-plants-online)).

The 457 in my tagline counts plants on four lists for California, one of them federal. Being listed doesn't always mean
banned: 268 have their own line on a law list, and the other 189 are mostly there as advice.

## What the warning card says
You open a plant page and press "Check this page". A card asks "Is this the plant?" Say yes, or pick another, and it checks your
state's lists. If the title or page prints one plant's full scientific name, and nothing I can't explain, it answers right away. A flagged plant's card also shows the list it came from and the day I read it.

![The card asking "Is this the plant?" on a shop page](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/writeup-4/1-question.jpg)
*It asks first. This is my made-up demo shop.*

The words were the hardest part, because a plant can be on a list and still be legal to sell. The card says "Banned from sale" only when I have a quoted line that bars or limits sales, which is 13 states so far. A state weed list that's law gets "On the noxious weed list", and a council's list usually gets "advice, not a law".

## Try it in 60 seconds
No sign-in.
1. **Open the demo shop and click "Tree of Heaven 5 Gal."** (https://bad-seed.vercel.app/demo-shop, a made-up shop). The card asks "Is this the plant?" Press "Yes, check it". It says "On California's noxious weed list".
2. **Change "Your state" to Pennsylvania.** Now it says "Banned from sale in Pennsylvania" and quotes the state's own words.
3. **Switch back to California and press "Fix my cart".** You'll see 5 trees native to California, with a botanist's note about the cut wood.
4. **Go back and click "Mystery Vine 2 Gal."** It says "Can't tell". Type "tree of heaven" in the box and press "Check this name".
5. **Try your own list:** on the home page, press "Paste your own plants" and say yes or pick for each one.

**The real extension:** download https://bad-seed.vercel.app/bad-seed-extension.zip, unzip it, open `chrome://extensions`, turn on
Developer mode, click "Load unpacked" and pick the folder. On a plant page, click the Bad Seed icon, pick your state and press
"Check this page".

## The answer depends on your state
Butterfly bush is only on a watch list in California, but it's on Oregon's noxious weed list.

![Two cards for one plant](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/writeup-4/2-two-states.jpg)
*Same plant, two states.*

[RISCC's viewer](https://www.riscctools.org/regulatory-visualization/) shows every state at once. Mine answers on the shop page.

## Results
**On 200 new shop titles, Bad Seed's first guess was the right plant 136 times, and it never gave an answer without a yes, unless the title printed the plant's full scientific name.**

| What it did with the 200 titles | Titles | First guess right |
|---|---|---|
| Answered at once, from a printed scientific name (16 under today's stricter rule) | 64 | 64 |
| Asked "Is this the plant?" | 47 | 47 |
| Said "Can't tell" and offered names to pick from | 89 | 25 |

**The shop audit.** At 6 shops I picked, 6 of 74 pages naming a regulated plant left open a state with a sale ban in force (5 of the 6 were sold out). On Dec 23 I checked 19 sellers against eight states' lists and found 6 of Minnesota's 62 listed plants for sale with shipping there, and 3 of California's 175 (those 3 as seed).

**Against plain AI, my reader loses.** On 200 real titles from Dec 25, before the redesign, plain Claude got 171 right and mine got 39. So Bad Seed now asks "Is this the plant?" before it answers, and it can't warn you about the wrong plant unless you agree to it. The one exception is a printed full scientific name. I haven't run Claude on the new titles.

## After the warning
"Fix my cart" swaps a flagged plant for one USDA lists as native to your state. Most listed plants don't have a swap yet. For most plants on a law list, "Report this listing" writes a note for you to send to the state agriculture office (address filled in for CA, OR and WA).

![Fix my cart](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/writeup-4/3-fix-my-cart.jpg)
*A 3-plant list: two swapped, the poppy stays.*

## How I built it
Before Dec 20 I planned the app with Claude's help: state rules, 10 shops' terms, and where each state's list is. On Dec 19 the
federal list and 7 states' lists were also downloaded and searched to write 40 test cases. The code and the app's list data were
made during the event. My first commit was on Dec 20, 2026 at 11:09 AM PT, after the 8:15 AM start.

- **Lists.** 85 lists, 6,317 rows: the federal noxious weed list and lists for 48 states and Washington, D.C. Each row keeps its source, the day I read it and what it legally does.
- **Names.** Almost every plant is matched to its [USDA PLANTS](https://plants.usda.gov) symbol, with synonyms and common names. A name that fits several plants gets "Can't tell" and up to three to pick from.
- **Verdicts.** The website and the extension run the same code. The extension checks on your computer and sends nothing. The paste box sends your list to my server, not to an AI.
- **Shop audit.** A crawler read 6 shops on Dec 20. It obeyed robots.txt and never logged in or ordered. Claude read the selling rules of the states left open. `/audit` also has a second check of 12 other shops.
- **Tests.** More than 1,200 automated tests.

## What experts told me, and what I changed
**Dr. Cynthia Huebner, Research Botanist, USDA Forest Service (Northern Research Station).** I asked where and
when to plant the native swap after cutting down a tree of heaven. She told me its effect on the soil fades once it's gone, and suggested: "The wood from the tree(s) could be mulched and moved to a spot where the compounds can be allowed to leach
out and then used as mulch for the planting area." [Her 2025 study](https://doi.org/10.1017/inp.2025.10034).
**What I changed:** the tree-of-heaven swap note now says this, and that the timing is still being studied.

**A plant-invasion researcher at a university** told me a cultivar should spread less
than its parent plant and look different. **What I changed:** a cultivar name I know, or one in quotes, now gets its
parent plant's verdict, unless an official assessment says it is sterile and easy to tell apart, or the state's list
leaves it out.

**Justin M. Valliere, PhD, Assistant Professor of Cooperative Extension, Invasive Weed & Restoration Ecology, University of California, Davis.** On California's weed lists, he wrote: "these lists are primarily intended for regulatory purposes and do not include many of the species that are invasive in natural areas." He pointed me to the California Invasive Plant Council's inventory (he's on its board), which Bad Seed already used.
**What I changed:** the pages of all 225 plants it rates now show that rating, and 139 say "Invasive in wild areas, not a sales ban in California." An unlisted plant now gets his seven questions about nursery plants. He hasn't seen the app.

**Dr. Samuel Chan, invasive species specialist, Oregon State University Sea Grant,** told me lists "are only fully effective as part of a layered biosecurity defense." **What I changed:** every clean result now says a list check is not a guarantee, because it can't catch bugs or weed seeds in the pot.

**Not in the app yet.** Prof. Nicholas Tippery (University of Wisconsin-Whitewater) told me knotweeds and their hybrids are hard to tell apart without DNA, and that treating them as one group "would be a good solution." Dr. Bethany Bradley (University of Massachusetts Amherst) said to check nearby states too.

**Testers.** I emailed 14 plant groups asking them to try it. None has answered yet.

## Honest limits
- You can still say yes to the wrong plant. No shoppers took part in my tests. I haven't measured how often people do, or if the warning changes what they buy.
- The fifth set comes from 10 shops, and half its titles were picked because the plant is on a list. Code made the answer key from the scientific name each shop prints, and no botanist checked it.
- I picked the 6 audit shops, so that result isn't the rate for all plant shops. It shows what a page allows, not what someone could have ordered.
- Claude read the pages for the state check by written rules, and how strictly I read shipping changes the counts. None of this means a seller broke a law.
- Arizona and Massachusetts get the federal list only, because I couldn't read their current lists. Lists go out of date.

## What's next
The Chrome Web Store, more report offices, and lists for Arizona and Massachusetts.

## How AI helped
**No AI runs in the app or the extension.** Code makes every match and every verdict. Claude helped me plan the app and wrote most of the code. A script, Claude or OpenAI Codex did most of the
list and shop-page reading. Codex also wrote some scripts and tests and reviewed code.

## Links
- Demo video (2:19, from before it asked first): https://youtu.be/_MNdHv0tTf0
- Site: https://bad-seed.vercel.app (also `/method`, `/audit`, `/data`)
- Code: https://github.com/Vedu-2011/bad-seed
- The README links all 85 lists and credits everything I used.

Not legal advice. Check with your state agriculture office before you buy or sell.

## Full test numbers
**Every set of 200 I tested.** The reader guessed wrong too often, so it now asks before it answers.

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

The fifth set is the one in Results. Zero wrong could still mean up to 6 in 100. The right plant was in its first three for 152 titles, but after a "Can't tell" its first name was wrong 61 of 89 times. This set is easier: 108 titles print the scientific name (11 did in the fourth), and the script skipped titles that name a variety or two plants. My rule is stricter now: it would answer 16 of those 64 at once and ask about the other 48. The extension gave 44 answers, 0 wrong (up to 8 in 100), and would give 11 now. Its first plant was right for 100.

**What the shop audit found.** A 95% range shows how far a result could move just from which pages I used.

| What I counted | Found | Percent (95% range) |
|---|---|---|
| Shop pages naming a regulated plant that leave open a state with a sale ban in force (at 6 shops I picked; 5 of the 6 were sold out on Dec 20) | 6 of 74 | 8.1% (3.8 to 16.6) |
| Minnesota's listed plants I found for sale with shipping there, at 19 sellers (2 of the 6 can still be sold, with extra rules) | 6 of 62 | 9.7% (4.5 to 19.5) |
| Plants on California's own noxious weed list I found the same way (all 3 sold as seed; I couldn't settle whether the sales rule covers seed) | 3 of 175 | 1.7% (0.6 to 4.9) |

Older tests: `/method`.
