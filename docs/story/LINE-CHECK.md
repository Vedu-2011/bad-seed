# Line check: every sentence in the write-up, the README and /method

Job ck8 020, Dec 23 2026, branch `story-line-check`. I went through each sentence and wrote down what proves it. If I had no proof, I
softened the sentence to what I can prove. No sentence was dropped whole; claims inside sentences were cut, and they're listed below. Later edits are in the last section.

- **Write-up** (`docs/story/DEVPOST.md`): 242 lines or sentences, 30 changed.
- **README** (`README.md`): 142, 4 changed. The 85 list lines share one row, because a test checks them.
- **/method** (`app/method/page.tsx`): 197. The text is the page as it renders, with the numbers filled in from the data files.

How to read it: **kept** = the source backs the words as they are. **changed** = reworded in this job. **new** = added in this job.
"Outside this repo" means the proof is in my own notes or the audit folder, so a reader can't open it from here. Four things rest on
that: the Terms of the 10 shops (they name shops), the audit reader's code, the selling rules Claude read for the audit, and the
Codex review count. "Opinion", "Plan" and "My own account" mean there is nothing to look up.

## What changed in the write-up

- Line 17 (row 11)
  - Before: I checked 6 online plant shops myself: **6 of 74 listings whose pages name a regulated plant leave open a state where that state's sale ban is in force today.**
  - Now: I checked 6 online plant shops: **6 of 74 listings whose pages name a regulated plant leave open a state where that state's sale ban is in force today.**
- Line 22 (row 16)
  - Before: The 517 in my tagline counts every plant on four lists: 265 are on a law list, California's own or the federal one, and the other 252 are only on advice lists.
  - Now: The 517 in my tagline counts the plants on four lists that I could match to a USDA name: 265 are on a law list, California's own or the federal one, and the other 252 are only on advice lists.
- Line 48 (row 38)
  - Before: The same card appears on the page.
  - Now: If it can read a plant name there, the same card appears on the page.
- Line 55 (row 43)
  - Before: | **Technical Implementation** | "How I built it" below: 85 lists in one data model, one verdict function shared by the site and the extension, a shop-audit name reader tested on made-up titles it never saw (67 right, plain matching 12), the app's own reader tested on 100 real shop titles (15 right, 1 wrong, 84 "Can't tell"), more than 550 automated tests. [/method](https://bad-seed.vercel.app/method) shows my rules and both readers' scores on the made-up titles. Video, about 1:23. |
  - Now: | **Technical Implementation** | "How I built it" below: 85 lists in one data model, one verdict function shared by the site and the extension, a shop-audit name reader tested on made-up titles it never saw (67 right, plain matching 12), the app's own reader tested on 100 real shop titles (15 right, 1 wrong, 84 "Can't tell"), more than 550 automated tests. [/method](https://bad-seed.vercel.app/method) shows my rules and both readers' scores. Video, about 1:23. |
