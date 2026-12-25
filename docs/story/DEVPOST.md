**Entered for: 1st Place Overall, CrackleHacks (theme: Plants).**

**Name:** Bad Seed

**Tagline (15 words):** 457 plants are listed noxious or invasive in California. Online shoppers can still buy some.

---

**Bad Seed is a Chrome extension for anyone buying plants online. It tells you, right on the shop page, if a plant is banned or
on an invasive list in your state. Theme: Plants.**

I'm a high school student and I entered this on my own.

Amy Morey, a research associate at the Minnesota Invasive Terrestrial Plants and Pest Center, wanted to see how easy it is to buy
invasive plants online and have them shipped to Minnesota. About 80% of the invasive plants she and other researchers looked at
could be bought online, including many that are regulated in Minnesota. That 80% is the news story's number, not mine
([CBS Minnesota, Apr 24 2025](https://www.cbsnews.com/minnesota/news/dangers-buying-invasive-plants-online)).

I checked the pages of 6 online plant shops on Dec 20, 2026. **Of the 74 listings that name a regulated plant, 6 didn't rule out a state
where a ban on selling it was already in force** (8.1%, 95% range 3.8 to 16.6%). But 5 of those 6 were sold out that day, so this shows which states the pages leave open,
not what someone could have bought. Then I checked 19 online plant sellers against state lists:
**6 of Minnesota's 62 listed plants, and 3 of California's 175, were for sale with shipping to the state that lists them.**

The 457 in my tagline counts plants on four lists, and being listed doesn't always mean a plant is banned. 268 of them are on a law list,
but the other 189 have no line of their own on one. The 175 is only California's own noxious weed list. The "some" I found for sale are 3
plants on that list (joint-vetch, tree of heaven and Scotch broom), and all 3 were sold as seed.

**It's hard to read a plant's name from a messy shop title.** On 100 real shop titles, the app's paste box got **15 right, 1 wrong and
84 "Can't tell"** (one run; an AI wrote the answer key). So it named a plant on 16% of them and was right on 15% (95% range 9 to 23%). On 100 made-up titles it got **64 right, 14 wrong and 22 "Can't tell"** (95% range for right: 54 to 73%). My shop audit's reader,
a separate program, got 67 right (range 57 to 75%), 15 wrong and 18 "Can't tell" on those, and just looking for the exact name got 12 right (7 to 20%). On 200 more real titles
the paste box got 39 right (20%, range 15 to 26%), but plain Claude got 171 right (86%, range 80 to 90%).

![The Bad Seed card on the made-up demo shop: tree of heaven is "Banned from sale in Pennsylvania", with the state's own words](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/080/2-card-pennsylvania.jpg)

## Try it in 60 seconds
No sign-in anywhere.
1. **Open the demo shop and click "Tree of Heaven 5 Gal."** (https://bad-seed.vercel.app/demo-shop, a made-up shop, not a real
   store). You'll see the Bad Seed card in the bottom right: "On California's noxious weed list", with both California list rows,
   each with its source and the day I read it.
2. **In the card, change "Your state" to Pennsylvania.** The answer changes to "Banned from sale in Pennsylvania" and quotes the
   [state's agriculture department](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists): "cannot be sold, transported, planted, or otherwise propagated in Pennsylvania."
3. **Switch back to California and press "Fix my cart".** You'll see 5 trees USDA lists as native to California ([boxelder](https://plants.usda.gov/plant-profile/ACNE2),
   [Pacific dogwood](https://plants.usda.gov/plant-profile/CONU4), [ponderosa pine](https://plants.usda.gov/plant-profile/PIPO), [quaking aspen](https://plants.usda.gov/plant-profile/POTR5), [western redcedar](https://plants.usda.gov/plant-profile/THPL)) and a note from a USDA Forest Service botanist about the cut
   wood. "Report this listing" opens a draft to California's agriculture office that you send yourself.
4. **Paste a list on the home page** (https://bad-seed.vercel.app): press "Check my own list", paste up to 50 plant names, one per
   line, pick a state, press "Check my plants". Try "Butterfly Bush #2 container", "Tree of Heaven 5 Gal." and "Pacific Ninebark 1 Gal." for Oregon:
   the first two are on Oregon's noxious weed list, the ninebark is on none of my lists.

**The real extension:** download https://bad-seed.vercel.app/bad-seed-extension.zip, unzip it, open `chrome://extensions`, turn on
Developer mode, click "Load unpacked" and pick the folder. On any plant page, click the Bad Seed icon, pick your state and press
"Check this page". If it can read a plant name there, the same card appears on the page.

## Judge's map
The four judging criteria (25% each), as named on the [CrackleHacks page](https://cracklehacks.devpost.com).
| Criterion | Where to see it |
|---|---|
| **Creativity & Innovation** | Try it, steps 1 and 2: the check happens on the shop page itself, and the words change with the kind of list in your state. Video, 0:00 to 0:38. |
| **Technical Implementation** | "How I built it" below: 85 lists in one data model, one verdict function shared by the site and the extension, a shop-audit name reader tested on made-up titles it never saw (67 right, plain matching 12), the app's own reader tested on 100 real shop titles (15 right, 1 wrong, 84 "Can't tell") and on 200 more (39 right, 1 wrong, 160 "Can't tell", but plain Claude got 171 right), more than 1,200 automated tests. [/method](https://bad-seed.vercel.app/method) shows my rules and both readers' scores. Video, 1:15 to 1:32. |
| **Impact & Sustainability** | Fix my cart (native swaps) and Report this listing (Try it, step 3), the 6-shop audit ([/audit](https://bad-seed.vercel.app/audit)), the four-state listing data ([/data](https://bad-seed.vercel.app/data)), and expert advice that changed the app (bottom). Video, 0:39 to 1:07 and 1:33 to 1:50. |
| **Design & Presentation** | One card in plain words, this Try-it list, and [/method](https://bad-seed.vercel.app/method), which explains the words the app uses. The video. |

## Inspiration
**[GAP, VEDHANTH: 1 or 2 sentences, in your own words. Why did you build this? What made you care about it? If this stays empty, delete this line before submitting.]**

**Some shops still offer plants to people in states that ban selling them, and the shop page might not say so.**
Researchers at UMass Amherst looked for 1,285 invasive plants in U.S. sale offers from 2017 to 2019 and found 61% of them on offer
([Beaury, Patrick & Bradley 2021](https://doi.org/10.1002/fee.2392)), at 1,330 nurseries, garden centers and online retailers
([ESA press release](https://esa.org/?p=43430)). This matters because invasive plants don't always stay in the garden. Minnesota's Department of Natural Resources says they can
[reduce native plants and the wildlife that depend on them for food and cover](https://www.dnr.state.mn.us/invasives/terrestrialplants/index.html).
Bad Seed shows the warning before the plant is bought, but I haven't measured whether it changes what people buy.

Every state has its own rules, and the lists are on dozens of different websites, so they're hard to check while you shop. As Michigan
ecologist Jo Latimore told Bridge Magazine, asking people to look up their state's laws before they buy a plant is
"a lot to ask of a consumer" ([Bridge Michigan, 2019](https://www.bridgemi.com/michigan-environment-watch/invasive-plants-choke-michigan-waters-so-why-can-anyone-order-them)).
Good lookups exist: pick a plant in [RISCC's viewer](https://www.riscctools.org/regulatory-visualization/) and it lists the states and Canadian provinces that regulate it, and the [Regulated Plants Database](https://regulatedplants.unu.edu/) covers [13 countries and blocs](https://regulatedplants.unu.edu/method/). But you have to leave the shop page to use them, so I built one that works on the page where you're about to buy. **The answer shows up on the shop page itself, and it changes with your state.** For 13 states so far it also quotes the state's own words about sales. RISCC's viewer is wider than mine because it shows every state at once, and mine only checks one state at a time. It also links [a sheet with the states' wording](https://docs.google.com/spreadsheets/d/1XdmtsDxd4A3fURZixemEsAvCmYQ8_XM9d10WezWCWlg/edit).

## What it does
**Creativity & Innovation:** You open a plant page at an online shop and press "Check this page". Bad Seed reads the plant name on the page,
matches it to one scientific name, and checks your state's lists. Then it tells you what it found in plain words, with the source.
- **The words follow the kind of list.** It says "Banned from sale" only when I have a quoted line that bars or limits sales, from
  the state's rule or an official page about it, and it shows that line (13 states so far). A state noxious weed list that's law gets "On the noxious weed list". A council or
  advisory list gets "On the invasive list (advice, not a law)", or "(a state rule may apply)" where Indiana's page cites one. If it sees that a name fits more than one plant, it says "Can't tell"
  and shows each possibility it finds.
- **The answer depends on your state.** On the demo shop, butterfly bush in California is "On California's
  invasive plant watch list (advice, not a law)", but if you switch to Oregon it's "On Oregon's noxious weed list".
- **Fix my cart.** One click swaps a flagged plant for one USDA lists as native to your state, when I have a swap for it (mostly
  common garden plants so far; most listed plants don't have one yet). If I don't, the paste-a-list page takes the plant out and says so, and the shop card doesn't show the button. It never
  suggests a plant that's on your state's lists. You can copy the new list, but Bad Seed never touches the shop's real cart.
- **Report this listing.** For plants on a law list (except New Jersey's for now), it writes a ready-to-send note to the state agriculture office, with the
  exact list row and the page link. You send it from your own email; the app never sends anything. The office address is filled
  in for California, Oregon and Washington, where I read it on the state's own page.
- **Paste a list.** The web app checks up to 50 plants at once, with the same code.
- **Every flagged answer shows its list, its link and the day I read it**, plus the list's own date when it prints one. 6,317
  list rows from 85 lists: the federal noxious weed list (7 CFR 360.200) and lists for 48 states and Washington, D.C. Arizona and
  Massachusetts get the federal list only, and the app says so, because I couldn't read their current official lists. Lists checked
  Dec 20 to 23, 2026.
- **What it reads.** The extension reads only the page you have open, on your computer. It doesn't open other pages, click, or send
  anything anywhere.

![Fix my cart: five trees USDA lists as native to California, and Dr. Huebner's note about the cut wood](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/080/3-fix-my-cart.jpg)

## How I built it
**Technical Implementation:** The app has to turn a shop title like "Butterfly Bush #2 container" into one plant, and then
say what your state's lists say about it.

Before Dec 20 I planned the app, with Claude's help. That meant reading state rules and 10 shops' terms, choosing the idea, and writing
down where each state's list is, how the app should work and what it should say. On Dec 19 the federal list and 7 states' lists were also
downloaded and searched to write 40 test cases. The code, and the list data the app uses, were made during the event. My first commit was
on Dec 20, 2026 at 11:09 AM PT, which is after the 8:15 AM start.

1. **Lists.** I collected 85 lists from state and federal sources: state noxious weed laws, state invasive-plant councils, and the
   federal noxious weed list. Each row keeps its source link, the date the list prints (if it prints one), the day I read it, and
   what it legally does (sale ban, allowed with rules, on a law list, or advice only). That's 6,317 rows covering 1,390 plants.
2. **Names.** Almost every plant in the app is matched to its [USDA PLANTS database](https://plants.usda.gov) symbol, with synonyms and common
   names. (38 have no USDA page of their own, so I use the list's name.) The name reader strips sizes, pot numbers and prices, handles
   "Barberry, Japanese" style names, and says "Can't tell" when it sees that a name fits more than one plant.
3. **Verdicts.** The same piece of code decides every answer from the plant and the state. The website and the extension run the same code: the
   extension bundles the data at build time, so checks happen on your computer.
4. **Native swaps.** From USDA PLANTS native ranges: 48 states and Washington, D.C., 1,928 plant-and-state swap lists. A swap is
   never on that state's lists. More than half of the swap lists are for a plant that state doesn't flag, and most flagged plants don't have a swap yet.
5. **Shop audit.** A crawler read 15,465 listings at 6 shops on Dec 20, 2026. It obeyed robots.txt, made one request every 2 seconds,
   and never logged in or ordered. 2,181 matched a USDA plant, and 112 of those were on a state's law list. My scripts read those
   product pages and kept a listing only if the page names the same species (74). For the 32 that left a listed state open, Claude
   also read that state's selling rule. The app, the audit page and this write-up name no shop. The
   anonymized counts (`public/data/audit-public.json`) and one row per page (`docs/impact/audit-listings.csv`) are in the repo; the crawler and audit scripts live in my separate data folder.
6. **Tests.** More than 1,200 automated tests (Vitest), including tests for bugs the reviews found.

**No AI runs in the app or the extension.** Code makes every match and every verdict. (The shop audit's name reader has an
optional Claude step; it was off for the 67-vs-12 test below.)

The extension can keep working without a server or a paid AI because it checks plants on your computer. But the lists go out of date, so I
still have to read them again.

**How AI helped me build it.** **[GAP, VEDHANTH: one sentence on what you decided or checked yourself. If this stays empty, delete this line before submitting.]** Claude helped me plan the app and wrote most of the code. When I
say I read or checked a list or a shop page, a script, Claude or OpenAI Codex did most of that reading. OpenAI Codex wrote some data
scripts and tests. It also reviewed my changes, and the part that splits names at commas took 9 rounds.

**Results**

| Test and reader | Right / wrong / can't tell | Named a plant | Right, of all titles | Wrong, of all titles | Right, when it named one |
|---|---|---|---|---|---|
| 100 real shop titles: Paste box | 15 / 1 / 84 | 16% (10 to 24) | 15% (9 to 23) | 1% (0 to 5) | 94% (72 to 99) |
| 100 real shop titles: Extension, title only | 14 / 1 / 85 | 15% (9 to 23) | 14% (9 to 22) | 1% (0 to 5) | 93% (70 to 99) |
| 100 real shop titles: Exact names only | 1 / 0 / 99 | 1% (0 to 5) | 1% (0 to 5) | 0% (0 to 4) | 100% (21 to 100) |
| 100 real shop titles: Paste box, the half picked for a listed plant | 13 / 1 / 36 | 28% (17 to 42) | 26% (16 to 40) | 2% (0 to 10) | 93% (69 to 99) |
| 100 real shop titles: Paste box, the ordinary half | 2 / 0 / 48 | 4% (1 to 13) | 4% (1 to 13) | 0% (0 to 7) | 100% (34 to 100) |
| Set 1, 100 made-up titles: Audit's reader | 67 / 15 / 18 | 82% (73 to 88) | 67% (57 to 75) | 15% (9 to 23) | 82% (72 to 89) |
| Set 1, 100 made-up titles: Paste box, Dec 24 version | 64 / 14 / 22 | 78% (69 to 85) | 64% (54 to 73) | 14% (9 to 22) | 82% (72 to 89) |
| Set 1, 100 made-up titles: Extension, Dec 24 version | 59 / 14 / 27 | 73% (64 to 81) | 59% (49 to 68) | 14% (9 to 22) | 81% (70 to 88) |
| Set 1, 100 made-up titles: Paste box, newer version | 66 / 17 / 17 | 83% (74 to 89) | 66% (56 to 75) | 17% (11 to 26) | 80% (70 to 87) |
| Set 1, 100 made-up titles: Extension, newer version | 61 / 17 / 22 | 78% (69 to 85) | 61% (51 to 70) | 17% (11 to 26) | 78% (68 to 86) |
| Set 1, 100 made-up titles: Paste box, before Dec 23 | 27 / 9 / 64 | 36% (27 to 46) | 27% (19 to 36) | 9% (5 to 16) | 75% (59 to 86) |
| Set 1, 100 made-up titles: Exact names only | 12 / 0 / 88 | 12% (7 to 20) | 12% (7 to 20) | 0% (0 to 4) | 100% (76 to 100) |
| Set 2, 100 sealed made-up titles: Audit's reader | 88 / 0 / 12 | 88% (80 to 93) | 88% (80 to 93) | 0% (0 to 4) | 100% (96 to 100) |

One script, `scripts/score-ranges.mjs`, makes this table and the next two from the saved score files. "Named a plant" is how often the reader gave an answer instead of "Can't tell". The numbers in brackets are 95% ranges (Wilson method). They show how much a score could change just because of which titles I used.
"Right, of all titles" counts every "Can't tell" as not right, even on the few titles that name no single plant. The ranges are
the narrow version, because each made-up set has only 18 plants with 5 titles each (plus 10 titles that name no plant), and one plant's titles
tend to pass or fail together. Counted plant by plant, the 95% range for set 1's 67 is about 49 to 83. On set 2 the reader got 0 wrong
out of 88 answers, and that still allows about 4% wrong, or more. Set 1 is only a clean test for the audit's reader, on its first run with AI off. Sets 1 and 2 are made up, so they aren't a score on real shop pages.
The real titles come from only 8 shops, and one shop's titles are alike, so that range is too narrow as well. If I redraw whole shops
instead of single titles, the paste box's range on the 200 titles below goes from 15 to 26% to 8 to 38%, and the newer version's goes from 28 to 41% to 18 to 55%.

**What I counted at shops**

| What I counted | Count | Percent and 95% range | Could settle |
|---|---|---|---|
| Pages that leave open a state where a sale ban is in force | 6 of 74 | 8.1% (3.8 to 16.6) | 62 of 74 (84%) |
| The same, counting only the pages I could settle | 6 of 62 | 9.7% (4.5 to 19.5) | all |
| Open pages, without the shop with the most pages | 3 of 38 | 7.9% (2.7 to 20.8) | 27 of 38 (71%) |
| Pages where the shop blocks every state that lists the plant | 32 of 74 | 43.2% (32.6 to 54.6) | 64 of 74 (86%) |
| Shops with at least one of those open pages | 3 of 6 | 50.0% (18.8 to 81.2) | 4 of 6 (67%) |
| Shops with an open page, without the shop with the most pages | 2 of 5 | 40.0% (11.8 to 76.9) | 3 of 5 (60%) |
| Open pages where the plant was sold out that day | 5 of 6 | 83.3% (43.6 to 97.0) | all |
| Minnesota's listed plants found for sale with shipping there | 6 of 62 | 9.7% (4.5 to 19.5) | 29 of 54 (54%) |
| California's listed plants found for sale with shipping there | 3 of 175 | 1.7% (0.6 to 4.9) | 8 of 19 (42%) |
| Oregon's listed plants found for sale with shipping there | 1 to 3 of 133 | 0.8% to 2.3% (0.1 to 6.4) | 59 of 87 (68%) |
| Washington's listed plants found for sale with shipping there | 3 to 4 of 132 | 2.3% to 3.0% (0.8 to 7.5) | 63 of 86 (73%) |

"Could settle" is how many pages, shops or listings gave a clear answer. For the states, that's out of the listings that print the exact listed name. A page I couldn't settle counts as "not open" here, so the real count could be higher.
The first seven rows are my 6-shop audit, read Dec 20, 2026. The 6 open pages sell Italian arum, butterfly bush or Scotch broom, and the open states are California, Oregon and Washington.
The two rows "without the shop with the most pages" drop the one shop that had the most listings, and the last four are the state check further down. Those four count every plant on a state's list,
so their ranges are only a rough guide.

**The six shops are not a random sample.** I picked them, so neither 8.1% nor its range is the rate for all online
plant shops. The range only covers the luck of 74 listings. One shop gave 36 of the 74 listings and 3 of the 6 I found, all Scotch broom open to California. Without that shop it's 3 of 38
(7.9%), at 2 of 5 shops. And 5 of the 6 were sold out the day I read them, all but the Italian arum. So the count says which states the
pages leave open, not what a buyer could have ordered that day.

The app's reader is a separate program from the shop audit's. On Dec 23 I taught it to read messier titles, froze it, and ran it once on 100
real titles from 8 shops. The paste box got **15 right, 1 wrong and 84 "Can't tell"**, and the extension got 14, 1 and 85 from the title alone.
"Can't tell" was the right answer for 11 of them. It also said "Can't tell" on 73 titles that do name a plant, which means it still misses most of them. When it did name a
plant, it was right 15 times out of 16. Just looking for the exact name got 1 right on the same 100 titles. AI wrote the answers and no botanist checked them. Half the titles were picked because the shop's text
names a listed plant. It read 13 of those 50, but only 2 of the other 50, which were ordinary listings. The 64 on set 1 isn't a clean score,
because I had already seen the audit reader's mistakes on those titles. Before Dec 23 the paste box got 27 right and 9 wrong on them, so it names many more plants now, and 5 more of its answers are
wrong. All 14 wrong ones are the right plant under an older Latin name (Japanese knotweed, Brazilian peppertree and water hyacinth). My answer key uses the newer name, so I count them as wrong. After the test on real titles I added missing plants and names to the app and made small fixes to the reader, and I haven't run that test again. I used a third set of made-up titles to improve the reader, so I don't count that score.

**200 more real titles, where plain Claude did much better** (Dec 25, 2026)

I tested the app's reader, the version that was on the site that day, on 200 more real plant titles it hadn't been scored on. I gave the
same titles to plain Claude (Claude Opus 5.6) with one simple question. Each one got a single run. "Variety" means the right plant but the wrong variety.
I don't count it as right.

| Reader | Right / wrong / can't tell | Named a plant | Right, of all titles | Wrong, of all titles | Right, when it named one |
|---|---|---|---|---|---|
| Plain Claude | 171 / 5 variety / 12 / 12 | 94% (90 to 97) | 86% (80 to 90) | 6% (3 to 10) | 91% (86 to 94) |
| Paste box, live on Dec 25 | 39 / 1 / 160 | 20% (15 to 26) | 20% (15 to 26) | 1% (0 to 3) | 98% (87 to 100) |
| Extension, title only, live on Dec 25 | 29 / 1 / 170 | 15% (11 to 21) | 15% (10 to 20) | 1% (0 to 3) | 97% (83 to 99) |
| Paste box, newer version | 68 / 1 variety / 0 / 131 | 35% (28 to 41) | 34% (28 to 41) | 0% (0 to 2) | 99% (92 to 100) |
| Extension, title only, newer version | 51 / 1 variety / 0 / 148 | 26% (20 to 32) | 26% (20 to 32) | 0% (0 to 2) | 98% (90 to 100) |
| Exact names only | 0 / 0 / 200 | 0% (0 to 2) | 0% (0 to 2) | 0% (0 to 2) | no answers |
| Paste box, newer version, only the 81 titles I hadn't run while building it | 26 / 1 variety / 0 / 54 | 33% (24 to 44) | 32% (23 to 43) | 0% (0 to 5) | 96% (82 to 99) |

So the app still misses most real titles, and Claude is much better at reading them. The app's paste box only gave 1 wrong answer and Claude gave
12, but that's partly because the paste box answered just 40 of the 200. I also tried 30 things that aren't plants. The app said "Can't
tell" on all 30 (95% range 89 to 100%), and Claude did on 28 (79 to 98%). It named a plant for the other 2.

The newer rows are a version I finished the same day and ran once on the same titles. It isn't on the site yet. It gets more right, but it still says "Can't
tell" on most of them. An earlier version of it had already run on 119 of the 200 while I was building it. On the other 81, the newer
paste box got 26 right, 1 wrong variety, 0 wrong and 54 "Can't tell". It isn't better at everything: on the 100 made-up titles from set 1
it got 17 wrong, and the app's paste box got 14.

The app doesn't use Claude. It reads names with plain code, so there's no AI cost for a check. The extension does that on your own
computer and doesn't send the title anywhere. The website's paste box sends your list to my site's server to check it, but not to an AI.
In this test Claude took about 1 second (the middle of 230 titles) and about a quarter of a cent per title.

Half of the 200 were picked because the plant is on a list, and they all come from 8 shops. Code made the answer key from the scientific
name each shop prints, and no botanist checked it, so some answers in the key can be wrong. Only titles from pages that
print a scientific name could be picked, so this isn't every title a shopper would see.

For the 6-shop audit, Claude read the selling rule of each state a listing left open, from official pages. California's is
[3 CCR 3060.3](https://www.law.cornell.edu/regulations/california/3-CCR-3060.3): a plant on its noxious weed list "may not be
produced, held or offered for sale as nursery stock" (the state's own summary [says the same in other words](https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm)). The app has no quoted line for California, Oregon or Washington yet, so there it says "On the noxious weed list", not "Banned from sale".

**Listed plants I found for sale in four states** (read Dec 23, 2026; separate from the 6-shop audit above)

I also checked 19 online plant sellers against four states' own official lists. A plant counts only if the page prints its listed
scientific name (or a listed synonym), shows shipping to that state, and let me order it that day.

| State | Listed plants found for sale, shipping to that state | What that state's list does |
|---|---|---|
| **Minnesota** | **6 of 62**, from 4 sellers | [State list](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf). 4 are prohibited or restricted. The other 2 are "specially regulated": they can still be sold, with extra rules. |
| **California** | **3 of 175**, from 2 sellers | A [noxious weed list](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf). A separate state rule, 3 CCR 3060.3, bars selling plants on it as nursery stock. All 3 I found were sold as seed, and I couldn't settle whether that rule covers seed. |
| Oregon | 1 to 3 of 133, from 1 to 2 sellers | [The quarantine rule](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876) ([copy at Cornell](https://www.law.cornell.edu/regulations/oregon/Or-Admin-Code-SS-603-052-1200)) bars sales. 2 of the 3 are sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in [ORS 633.511](https://www.oregonlegislature.gov/bills_laws/ors/ors633.html)). If the state reads that to cover them, the count is 1. |
| Washington | 3 to 4 of 132, from 3 to 4 sellers | [The quarantine rule](https://app.leg.wa.gov/wac/default.aspx?cite=16-752-620) bars sales of [the plants it lists](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm). 1 of the 4 is common fennel, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 3. |

The states can't be added together because it's the same 19 sellers, and one listing can count in more than one state. The counts are
small and depend on how strictly I read shipping. Minnesota's 6 would be 2 if I dropped pages that only name the states they don't
ship to, and 14 if I counted every shop that just says it ships in the U.S. Claude, an AI assistant, read the pages by written
rules, and no botanist has checked them. I bought nothing. I skipped 87 other sites, mostly because their rules don't allow this
kind of reading, or because I couldn't find or read those rules. This doesn't mean any seller broke a law. The data, the method and
the limits are at [/data](https://bad-seed.vercel.app/data).

**More about the 457 plants in my tagline.** The 268 are on California's own law list or the federal one. The other 189 have no line of
their own on a law list. For 4 of the 189, a law list has a line for their species or whole genus, so the app shows that law list. 35 of
the 189 are there only because of the state agriculture department's own weed ratings. It calls those policy guidelines, not laws, but it
also says A-rated pests can't enter the state. I left out 76 plants that are only on a watch list, which means they're at high risk
of becoming invasive, but aren't invasive in California now.

## Challenges I ran into
- **Being on a list isn't the same as being banned.** Many list entries are advice, not law, and even a noxious weed list doesn't always stop sales. So
  "Banned from sale" appears for only 13 states, each with a quoted line from the state's rule or an official page about it.
- **Comma names.** "Barberry, Japanese" is one plant; "Burning bush, Scotch broom" is two. Codex kept finding new edge cases for 9
  review rounds. When a line could go either way, the paste box now asks instead of guessing.
- **Shop rules.** I checked the Terms of 10 shops: 4 forbid bots, and 2 wouldn't load. So the extension only reads the
  one page you opened, the demo uses a made-up shop, and the audit names no shop.
- **Report addresses.** I only fill in an office email when I read it on the state's own page. That's 3 states so far
  (California, Oregon, Washington). For the rest, the draft links the list's source and you add the address.

## Accomplishments that I'm proud of
**Impact & Sustainability:** A buyer can report a listing, or swap the plant if I have a native swap for it. I also checked 6 shops
for listings that leave open a state where selling that plant is banned.
- On real shop pages, **6 of 74** listings that name a regulated plant leave open a state where its sale ban was in force on Dec 20, 2026 (3 of 38 without the shop that had the most matches; 5 of the 6 were sold out that day). But **32 of 74** are blocked by the seller in every state where the plant is on a law list.
- **6 of 62** Minnesota-listed plants and **3 of 175** California-listed plants found for sale with shipping to that state, as data
  other people can download and recount.
- My shop audit's name reader: **67 right vs 12** for plain name matching, on titles it never saw, and **88 right, 0 wrong** on a
  sealed set. The app's own reader is usually right when it names a plant, but it misses most of them, so that's what
  I want to improve.
  On 100 real titles it got 15 right and 1 wrong, and on 200 more it got 39 right and 1 wrong. The ranges for all of these are in the Results tables.
- Advice from five experts is below; three of them changed the app within days.

## What I learned
**Design & Presentation:** Finding plain words was the hardest part. A test script also taps through the main steps at six screen widths, from a
small phone (320 px) to a tablet (820 px). But that runs in a test browser, not on real phones.
- A plant can be on a list and still be legal to sell, so I had to be careful with the words.
- If the app says a plant is fine and it isn't, that's worse than saying nothing. So it says "Can't tell" when it can't match a name to one plant, but it still gets some wrong.
- I have to test on names I didn't use to improve the reader, because otherwise the score looks better than it is.

## What's next
- Read the report office for more states (right now 3 have an email filled in).
- Add Minnesota's separate list of prohibited water plants (its noxious weed list is already in), and Arizona's and Massachusetts's own lists (today they get the federal list only).
- Add the 41 plants that join Wisconsin's list on January 1, 2027. A Dec 23 check also found at least 135 list entries my first import had left out. Those are in now, but I still have to check the lists for plants my first read never saw.
- Publish the extension on the Chrome Web Store so people don't need Developer mode.
- Re-read the lists on a schedule; every flagged answer already shows the day I read its list.
- Write up the shop audit and send it, with the anonymized data, to the scientists who gave me advice.

## What experts told me, and what I changed
**Dr. Cynthia Huebner, Research Botanist, USDA Forest Service (Northern Research Station).** I asked: after cutting down a tree of
heaven, where and when should a gardener plant the native swap? She told me that once the tree is removed, "its impact (from any
decomposing wood) will decrease," and that how fast "will depend on the amount of rain, soil type, and microbes present in the
soil at the site." She suggested: "The wood from the tree(s) could be mulched and moved to a spot where the compounds can be allowed to leach
out and then used as mulch for the planting area." Her study: [Huebner 2025, Invasive Plant Science and Management](https://doi.org/10.1017/inp.2025.10034).
**What I changed:** the tree-of-heaven swap note now says to take the dead wood off the spot, mulch it and let it leach somewhere
else before using it, that the effect fades once the tree is gone, and that how fast depends on rain, soil and soil microbes,
which is still being studied.

**A plant-invasion researcher at the University of Florida's UF/IFAS Assessment** told me UF wants a cultivar to spread less
than its parent plant and to be easy to tell apart from it. **What I changed:** a cultivar name I know, or one the listing puts in quotes, now gets its parent plant's verdict, unless an official
assessment list (like UF/IFAS's) documents that cultivar as sterile and easy to tell apart, or the state's list leaves it out. For a trade name I don't know, the app says
"Depends on the variety" when a law list names the plant.

**An invasive species specialist at a university Sea Grant program** told me a list only fully works as one part of a bigger defense. **What I changed:** every clean result now says a list check is not a guarantee, because a
list can't catch bugs, snails or weed seeds riding along in the pot. `/method` links the U.S. Fish and Wildlife Service's
hitchhiker planning (HACCP).

**Not in the app yet.** A university professor told me knotweeds and their hybrids are hard to tell apart without DNA,
and liked the idea of treating them all as one group. An invasion ecologist told me to also check the states next door. `/method` says plainly that neither is built yet.

## Built with
TypeScript · Next.js 16 · React 19 · Zod · GSAP · Lenis · three.js · Chrome Extension (Manifest V3) · esbuild · Vitest · Python (data and audit scripts) · Vercel · fonts Anton, Bricolage Grotesque and Hanken Grotesk (SIL Open Font License) · old plant drawings (public domain) · USDA PLANTS Database · 7 CFR 360.200 federal noxious weed list · state noxious
weed laws and state invasive-plant council lists for 48 states and Washington, D.C. (each one linked in the README) · Claude Code (helped plan the app and wrote most of the code) · OpenAI Codex (code reviews, some data scripts and tests)

## Links
- Demo video (2:19): **[GAP: VIDEO LINK, once it is uploaded]**
- Site: https://bad-seed.vercel.app
- Demo shop (made up, not a real store): https://bad-seed.vercel.app/demo-shop
- Extension zip: https://bad-seed.vercel.app/bad-seed-extension.zip
- How it decides: https://bad-seed.vercel.app/method
- Shop audit: https://bad-seed.vercel.app/audit
- Listing data for four states: https://bad-seed.vercel.app/data
- Code: https://github.com/Vedu-2011/bad-seed

Not legal advice. Check with your state agriculture office before you buy or sell.
