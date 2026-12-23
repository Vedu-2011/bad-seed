# Bad Seed — Devpost write-up (draft, ck6 060, Tue Dec 22 2026)

> Draft for the planner. Every number is traced in `docs/story/NUMBERS.md`. Rubric fit: `docs/story/RUBRIC.md`.
> Dec 23 (ck1 070): everything below is true on branch `next`. The live site matches it only after next is merged to main,
> so merge before pasting. Then remove this box and the `[VEDHANTH: ...]` slot if he has no line.

**Name:** Bad Seed

**Tagline (15 words):** 517 plants are listed noxious or invasive in California. I catch them on shop pages.

*(517 = 435 distinct plants on California's own lists plus 82 that are only on the federal noxious weed list, as the home page counts them. So don't write "on California's lists"; see NUMBERS.md. Old tagline, no number: "Catches banned and invasive plants on the shop page, using 77 state and federal lists.")*

*(Other option, 12 words: "My extension catches banned plants before you buy, then swaps in natives." — no number, so second choice.)*

---

**Bad Seed is a Chrome extension for anyone buying plants online. It tells you, right on the shop page, if a plant is banned or
on an invasive list in your state. Theme: Plants.**

Amy Morey, a research associate at the Minnesota Invasive Terrestrial Plants and Pest Center, wanted to see how easy it is to buy
invasive plants online and have them shipped to Minnesota. About 80% of the invasive plants she and other researchers looked at
could be bought online, including many that are regulated in Minnesota
([CBS Minnesota, Apr 23 2025](https://www.cbsnews.com/minnesota/news/dangers-buying-invasive-plants-online)).
I checked 6 online plant shops myself: **6 of 74 listings whose pages name a regulated plant leave open a state where that
state's sale ban is in force today.**

[VEDHANTH: 1–2 sentences, why you built this. Only things you really did or said.]

## Try it in 60 seconds
| | What to do | Link |
|---|---|---|
| 1. No install | Open the made-up demo shop and click a plant. The Bad Seed card shows up. Change the state in the card. | https://bad-seed.vercel.app/demo-shop |
| 2. The real extension | Download the zip, unzip it, open `chrome://extensions`, turn on Developer mode, click "Load unpacked", pick the folder. Open any plant page, click the Bad Seed icon, pick your state, press "Check this page". | https://bad-seed.vercel.app/bad-seed-extension.zip |
| 3. Paste a list | Paste up to 50 plant names, one per line, pick a state, press "Check my plants". | https://bad-seed.vercel.app |
| How it decides | Every word it uses, the accuracy test, every source and date. | https://bad-seed.vercel.app/method |
| Shop audit | The 6-shop check behind the number above, with the counts as JSON. | https://bad-seed.vercel.app/audit |

Code: https://github.com/Vedu-2011/bad-seed (public). No sign-in anywhere.

## Inspiration
**Shops still sell plants that the buyer's own state bans, and nobody at the checkout tells you.**
Researchers at UMass Amherst found 61% of 1,285 invasive plants in the U.S. still for sale
([Beaury, Patrick & Bradley 2021](https://doi.org/10.1002/fee.2392)), at 1,330 nurseries, garden centers and online retailers
([ESA press release](https://esa.org/?p=43430)). Online, a plant can ship to a state where it's illegal to sell.
The rule is different in every state, and the lists are spread over dozens of state websites, PDFs and laws. As Michigan
ecologist Jo Latimore told Bridge Magazine, asking people to look up their state's laws before they buy a plant is
"a lot to ask of a consumer" ([Bridge Michigan, 2019](https://www.bridgemi.com/michigan-environment-watch/invasive-plants-choke-michigan-waters-so-why-can-anyone-order-them)).
So I built the thing that looks it up for you, on the page where you're about to buy.

## What it does
**You open a plant at any online shop. Bad Seed reads the plant name on the page, matches it to one scientific name, and checks
your state's lists. Then it tells you in plain words, with the source.**
- **The words follow the law.** It says "Banned from sale" only when the state's own law has a line that stops sales, and it
  quotes that line (11 states so far). A state noxious weed list that's law gets "On the noxious weed list". A council or
  advisory list gets "On the invasive list (advice, not a law)". If a name could be more than one plant, it says "Can't tell"
  and shows each possibility. It never guesses.
- **Same plant, different state, different answer.** Butterfly bush on the demo shop: in California it's "On California's
  invasive list (advice, not a law)". Switch to Oregon: "On Oregon's noxious weed list".
- **Fix my cart.** One click swaps each flagged plant for plants USDA lists as native to your state, and never one that's on
  your state's lists. Copy the new list. It never touches the shop's real cart.
- **Report this listing.** For plants on a law list, it writes a ready-to-send note to the state agriculture office, with the
  exact list row and the page link. You send it from your own email; the app never sends anything. The office address is filled
  in for California, Oregon and Washington, where I read it on the state's own page.
- **Paste a list.** The web app checks up to 50 plants at once, with the same code.
- **Every flagged answer shows its list, link and date.** 5,823 list rows from 77 lists: the federal noxious weed list
  (7 CFR 360.200) and 45 states (Kentucky's and Louisiana's only cover weed seeds in seed sold for planting, so 43 states have lists that can flag a plant). Lists checked Dec 20, 2026.
- **Private.** The extension reads only the page you have open, on your computer. It doesn't open other pages, click, or send
  anything anywhere.

**Judge's map**
| Criterion | Where to look |
|---|---|
| Creativity & Innovation | The card on the shop page; switch the state and the words change with the kind of list |
| Technical Implementation | Name reader + 77 lists in one model; held-out test vs exact-name baseline (table below); 200 automated tests |
| Impact & Sustainability | Fix my cart (native swaps), Report this listing, the shop audit, expert advice that changed the app |
| Design & Presentation | One calm card, plain words, the Try-it box, `/method` explains every word |

## How I built it
**The hard part is turning a messy shop title like "Butterfly Bush #2 container" into one plant, then saying exactly what one
state's law says about it.**

Research and planning (reading state rules, choosing the idea, writing test cases and the list index) happened before Dec 20. All code and all data processing were built Dec 20–30. First commit: Dec 20, 2026, 11:09 AM PT.

1. **Lists.** I collected 77 lists from state and federal sources: state noxious weed laws, state invasive-plant councils, and the
   federal noxious weed list. Each row keeps its source link, the date printed on it, and what it legally does (sale ban, on a
   law list, advice only, seed law). That's 5,823 rows tied to 1,714 USDA plants.
2. **Names.** Every plant is matched to the [USDA PLANTS database](https://plants.usda.gov) symbol, with its synonyms and common
   names. The name reader strips sizes, pot numbers and prices, handles "Barberry, Japanese" style names, and says "Can't tell"
   when a name fits more than one plant.
3. **Verdicts.** One pure function decides the verdict for (plant, state). The website and the extension run the same code: the
   extension bundles the data at build time, so checks happen on your computer.
4. **Native swaps.** From USDA PLANTS native ranges: 45 states, 1,768 plant-and-state swap lists. A swap is never on that
   state's lists.
5. **Shop audit.** A polite crawler (robots.txt obeyed, one request every 2 seconds, no logins, no orders) read 15,465 listings at
   6 shops on Dec 20, 2026. 2,181 matched a USDA plant. Then I opened each matching product page, kept it only if the page names
   the same species, and read each state's own rule about selling it. The app, the audit page and this write-up name no shop. The anonymized counts are in the repo (`public/data/audit-public.json`); the crawler and
   audit scripts live in my separate data folder. [PLANNER: publish them, or keep this line]
6. **Tests.** 200 automated tests (Vitest), including every review bug turned into a test.

**No AI runs in the app or the extension.** Code makes every match and every verdict. (The shop audit's name reader has an
optional Claude step; it was off for the scored test below.)

**How AI helped me build it.** I designed the app, chose the rules (like "only say banned when the law says so") and checked the
results. Claude Code wrote most of the code from my plans, in several parallel lanes. OpenAI Codex reviewed my changes;
its review of the comma parser alone ran 9 rounds. Planning documents were written before Dec 20; all code was written during the
event (first commit Dec 20, 2026, 11:09 AM PT).

**Results**
| Test | Right | Wrong | Can't tell |
|---|---|---|---|
| Name reader, 100 made-up shop titles it never saw (one run, AI off) | **67** | 15 | 18 |
| Plain exact-name matching, same 100 titles | 12 | 0 | 88 |
| Shop audit (6 shops, read Dec 20 2026) | 6 of 74 listings that name a regulated plant leave open a state where its sale ban is in force today (Italian arum, butterfly bush, Scotch broom; CA, OR, WA), at 3 of 6 shops | | |

That held-out test scored the shop audit's name reader. The paste box and the extension use their own matcher on the same USDA
name list, and this test didn't score it. I tuned on a different set of made-up titles, so I don't count that score.

## Challenges I ran into
- **"Banned" is a legal word.** Most lists are advice, not law, and even a noxious weed list doesn't always stop sales. I had to
  read each state's rule and keep the words honest: "Banned from sale" appears for only 11 states, each with the quoted line.
- **Comma names.** "Barberry, Japanese" is one plant; "Burning bush, Scotch broom" is two. Codex kept finding new edge cases for 9
  review rounds. When a line could go either way, the app now asks instead of guessing.
- **Shop rules.** 4 of the 10 shops whose Terms I read forbid bots, and I couldn't read 2 more. So the extension only reads the
  one page you opened, the demo uses a made-up shop, and the audit names no shop.
- **Report addresses.** I only fill in an office email when I read it on the state's own page. That's 3 states so far
  (California, Oregon, Washington). For the rest, the draft links the list's source and you add the address.

## Accomplishments that I'm proud of
- A real number from real shop pages: **6 of 74** listings that name a regulated plant leave open a state where its sale ban is in
  force today. And the fair side: **32 of 74** are blocked by the seller in every state where the plant is on a law list.
- **67 right vs 12** for plain name matching, on names the reader never saw.
- Three experts' advice changed the app within days (below).

## What I learned
- A list is not a law. Getting the words right mattered more than any feature.
- "Can't tell" is a feature. A wrong "safe" answer is worse than an honest "I don't know".
- Test on names you never tuned on, or the score lies to you.

## What's next
- Read the report office for more states (right now 3 have an email filled in).
- Publish the extension on the Chrome Web Store so people don't need Developer mode.
- Re-read the lists on a schedule; the date on every answer already shows when they were checked.
- Write up the shop audit with the scientists who helped, and share the anonymized data.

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
assessment list (like UF/IFAS's) documents that cultivar as sterile and easy to tell apart. For a trade name I don't know, the app says
"Depends on the variety" when a list names the plant.

**Dr. Samuel Chan, invasive species specialist, Oregon State University Sea Grant,** told me lists "are only fully effective as
part of a layered biosecurity defense." **What I changed:** every clean result now says a list check is not a guarantee, because a
list can't catch bugs, snails or weed seeds riding along in the pot.

**Not in the app yet.** Prof. Nicholas Tippery (University of Wisconsin-Whitewater) told me knotweeds and their hybrids are hard to
tell apart without DNA, and that lumping all three together "would be a good solution." Dr. Bethany Bradley (University of
Massachusetts Amherst) told me to also check the states next door. `/method` says plainly that neither is built.

## Built with
TypeScript · Next.js 16 · React 19 · Zod · Chrome Extension (Manifest V3) · esbuild · Vitest · Python (data and audit scripts) ·
Vercel · USDA PLANTS Database · 7 CFR 360.200 federal noxious weed list · state noxious weed laws and state invasive-plant
council lists for 45 states (each one linked in the README) · Claude Code (built most of the code from my plans) · OpenAI Codex
(code reviews)

## Links
- Site: https://bad-seed.vercel.app
- Demo shop (made up, not a real store): https://bad-seed.vercel.app/demo-shop
- Extension zip: https://bad-seed.vercel.app/bad-seed-extension.zip
- How it decides: https://bad-seed.vercel.app/method
- Code: https://github.com/Vedu-2011/bad-seed
- Video: [after recording]

Not legal advice. Check with your state agriculture office before you buy or sell.
