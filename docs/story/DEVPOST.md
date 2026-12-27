**Entered for: 1st Place Overall, CrackleHacks (theme: Plants).**

**Bad Seed is a Chrome extension for anyone buying plants online. It tells you, right on the shop page, if a plant is banned or
on an invasive list in your state.**

I'm a high school student and I entered this on my own.

## The problem
Amy Morey, a research associate at the Minnesota Invasive Terrestrial Plants and Pest Center, wanted to see how easy it is to buy
invasive plants online and have them shipped to Minnesota. About 80% of the invasive plants she and other researchers looked at
could be bought online, including many that are regulated in Minnesota. That 80% is the news story's number, not mine
([CBS Minnesota, Apr 24 2025](https://www.cbsnews.com/minnesota/news/dangers-buying-invasive-plants-online)).

I built Bad Seed because people shouldn't have to know their state's weed law just to buy a plant.

## What the warning card says
**Creativity & Innovation:** You open a plant page and press "Check this page". If Bad Seed can read the plant's name, it checks your
state's lists and puts a card on the page with the answer. For a flagged plant, the card also shows the list it came from and the day I read it.

![The card: tree of heaven is "Banned from sale in Pennsylvania"](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/080/2-card-pennsylvania.jpg)

**Design & Presentation:** Finding plain words was the hardest part, because a plant can be on a list and still be legal to sell.
- **The words follow the kind of list.** It says "Banned from sale" only when I have a quoted line that bars or limits sales, which is 13 states so far. A state weed list that's law gets "On the noxious weed list", and a council's list usually gets "advice, not a law".
- **The answer depends on your state.** Butterfly bush is only on a watch list in California, but in Oregon it's on the noxious weed list.
- **It gives you something to do.** "Fix my cart" swaps a flagged plant for one USDA lists as native to your state, but most listed plants have no swap yet. For most plants on a law list, "Report this listing" writes a note to the state agriculture office that you send yourself. The office's address is filled in for California, Oregon and Washington.

## Try it in 60 seconds
No sign-in anywhere.
1. **Open the demo shop and click "Tree of Heaven 5 Gal."** (https://bad-seed.vercel.app/demo-shop, a made-up shop). The card says "On California's noxious weed list".
2. **In the card, change "Your state" to Pennsylvania.** Now it says "Banned from sale in Pennsylvania" and quotes the state's own words.
3. **Switch back to California and press "Fix my cart".** You'll see 5 trees USDA lists as native to California, and a USDA Forest Service botanist's note about the cut wood.
4. **Go back and click "Mystery Vine 2 Gal."** It says "Can't tell". Type "tree of heaven" in the box and press "Check this name".
5. **Paste your own list** on the home page: press "Check my own list", put one plant per line, pick a state and press "Check my plants".

**The real extension:** download https://bad-seed.vercel.app/bad-seed-extension.zip, unzip it, open `chrome://extensions`, turn on
Developer mode, click "Load unpacked" and pick the folder. On any plant page, click the Bad Seed icon, pick your state and press
"Check this page".

## Results
**How well the app reads plant names**

| Reader | Result | Percent (95% range) |
|---|---|---|
| **Bad Seed's paste box** on 200 fresh real shop titles | 39 right, 1 wrong, 160 "Can't tell" | 20% right (15 to 26) |
| **Plain Claude** on the same 200 | 171 right, 5 wrong variety, 12 wrong, 12 "Can't tell" | 86% right (80 to 90) |
| Bad Seed's newer paste box on the same 200 | 68 right, 1 wrong variety, 0 wrong, 131 "Can't tell" | 34% right (28 to 41) |
| Bad Seed's paste box on 100 earlier real titles (an AI wrote the answer key) | 15 right, 1 wrong, 84 "Can't tell" | 15% right (9 to 23) |

The first result is bad. The app misses most real titles. On these it's rarely wrong, partly because it answers so few. Plain
Claude reads them better. The newer paste box reads more. On my 100 made-up titles it got 17 wrong to the site's 14, too close to
call. It isn't on the site yet. An earlier draft of it had already run on 119 of the 200, so its score isn't a clean one.

The reader has no AI on purpose: a check costs no AI fee, and each flagged answer links its list and says when I read it.

"Wrong variety" means the right plant but the wrong variety, and I don't count it as right. The ranges show how far a score could move
by chance. My other tests are on `/method`.

**What the shop audit found**

| What I counted | Found | Percent (95% range) |
|---|---|---|
| Shop pages naming a regulated plant that leave open a state with a sale ban in force (at 6 shops I picked; 5 of the 6 pages were sold out on Dec 20) | 6 of 74 | 8.1% (3.8 to 16.6) |
| Minnesota's listed plants I found for sale with shipping there, out of 19 sellers I checked (2 of the 6 plants can still be sold, with extra rules) | 6 of 62 | 9.7% (4.5 to 19.5) |
| Plants on California's own noxious weed list I found the same way (all 3 sold as seed, and I couldn't settle whether the sales rule covers seed) | 3 of 175 | 1.7% (0.6 to 4.9) |

The 457 in my tagline counts California plants on four lists, and being listed doesn't always mean a plant is banned. 268 of them are
on a law list, but the other 189 have no line of their own on one. The "some" I found for sale are the 3 in the last row of my results. Good lookups exist, like
[RISCC's viewer](https://www.riscctools.org/regulatory-visualization/), which shows every state at once, but you have to leave the shop page to use them.

## How I built it
**Technical Implementation:** The app has to turn a title like "Butterfly Bush #2 container" into one plant, and then say what
your state's lists say about it.

Before Dec 20 I planned the app, with Claude's help. That meant reading state rules and 10 shops' terms, choosing the idea, and writing
down where each list is and how the app should work. On Dec 19 the federal list and 7 states' lists were also
downloaded and searched to write 40 test cases. The code, and the list data the app uses, were made during the event. My first commit was
on Dec 20, 2026 at 11:09 AM PT, after the 8:15 AM start.

- **Lists.** 85 lists, 6,317 rows: the federal noxious weed list and lists for 48 states and Washington, D.C. Each row keeps its source link, the day I read it and what it legally does.
- **Names.** Almost every plant is matched to its [USDA PLANTS](https://plants.usda.gov) symbol, with synonyms and common names. When the reader sees that a name fits more than one plant, it says "Can't tell" and shows the ones it found.
- **Verdicts.** The website and the extension run the same code. The extension checks on your computer and sends nothing. The website's paste box sends your list to my server, but not to an AI.
- **Shop audit.** A crawler read 6 shops on Dec 20, 2026. It obeyed robots.txt and never logged in or ordered. For the pages that left a listed state open, Claude also read that state's selling rule. I name no shop, and `/audit` has the counts.
- **State check.** On Dec 23 I checked sellers against eight states' own lists. The rows are on `/data`.
- **Tests.** Over 1,200 automated tests.

## What experts told me, and what I changed
**Dr. Cynthia Huebner, Research Botanist, USDA Forest Service (Northern Research Station).** I asked where and
when to plant the native swap after cutting down a tree of heaven. She told me its effect on the soil fades once it is
removed, and how fast depends on rain, soil type and soil microbes. She suggested: "The wood from the tree(s) could be mulched and moved to a spot where the compounds can be allowed to leach
out and then used as mulch for the planting area." Her study: [Huebner 2025, Invasive Plant Science and Management](https://doi.org/10.1017/inp.2025.10034).
**What I changed:** the tree-of-heaven swap note now says all of this, and that the timing is still being studied.

**A plant-invasion researcher at a university** told me a cultivar should spread less
than its parent plant and be easy to tell apart from it. **What I changed:** a cultivar name I know, or one in quotes, now gets its
parent plant's verdict, unless an official assessment says it is sterile and easy to tell apart, or the state's list
leaves it out.

**A university invasive plant scientist** told me state noxious weed lists miss many plants that are invasive in wild areas, and that the
California Invasive Plant Council's inventory is the better source there. Bad Seed already used it, and I checked that all 225 plants it rates are in.
**What I changed:** five of its names that got "Can't tell" now work, and all 225 plant pages show the council's rating and what it
found. 139 on no California or federal law list say "Invasive in wild areas, not a sales ban in California."

**An invasive species specialist at a university Sea Grant program** told me a list only fully works as part of a bigger defense. **What I changed:** every clean result now says a
list check is not a guarantee, because it can't catch bugs, snails or weed seeds in the pot. `/method` links hitchhiker planning (HACCP).

**Not in the app yet.** A university professor told me knotweeds and their hybrids are hard to tell apart without DNA, and liked
treating them as one group. An invasion ecologist said to check the states next door too. `/method` says neither is built.

## Honest limits
**Impact & Sustainability:** A buyer can see the warning before paying, but I haven't measured whether it changes what people buy.
- The 200 titles come from 8 shops, and half were picked because the plant is on a list. Code made the answer key from the scientific name each shop prints, and no botanist checked it. Code compared it with common names in the titles: 54 of the 64 it could check agree, and 22 of 26 for the earlier 100. I wanted 90%.
- On 192 saved shop pages (118 from one shop) the extension got 51 right, 0 wrong and 141 "Can't tell". I wanted half right.
- 242 of 277 state answers match a table an AI made. I wanted 95%. The other 35 are "Can't tell".
- I picked the 6 audit shops, so that isn't every shop's rate. It says which states a page leaves open, not what someone could order.
- Claude read the pages for the state check by written rules, and the counts depend on how strictly I read shipping. None of this means a seller broke a law.
- Arizona and Massachusetts get the federal list only, and the app says so, because I couldn't read their official lists.
- The lists go out of date.

## What's next
- Read the lists again on a schedule.
- Publish the extension on the Chrome Web Store.
- Find the report office for more states, and add Arizona's and Massachusetts's lists.
- Send the anonymized shop audit to the scientists who gave me advice.

## How AI helped
**No AI runs in the app or the extension.** Code makes every match and every verdict. (The shop audit's name reader has an
optional Claude step.)

Claude helped me plan the app and wrote most of the code. When I
say I read or checked a list or a shop page, a script, Claude or OpenAI Codex did most of that reading. Codex wrote some data
scripts and tests and reviewed my changes.

## Links
- Demo video (2:19): https://youtu.be/_MNdHv0tTf0
- Site: https://bad-seed.vercel.app
- How it decides: https://bad-seed.vercel.app/method
- Shop audit: https://bad-seed.vercel.app/audit
- Listing data: https://bad-seed.vercel.app/data
- Code: https://github.com/Vedu-2011/bad-seed

## Sources
- [California's noxious weed list](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf) and [Minnesota's](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf)
- The README links all 85 lists and credits every library, font and drawing I used.

Not legal advice. Check with your state agriculture office before you buy or sell.
