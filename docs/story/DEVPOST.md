**Entered for: 1st Place Overall, CrackleHacks (theme: Plants).**

**Name:** Bad Seed

**Tagline (15 words):** 457 plants are listed noxious or invasive in California. Online shoppers can still buy some.

---

**Bad Seed is a Chrome extension for anyone buying plants online. It tells you, right on the shop page, if a plant is banned or
on an invasive list in your state. Theme: Plants.**

Amy Morey, a research associate at the Minnesota Invasive Terrestrial Plants and Pest Center, wanted to see how easy it is to buy
invasive plants online and have them shipped to Minnesota. About 80% of the invasive plants she and other researchers looked at
could be bought online, including many that are regulated in Minnesota
([CBS Minnesota, Apr 24 2025](https://www.cbsnews.com/minnesota/news/dangers-buying-invasive-plants-online)).

My main result comes from real shop pages. I checked 6 online plant shops: **6 of 74 listings whose pages
name a regulated plant leave open a state where that state's sale ban is in force today.** (5 of the 6 were sold out the day I read
them. I counted which states a page leaves open, not what was in stock.) Then I checked 19 online plant sellers against state lists:
**6 of Minnesota's 62 listed plants, and 3 of California's 175, were for sale with shipping to the state that lists them.**

(175 is California's noxious weed list only. The 457 in my tagline counts plants on four lists: 268 are on a law list,
California's own or the federal one, and the other 189 have no line of their own on a law list. For 4 of the 189, a law list has a line for their species or whole genus, so the app shows that law list. 35 of the 189 are there only because of the state agriculture department's own weed ratings. It calls those policy guidelines, not laws, but it also says A-rated pests can't enter the state. I left out 76 plants that are only named on a watch list: at high risk of becoming invasive, but not invasive in California now. The "some" in my tagline is those 3 plants: joint-vetch,
tree of heaven and Scotch broom. All 3 are on California's noxious weed list, and all 3 were sold as seed.)

**Reading a plant's name off a messy shop title is the hard part.** On 100 real shop titles, the app's paste box got **15 right, 1 wrong and
84 "Can't tell"** (one run; an AI wrote the answer key). On 100 made-up titles it got **64 right, 14 wrong and 22 "Can't tell"**. My shop audit's reader,
a separate program, got 67 right, 15 wrong and 18 "Can't tell" on those, and plain exact-name matching got 12 right. (More under Results.)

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
| **Creativity & Innovation** | Try it, steps 1–2: the check happens on the shop page itself, and the words change with the kind of list in your state. Video, about 0:00–0:43. |
| **Technical Implementation** | "How I built it" below: 85 lists in one data model, one verdict function shared by the site and the extension, a shop-audit name reader tested on made-up titles it never saw (67 right, plain matching 12), the app's own reader tested on 100 real shop titles (15 right, 1 wrong, 84 "Can't tell"), more than 550 automated tests. [/method](https://bad-seed.vercel.app/method) shows my rules and both readers' scores. Video, about 1:23. |
| **Impact & Sustainability** | Fix my cart (native swaps) and Report this listing (Try it, step 3), the 6-shop audit ([/audit](https://bad-seed.vercel.app/audit)), the four-state listing data ([/data](https://bad-seed.vercel.app/data)), and expert advice that changed the app (bottom). Video, about 0:43–2:00. |
| **Design & Presentation** | One card in plain words, this Try-it list, and [/method](https://bad-seed.vercel.app/method), which explains the words the app uses. The video. |

## Inspiration
**Some shops still offer plants to buyers in states that ban their sale, and the shop page may not tell you.**
Researchers at UMass Amherst looked for 1,285 invasive plants in U.S. sale offers from 2017 to 2019 and found 61% of them on offer
([Beaury, Patrick & Bradley 2021](https://doi.org/10.1002/fee.2392)), at 1,330 nurseries, garden centers and online retailers
([ESA press release](https://esa.org/?p=43430)). Online, a plant can be offered to buyers in a state that bans its sale.
The rules differ from state to state, and the lists are spread over dozens of state websites, PDFs and laws. As Michigan
ecologist Jo Latimore told Bridge Magazine, asking people to look up their state's laws before they buy a plant is
"a lot to ask of a consumer" ([Bridge Michigan, 2019](https://www.bridgemi.com/michigan-environment-watch/invasive-plants-choke-michigan-waters-so-why-can-anyone-order-them)).
Good lookups exist: pick a plant in [RISCC's viewer](https://www.riscctools.org/regulatory-visualization/) and it lists the states and Canadian provinces that regulate it, and the [Regulated Plants Database](https://regulatedplants.unu.edu/) covers [13 countries and blocs](https://regulatedplants.unu.edu/method/). But you have to leave the shop page and look it up there. So I built one that works on the page where you're about to buy. For 13 states so far, the card shows the state's own words about sales right there. And it helps you fix your cart with native plants, when I have a swap. RISCC links [a sheet with the states' wording](https://docs.google.com/spreadsheets/d/1XdmtsDxd4A3fURZixemEsAvCmYQ8_XM9d10WezWCWlg/edit) too, and its view is wider: it shows all the states at once, and mine checks one state at a time.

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
**Technical Implementation:** The hard part is turning a messy shop title like "Butterfly Bush #2 container" into one plant, then
saying exactly what one state's lists say about it.

Research and planning (reading state rules, choosing the idea, writing test cases and the list index) happened before Dec 20.
All code and all data processing were built during the event. First commit: Dec 20, 2026, 11:09 AM PT.

1. **Lists.** I collected 85 lists from state and federal sources: state noxious weed laws, state invasive-plant councils, and the
   federal noxious weed list. Each row keeps its source link, the date the list prints (if it prints one), the day I read it, and
   what it legally does (sale ban, allowed with rules, on a law list, or advice only). That's 6,317 rows covering 1,390 plants.
2. **Names.** Almost every plant in the app is matched to its [USDA PLANTS database](https://plants.usda.gov) symbol, with synonyms and common
   names. (38 have no USDA page of their own, so I use the list's name.) The name reader strips sizes, pot numbers and prices, handles
   "Barberry, Japanese" style names, and says "Can't tell" when it sees that a name fits more than one plant.
3. **Verdicts.** One pure function decides the verdict for (plant, state). The website and the extension run the same code: the
   extension bundles the data at build time, so checks happen on your computer.
4. **Native swaps.** From USDA PLANTS native ranges: 48 states and Washington, D.C., 1,928 plant-and-state swap lists. A swap is
   never on that state's lists. More than half of the swap lists are for a plant that state doesn't flag, and most flagged plants don't have a swap yet.
5. **Shop audit.** A crawler read 15,465 listings at 6 shops on Dec 20, 2026. It obeyed robots.txt, made one request every 2 seconds,
   and never logged in or ordered. 2,181 matched a USDA plant, and 112 of those were on a state's law list. My scripts read those
   product pages and kept a listing only if the page names the same species (74). For the 32 that left a listed state open, Claude
   also read that state's selling rule. The app, the audit page and this write-up name no shop. The
   anonymized counts (`public/data/audit-public.json`) and one row per page (`docs/impact/audit-listings.csv`) are in the repo; the crawler and audit scripts live in my separate data folder.
6. **Tests.** More than 550 automated tests (Vitest), including tests for bugs the reviews found.

**No AI runs in the app or the extension.** Code makes every match and every verdict. (The shop audit's name reader has an
optional Claude step; it was off for the 67-vs-12 test below.)

**How AI helped me build it.** I designed the app, chose the rules (like "only say banned when I can quote the line") and checked the
results. Claude Code wrote most of the code from my plans, in several parallel lanes. OpenAI Codex wrote some data scripts and
tests and reviewed my changes; its review of the comma parser alone ran 9 rounds.

**Results**
| Test | Right | Wrong | Can't tell |
|---|---|---|---|
| The app's paste box, 100 real shop titles (sealed until one run, AI-written answers) | **15** (9 to 23) | 1 (0 to 5) | 84 |
| Shop audit's name reader, set 1: 100 made-up shop titles it never saw (first run, AI off) | **67** (57 to 75) | 15 (9 to 23) | 18 |
| The app's paste box, same 100 made-up titles (not a clean test, see below) | **64** (54 to 73) | 14 (9 to 22) | 22 |
| The app's extension, same 100 made-up titles (not a clean test either) | 59 (49 to 68) | 14 (9 to 22) | 27 |
| Plain exact-name matching, same 100 titles | 12 (7 to 20) | 0 (0 to 4) | 88 |
| Shop audit's name reader, set 2: 100 sealed titles nobody looked at while I built it (rules only) | **88** (80 to 93) | 0 (0 to 4) | 12 |
| Shop audit (6 shops, read Dec 20 2026) | 6 of 74 listings (8.1%, range 3.8% to 16.6%) that name a regulated plant leave open a state where its sale ban is in force today (Italian arum, butterfly bush, Scotch broom; CA, OR, WA), at 3 of 6 shops | | |

The numbers in brackets are 95% ranges (Wilson method): how far a score could move just from which titles I happened to use. They're
the narrow version, because each made-up set has only 18 plants with 5 titles each (plus 10 titles that name no plant), and one plant's titles
tend to pass or fail together. Counted plant by plant, the 95% range for set 1's 67 is about 49 to 83. On set 2 the reader got 0 wrong
out of 88 answers, and that still allows about 4% wrong, or more. Sets 1 and 2 are made up, so they aren't a score on real shop pages.
The real titles come from only 8 shops, and one shop's titles are alike, so that range is too narrow as well.

**The six shops are not a random sample.** Their range only covers the luck of 74 listings, so 8.1% isn't the rate for all online plant
shops. One shop gave 36 of the 74 listings and 3 of the 6 I found, all Scotch broom open to California. Without that shop it's 3 of 38
(7.9%), at 2 of 5 shops. And 5 of the 6 were sold out the day I read them, all but the Italian arum. So the count says which states the
pages leave open, not what a buyer could have ordered that day.

The app's reader is a separate program from the shop audit's. On Dec 23 I taught it to read messier titles, froze it, and ran it once on 100
real titles from 8 shops. The paste box got **15 right, 1 wrong and 84 "Can't tell"**, and the extension got 14, 1 and 85 from the title alone.
"Can't tell" was the right answer for 11 of them. The paste box gave up on the other 73, and that's its biggest weakness. When it did name a
plant, it was right 15 times out of 16. AI wrote the answers and no botanist checked them. Half the titles were picked because the shop's text
names a listed plant. It read 13 of those 50, but only 2 of the other 50, which were ordinary listings. The 64 on set 1 isn't a clean score,
because I had already seen the audit reader's mistakes on those titles. Before Dec 23 the paste box got 27 right and 9 wrong on them, so it names many more plants now, and 5 more of its answers are
wrong. All 14 wrong ones are the right plant under an older Latin name (Japanese knotweed, Brazilian peppertree and water hyacinth). My answer key uses the newer name, so I count them as wrong. After the test on real titles I added missing plants and names to the app and made small fixes to the reader, and I haven't run that test again. I tuned on a third set of made-up titles, so I don't count that score.

For the audit, Claude read the selling rule of each state a listing left open, from official pages. California's is
[3 CCR 3060.3](https://www.law.cornell.edu/regulations/california/3-CCR-3060.3): a plant on its noxious weed list "may not be
produced, held or offered for sale as nursery stock" (the state's own summary [says the same in other words](https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm)). The app has no quoted line for California, Oregon or Washington yet, so there it says "On the noxious weed list", not "Banned from sale".

![The shop audit reader's two test sets, as /method showed them before Dec 23](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/080/4-accuracy-test.jpg)

**Listed plants I found for sale in four states** (read Dec 23, 2026; separate from the 6-shop audit above)

I also checked 19 online plant sellers against four states' own official lists. A plant counts only if the page prints its listed
scientific name (or a listed synonym), shows shipping to that state, and let me order it that day.

| State | Listed plants found for sale, shipping to that state | What that state's list does |
|---|---|---|
| **Minnesota** | **6 of 62**, from 4 sellers | [State list](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf). 4 are prohibited or restricted. The other 2 are "specially regulated": they can still be sold, with extra rules. |
| **California** | **3 of 175**, from 2 sellers | A [noxious weed list](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf). A separate state rule, 3 CCR 3060.3, bars selling plants on it as nursery stock. All 3 I found were sold as seed, and I couldn't settle whether that rule covers seed. |
| Oregon | 1 to 3 of 133, from 1 to 2 sellers | [The quarantine rule](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876) ([copy at Cornell](https://www.law.cornell.edu/regulations/oregon/Or-Admin-Code-SS-603-052-1200)) bars sales. 2 of the 3 are sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in [ORS 633.511](https://www.oregonlegislature.gov/bills_laws/ors/ors633.html)). If the state reads that to cover them, the count is 1. |
| Washington | 3 to 4 of 132, from 3 to 4 sellers | [The quarantine rule](https://app.leg.wa.gov/wac/default.aspx?cite=16-752-620) bars sales of [the plants it lists](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm). 1 of the 4 is common fennel, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 3. |

Please don't add the states together: it's the same 19 sellers, and one listing can count in more than one state. The counts are
small and depend on how strictly I read shipping. Minnesota's 6 would be 2 if I dropped pages that only name the states they don't
ship to, and 14 if I counted every shop that just says it ships in the U.S. Claude, an AI assistant, read the pages by written
rules, and no botanist has checked them. I bought nothing. I skipped 87 other sites, mostly because their rules don't allow this
kind of reading, or because I couldn't find or read those rules. This doesn't say any seller broke a law. The data, the method and
the limits are at [/data](https://bad-seed.vercel.app/data).

## Challenges I ran into
- **"Banned" is a legal word.** Many list entries are advice, not law, and even a noxious weed list doesn't always stop sales. So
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
- On real shop pages, **6 of 74** listings that name a regulated plant leave open a state where its sale ban is in
  force today (3 of 38 without the shop that had the most matches; 5 of the 6 were sold out that day). But **32 of 74** are blocked by the seller in every state where the plant is on a law list.
- **6 of 62** Minnesota-listed plants and **3 of 175** California-listed plants found for sale with shipping to that state, as data
  other people can download and recount.
- My shop audit's name reader: **67 right vs 12** for plain name matching, on titles it never saw, and **88 right, 0 wrong** on a
  sealed set. The app's own reader is careful but misses most plants, so that's the part to improve.
  On 100 real titles it got 15 right and 1 wrong.
- Advice from five experts is below; three of them changed the app within days.

## What I learned
**Design & Presentation:** Finding plain words was the hardest part.
- Being on a list doesn't always mean a plant is banned, so getting the words right mattered more than any feature.
- A wrong "safe" answer is worse than "I don't know", so I made the app say "Can't tell" when it can't match a name to one plant. It still gets some wrong.
- I have to test on names I never tuned on, because otherwise the score looks better than it is.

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

**A plant-invasion researcher at the University of Florida's UF/IFAS Assessment** told me UF wants a cultivar to be less likely
to spread than its parent plant, and to be easy to tell apart from it; a cultivar that looks almost the same as its parent is a red
flag. **What I changed:** a cultivar name I know, or one the listing puts in quotes, now gets its parent plant's verdict, unless an official
assessment list (like UF/IFAS's) documents that cultivar as sterile and easy to tell apart, or the state's list leaves it out. For a trade name I don't know, the app says
"Depends on the variety" when a law list names the plant.

**Dr. Samuel Chan, invasive species specialist, Oregon State University Sea Grant,** told me lists "are only fully effective as
part of a layered biosecurity defense." **What I changed:** every clean result now says a list check is not a guarantee, because a
list can't catch bugs, snails or weed seeds riding along in the pot. `/method` links the U.S. Fish and Wildlife Service's
hitchhiker planning (HACCP).

**Not in the app yet.** Prof. Nicholas Tippery (University of Wisconsin–Whitewater) told me knotweeds and their hybrids are hard to
tell apart without DNA, and that lumping all three together "would be a good solution." Dr. Bethany Bradley (University of
Massachusetts Amherst) told me to also check the states next door. `/method` says plainly that neither is built yet.

## Built with
TypeScript · Next.js 16 · React 19 · Zod · Chrome Extension (Manifest V3) · esbuild · Vitest · Python (data and audit scripts) · Vercel · USDA PLANTS Database · 7 CFR 360.200 federal noxious weed list · state noxious
weed laws and state invasive-plant council lists for 48 states and Washington, D.C. (each one linked in the README) · Claude Code
(built most of the code from my plans) · OpenAI Codex (code reviews, some data scripts and tests)

## Links
- Site: https://bad-seed.vercel.app
- Demo shop (made up, not a real store): https://bad-seed.vercel.app/demo-shop
- Extension zip: https://bad-seed.vercel.app/bad-seed-extension.zip
- How it decides: https://bad-seed.vercel.app/method
- Shop audit: https://bad-seed.vercel.app/audit
- Listing data for four states: https://bad-seed.vercel.app/data
- Code: https://github.com/Vedu-2011/bad-seed

Not legal advice. Check with your state agriculture office before you buy or sell.