- Line 57 (row 45)
  - Before: | **Design & Presentation** | One calm card with plain words, this Try-it list, and [/method](https://bad-seed.vercel.app/method), which explains every word the app uses. The video. |
  - Now: | **Design & Presentation** | One calm card with plain words, this Try-it list, and [/method](https://bad-seed.vercel.app/method), which explains the words the app uses. The video. |
- Line 60 (row 47)
  - Before: **Shops still sell plants that the buyer's own state bans, and the shop page may not tell you.**
  - Now: **Some shops still offer plants to buyers in states that ban their sale, and the shop page may not tell you.**
- Line 64 (row 50)
  - Before: The rule is different in every state, and the lists are spread over dozens of state websites, PDFs and laws.
  - Now: The rules differ from state to state, and the lists are spread over dozens of state websites, PDFs and laws.
- Line 67 (rows 52 to 54)
  - Before: So I built the thing that looks it up for you, on the page where you're about to buy.
  - Now: Good lookups exist: [RISCC's viewer](https://www.riscctools.org/regulatory-visualization/) shows which states regulate a plant, and the [Regulated Plants Database](https://regulatedplants.unu.edu/) covers 13 countries and blocs. But you have to leave the shop page and look it up there. So I built one that works on the page where you're about to buy.
- Line 70 (row 56)
  - Before: **Creativity & Innovation: you open a plant at any online shop.
  - Now: **Creativity & Innovation: you open a plant page at an online shop.
- Line 74 (row 63)
  - Before: If a name could be more than one plant, it says "Can't tell" and shows each possibility it finds.
  - Now: If it sees that a name fits more than one plant, it says "Can't tell" and shows each possibility it finds.
- Line 102 (row 94)
  - Before: Each row keeps its source link, the date the list prints (if it prints one), the day I read it, and what it legally does (sale ban, on a law list, advice only, seed law).
  - Now: Each row keeps its source link, the date the list prints (if it prints one), the day I read it, and what it legally does (sale ban, allowed with rules, on a law list, or advice only).
- Line 103 (row 95)
  - Before: That's 6,150 rows tied to 1,744 USDA plants.
  - Now: That's 6,150 rows covering 1,345 plants, each matched to a USDA symbol.
- Line 104 (row 97)
  - Before: Every plant is matched to the [USDA PLANTS database](https://plants.usda.gov) symbol, with its synonyms and common names.
  - Now: Every plant in the app is matched to the [USDA PLANTS database](https://plants.usda.gov) symbol, with its synonyms and common names.
- Line 105 (row 98)
  - Before: The name reader strips sizes, pot numbers and prices, handles "Barberry, Japanese" style names, and says "Can't tell" when a name fits more than one plant.
  - Now: The name reader strips sizes, pot numbers and prices, handles "Barberry, Japanese" style names, and says "Can't tell" when it sees that a name fits more than one plant.
- Line 112 (row 109)
  - Before: I opened those product pages and kept a listing only if the page names the same species (74).
  - Now: My scripts read those product pages and kept a listing only if the page names the same species (74).
- Line 155 (row 156)
  - Before: California's is [3 CCR 3060.3](https://www.law.cornell.edu/regulations/california/3-CCR-3060.3): a plant on its noxious weed list "may not be produced, held or offered for sale as nursery stock" ([the state's own summary](https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm)).
  - Now: California's is [3 CCR 3060.3](https://www.law.cornell.edu/regulations/california/3-CCR-3060.3): a plant on its noxious weed list "may not be produced, held or offered for sale as nursery stock" (the state's own summary [says the same in other words](https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm)).
- Line 168 (row 163)
  - Before: | **Minnesota** | **6 of 62**, from 4 sellers | 4 are prohibited or restricted. The other 2 are "specially regulated": they can still be sold, with extra rules. |
  - Now: | **Minnesota** | **6 of 62**, from 4 sellers | [State list](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf). 4 are prohibited or restricted. The other 2 are "specially regulated": they can still be sold, with extra rules. |
- Line 169 (row 164)
  - Before: | **California** | **3 of 175**, from 2 sellers | A noxious weed list. A separate state rule, 3 CCR 3060.3, bars selling plants on it as nursery stock. All 3 I found were sold as seed, and I couldn't settle whether that rule covers seed. |
  - Now: | **California** | **3 of 175**, from 2 sellers | A [noxious weed list](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf). A separate state rule, 3 CCR 3060.3, bars selling plants on it as nursery stock. All 3 I found were sold as seed, and I couldn't settle whether that rule covers seed. |
- Line 170 (row 165)
  - Before: | Oregon | 1 to 3 of 133, from 1 to 2 sellers | The quarantine rule bars sales. 2 of the 3 are sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in ORS 633.511). If the state reads that to cover them, the count is 1. |
  - Now: | Oregon | 1 to 3 of 133, from 1 to 2 sellers | [The quarantine rule](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876) bars sales. 2 of the 3 are sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in [ORS 633.511](https://www.oregonlegislature.gov/bills_laws/ors/ors633.html)). If the state reads that to cover them, the count is 1. |
- Line 171 (row 166)
  - Before: | Washington | 3 to 4 of 132, from 3 to 4 sellers | The quarantine rule bars sales. 1 of the 4 is common fennel, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 3. |
  - Now: | Washington | 3 to 4 of 132, from 3 to 4 sellers | [The quarantine rule](https://app.leg.wa.gov/wac/default.aspx?cite=16-752-620) bars sales of [the plants it lists](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm). 1 of the 4 is common fennel, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 3. |
- Line 181 (row 178)
  - Before: I had to read each state's rule and keep the words honest: "Banned from sale" appears for only 13 states, each with the quoted line.
  - Now: So "Banned from sale" appears for only 13 states, each with a quoted line from the state's rule or an official page about it.
- Line 184 (row 182)
  - Before: When a line could go either way, the app now asks instead of guessing.
  - Now: When a line could go either way, the paste box now asks instead of guessing.
- Line 193 (row 192)
  - Before: A real number from real shop pages: **6 of 74** listings that name a regulated plant leave open a state where its sale ban is in force today (3 of 38 without the biggest shop; 5 of the 6 were sold out that day).
  - Now: A real number from real shop pages: **6 of 74** listings that name a regulated plant leave open a state where its sale ban is in force today (3 of 38 without the shop that had the most matches; 5 of the 6 were sold out that day).
- Line 195 (row 194)
  - Before: **6 of 62** Minnesota-listed plants and **3 of 175** California-listed plants found for sale with shipping to that state, as data other people can download and check.
  - Now: **6 of 62** Minnesota-listed plants and **3 of 175** California-listed plants found for sale with shipping to that state, as data other people can download and recount.
- Line 210 (rows 208 to 210)
  - Before: Add Minnesota's separate list of prohibited water plants (its noxious weed list is already in). Load Arizona's and Massachusetts's own lists (today they get the federal list only).
  - Now: Add Minnesota's separate list of prohibited water plants (its noxious weed list is already in), and Arizona's and Massachusetts's own lists (today they get the federal list only). Add the list entries a Dec 23 check found missing: at least 135, from 43 of the 85 lists. Today the app can miss those plants, or call one advice when a law list names it too.
- Line 214 (row 213)
  - Before: Write up the shop audit with the scientists who helped, and share the anonymized data.
  - Now: Write up the shop audit and send it, with the anonymized data, to the scientists who gave me advice.

## What changed in the README

- Line 19 (row 17)
  - Before: Says "Can't tell" when a name could mean more than one plant.
  - Now: Says "Can't tell" when it sees that a name could mean more than one plant.
- Line 22 (row 20)
  - Before: (nothing)
  - Now: At least 135 entries from 43 of the lists aren't in the app yet, so it can miss a listed plant.
- Line 27 (row 24)
  - Before: You need Node 22 or newer.
  - Now: Use Node 22 or newer.
- Line 45 (row 35)
  - Before: `data/state-lists.json`: lists for six states and Washington, D.C. that I read by hand, line by line (loaded by `scripts/add-state-lists.mjs`)
  - Now: `data/state-lists.json`: lists for six states and Washington, D.C. added on Dec 23, copied line by line from the official lists (loaded by `scripts/add-state-lists.mjs`)

## What changed on /method

- "none of my lists name it" → "none of the list rows I loaded name it. Some list entries are still missing". My source check of Dec 23 found at least 135 that never reached the app. Sources now says so too (new).
- "If a name could be more than one plant" → "If I see that a name fits more than one plant". Some loose names still get read as one plant.
- "I don't say “banned” unless the law says so" → "without a quoted line". For 7 of the 13 states the quote is from an official page about the rule.
- New: the scores on 100 real shop titles, their limits, and two links. The write-up said the page showed both readers' scores, and the real-title score was missing.
- "no clean score yet" → "no clean score on made-up titles", because the real titles are one.
- The AI step runs "only when my rules say “Can't tell”" → "only when my rules find no match for a name". It doesn't run when a name fits several plants.
- "measures real shop pages or whether each state's answer is right" → "reads a whole shop page or checks whether each state's answer is right".
- "Each row was read from the state's own page or law" → "Each row comes from the law, a state page, or the page of the council or group that keeps the list."
- Dr. Huebner's study: "held back seedlings" → "likely holds back some newly seeded plants", which is what her abstract says. Later on Dec 23 (ck2 220) this page and the app's card got one shared label that says only what the study measured (`lib/swap-notes.ts`).
- Arizona and Massachusetts: "because I haven't loaded their own lists yet" → "because I couldn't read their current official lists".

## The write-up, line by line

| # | Line | Sentence | Source | Result |
|---|---|---|---|---|
| 1 | 1 | **Entered for: 1st Place Overall, CrackleHacks (theme: Plants).** | Entry line. Prize and theme: `docs/RULES.md` | kept |
| 2 | 3 | **Name:** Bad Seed | Heading or label, no claim | kept |
| 3 | 5 | **Tagline (15 words):** 457 plants are listed noxious or invasive in California. | `scripts/california-count.mjs` (CA and US rows, 457 plants without the 76 that are only on a watch list), recount in `docs/story/NUMBERS.md` | changed |
| 4 | 5 | Online shoppers can still buy some. | `data/research/stats.json`, California: 3 plants from 2 sellers, read Dec 23 | kept |
| 5 | 9 | **Bad Seed is a Chrome extension for anyone buying plants online. | `extension/manifest.json`, `app/extension/page.tsx:14` | kept |
| 6 | 9 | It tells you, right on the shop page, if a plant is banned or on an invasive list in your state. | `extension/src/content.ts:237`, `lib/copy.ts:9` | kept |
| 7 | 10 | Theme: Plants.** | `docs/RULES.md` | kept |
| 8 | 12 | Amy Morey, a research associate at the Minnesota Invasive Terrestrial Plants and Pest Center, wanted to see how easy it is to buy invasive plants online and have them shipped to Minnesota. | CBS Minnesota, Apr 24 2025, exact lines in `docs/story/OPENER-OPTIONS.md:16` | kept |
| 9 | 13 | About 80% of the invasive plants she and other researchers looked at could be bought online, including many that are regulated in Minnesota ([CBS Minnesota, Apr 24 2025](https://www.cbsnews.com/minnesota/news/dangers-buying-invasive-plants-online)). | Same article, `docs/story/OPENER-OPTIONS.md:18` | kept |
| 10 | 17 | **The result I'm proudest of comes from real shop pages.** | Opinion; the result is the next row | kept |
| 11 | 17 | I checked 6 online plant shops: **6 of 74 listings whose pages name a regulated plant leave open a state where that state's sale ban is in force today.** | `public/data/audit-public.json` (`page_confirms_species` 74, `open_and_sale_ban_in_force` 6) | changed |
| 12 | 18 | (5 of the 6 were sold out the day I read them. | `public/data/audit-by-shop.json` (`of_those_in_stock` adds up to 1) | kept |
| 13 | 19 | I counted which states a page leaves open, not what was in stock.) | `public/data/audit-public.json`, limits | kept |
| 14 | 19 | Then I checked 19 online plant sellers against state lists: **6 of Minnesota's 62 listed plants, and 3 of California's 175, were for sale with shipping to the state that lists them.** | `data/research/stats.json`: Minnesota 6 of 62, California 3 of 175, 19 sellers | kept |
| 15 | 22 | (175 is California's noxious weed list only. | `data/research/stats.json`, California `listed_plants`; `data/research/CODEBOOK.md` line 146 | kept |
| 16 | 22 | The 457 in my tagline counts plants on four lists: 268 are on a law list, California's own or the federal one, and the other 189 have no line of their own on a law list. | `scripts/california-count.mjs`, split by `legal_effect` and the Cal-IPC class, recount in `docs/story/NUMBERS.md`. The California entries my source check found missing are in now | changed |
| 16b | 23 | I left out 76 plants that are only named on a watch list: at high risk of becoming invasive, but not invasive in California now. | Class "Watch" in [Cal-IPC's CSV](https://www.cal-ipc.org/paf-csv/), read Dec 20; Cal-IPC's [inventory page](https://www.cal-ipc.org/plants/inventory/) says Watch species "are not currently invasive in California" | new |
| 17 | 23 | The "some" in my tagline is those 3 plants: joint-vetch, tree of heaven and Scotch broom. | `data/research/listings.csv` CA-001, CA-004, CA-018 | kept |
| 18 | 24 | All 3 are on California's noxious weed list, and all 3 were sold as seed.) | 3 CCR 4500 rows in the bundle; seed: the saved pages, outside this repo | kept |
| 19 | 26 | **Reading a plant's name off a messy shop title is the hard part.** | Opinion, backed by the next rows | kept |
| 20 | 26 | On 100 real shop titles, the app's paste box got **15 right, 1 wrong and 84 "Can't tell"** (one run; an AI wrote the answer key). | `public/benchmark/shop-titles.json` (`app_reader`); AI answer key: `scripts/benchmark/shop-titles/README.md` | kept |
| 21 | 27 | On 100 made-up titles it got **64 right, 14 wrong and 22 "Can't tell"**. | `public/benchmark/app-heldout.json` (`paste_box`) | kept |
| 22 | 27 | My shop audit's reader, a separate program, got 67 right, 15 wrong and 18 "Can't tell" on those, and plain exact-name matching got 12 right. | `public/benchmark/resolver-heldout.json`; `scripts/benchmark/baseline-set1.json` | kept |
| 23 | 28 | (More under Results.) | Pointer to Results | kept |
| 24 | 30 | ![The Bad Seed card on the made-up demo shop: tree of heaven is "Banned from sale in Pennsylvania", with the state's own words](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/080/2-card-pennsylvania.jpg) | Screenshot `docs/screenshots/080/2-card-pennsylvania.jpg` | kept |
| 25 | 32 | ## Try it in 60 seconds | Heading or label, no claim | kept |
| 26 | 33 | No sign-in anywhere. | No sign-in code in `app/`; walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 27 | 34 | **Open the demo shop and click "Tree of Heaven 5 Gal."** (https://bad-seed.vercel.app/demo-shop, a made-up shop, not a real store). | `app/demo-shop`; walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 28 | 35 | You'll see the Bad Seed card in the bottom right: "On California's noxious weed list", with both California list rows, each with its source and the day I read it. | walked in a browser Dec 23, `docs/JUDGE-WALK.md:82`; read dates `tests/counts-and-dates.test.ts:52` | kept |
| 29 | 37 | **In the card, change "Your state" to Pennsylvania.** | walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 30 | 37 | The answer changes to "Banned from sale in Pennsylvania" and quotes the state's agriculture department: "cannot be sold, transported, planted, or otherwise propagated in Pennsylvania." | walked in a browser Dec 23, `docs/JUDGE-WALK.md:82`; quote is the PA row's `sale_quote` in `public-data/live/bundle.json` | kept |
| 31 | 39 | **Switch back to California and press "Fix my cart".** | walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 32 | 39 | You'll see 5 trees USDA lists as native to California (boxelder, Pacific dogwood, ponderosa pine, quaking aspen, western redcedar) and a note from a USDA Forest Service botanist about the cut wood. | walked in a browser Dec 23, `docs/JUDGE-WALK.md:82`; note `lib/swap-notes.ts:29` | kept |
| 33 | 41 | "Report this listing" opens a draft to California's agriculture office that you send yourself. | `lib/offices.ts:8`; walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 34 | 42 | **Paste a list on the home page** (https://bad-seed.vercel.app): press "Check my own list", paste up to 50 plant names, one per line, pick a state, press "Check my plants". | `lib/check.ts:11` (50 lines); clicked in a browser Dec 24, `scripts/home-clicks.mjs` | changed |
| 35 | 43 | Try "Butterfly Bush #2 container", "Tree of Heaven 5 Gal." and "Pacific Ninebark 1 Gal." for Oregon: the first two are on Oregon's noxious weed list, the ninebark is on none of my lists. | `tests/live.test.ts:32`, `tests/demo-shop.test.ts:18`; walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 36 | 46 | **The real extension:** download https://bad-seed.vercel.app/bad-seed-extension.zip, unzip it, open `chrome://extensions`, turn on Developer mode, click "Load unpacked" and pick the folder. | `app/extension/page.tsx:15`; zip opened in the Dec 23 walk | kept |
| 37 | 47 | On any plant page, click the Bad Seed icon, pick your state and press "Check this page". | `app/extension/page.tsx:21`; `extension/src/popup.ts:23` | kept |
| 38 | 48 | If it can read a plant name there, the same card appears on the page. | `extension/src/content.ts:296` shows no card in some cases when it finds no name | changed |
| 39 | 50 | ## Judge's map | Heading or label, no claim | kept |
| 40 | 51 | The four judging criteria (25% each), as named on the CrackleHacks page. | `docs/RULES.md:11` | kept |
| 41 | 52 | \| Criterion \| Where to see it \| | Heading or label, no claim | kept |
| 42 | 54 | \| **Creativity & Innovation** \| Try it, steps 1–2: the check happens on the shop page itself, and the words change with the kind of list in your state. Video, about 0:00–0:43. \| | `lib/copy.ts:9`; walked in a browser Dec 23, `docs/JUDGE-WALK.md:82`; video times `docs/story/VIDEO.md` | kept |
| 43 | 55 | \| **Technical Implementation** \| "How I built it" below: 85 lists in one data model, one verdict function shared by the site and the extension, a shop-audit name reader tested on made-up titles it never saw (67 right, plain matching 12), the app's own reader tested on 100 real shop titles (15 right, 1 wrong, 84 "Can't tell"), more than 550 automated tests. [/method](https://bad-seed.vercel.app/method) shows my rules and both readers' scores. Video, about 1:23. \| | recount in `docs/story/NUMBERS.md`; `public/benchmark/resolver-heldout.json`; `scripts/benchmark/baseline-set1.json`; `public/benchmark/shop-titles.json`; `lib/verdict.ts:30`; tests: 832 passed in the ck7 030 run. /method now shows the real titles too (`app/method/page.tsx:97`) | changed |
| 44 | 56 | \| **Impact & Sustainability** \| Fix my cart (native swaps) and Report this listing (Try it, step 3), the 6-shop audit ([/audit](https://bad-seed.vercel.app/audit)), the four-state listing data ([/data](https://bad-seed.vercel.app/data)), and expert advice that changed the app (bottom). Video, about 0:43–2:00. \| | `lib/actions.ts`; `public/data/audit-public.json`; `data/research/stats.json`; `docs/FEEDBACK.md`; video times `docs/story/VIDEO.md` | kept |
| 45 | 57 | \| **Design & Presentation** \| One calm card with plain words, this Try-it list, and [/method](https://bad-seed.vercel.app/method), which explains the words the app uses. The video. \| | `components/verdict/VerdictCard.tsx`; `app/method/page.tsx:78`. "Every word" was more than the page does | changed |
| 46 | 59 | ## Inspiration | Heading or label, no claim | kept |
| 47 | 60 | **Some shops still offer plants to buyers in states that ban their sale, and the shop page may not tell you.** | `public/data/audit-public.json`: 6 listings, 3 of 6 shops. "Sell" went too far: 5 of the 6 were sold out | changed |
| 48 | 61 | Researchers at UMass Amherst found 61% of 1,285 invasive plants in the U.S. still for sale ([Beaury, Patrick & Bradley 2021](https://doi.org/10.1002/fee.2392)), at 1,330 nurseries, garden centers and online retailers ([ESA press release](https://esa.org/?p=43430)). | Beaury, Patrick & Bradley 2021 abstract and the ESA release, `docs/story/RUBRIC.md:54` | kept |
| 49 | 63 | Online, a plant can be offered to buyers in a state that bans its sale. | `public/data/audit-public.json` (`open_and_sale_ban_in_force`) | kept |
| 50 | 64 | The rules differ from state to state, and the lists are spread over dozens of state websites, PDFs and laws. | `public-data/live/bundle.json`: 85 lists, each with its own link. "Different in every state" was not checked | changed |
| 51 | 64 | As Michigan ecologist Jo Latimore told Bridge Magazine, asking people to look up their state's laws before they buy a plant is "a lot to ask of a consumer" ([Bridge Michigan, 2019](https://www.bridgemi.com/michigan-environment-watch/invasive-plants-choke-michigan-waters-so-why-can-anyone-order-them)). | Bridge Michigan, 2019, `docs/story/OPENER-OPTIONS.md:29` | kept |
| 52 | 67 | Good lookups exist: [RISCC's viewer](https://www.riscctools.org/regulatory-visualization/) shows which states regulate a plant, and the [Regulated Plants Database](https://regulatedplants.unu.edu/) covers 13 countries and blocs. | Both pages linked in the line. RISCC opened Dec 23 (it also lists by state, so "by name" went); the 13 is from an earlier look-alike check, not recounted | changed |
| 53 | 67 | But you have to leave the shop page and look it up there. | The two linked pages, as above | changed |
| 54 | 67 | So I built one that works on the page where you're about to buy. | `extension/manifest.json:6`, `extension/src/popup.ts:23` | changed |
| 55 | 69 | ## What it does | Heading or label, no claim | kept |
| 56 | 70 | **Creativity & Innovation: you open a plant page at an online shop. | `extension/src/popup.ts:23` | changed |
| 57 | 70 | Bad Seed reads the plant name on the page, matches it to one scientific name, and checks your state's lists. | `extension/src/content.ts:59`, `lib/match.ts`, `lib/verdict.ts:30` | kept |
| 58 | 71 | Then it tells you in plain words, with the source.** | `extension/src/content.ts:257` | kept |
| 59 | 72 | **The words follow the kind of list.** | `lib/copy.ts:9` | kept |
| 60 | 72 | It says "Banned from sale" only when I have a quoted line that bars or limits sales, from the state's rule or an official page about it, and it shows that line (13 states so far). | `tests/live.test.ts:64`; 13 states: recount in `docs/story/NUMBERS.md` | kept |
| 61 | 73 | A state noxious weed list that's law gets "On the noxious weed list". | `lib/copy.ts:10` | kept |
| 62 | 73-74 | A council or advisory list gets "On the invasive list (advice, not a law)", or "(a state rule may apply)" where Indiana's page cites one. | `lib/copy.ts:13`, `lib/copy.ts:52-55` | changed |
| 63 | 74 | If it sees that a name fits more than one plant, it says "Can't tell" and shows each possibility it finds. | `lib/verdict.ts:288-297`. Some loose names still read as one plant (`docs/story/JUDGE-QA.md`, question 5) | changed |
| 64 | 76 | **Same plant, different state, different answer.** | Heading or label, no claim | kept |
| 65 | 76 | Butterfly bush on the demo shop: in California it's "On California's invasive plant watch list (advice, not a law)". | `tests/live.test.ts`; walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 66 | 77 | Switch to Oregon: "On Oregon's noxious weed list". | `tests/live.test.ts:32`; walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 67 | 78 | **Fix my cart.** | Heading or label, no claim | kept |
| 68 | 78 | One click swaps a flagged plant for one USDA lists as native to your state, when I have a swap for it (mostly common garden plants so far; most listed plants don't have one yet). | `lib/actions.ts:26`, `tests/actions.test.ts:21`; 40 plants have a swap somewhere, `public-data/live/swaps_by_state.json` | kept |
| 69 | 79 | If I don't, the paste-a-list page takes the plant out and says so, and the shop card doesn't show the button. | `tests/actions.test.ts:40`; `extension/src/content.ts:132` | kept |
| 70 | 79 | It never suggests a plant that's on your state's lists. | `tests/review-070.test.ts:50` | kept |
| 71 | 80 | Copy the new list. | `lib/actions.ts:42` builds the list | kept |
| 72 | 80 | It never touches the shop's real cart. | `extension/src/content.ts:3`; `app/extension/page.tsx:25` | kept |
| 73 | 81 | **Report this listing.** | Heading or label, no claim | kept |
| 74 | 81 | For plants on a law list (except New Jersey's for now), it writes a ready-to-send note to the state agriculture office, with the exact list row and the page link. | `lib/actions.ts:81-85`, `tests/actions.test.ts:49` | changed |
| 75 | 82 | You send it from your own email; the app never sends anything. | `lib/actions.ts:3`; the draft is a `mailto:` link | kept |
| 76 | 82 | The office address is filled in for California, Oregon and Washington, where I read it on the state's own page. | `lib/offices.ts:8`, `tests/actions.test.ts:59` | kept |
| 77 | 84 | **Paste a list.** | Heading or label, no claim | kept |
| 78 | 84 | The web app checks up to 50 plants at once, with the same code. | `lib/check.ts:11`, `tests/actions.test.ts:73`; same code: `tests/site-ext-agree-1.test.ts` | kept |
| 79 | 85 | **Every flagged answer shows its list, its link and the day I read it**, plus the list's own date when it prints one. | `tests/live.test.ts:67`, `tests/counts-and-dates.test.ts:45` | kept |
| 80 | 85 | 6,317 list rows from 85 lists: the federal noxious weed list (7 CFR 360.200) and lists for 48 states and Washington, D.C. | `public-data/live/bundle.json`, recount in `docs/story/NUMBERS.md` | kept |
| 81 | 86 | Arizona and Massachusetts get the federal list only, and the app says so, because I couldn't read their current official lists. | `tests/federal-only.test.ts:20`; `data/state-lists.json` (`not_loaded`) | kept |
| 82 | 87 | Lists checked Dec 20 to 23, 2026. | `public-data/live/bundle.json` (`read_on`: 77 read Dec 20, 8 read Dec 23) | kept |
| 83 | 89 | **Private.** | Heading or label, no claim | kept |
| 84 | 89 | The extension reads only the page you have open, on your computer. | `extension/manifest.json:6`; `app/extension/page.tsx:25` | kept |
| 85 | 89 | It doesn't open other pages, click, or send anything anywhere. | `extension/src/content.ts:3`; no network calls in `extension/src` | kept |
| 86 | 92 | ![Fix my cart: five trees USDA lists as native to California, and Dr. Huebner's note about the cut wood](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/080/3-fix-my-cart.jpg) | Screenshot `docs/screenshots/080/3-fix-my-cart.jpg` | kept |
| 87 | 94 | ## How I built it | Heading or label, no claim | kept |
| 88 | 95 | **Technical Implementation: the hard part is turning a messy shop title like "Butterfly Bush #2 container" into one plant, then saying exactly what one state's lists say about it.** | Opinion; example title is in the demo shop | kept |
| 89 | 98 | Research and planning (reading state rules, choosing the idea, writing test cases and the list index) happened before Dec 20. | `docs/PREP.md:1`, `docs/prep/STATE-LISTS.csv` | kept |
| 90 | 99 | All code and all data processing were built during the event. | Git history: first commit Dec 20 | kept |
| 91 | 99 | First commit: Dec 20, 2026, 11:09 AM PT. | `git log --reverse` | kept |
| 92 | 101 | **Lists.** | Heading or label, no claim | kept |
| 93 | 101 | I collected 85 lists from state and federal sources: state noxious weed laws, state invasive-plant councils, and the federal noxious weed list. | `public-data/live/bundle.json`, distinct `list_name`; one line each in `README.md` | kept |
| 94 | 102 | Each row keeps its source link, the date the list prints (if it prints one), the day I read it, and what it legally does (sale ban, allowed with rules, on a law list, or advice only). | `lib/schema.ts`; `tests/live.test.ts:67`, `tests/review-040.test.ts:59` | changed |
| 95 | 103 | That's 6,317 rows covering 1,390 plants. | `public-data/live/bundle.json` (`entries` 6,317, distinct `usda_symbol` 1,390). It said 1,744, which also counts plants on no list | changed |
| 96 | 104 | **Names.** | Heading or label, no claim | kept |
| 97 | 104 | Every plant in the app is matched to the [USDA PLANTS database](https://plants.usda.gov) symbol, with its synonyms and common names. | `public-data/live/bundle.json` (`taxa`), `lib/match.ts`. Entries I could not match were left out, so "in the app" was added | changed |
| 98 | 105 | The name reader strips sizes, pot numbers and prices, handles "Barberry, Japanese" style names, and says "Can't tell" when it sees that a name fits more than one plant. | `tests/verdict.test.ts:34`, `tests/review-050.test.ts:18`, `lib/verdict.ts:288-297` | changed |
| 99 | 107 | **Verdicts.** | Heading or label, no claim | kept |
| 100 | 107 | One pure function decides the verdict for (plant, state). | `lib/verdict.ts:30` | kept |
| 101 | 107 | The website and the extension run the same code: the extension bundles the data at build time, so checks happen on your computer. | `tests/site-ext-agree-1.test.ts` to `tests/site-ext-agree-6.test.ts`; `scripts/build-extension.mjs` | kept |
| 102 | 109 | **Native swaps.** | Heading or label, no claim | kept |
| 103 | 109 | From USDA PLANTS native ranges: 48 states and Washington, D.C., 1,928 plant-and-state swap lists. | `public-data/live/swaps_by_state.json`, recount in `docs/story/NUMBERS.md` | kept |
| 104 | 109 | A swap is never on that state's lists. | `tests/review-070.test.ts:50` | kept |
| 105 | 110 | More than half of the swap lists are for a plant that state doesn't flag, and most flagged plants don't have a swap yet. | Run through `verdictFor`, 848 of the 1,928 lists are for a plant flagged in that state; 40 plants have a swap somewhere, of 1,390 listed plants: `public-data/live/swaps_by_state.json` | changed |
| 106 | 111 | **Shop audit.** | Heading or label, no claim | kept |
| 107 | 111 | A polite crawler (robots.txt obeyed, one request every 2 seconds, no logins, no orders) read 15,465 listings at 6 shops on Dec 20, 2026. | `public/data/audit-public.json` (`listings_read` and line 26) | kept |
| 108 | 112 | 2,181 matched a USDA plant, and 112 of those were on a state's law list. | `public/data/audit-public.json` (`matched_to_usda_plant`, `on_a_state_law_list_by_resolver`) | kept |
| 109 | 112 | My scripts read those product pages and kept a listing only if the page names the same species (74). | `public/data/audit-public.json` (`page_confirms_species`). A script opened the pages, so "I opened" became "My scripts read" | changed |
| 110 | 113 | For the 32 that left a listed state open, Claude also read that state's selling rule. | `public/data/audit-public.json` (`page_leaves_a_listed_state_open` 32); the reading notes are in the audit folder, outside this repo | kept |
| 111 | 114 | The app, the audit page and this write-up name no shop. | Checked: no shop name in `public/data/audit-public.json` or this file; `tests/data-page.test.ts:145` | kept |
| 112 | 114 | The anonymized counts and one row per page (shop letter, plant, result) are in the repo; the crawler and audit scripts live in my separate data folder. | `public/data/audit-public.json`, `docs/impact/audit-listings.csv`; the folder is outside this repo | changed Dec 24 |
| 113 | 116 | **Tests.** | Heading or label, no claim | kept |
| 114 | 116 | More than 550 automated tests (Vitest), including tests for bugs the reviews found. | 991 in 46 files in the ck8 800 run (Dec 24); `tests/review-050.test.ts` has the review bugs | kept |
| 115 | 118 | **No AI runs in the app or the extension.** | Heading or label, no claim | kept |
| 116 | 118 | Code makes every match and every verdict. | `lib/match.ts`, `lib/verdict.ts:30`; no model call in `app/`, `lib/` or `extension/` | kept |
| 117 | 118 | (The shop audit's name reader has an optional Claude step; it was off for the 67-vs-12 test below.) | `public/benchmark/resolver-heldout.json` (`mode` is rules only); `scripts/benchmark/README.md` | kept |
| 118 | 121 | **How AI helped me build it.** | Heading or label, no claim | kept |
| 119 | 121 | I designed the app, chose the rules (like "only say banned when I can quote the line") and checked the results. | My own account of my work; no file proves it. Kept on purpose | kept |
| 120 | 122 | Claude Code wrote most of the code from my plans, in several parallel lanes. | `docs/PROGRESS.md`, git branches per lane | kept |
| 121 | 122 | OpenAI Codex wrote some data scripts and tests and reviewed my changes; its review of the comma parser alone ran 9 rounds. | The builder handoff for that review (Dec 21), outside this repo; `tests/review-050.test.ts:241` | kept |
| 122 | 125 | **Results** | Heading or label, no claim | kept |
| 123 | 126 | \| Test \| Right \| Wrong \| Can't tell \| | Heading or label, no claim | kept |
| 124 | 128 | \| The app's paste box, 100 real shop titles (sealed until one run, AI-written answers) \| **15** (9 to 23) \| 1 (0 to 5) \| 84 \| | `public/benchmark/shop-titles.json`; ranges `scripts/benchmark/ranges.py` | kept |
| 125 | 129 | \| Shop audit's name reader, set 1: 100 made-up shop titles it never saw (first run, AI off) \| **67** (57 to 75) \| 15 (9 to 23) \| 18 \| | `public/benchmark/resolver-heldout.json`; ranges `scripts/benchmark/ranges.py` | kept |
| 126 | 130 | \| The app's paste box, same 100 made-up titles (not a clean test, see below) \| **64** (54 to 73) \| 14 (9 to 22) \| 22 \| | `public/benchmark/app-heldout.json`; ranges `scripts/benchmark/ranges.py` | kept |
| 127 | 131 | \| The app's extension, same 100 made-up titles (not a clean test either) \| 59 (49 to 68) \| 14 (9 to 22) \| 27 \| | `public/benchmark/app-heldout.json` (`extension`); ranges `scripts/benchmark/ranges.py` | kept |
| 128 | 132 | \| Plain exact-name matching, same 100 titles \| 12 (7 to 20) \| 0 (0 to 4) \| 88 \| | `scripts/benchmark/baseline-set1.json`; ranges `scripts/benchmark/ranges.py` | kept |
| 129 | 133 | \| Shop audit's name reader, set 2: 100 sealed titles nobody looked at while I built it (rules only) \| **88** (80 to 93) \| 0 (0 to 4) \| 12 \| | `public/benchmark/resolver-frozen-sealed-v2.json`; ranges `scripts/benchmark/ranges.py` | kept |
| 130 | 134 | \| Shop audit (6 shops, read Dec 20 2026) \| 6 of 74 listings (8.1%, range 3.8% to 16.6%) that name a regulated plant leave open a state where its sale ban is in force today (Italian arum, butterfly bush, Scotch broom; CA, OR, WA), at 3 of 6 shops \| \| \| | `public/data/audit-public.json` | kept |
| 131 | 136 | The numbers in brackets are 95% ranges (Wilson method): how far a score could move just from which titles I happened to use. | `scripts/benchmark/ranges.py` | kept |
| 132 | 136 | They're the narrow version, because each made-up set has only 18 plants with 5 titles each (plus 10 titles that name no plant), and one plant's titles tend to pass or fail together. | `scripts/benchmark/ranges.py` | kept |
| 133 | 138 | Counted plant by plant, the 95% range for set 1's 67 is about 49 to 83. | `scripts/benchmark/ranges-audit-set1.json` | kept |
| 134 | 138 | On set 2 the reader got 0 wrong out of 88 answers, and that still allows about 4% wrong, or more. | `public/benchmark/resolver-frozen-sealed-v2.json`; upper limit `scripts/benchmark/ranges.py` | kept |
| 135 | 139 | Sets 1 and 2 are made up, so they aren't a score on real shop pages. | `scripts/benchmark/README.md` | kept |
| 136 | 140 | The real titles come from only 8 shops, and one shop's titles are alike, so that range is too narrow as well. | `scripts/benchmark/shop-titles/README.md` | kept |
| 137 | 142 | **The six shops are not a random sample.** | `public/data/audit-public.json`, limits | kept |
| 138 | 142 | Their range only covers the luck of 74 listings, so 8.1% isn't the rate for all online plant shops. | `public/data/audit-public.json`; range `scripts/benchmark/ranges.py` | kept |
| 139 | 143 | One shop gave 36 of the 74 listings and 3 of the 6 I found, all Scotch broom open to California. | `public/data/audit-by-shop.json` | kept |
| 140 | 143 | Without that shop it's 3 of 38 (7.9%), at 2 of 5 shops. | `public/data/audit-by-shop.json` | kept |
| 141 | 144 | And 5 of the 6 were sold out the day I read them, all but the Italian arum. | `public/data/audit-by-shop.json` (`of_those_in_stock`) | kept |
| 142 | 144 | So the count says which states the pages leave open, not what a buyer could have ordered that day. | `public/data/audit-public.json`, limits | kept |
| 143 | 147 | The app's reader is a separate program from the shop audit's. | `lib/match.ts` here; the audit reader is outside this repo | kept |
| 144 | 147 | On Dec 23 I taught it to read messier titles, froze it, and ran it once on 100 real titles from 8 shops. | `public/benchmark/shop-titles.json`; `scripts/benchmark/shop-titles/README.md`; reader commit eac9168 | kept |
| 145 | 148 | The paste box got **15 right, 1 wrong and 84 "Can't tell"**, and the extension got 14, 1 and 85 from the title alone. | `public/benchmark/shop-titles.json` | kept |
| 146 | 149 | "Can't tell" was the right answer for 11 of them. | `public/benchmark/shop-titles.json` (`titles_that_name_no_single_plant`) | kept |
| 147 | 149 | The paste box gave up on the other 73, and that's its biggest weakness. | `public/benchmark/shop-titles.json` (`missed_resolvable`) | kept |
| 148 | 149 | When it did name a plant, it was right 15 times out of 16. | `public/benchmark/shop-titles.json` (15 right + 1 wrong) | kept |
| 149 | 150 | AI wrote the answers and no botanist checked them. | `scripts/benchmark/shop-titles/README.md` | kept |
| 150 | 150 | Half the titles were picked because the shop's text names a listed plant. | `scripts/benchmark/shop-titles/README.md` | kept |
| 151 | 151 | It read 13 of those 50, but only 2 of the other 50, which were ordinary listings. | `public/benchmark/shop-titles.json` (`by_group`) | kept |
| 152 | 151 | The 64 on set 1 isn't a clean score, because I had already seen the audit reader's mistakes on those titles. | `scripts/benchmark/README.md` | kept |
| 153 | 152 | Before Dec 23 the paste box got 27 right and 9 wrong on them, so it names many more plants now, and 5 more of its answers are wrong. | `scripts/benchmark/results-app-set1.json`; `public/benchmark/app-heldout.json` | kept |
| 154 | 153 | I tuned on a third set of made-up titles, so I don't count that score. | `public/benchmark/app-dev.json`; `scripts/benchmark/README.md` | kept |
| 155 | 155 | For the audit, Claude read the selling rule of each state a listing left open, from official pages. | Audit reading notes, outside this repo; California's rule is linked in the next row | kept |
| 156 | 155 | California's is [3 CCR 3060.3](https://www.law.cornell.edu/regulations/california/3-CCR-3060.3): a plant on its noxious weed list "may not be produced, held or offered for sale as nursery stock" (the state's own summary [says the same in other words](https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm)). | Both linked pages, opened Dec 23. CDFA's page is a summary in other words, so the line now says so | changed |
| 157 | 157 | The app has no quoted line for California, Oregon or Washington yet, so there it says "On the noxious weed list", not "Banned from sale". | `tests/live.test.ts:38` | kept |
| 158 | 159 | ![The shop audit reader's two test sets, as /method showed them before Dec 23](https://raw.githubusercontent.com/Vedu-2011/bad-seed/main/docs/screenshots/080/4-accuracy-test.jpg) | Screenshot `docs/screenshots/080/4-accuracy-test.jpg` (an older /method, and the caption says so) | kept |
| 159 | 161 | **Listed plants I found for sale in four states** (read Dec 23, 2026; separate from the 6-shop audit above) | `data/research/stats.json` | kept |
| 160 | 163 | I also checked 19 online plant sellers against four states' own official lists. | `data/research/stats.json` (`sellers_checked` 19) | kept |
| 161 | 163 | A plant counts only if the page prints its listed scientific name (or a listed synonym), shows shipping to that state, and let me order it that day. | `tests/research.test.ts:23`; `data/research/CODEBOOK.md` | kept |
| 162 | 166 | \| State \| Listed plants found for sale, shipping to that state \| What that state's list does \| | Heading or label, no claim | kept |
| 163 | 168 | \| **Minnesota** \| **6 of 62**, from 4 sellers \| [State list](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf). 4 are prohibited or restricted. The other 2 are "specially regulated": they can still be sold, with extra rules. \| | `data/research/stats.json`; list linked; `tests/data-page.test.ts:46` | changed |
| 164 | 169 | \| **California** \| **3 of 175**, from 2 sellers \| A [noxious weed list](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf). A separate state rule, 3 CCR 3060.3, bars selling plants on it as nursery stock. All 3 I found were sold as seed, and I couldn't settle whether that rule covers seed. \| | `data/research/stats.json`; the rule is linked and quoted at line 156; list linked | changed |
| 165 | 170 | \| Oregon \| 1 to 3 of 133, from 1 to 2 sellers \| [The quarantine rule](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876) bars sales. 2 of the 3 are sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in [ORS 633.511](https://www.oregonlegislature.gov/bills_laws/ors/ors633.html)). If the state reads that to cover them, the count is 1. \| | `data/research/stats.json` (`open_question`); `data/research/CODEBOOK.md` lines 148 to 150; rule and ORS 633.511 linked | changed |
| 166 | 171 | \| Washington \| 3 to 4 of 132, from 3 to 4 sellers \| [The quarantine rule](https://app.leg.wa.gov/wac/default.aspx?cite=16-752-620) bars sales of [the plants it lists](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm). 1 of the 4 is common fennel, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 3. \| | `data/research/stats.json` (`open_question`); `data/research/CODEBOOK.md` line 154; WAC 16-752-620 opened Dec 23 (it bars sales), and WSR 26-02-069 has the plant list | changed |
| 167 | 173 | Please don't add the states together: it's the same 19 sellers, and one listing can count in more than one state. | `data/research/CODEBOOK.md:187` | kept |
| 168 | 173 | The counts are small and depend on how strictly I read shipping. | `data/research/stats.json` (`if_exclusion_lists_not_counted`, `if_general_us_shipping_counted`) | kept |
| 169 | 174 | Minnesota's 6 would be 2 if I dropped pages that only name the states they don't ship to, and 14 if I counted every shop that just says it ships in the U.S. | `data/research/stats.json`, Minnesota, same two keys | kept |
| 170 | 175 | Claude, an AI assistant, read the pages by written rules, and no botanist has checked them. | `data/research/methods-note.md:59` | kept |
| 171 | 176 | I bought nothing. | `data/research/CODEBOOK.md` (no carts, no orders) | kept |
| 172 | 176 | I skipped 87 other sites, mostly because their rules don't allow this kind of reading, or because I couldn't find or read those rules. | `data/research/stats.json` (`sellers_skipped` adds up to 87) | kept |
| 173 | 177 | This doesn't say any seller broke a law. | `data/research/CODEBOOK.md:194` | kept |
| 174 | 177 | The data, the method and the limits are at [/data](https://bad-seed.vercel.app/data). | `app/data`; /data opened live Dec 23 | kept |
| 175 | 180 | ## Challenges I ran into | Heading or label, no claim | kept |
| 176 | 181 | **"Banned" is a legal word.** | Heading or label, no claim | kept |
| 177 | 181 | Many list entries are advice, not law, and even a noxious weed list doesn't always stop sales. | `public-data/live/bundle.json` (3,210 advice rows); `data/research/CODEBOOK.md` line 146 | kept |
| 178 | 181 | So "Banned from sale" appears for only 13 states, each with a quoted line from the state's rule or an official page about it. | recount in `docs/story/NUMBERS.md`; `tests/live.test.ts:64`; `docs/story/JUDGE-QA.md`, question 1 | changed |
| 179 | 183 | **Comma names.** | Heading or label, no claim | kept |
| 180 | 183 | "Barberry, Japanese" is one plant; "Burning bush, Scotch broom" is two. | `tests/review-050.test.ts:18`, `tests/review-050.test.ts:25` | kept |
| 181 | 183 | Codex kept finding new edge cases for 9 review rounds. | Same handoff as row 121 | kept |
| 182 | 184 | When a line could go either way, the paste box now asks instead of guessing. | `tests/review-050.test.ts:64`. Only the paste box asks, so the line names it | changed |
| 183 | 185 | **Shop rules.** | Heading or label, no claim | kept |
| 184 | 185 | I checked the Terms of 10 shops: 4 forbid bots, and 2 wouldn't load. | My Terms notes, kept outside this repo because they name shops | kept |
| 185 | 185 | So the extension only reads the one page you opened, the demo uses a made-up shop, and the audit names no shop. | `extension/manifest.json:6`; `tests/data-page.test.ts:145` | kept |
| 186 | 187 | **Report addresses.** | Heading or label, no claim | kept |
| 187 | 187 | I only fill in an office email when I read it on the state's own page. | `docs/OFFICES.md:11`, `lib/offices.ts:2` | kept |
| 188 | 187 | That's 3 states so far (California, Oregon, Washington). | `lib/offices.ts:8` | kept |
| 189 | 188 | For the rest, the draft links the list's source and you add the address. | `tests/actions.test.ts:59` | kept |
| 190 | 190 | ## Accomplishments that I'm proud of | Heading or label, no claim | kept |
| 191 | 191 | **Impact & Sustainability: it helps a buyer do the right thing on the spot (swap the plant, report the listing), and it measured a real problem.** | Rows 192 to 195 | kept |
| 192 | 193 | A real number from real shop pages: **6 of 74** listings that name a regulated plant leave open a state where its sale ban is in force today (3 of 38 without the shop that had the most matches; 5 of the 6 were sold out that day). | `public/data/audit-public.json`; `public/data/audit-by-shop.json` | changed |
| 193 | 194 | And the fair side: **32 of 74** are blocked by the seller in every state where the plant is on a law list. | `public/data/audit-public.json` (`page_blocks_every_listed_state`) | kept |
| 194 | 195 | **6 of 62** Minnesota-listed plants and **3 of 175** California-listed plants found for sale with shipping to that state, as data other people can download and recount. | `data/research/stats.json`; files at `app/data`. The page lets you recount, not prove every row | changed |
| 195 | 197 | My shop audit's name reader: **67 right vs 12** for plain name matching, on titles it never saw, and **88 right, 0 wrong** on a sealed set. | `public/benchmark/resolver-heldout.json`; `scripts/benchmark/baseline-set1.json`; `public/benchmark/resolver-frozen-sealed-v2.json` | kept |
| 196 | 198 | The app's own reader is careful but misses most plants: on 100 real titles it got 15 right and 1 wrong. | `public/benchmark/shop-titles.json` | kept |
| 197 | 199 | That's the part to improve. | Plan | kept |
| 198 | 200 | Advice from five experts is below; three of them changed the app within days. | `docs/FEEDBACK.md`; `lib/experts.ts:62` marks the two not built | kept |
| 199 | 202 | ## What I learned | Heading or label, no claim | kept |
| 200 | 203 | **Design & Presentation: the plainest words were the hardest part.** | Opinion | kept |
| 201 | 204 | A list is not a law. | Rows 59 to 62 | kept |
| 202 | 204 | Getting the words right mattered more than any feature. | Opinion | kept |
| 203 | 205 | "Can't tell" is a feature. | Opinion | kept |
| 204 | 205 | A wrong "safe" answer is worse than an honest "I don't know". | Opinion | kept |
| 205 | 206 | Test on names you never tuned on, or the score lies to you. | Opinion; compare rows 125 and 129 | kept |
| 206 | 208 | ## What's next | Heading or label, no claim | kept |
| 207 | 209 | Read the report office for more states (right now 3 have an email filled in). | Plan; 3 now: `lib/offices.ts:8` | kept |
| 208 | 210 | Add Minnesota's separate list of prohibited water plants (its noxious weed list is already in), and Arizona's and Massachusetts's own lists (today they get the federal list only). | Plan; `public-data/live/bundle.json` (`missing_lists`, Minnesota); `tests/federal-only.test.ts:20` | changed |
| 209 | 211 | Add the 41 plants that join Wisconsin's list on January 1, 2027. | `docs/source-audit/dropped.json` (135 with `covered` false, from 43 of the lists), `data/audit-fixes.json`, `tests/audit-fixes.test.ts`; `missing_lists.WI` in the bundle | changed |
| 210 | 211 | A Dec 23 check also found at least 135 list entries my first import had left out. Those are in now, but I still have to check the lists for plants my first read never saw. | `docs/source-audit/dropped.json` (135 with `covered` false, from 43 of the lists), `data/audit-fixes.json`, `tests/audit-fixes.test.ts`; `missing_lists.WI` in the bundle | changed |
| 211 | 212 | Publish the extension on the Chrome Web Store so people don't need Developer mode. | Plan; `docs/EXTENSION-STORE.md` | kept |
| 212 | 213 | Re-read the lists on a schedule; every flagged answer already shows the day I read its list. | Plan; `tests/counts-and-dates.test.ts:52` | kept |
| 213 | 214 | Write up the shop audit and send it, with the anonymized data, to the scientists who gave me advice. | Plan, now worded as one | changed |
| 214 | 216 | ## What experts told me, and what I changed | Heading or label, no claim | kept |
| 215 | 217 | **Dr. Cynthia Huebner, Research Botanist, USDA Forest Service (Northern Research Station).** | `docs/experts/EXPERTS.md`; `docs/FEEDBACK.md`: quote permission YES | kept |
| 216 | 217 | I asked: after cutting down a tree of heaven, where and when should a gardener plant the native swap? | `lib/experts.ts:31` | kept |
| 217 | 218 | She told me that once the tree is removed, "its impact (from any decomposing wood) will decrease," and that how fast "will depend on the amount of rain, soil type, and microbes present in the soil at the site." | `docs/experts/EXPERTS.md`, her exact words; `tests/experts.test.ts:17` | kept |
| 218 | 220 | She suggested: "The wood from the tree(s) could be mulched and moved to a spot where the compounds can be allowed to leach out and then used as mulch for the planting area." | `docs/experts/EXPERTS.md`, her exact words; `tests/experts.test.ts:17` | kept |
| 219 | 221 | Her study: [Huebner 2025, Invasive Plant Science and Management](https://doi.org/10.1017/inp.2025.10034). | DOI opened, `docs/story/RUBRIC.md:60` | kept |
| 220 | 222 | **What I changed:** the tree-of-heaven swap note now says to take the dead wood off the spot, mulch it and let it leach somewhere else before using it, that the effect fades once the tree is gone, and that how fast depends on rain, soil and soil microbes, which is still being studied. | `lib/swap-notes.ts:29`, `tests/swap-notes.test.ts:21` | kept |
| 221 | 226 | **A plant-invasion researcher at the University of Florida's UF/IFAS Assessment** told me UF wants a cultivar to be less likely to spread than its parent plant, and to be easy to tell apart from it; a cultivar that looks almost the same as its parent is a red flag. | `docs/experts/EXPERTS.md`; by role only, `tests/experts.test.ts:27` | kept |
| 222 | 228 | **What I changed:** a cultivar name I know, or one the listing puts in quotes, now gets its parent plant's verdict, unless an official assessment list (like UF/IFAS's) documents that cultivar as sterile and easy to tell apart, or the state's list leaves it out. | `tests/cultivars.test.ts:22`, `tests/cultivars.test.ts:74`; Pennsylvania's ‘Fine Line’ exemption | changed |
| 223 | 229 | For a trade name I don't know, the app says "Depends on the variety" when a law list names the plant. | `tests/live.test.ts:83`; `lib/verdict.ts:334-341` | changed |
| 224 | 232 | **Dr. Samuel Chan, invasive species specialist, Oregon State University Sea Grant,** told me lists "are only fully effective as part of a layered biosecurity defense." | `docs/experts/EXPERTS.md`: permission YES; `tests/experts.test.ts:35` | kept |
| 225 | 233 | **What I changed:** every clean result now says a list check is not a guarantee, because a list can't catch bugs, snails or weed seeds riding along in the pot. | `lib/verdict.ts:67`, `tests/honesty.test.ts:44` | kept |
| 226 | 234 | `/method` links the U.S. Fish and Wildlife Service's hitchhiker planning (HACCP). | `app/method/page.tsx:137`, `lib/copy.ts:146` | kept |
| 227 | 237 | **Not in the app yet.** | Heading or label, no claim | kept |
| 228 | 237 | Prof. Nicholas Tippery (University of Wisconsin–Whitewater) told me knotweeds and their hybrids are hard to tell apart without DNA, and that lumping all three together "would be a good solution." | `docs/experts/EXPERTS.md`: permission YES; `tests/experts.test.ts:35` | kept |
| 229 | 238 | Dr. Bethany Bradley (University of Massachusetts Amherst) told me to also check the states next door. | `docs/experts/EXPERTS.md`: permission YES; `lib/experts.ts:65` | kept |
| 230 | 239 | `/method` says plainly that neither is built yet. | `tests/experts.test.ts:47` | kept |
| 231 | 241 | ## Built with | Heading or label, no claim | kept |
| 232 | 242 | TypeScript · Next.js 16 · React 19 · Zod · Chrome Extension (Manifest V3) · esbuild · Vitest · Python (data and audit scripts) · Vercel · USDA PLANTS Database · 7 CFR 360.200 federal noxious weed list · state noxious weed laws and state invasive-plant council lists for 48 states and Washington, D.C. (each one linked in the README) · Claude Code (built most of the code from my plans) · OpenAI Codex (code reviews, some data scripts and tests) | `package.json`; `README.md`; `public-data/live/bundle.json` | kept |
| 233 | 247 | ## Links | Heading or label, no claim | kept |
| 234 | 248 | Site: https://bad-seed.vercel.app | Link; site opened Dec 23 | kept |
| 235 | 249 | Demo shop (made up, not a real store): https://bad-seed.vercel.app/demo-shop | Link; site opened Dec 23 | kept |
| 236 | 250 | Extension zip: https://bad-seed.vercel.app/bad-seed-extension.zip | Link; site opened Dec 23 | kept |
| 237 | 251 | How it decides: https://bad-seed.vercel.app/method | Link; site opened Dec 23 | kept |
| 238 | 252 | Shop audit: https://bad-seed.vercel.app/audit | Link; site opened Dec 23 | kept |
| 239 | 253 | Listing data for four states: https://bad-seed.vercel.app/data | Link; site opened Dec 23 | kept |
| 240 | 254 | Code: https://github.com/Vedu-2011/bad-seed | Public repo, `docs/RULES.md` | kept |
| 241 | 256 | Not legal advice. | `docs/RULES.md`; safety line, no claim | kept |
| 242 | 256 | Check with your state agriculture office before you buy or sell. | Advice, no claim | kept |

## The README, line by line

| # | Line | Sentence | Source | Result |
|---|---|---|---|---|
| 1 | 1 | # Bad Seed | Heading or label, no claim | kept |
| 2 | 3 | Bad Seed is a Chrome extension and web app that tells you, right on the shop page, if a plant is banned or on an invasive list in your state. | `app/extension/page.tsx:14`, `lib/copy.ts:9` | kept |
| 3 | 5 | **Live site:** https://bad-seed.vercel.app | Link, opened Dec 23 | kept |
| 4 | 7 | Made by Vedhanth Mellamputi for CrackleHacks 2026. | Entry line | kept |
| 5 | 9 | ## Try it | Heading or label, no claim | kept |
| 6 | 10 | **No install:** open the [made-up demo shop](https://bad-seed.vercel.app/demo-shop) and click a plant. | `app/demo-shop`; walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 7 | 10 | Change the state in the card. | walked in a browser Dec 23, `docs/JUDGE-WALK.md:82` | kept |
| 8 | 11 | **Paste a list:** press "Check my own list" on the [home page](https://bad-seed.vercel.app), put in up to 50 plant names and pick your state. | `lib/check.ts:11`; `scripts/home-clicks.mjs` | changed |
| 9 | 12 | **Get the extension:** [download and install steps](https://bad-seed.vercel.app/extension). | `app/extension/page.tsx:16` | kept |
| 10 | 13 | **See how it decides:** [/method](https://bad-seed.vercel.app/method). | `app/method/page.tsx` | kept |
| 11 | 15 | ## What it does | Heading or label, no claim | kept |
| 12 | 16 | Checks a plant name against 85 state and federal lists (48 states, Washington, D.C. and the federal noxious weed list). | `public-data/live/bundle.json`; `tests/readme.test.ts:9` | kept |
| 13 | 17 | Says what kind of list it is. | `lib/copy.ts:9` | kept |
| 14 | 17 | "Banned from sale" appears only when I can quote the state's rule or its official page about it. | `tests/live.test.ts:64` | kept |
| 15 | 17 | A council list is called advice, not a law. | `lib/copy.ts:13` | kept |
| 16 | 18 | Shows the list, its link, the date it prints (or “no date printed”) and the day I read it on every flagged answer. | `tests/counts-and-dates.test.ts:45`, `tests/counts-and-dates.test.ts:52` | kept |
| 17 | 19 | Says "Can't tell" when it sees that a name could mean more than one plant. | `lib/verdict.ts:288-297` | changed |
| 18 | 20 | Suggests native swaps, and drafts a report that you send yourself. | `lib/actions.ts:26`, `lib/actions.ts:3` | kept |
| 19 | 22 | Arizona and Massachusetts get the federal list only, because I couldn't read their current official lists. | `tests/federal-only.test.ts:20`; `data/state-lists.json` (`not_loaded`) | kept |
| 20 | 22 | My lists aren't complete, so the app can still miss a listed plant: 41 plants join Wisconsin's list on January 1, 2027, and they aren't in the app yet. | `docs/source-audit/dropped.json` (135 with `covered` false, from 43 of the lists), `data/audit-fixes.json`, `tests/audit-fixes.test.ts`; `missing_lists.WI` in the bundle | changed |
| 21 | 23 | Some lists only cover weed seeds in seed sold for planting, so those never count against a plant. | `tests/review-040.test.ts:59` | kept |
| 22 | 24 | A clean result is not a guarantee, and none of this is legal advice. | `lib/verdict.ts:67` | kept |
| 23 | 26 | ## Run it | Heading or label, no claim | kept |
| 24 | 27 | Use Node 22 or newer. | No file requires 22, so it is advice now, not "you need" | changed |
| 25 | 30 | npm install | `package.json` | kept |
| 26 | 31 | npm run ext:build   # builds the extension and the demo shop's copy of it (needs the zip command) | `package.json`; `scripts/build-extension.mjs` | kept |
| 27 | 32 | npm run dev         # http://localhost:3050 | `package.json` (port 3050) | kept |
| 28 | 35 | Checks: `npm run typecheck`, `npm test`, `npm run build`. | `package.json` | kept |
| 29 | 37 | To load the extension from source, run `npm run ext:build`, open `chrome://extensions`, turn on Developer mode, click "Load unpacked" and choose `extension/dist`. | `scripts/build-extension.mjs` | kept |
| 30 | 40 | ## Where things are | Heading or label, no claim | kept |
| 31 | 41 | `app/`: the website | Folder `app/` | kept |
| 32 | 42 | `extension/`: the Chrome extension (Manifest V3) | `extension/manifest.json` | kept |
| 33 | 43 | `lib/`: the name matcher, the verdict rules and the wording, shared by the site and the extension | `lib/match.ts`, `lib/verdict.ts:30`, `lib/copy.ts:9` | kept |
| 34 | 44 | `public-data/live/`: the plant and list data the app uses | Folder `public-data/live/` | kept |
| 35 | 45 | `data/state-lists.json`: lists for six states and Washington, D.C. added on Dec 23, copied line by line from the official lists (loaded by `scripts/add-state-lists.mjs`) | `data/state-lists.json`; `tests/state-lists.test.ts:40`. "I read by hand" had no proof | changed |
| 36 | 46 | `scripts/benchmark/`: the name-reading test, with [how to rerun it](scripts/benchmark/README.md) | `scripts/benchmark/README.md` | kept |
| 37 | 47 | `tests/`: automated tests | Folder `tests/` | kept |
| 38 | 49 | ## Sources | Heading or label, no claim | kept |
| 39 | 50 | Plant names, synonyms and native ranges: [USDA PLANTS Database](https://plants.usda.gov) | `public-data/live/bundle.json` (`taxa`) | kept |
| 40 | 51 | Advice from experts, and what I did with it: [docs/FEEDBACK.md](docs/FEEDBACK.md) | `docs/FEEDBACK.md` | kept |
| 41 | 52 | The 85 lists, one line each. | `tests/readme.test.ts:9` | kept |
| 42 | 52 | The date I use for each list is in `public-data/live/bundle.json`. | `public-data/live/bundle.json` (`as_of`) | kept |
| 43–132 | 57–141 | The 85 list lines, one per list (90 numbers, because my counter splits some lines at a period) | `tests/readme.test.ts:9` checks each line against `public-data/live/bundle.json` | kept |
| 133 | 145 | ## Built with | Heading or label, no claim | kept |
| 134 | 146 | TypeScript, Next.js 16, React 19, Zod, esbuild, Vitest, a Manifest V3 Chrome extension, Python for the data and audit scripts, and Vercel. | `package.json`; `extension/manifest.json`; the Python audit scripts are outside this repo except `scripts/audit-by-shop.py` | kept |
| 135 | 148 | **How AI helped:** I designed the app, chose the rules and checked the results. | My own account of my work; no file proves it. Kept on purpose | kept |
| 136 | 148 | Claude Code wrote most of the code from my plans. | `docs/PROGRESS.md` | kept |
| 137 | 149 | OpenAI Codex wrote some of the data scripts and tests and reviewed changes. | `docs/PROGRESS.md`; `docs/reviews` | kept |
| 138 | 149 | No AI runs in the app or the extension: plain code makes every match and every verdict. | `lib/match.ts`, `lib/verdict.ts:30` | kept |
| 139 | 151 | ## License | Heading or label, no claim | kept |
| 140 | 152 | The code is under the [MIT License](LICENSE). | `LICENSE` | kept |
| 141 | 152 | The listing data in `data/research/` is under [CC BY 4.0](data/research/LICENSE-DATA.md). | `data/research/LICENSE-DATA.md` | kept |
| 142 | 153 | Not mine: the fonts Anton, Bricolage Grotesque and Hanken Grotesk (SIL Open Font License, texts in `public/design/fonts/`), the old plant pictures (public domain, sources in `docs/DESIGN.md`), plant names from the USDA PLANTS database, and the words of the official lists. | Font licences in `public/design/fonts`; sources named in the line | kept |

## /method, line by line

| # | Sentence | Source | Result |
|---|---|---|---|
| 1 | How I decide | Heading or label, no claim | kept |
| 2 | I match each plant name to one plant in the USDA PLANTS name list. | `lib/match.ts` | kept |
| 3 | My code makes the match and picks the words. | `lib/verdict.ts:30`, `lib/copy.ts:9` | kept |
| 4 | AI never decides a verdict. | No model call in `lib/`, `app/` or `extension/` | kept |
| 5 | If I see that a name fits more than one plant, or I can't find it, I say “Can't tell” instead of guessing. | `lib/verdict.ts:288-297`. Some loose names still read as one plant, so "could be" was too strong | changed |
| 6 | The words I use | Heading or label, no claim | kept |
| 7 | Banned from sale: only when I have a quoted line that bars or limits sales, from the state's rule or an official page about it, and I show that line. | `lib/copy.ts:9`; states computed from `public-data/live/bundle.json`; `tests/live.test.ts:64` | kept |
| 8 | Right now that's 13 states: Arkansas, Connecticut, Florida, Maine, Minnesota, Mississippi, Montana, New Hampshire, New York, Ohio, Pennsylvania, Texas, Utah. | `lib/copy.ts:9`; states computed from `public-data/live/bundle.json`; `tests/live.test.ts:64` | kept |
| 9 | On the noxious weed list: a state or federal list that is law. | `lib/copy.ts:10`. The old words, "unless the law says so", missed that some quotes come from official pages | kept |
| 10 | Being on one doesn't always mean a shop can't sell it, so I don't say “banned” without a quoted line. | `lib/copy.ts:10`. The old words, "unless the law says so", missed that some quotes come from official pages | changed |
| 11 | Depends on the variety: the list names only some kinds, like certain cultivars. | `lib/copy.ts:11` | kept |
| 12 | I show which ones. | `lib/copy.ts:11` | kept |
| 13 | On the invasive list (advice, not a law): a council or advisory list. | `lib/copy.ts:13` | kept |
| 14 | It's good advice, but it is not a law. | `lib/copy.ts:13` | kept |
| 14b | Indiana's page also says when a state rule covers a plant. I haven't read those rules myself, so the card tells you to check. | `cites_rule` in `data/audit-fixes.json`: 77 plants, each with the page's own words | added in ck7 030 |
| 15 | Not on any list I check: none of the list rows I loaded name it. | `lib/copy.ts:14`. "None of my lists" was too much: some entries never got loaded | changed |
| 16 | My lists aren't complete (see Sources), and it doesn't mean the plant is native or harmless. | `docs/source-audit/dropped.json` (135 with `covered` false, from 43 of the lists), `data/audit-fixes.json`, `tests/audit-fixes.test.ts`; `missing_lists.WI` in the bundle | changed |
| 17 | I only have the federal list: the federal list doesn't name it, and I don't have your state's own lists yet. | `tests/review-040.test.ts:94` | kept |
| 18 | So I can't say more than that. | `tests/review-040.test.ts:94` | kept |
| 19 | Can't tell: I couldn't match the name to exactly one plant. | `lib/verdict.ts:288-297`; `tests/judge-walk.test.ts:52` | kept |
| 20 | If the name fits a few plants, I say what each one is in your state and let you pick. | `lib/verdict.ts:288-297`; `tests/judge-walk.test.ts:52` | kept |
| 21 | Dates: when a list says a plant comes off it on a date, like Wisconsin's updated list, I show the date next to the answer. | `tests/honesty.test.ts:16` | changed |
| 22 | New Jersey: its new law (P.L. 2025, c.290) phases in sale and growing limits, with exceptions. | `tests/review-040.test.ts:72` | kept |
| 23 | I haven't matched the start dates to the law yet, so I only say a plant is on New Jersey's invasive plant list and link the state's page. | `tests/review-040.test.ts:72` | kept |
| 24 | I don't offer a report for these. | `tests/review-040.test.ts:72` | kept |
| 25 | Seed laws: some states list a plant only as a weed seed in seed sold for planting. | `tests/review-040.test.ts:59` | kept |
| 26 | That's about seed purity, so it never flags a live plant. | `tests/review-040.test.ts:59` | kept |
| 27 | I mention it in the answer. | `tests/review-040.test.ts:59` | kept |
| 28 | Named varieties: A named variety gets the same answer as its plant, unless an official list shows it is sterile and easy to tell apart. | `tests/cultivars.test.ts:22`, `tests/cultivars.test.ts:74` | kept |
| 29 | I keep a short list of official cultivar assessments for that. | `lib/cultivars.json` | kept |
| 30 | None of the ones I have shows a cultivar is sterile and easy to tell apart, so right now a variety I know, or one your listing puts in quotes, gets its plant's answer. | `tests/cultivars.test.ts:54` | kept |
| 31 | If a trade name is new to me, I check the plant type in the title instead, and say “Depends on the variety” when a law list names that plant. | `tests/live.test.ts:83`; `lib/verdict.ts:334-341` | changed |
| 32 | Named exemptions: if a list exempts a variety by name, like Pennsylvania's ‘Fine Line’ buckthorn, and your listing names it, that row doesn't count. | `tests/review-040.test.ts:28` | kept |
| 33 | How often I read the name right | Heading or label, no claim | kept |
| 34 | Two programs read plant names here. | `scripts/benchmark/README.md` | kept |
| 35 | One is in the paste box and the extension, the parts you use. | `lib/match.ts` | kept |
| 36 | The other did my shop audit. | `scripts/benchmark/README.md` | kept |
| 37 | I tested both on made-up shop titles, 100 in each set. | `public/benchmark/app-heldout.json`; `public/benchmark/resolver-heldout.json` | kept |
| 38 | I also tested the paste box and the extension on 100 real ones. | `public/benchmark/shop-titles.json`. New line | new |
| 39 | The paste box and the extension | Heading or label, no claim | kept |
| 40 | Real titles: I ran both once on 100 titles from real plant and seed shops, after I stopped changing the reader. | `public/benchmark/shop-titles.json`; `scripts/benchmark/shop-titles/README.md`. New line | new |
| 41 | The paste box got 15 right, 1 wrong, and said “Can't tell” on 84. | `public/benchmark/shop-titles.json`; `scripts/benchmark/shop-titles/README.md`. New line | new |
| 42 | The extension got 14 right, 1 wrong and 85 “Can't tell” from the title alone. | `public/benchmark/shop-titles.json`; `scripts/benchmark/shop-titles/README.md`. New line | new |
| 43 | “Can't tell” was the right answer for 11 of them. | `public/benchmark/shop-titles.json`; `scripts/benchmark/shop-titles/README.md`. New line | new |
| 44 | On 73 the paste box missed the plant, so real titles are much harder for it than my made-up ones. | `public/benchmark/shop-titles.json`; `scripts/benchmark/shop-titles/README.md`. New line | new |
| 45 | AI wrote the answers, and no botanist checked them. | `public/benchmark/shop-titles.json`; `scripts/benchmark/shop-titles/README.md`. New line | new |
| 46 | Half the titles were picked because the shop's text names a listed plant. | `public/benchmark/shop-titles.json`; `scripts/benchmark/shop-titles/README.md`. New line | new |
| 47 | Made-up titles: | Heading or label, no claim | new |
| 48 | Titles \| Right \| Wrong \| Can't tell \| | Heading or label, no claim | kept |
| 49 | Practice titlesI tuned on these, so this is not a fair test \| | `public/benchmark/app-dev.json`; `scripts/benchmark/README.md` | kept |
| 50 | Paste box \| 89 \| 0 \| 11 \| | `public/benchmark/app-dev.json` | kept |
| 51 | Extension \| 89 \| 0 \| 11 \| | `public/benchmark/app-dev.json` | kept |
| 52 | Set 1I had already seen the audit reader's mistakes on it, so this is not a clean test \| | `scripts/benchmark/README.md` | kept |
| 53 | Paste box \| 64 \| 14 \| 22 \| | `public/benchmark/app-heldout.json` | kept |
| 54 | Extension \| 59 \| 14 \| 27 \| | `public/benchmark/app-heldout.json` | kept |
| 55 | In each set, 10 titles don't name one plant, so “Can't tell” is the right answer for those. | `tests/app-reader-score.test.ts:22` | kept |
| 56 | On the rest it means I missed the plant. | `public/benchmark/app-heldout.json` | kept |
| 57 | I would rather say “Can't tell” than give you the wrong plant. | Opinion | kept |
| 58 | I ran this on Dec 24, 2026 (commit f49d1ff). The page reads both from the file, so the line moved by itself when I ran the scores again. | `public/benchmark/app-heldout.json`, run date and commit in the file | kept |
| 59 | I have not run the paste box or the extension on set 2, the sealed set below, so they have no clean score on made-up titles. | `scripts/benchmark/README.md`. Set 2 is still untouched; "on made-up titles" added because the real titles are a clean score | changed |
| 60 | The scores as JSON: | Heading or label, no claim | kept |
| 61 | practice titles | Link to the file | kept |
| 62 | set 1, paste box and extension | Link to the file | kept |
| 63 | real titles, paste box and extension | Link to the file | kept |
| 64 | how I ran the real titles, with the limits | Link to the file | kept |
| 65 | The shop audit's reader | Heading or label, no claim | kept |
| 66 | This is a separate program, so its scores don't tell you how the paste box does. | `scripts/benchmark/README.md` | kept |
| 67 | I tuned it on the practice titles too, and I don't count that score. | `scripts/benchmark/README.md` | kept |
| 68 | Set 1 (partly disclosed): I looked at its mistakes after the first run, so don't trust it as a clean test. | `scripts/benchmark/README.md` | kept |
| 69 | Rules only: 67 right, 15 wrong, “Can't tell” on 18. | `public/benchmark/resolver-heldout.json` | kept |
| 70 | With the AI step: 67 right, 15 wrong, “Can't tell” on 18. | `public/benchmark/resolver-ai-heldout.json` | kept |
| 71 | No change. | The two rows above | kept |
| 72 | Set 2 (sealed, the clean test): nobody looked at it while I built the reader. | `scripts/benchmark/README.md` | kept |
| 73 | Rules only: 88 right, 0 wrong, “Can't tell” on 12. | `public/benchmark/resolver-frozen-sealed-v2.json` | kept |
| 74 | With the AI step: 89 right, 0 wrong, “Can't tell” on 11. | `public/benchmark/resolver-ai-sealed-v2.json` | kept |
| 75 | So the AI step got one more name right on the clean set and no more names right on the other, and it added no wrong answers. | The four `resolver-*.json` files in `public/benchmark`; reasons: the audit folder, outside this repo | kept |
| 76 | Many of the 15 wrong answers on set 1 are plants the USDA list files under a different name than the shop used (for example Japanese knotweed), and no AI step is allowed to fix that. | The four `resolver-*.json` files in `public/benchmark`; reasons: the audit folder, outside this repo | kept |
| 77 | The AI step is small on purpose. | The audit reader's code, outside this repo. It runs the AI step only when no match was found, so the second sentence is narrower now | kept |
| 78 | It runs only when my rules find no match for a name, and it can only suggest a scientific name. | The audit reader's code, outside this repo. It runs the AI step only when no match was found, so the second sentence is narrower now | changed |
| 79 | My code accepts the suggestion only if it matches a name or synonym on the USDA list exactly, and a suggestion that names only a species, when the USDA list has named varieties of it, stays “Can't tell”. | The audit reader's code, outside this repo. It runs the AI step only when no match was found, so the second sentence is narrower now | kept |
| 80 | Anything else stays “Can't tell”. | The audit reader's code, outside this repo. It runs the AI step only when no match was found, so the second sentence is narrower now | kept |
| 81 | The AI only suggests which plant a title names. | The audit reader's code, outside this repo. It runs the AI step only when no match was found, so the second sentence is narrower now | kept |
| 82 | It never decides a verdict, a list or a law. | The audit reader's code, outside this repo. It runs the AI step only when no match was found, so the second sentence is narrower now | kept |
| 83 | With no key, an error or a timeout, the reader gives the rules-only answer, and the paste box and the extension don't use it at all. | The audit reader's code, outside this repo. It runs the AI step only when no match was found, so the second sentence is narrower now | kept |
| 84 | Each score is one run. | The four `resolver-*.json` files | kept |
| 85 | Set 1 rules-only ran on Dec 20, 2026 (commit 82be813); the other three ran with the final reader (commit 9bef823). | Same files, run date and commit in the file | kept |
| 86 | Only the AI step changed between those two commits, so the rules-only and AI numbers compare like for like. | Audit repo history, outside this repo | kept |
| 87 | None of these tests, for either program, reads a whole shop page or checks whether each state's answer is right. | `scripts/benchmark/README.md` | changed |
| 88 | The scores as JSON: | Heading or label, no claim | kept |
| 89 | set 1, rules only | Link to the file | kept |
| 90 | set 1, with AI | Link to the file | kept |
| 91 | set 2, rules only | Link to the file | kept |
| 92 | set 2, with AI | Link to the file | kept |
| 93 | A clean result is not a guarantee | Heading or label, no claim | kept |
| 94 | A list check only knows the plant's name. | `lib/verdict.ts:67` | kept |
| 95 | It can't see bugs, snails or weed seeds riding along in the pot or the soil. | `lib/verdict.ts:67` | kept |
| 96 | Dr. Samuel Chan, an invasive species specialist at Oregon State University Sea Grant, told me lists “are only fully effective as part of a layered biosecurity defense.” | `docs/experts/EXPERTS.md`: permission YES; `tests/experts.test.ts:35` | kept |
| 97 | So every clean result says this too. | `tests/honesty.test.ts:44` | kept |
| 98 | How the U.S. Fish and Wildlife Service plans for hitchhikers (HACCP) | `lib/copy.ts:146` | kept |
| 99 | California's invasive species list (ISCC) | `lib/copy.ts:147` | kept |
| 100 | What experts told me, and what I changed | Heading or label, no claim | kept |
| 101 | I emailed people who study invasive plants and asked them to check my thinking. | `docs/experts/EXPERTS.md`; `docs/FEEDBACK.md:5` | kept |
| 102 | These are their points and what I changed because of them. | `docs/experts/EXPERTS.md`; `docs/FEEDBACK.md:5` | kept |
| 103 | Where I haven't built it yet, I say so. | `docs/experts/EXPERTS.md`; `docs/FEEDBACK.md:5` | kept |
| 104 | They don't endorse Bad Seed, and any mistakes are mine. | `docs/experts/EXPERTS.md`; `docs/FEEDBACK.md:5` | kept |
| 105 | Dr. Cynthia Huebner | Heading or label, no claim | kept |
| 106 | Research Botanist, USDA Forest Service (Northern Research Station). | `lib/experts.ts:31`; `docs/experts/EXPERTS.md` | kept |
| 107 | I asked her where and when to plant a native swap after cutting down a tree of heaven. | `lib/experts.ts:31`; `docs/experts/EXPERTS.md` | kept |
| 108 | Email, Dec 21, 2026. | `lib/experts.ts:31`; `docs/experts/EXPERTS.md` | kept |
| 109 | “The wood from the tree(s) could be mulched and moved to a spot where the compounds can be allowed to leach out and then used as mulch for the planting area.” | `docs/experts/EXPERTS.md`, exact words; `tests/experts.test.ts:17` | kept |
| 110 | She told me the tree's effect on the soil fades once it is gone, and how fast depends on rain, soil type and the microbes in the soil. | `docs/experts/EXPERTS.md` | kept |
| 111 | She said more research is needed. | `docs/experts/EXPERTS.md` | kept |
| 112 | What I changed: a tree of heaven result now has a note under its native swaps: take the dead wood off the spot, let chipped wood sit somewhere else before you use it as mulch, and know that the timing is still being studied. | `lib/swap-notes.ts:29`; `tests/swap-notes.test.ts:21` | kept |
| 113 | Her words are in the note, on the site and in the extension. | `lib/swap-notes.ts:29`; `tests/swap-notes.test.ts:21` | kept |
| 114 | Her study: in greenhouse pots, soil from under tree of heaven wood that had rotted for 18 months lowered sprouting and growth for 2 of 3 native plants (Invasive Plant Science and Management, 2025) | Her abstract, read at the DOI on Dec 23, 2026 | changed |
| 115 | A plant-invasion researcher at the University of Florida | Heading or label, no claim | kept |
| 116 | Works on UF/IFAS's Assessment of Non-native Plants. | `docs/experts/EXPERTS.md`; `tests/experts.test.ts:27` | kept |
| 117 | I didn't ask to quote this researcher, so this is my summary, by role only. | `docs/experts/EXPERTS.md`; `tests/experts.test.ts:27` | kept |
| 118 | Email, Dec 22, 2026. | `docs/experts/EXPERTS.md`; `tests/experts.test.ts:27` | kept |
| 119 | A named variety only counts as safer if it is less likely to spread than its plant, so it can't turn back into the plant or cross with it. | `docs/experts/EXPERTS.md`, my summary; `tests/experts.test.ts:27` | kept |
| 120 | It also has to be easy to tell apart: a variety that looks almost the same as its plant is a red flag. | `docs/experts/EXPERTS.md`, my summary; `tests/experts.test.ts:27` | kept |
| 121 | Most varieties UF has released are fully sterile and easy to tell apart. | `docs/experts/EXPERTS.md`, my summary; `tests/experts.test.ts:27` | kept |
| 122 | What I changed: a named variety, like burning bush ‘Fireball’, now gets the same answer as its plant, when I know the variety or the listing puts it in quotes. | `tests/cultivars.test.ts:22` | kept |
| 123 | For a trade name I don't know, I say it depends on the variety when a law list names the plant. | `tests/live.test.ts:83`; `lib/verdict.ts:334-341` | changed |
| 124 | The only ways out are a list that leaves the variety out itself, or an official assessment showing it is sterile and easy to tell apart, and an assessment only counts in the state that made it. | `tests/cultivars.test.ts:74`, `tests/cultivars.test.ts:81` | changed |
| 125 | The Florida nandina varieties I checked don't pass, so they get their plant's answer, with a link to UF's page. | `tests/cultivars.test.ts:60` | kept |
| 126 | UF/IFAS's nandina variety assessments | Link in `lib/experts.ts` | kept |
| 127 | Dr. Samuel Chan | Heading or label, no claim | kept |
| 128 | Invasive species specialist, Oregon State University Sea Grant. | `docs/experts/EXPERTS.md` | kept |
| 129 | Email, Dec 20, 2026. | `docs/experts/EXPERTS.md` | kept |
| 130 | Dr. Chan told me lists “are only fully effective as part of a layered biosecurity defense.” | `docs/experts/EXPERTS.md`, exact words; `tests/experts.test.ts:35` | kept |
| 131 | A list can't catch bugs, snails or weed seeds riding along in a pot. | `docs/experts/EXPERTS.md`, my summary | kept |
| 132 | What I changed: every clean result now says a list check is not a guarantee. | `tests/honesty.test.ts:44`; `lib/verdict.ts:67` | kept |
| 133 | This page links the U.S. Fish and Wildlife Service's hitchhiker planning (HACCP) and California's invasive species list. | `tests/honesty.test.ts:44`; `lib/copy.ts:146` | kept |
| 134 | Prof. Nicholas Tippery | Heading or label, no claim | kept |
| 135 | University of Wisconsin–Whitewater. | `docs/experts/EXPERTS.md` | kept |
| 136 | Advice about knotweeds. | `docs/experts/EXPERTS.md` | kept |
| 137 | Email, December 2026. | `docs/experts/EXPERTS.md` | kept |
| 138 | Knotweed species and their hybrids are hard to tell apart without a DNA test, and all of them are invasive in North America. | `docs/experts/EXPERTS.md`, my summary | kept |
| 139 | Prof. Tippery told me lumping all three together “would be a good solution.” | `docs/experts/EXPERTS.md`, exact words; `tests/experts.test.ts:35` | kept |
| 140 | Not in the app yet: my data still has Japanese knotweed, giant knotweed and their hybrid as three separate plants. | `tests/experts.test.ts:47`; knotweeds are separate rows in `public-data/live/bundle.json` | kept |
| 141 | A state that lists only one can come back clean for the other two. | `tests/experts.test.ts:47`; knotweeds are separate rows in `public-data/live/bundle.json` | kept |
| 142 | If one of them is on your state's list, treat all three the same way. | `tests/experts.test.ts:47`; knotweeds are separate rows in `public-data/live/bundle.json` | kept |
| 143 | Dr. Bethany Bradley | Heading or label, no claim | kept |
| 144 | Invasion ecologist, University of Massachusetts Amherst. | `docs/experts/EXPERTS.md` | kept |
| 145 | Email, Dec 21, 2026. | `docs/experts/EXPERTS.md` | kept |
| 146 | “We need more projects like this to help people learn about invasive species” | `docs/experts/EXPERTS.md`, exact words; `tests/experts.test.ts:35` | kept |
| 147 | Dr. Bradley told me to also look at plants regulated in the states next to yours, and pointed me to a site for picking native plants in the Northeast. | `docs/experts/EXPERTS.md` | kept |
| 148 | Not in the app yet: an answer covers only the state you pick and the federal list, so look up the states next door too. | `tests/experts.test.ts:47`; `lib/verdict.ts:30` takes one state | kept |
| 149 | The Northeast native plant site is linked here. | `tests/experts.test.ts:47`; `lib/verdict.ts:30` takes one state | kept |
| 150 | Climate-smart native plants for the Northeast | Link in `lib/experts.ts` | kept |
| 151 | Sources | Heading or label, no claim | kept |
| 152 | 6,317 list rows from 85 lists: the federal noxious weed list (7 CFR 360.200) and lists for 48 states and Washington, D.C. | `public-data/live/bundle.json`, recount in `docs/story/NUMBERS.md` | kept |
| 153 | Each row comes from the law, a state page, or the page of the council or group that keeps the list. | `public-data/live/bundle.json` (`source_url`). Some lists are the council's or weed council's page, not a law | changed |
| 154 | It keeps its link, the date the list prints, and the day I read it. | `tests/live.test.ts:67` | kept |
| 155 | 2,320 rows come from lists that print no date, so those say “no date printed” and the day I read them. | `public-data/live/bundle.json`, recount in `docs/story/NUMBERS.md` | kept |
| 156 | Every answer that a list flags shows its row with that link and those dates. | `tests/counts-and-dates.test.ts:52` | kept |
| 157 | “Not on any list” and “Can't tell” answers have no row to show. | `tests/review-040.test.ts:134` | kept |
| 158 | Lists checked Dec 20 to 23, 2026. | `public-data/live/bundle.json` (`read_on`) | kept |
| 159 | On Dec 23, 2026 Claude compared what I first read from the lists with the app's rows and found at least 135 entries, from 43 of the lists, that had never made it in. They are in now. | `docs/source-audit/dropped.json` (135 with `covered` false, from 43 of the lists), `data/audit-fixes.json`, `tests/audit-fixes.test.ts`; `missing_lists.WI` in the bundle | changed |
| 160 | In the lists I loaded, two things can still be missing: the 41 plants that join Wisconsin's list on January 1, 2027, and any plant my first read of a list skipped. So the app can still miss a listed plant, or say it is only on an advice list when a law list names it too. | `docs/source-audit/dropped.json` (135 with `covered` false, from 43 of the lists), `data/audit-fixes.json`, `tests/audit-fixes.test.ts`; `missing_lists.WI` in the bundle | changed |
| 161 | See the plant listing data: listed plants I found for sale online in Minnesota, California, Oregon and Washington, with the files to download. | `app/data`; `data/research/stats.json` | kept |
| 162 | What I check in each state | Heading or label, no claim | kept |
| 163 | I check the federal list everywhere. | `lib/verdict.ts:30` | kept |
| 164 | Arizona and Massachusetts get the federal list only, because I couldn't read their current official lists. | `data/state-lists.json` (`not_loaded`): the sites refused my reader | changed |
| 165 | Seed laws aren't counted here. | `tests/state-lists.test.ts:193` | kept |
| 166 | See all 50 states and Washington, D.C. [table: one row per state] | Table built from `public-data/live/bundle.json`; `tests/state-lists.test.ts:193` | kept |
| 167 | Lists I don't have yet | Heading or label, no claim | kept |
| 168 | Alabama: noxious weed list (not fetched) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 169 | Arkansas: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 170 | Colorado: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 171 | Connecticut: noxious weed list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 172 | Hawaii: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 173 | Idaho: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 174 | Indiana: noxious weed list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 175 | Kansas: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 176 | Kentucky: invasive council list (not fetched) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 177 | Louisiana: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 178 | Maine: invasive council list (not fetched) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 179 | Minnesota: separate list of prohibited water plants (not loaded) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 180 | Mississippi: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 181 | Nevada: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 182 | New Mexico: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 183 | Oklahoma: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 184 | Oregon: invasive council list (roster unavailable) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 185 | Rhode Island: noxious weed list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 186 | Tennessee: noxious weed list (not fetched) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 187 | Utah: invasive council list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 188 | Washington, D.C.: noxious weed list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 189 | Wisconsin: noxious weed list, partly loaded (41 plants start on January 1, 2027) | `public-data/live/bundle.json` (`missing_lists`) | changed |
| 190 | Wyoming: noxious weed list (no verified direct roster) | `public-data/live/bundle.json` (`missing_lists`) | kept |
| 191 | Native swaps | Heading or label, no claim | kept |
| 192 | Swaps come from USDA PLANTS: I only suggest a plant USDA lists as native to your state, and never one that is on your state's lists. | `lib/actions.ts:26`; `tests/review-070.test.ts:50` | kept |
| 193 | I don't check sun, soil or water needs, so I don't claim a swap fits your yard. | `lib/actions.ts:26` (swaps use only native state and the lists); `components/verdict/VerdictCard.tsx:59` | changed Dec 24 (job 700): the old line said "USDA doesn't publish sun or soil needs". USDA PLANTS does publish them for some plants (its Characteristics tab, e.g. deerbrush, CEIN3, has Shade Tolerance and soil texture), so the old line was wrong |
| 194 | Limits | Heading or label, no claim | kept |
| 195 | Lists change, and I may be behind. | Advice, no claim | kept |
| 196 | This is not legal advice. | Advice, no claim | kept |
| 197 | Check the linked source before you act. | Advice, no claim | kept |

## Changes after this check (job ck8 030, Dec 23 2026)

The counts and rows above are job 020's. These lines of the write-up changed after it:

| Line | What changed | What proves it |
|---|---|---|
| 38 | Link added to Pennsylvania's quote; words unchanged | The quote is on the [department's page](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists), word for word |
| 39-40 | A link for each tree; "USDA lists as native to California" stays | Each link is the tree's USDA page. I looked at Pacific dogwood's: its map shades California "Native". USDA's [state-level map data](https://apps.geo.fpac.usda.gov/nrcs-geodata/rest/services/land_use_land_cover/plants/MapServer/4) labels all 5 trees "Native" in California |
| 51 | Link added to the CrackleHacks page | `docs/RULES.md:11` (read signed in). The page blocks scripts, so it wasn't opened again in this job |
| 67 | RISCC's viewer "lists the states and Canadian provinces that regulate it" | Its [own page](https://www.riscctools.org/regulatory-visualization/), opened Dec 23 |
| 67 | "13 countries and blocs" now confirmed | The database's [method page](https://regulatedplants.unu.edu/method/), opened Dec 23 |
| 67 | New: "For 13 states so far, the card shows the state's own words about sales right there." | States with a `sale_quote` on a `sale_ban` row in `public-data/live/bundle.json`. For Texas the words come from [Cornell's copy of the rule](https://www.law.cornell.edu/regulations/texas/4-Tex-Admin-Code-SS-19-300) |
| 67 | New: "And it helps you fix your cart with native plants, when I have a swap." | `lib/actions.ts:26` |
| 67 | New: "RISCC links a sheet with the states' wording too, and its view is wider: it shows all the states at once, and mine checks one state at a time." | RISCC's page and the [sheet](https://docs.google.com/spreadsheets/d/1XdmtsDxd4A3fURZixemEsAvCmYQ8_XM9d10WezWCWlg/edit) it links (tab "Reg.Level Definitions", it has Pennsylvania's sentence); `lib/verdict.ts:30` takes one state |
| 170 | Link added to [Cornell's copy](https://www.law.cornell.edu/regulations/oregon/Or-Admin-Code-SS-603-052-1200) of Oregon's rule | The state's own page can ask visitors to prove they're human. The copy has the sale ban and the "agricultural seed" exemption |

## Plain wording (job ck8 040, Dec 23 2026)

Only the wording changed on these lines. The file has the same number of lines, so the rows above still point to the right place, except that the two
sentences on lines 198 and 199 swapped order. Three changes say something the old line didn't:

| Line | What the new words add | What proves it |
|---|---|---|
| 70 | You press "Check this page" | Line 48; `extension/src/popup.ts:23` |
| 191-192 | The swap needs "a native swap for it", and the shop check covered 6 shops | Lines 78-79 and 17 |
| 205 | The app says "Can't tell" when it can't match a name to one plant, and it still gets some wrong | Lines 74-75; the wrong answers are on lines 128, 130 and 131 |

The other lines: 17, 57, 71, 76-77, 80, 89, 95-96, 111-112, 193-194, 198-199, 203, 204 and 206. The tagline (line 5) stays as it is, because it's in the recorded voice and the video captions.

## After the source audit's fixes (job ck7 030, Dec 23 2026)

The list data changed, so the numbers did too. The rows above now show the new words. The "What changed" lists near the top are history, so they keep
the numbers of their day.

| Where | Was | Now |
|---|---|---|
| Tagline, write-up lines 5 and 22, video line 1 | 517 (265 on a law list, 252 advice only) | 533 (268 and 265) |
| Write-up lines 85 and 103, /method | 6,150 rows, 1,345 plants | 6,317 rows, 1,392 plants |
| Write-up line 105 | Every plant is matched to a USDA symbol | Almost every one; 36 have no USDA page of their own |
| Write-up line 211, README line 22, /method | At least 135 entries are missing | They're in; 41 Wisconsin plants that start January 1, 2027 are not |
| /method | 2,348 rows with no printed date | 2,320 |
| Write-up lines 27, 130, 131 and 152, /method | The app's reader on set 1: 64 / 12 / 24, extension 59 / 12 / 29 | 64 / 14 / 22 and 59 / 14 / 27, scored again on the new names |
| Tests | 738 in 39 files | 832 in 40 files |

New sentences:

| Where | Sentence | What proves it |
|---|---|---|
| Write-up line 153, /method | All 14 wrong answers are the right plant under an older Latin name (Japanese knotweed, Brazilian peppertree, water hyacinth) | I compared the answered name with the key's name on each of the 14; the newer name is a synonym of the same plant in `public-data/live/bundle.json` |
| Write-up line 153, /method | Plants and names were added after the real-title test, and it hasn't been run again | `public/benchmark/shop-titles.json` names commit eac9168; the names changed in db86449 |

Not moved: 85 lists, 48 states and Washington, D.C., 13 states with a quoted sale ban, the shop audit (6 of 74, 3 of 38) and the seller study.

## Second read after the merge (job ck8 050, Dec 23 2026)

Fresh readers checked the text against the new data. No headline number changed.

| Where | What changed | Why |
|---|---|---|
| Write-up line 81, Q&A 14 (spoken) | The report is for plants on a law list, "except New Jersey's for now" | `lib/actions.ts:84` gives no report while New Jersey's start dates aren't matched |
| Write-up line 110 | More than half of the 1,928 swap lists are for a plant that state doesn't flag | `verdictFor` flags the plant in 848 of them |
| Write-up line 211 | "my first import had left out" | The first read had them; the import lost them |
| Write-up line 228, /method | A list can leave varieties out itself; a new trade name gets "Depends on the variety" only from a law list | Pennsylvania exempts ‘Fine Line’ buckthorn; Wisconsin's burning bush row leaves out every named variety but ‘Nordine’ |
| /method, Dates | The date is shown next to the answer, not instead of it | Asian loeseneri bittersweet in Wisconsin |
| /method, Sources | "In the lists I loaded, two things can still be missing" | Whole lists I don't have are named further down the page |
| /method, set 1 | The run date is the Pacific day, Dec 23 | The file's time is UTC, so the page was printing Dec 24 |
| /audit | "Claude read each state's own selling rule" | It said "I read"; write-up line 155 already said Claude |
| Write-up line 74, README line 17, /method | For 77 plants on Indiana's list, that list's line says "a state rule may apply" instead of "advice, not a law" | Indiana's page cites a state rule for them (`data/audit-fixes.json`, `cites_rule`; `lib/copy.ts:52-55`) |
| Q&A 1 (spoken) | "advice, not a law", except in Indiana, where the page sometimes cites a state rule | Same 77 plants |
| Test totals | 832 in 40 files, was 825 | Indiana and broad-name tests (`tests/audit-fixes.test.ts`) |

## Watch-list plants left out of the headline (job ck7 040, Dec 23 2026)

Cal-IPC says its watch plants "are not currently invasive in California", so the California number doesn't count plants that are only there. The rows above show the new words.

| Where | Was | Now |
|---|---|---|
| Tagline, write-up lines 5 and 22, video line 1, home page | 533 (268 on a law list, 265 advice only) | 457 (268 and 189), and 76 watch-only plants left out |
| Write-up line 77, the demo shop's butterfly bush card in California | "On California's invasive list (advice, not a law)" | "On California's invasive plant watch list (advice, not a law)" |
| Home page | "84 more are only on the federal list"; "Scotch broom is one of them" | "84 more count because of the federal list" (2 of the 84 are on the watch list too); "Scotch broom is one of the 457" |
| README line 17 | A council list is called advice, not a law | The same, and a plant that is only on California's watch list is called that |
| /method | No line about the watch list | One line on what it means and that 76 plants aren't counted; the coverage note says so too |
| Q&A | 20 questions | 21: why watch-list plants aren't counted |
| Test totals | 832 in 40 files | 840 in 41 files (`tests/california-count.test.ts`) |

Not changed: video line 10 ("butterfly bush is on an advice list, not a law"). A watch list is advice, so it's still true.

## Wording fixes after the watch-list job (job ck2 220, Dec 23 2026)

No headline number and no video line changed.

| Where | Was | Now |
|---|---|---|
| Write-up line 23, Q&A 11 and 21, `CLAIMS.md`, `NUMBERS.md` | "the other 189 are only on advice lists" | "the other 189 have no line of their own on a law list": for 4 of them a law list has a line for the species or whole genus, and the app shows that law list |
| Write-up line 23, /method, Q&A 22 (new) | Nothing about whose advice it is | 35 of the 189 are there only because of the state agriculture department's own weed ratings, which it says "are not laws, but are policy guidelines". /method and the write-up add that A-rated pests can't enter the state |
| Gallery card 05 and its caption | 189 "Named only on other lists" | 189 "No line of their own on a law list" |
| Home page, under the state picker | "457 plants on 4 official lists" | "457 plants on 4 lists (3 from government, 1 from the California Invasive Plant Council)". Other states just say how many lists |
| Tree of heaven's swap note (site and extension) and /method, the link to Dr. Huebner's study | "soil under decomposing tree of heaven wood held back seedlings for at least 18 months" | "in greenhouse pots, soil from under tree of heaven wood that had rotted for 18 months lowered sprouting and growth for 2 of 3 native plants" |
| Sugargum's card in California | "Syzygium nervosum", a different tree that USDA files the name under | "Eucalyptus cladocalyx", the plant Cal-IPC lists. The California counts didn't change |
| Write-up line 105 | 36 have no USDA page of their own | 37, with sugargum |

## After the list fixes (jobs ck8 710 and 720, Dec 23 2026)

The headline (457) and the video lines didn't change. The lists name *Prosopis articulata*; the app had filed those 6 rows under velvet mesquite, a different plant.

| Where | Was | Now | What proves it |
|---|---|---|---|
| Write-up line 103 | 1,392 plants | 1,390 | Distinct `usda_symbol` in `public-data/live/bundle.json`. Velvet mesquite, *Lepidium pubescens* and the group record *Coronilla* came off; *Prosopis articulata* went on |
| Write-up line 105 | 37 have no USDA page of their own | 38, with *Prosopis articulata* | `usda_symbol` starts with `x-` |
| Write-up line 153, /method, the real titles | Plants and names were added after the test | Also says I made small fixes to the reader | `lib/clean.ts` (quantities like "x2") and `lib/shared-names.json` (bare names like "Barberry") changed after commit eac9168 |
| Judge Q&A, the made-up titles | "I haven't changed its code since" | Names the two fixes, and that the scores came out the same | `public/benchmark/app-dev.json` and `app-heldout.json`, run again on reader commit f49d1ff (Dec 24, after the shared-name fix): 89 / 0 / 11, 64 / 14 / 22 and 59 / 14 / 27, as before |
| Test totals | 845 in 41 files | 991 in 46 files (983 in 45 before the three Dec 24 branches were joined) | my own run |
