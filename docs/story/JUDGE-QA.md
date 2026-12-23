# Judge Q&A: the 10 hardest questions about Bad Seed

**Numbers checked at 66b6eee** (branch `ck3-research-2`). First version: the Minnesota fix hasn't landed yet, so numbers and lines get checked again after it does. Line numbers are for that commit. If the data changes, check them again before using this page.

Each answer is meant to be said out loud in well under a minute. The proof under it is for looking up, not for reading out.
In the proof lines, `stats.json` means `data/research/stats.json`, and "bundle" means `public-data/live/bundle.json`, the data the site and the extension both use.

---

## 1. How do you know a plant is really banned?

**Say:** "I only say 'Banned from sale' when I have a quoted line that bars or limits selling the plant, from the state's rule or an official page about it, and the card shows you that line. Right now that covers 12 states. If a law list I've loaded names the plant but I have no sale line, I just say it's on that list. If the only list I have is advice, I say 'advice, not a law'."

**Proof**
- The words for each kind of answer: `lib/copy.ts:9` (banned), `lib/copy.ts:10` (law list), `lib/copy.ts:13` (advice).
- A row marked as a sale ban with no quoted law line can't load (`lib/schema.ts:36`), and the wording code drops it to "law list" anyway (`lib/copy.ts:77`).
- The quote is what the card prints: `lib/verdict.ts:76`.
- Test: "never says banned from sale without a quoted line, even if the row claims it", `tests/verdict.test.ts:37`.
- Where the quotes come from (`sale_quote_where` in the bundle): the rule's own text for AR, FL, MS, NH, OH, TX (Texas from Cornell's copy of the rule); an official page or list that explains the rule for CT, ME, MT, NY, PA, UT.
- The 12 states, counted from the bundle (rows with `legal_effect: sale_ban` and a `sale_quote`): AR, CT, FL, ME, MS, MT, NH, NY, OH, PA, TX, UT.
- All 6,088 list rows in the bundle by `legal_effect`: 535 sale ban, 2,421 on a law list, 9 allowed with rules, 3,123 advice.

**If they push:** Not every quote is a flat ban. Florida's says the plant "shall only be sold out of state upon approval", and Mississippi's has "except under special permit". The answer can also be too weak: where I haven't loaded the weed-law list, a banned plant can read as advice (question 7). And Oregon's and Washington's quarantine rules do bar sales, but the checker only says "On Oregon's noxious weed list", because I haven't loaded a quoted sale line for those two. I'd rather be too weak than say "banned" without a line to show. Also, the card starts every quote with "The law says", even when I quoted an official page about the law. Each row links its source, so open it and show them.

---

## 2. How often is the checker wrong?

**Say:** "I can't give you one error rate for the extension, because I haven't scored it on a big set of real pages. The name reader from my shop audit got 88 right, 0 wrong and 12 'Can't tell' on 100 sealed made-up titles, but 15 wrong on an earlier set. In my listing data, a second AI reader checked 51 of 500 rows and found a mistake in 4, and the 20 rows I reloaded from the live shops all matched. I also know one bad spot: in Minnesota it says 'advice' for 52 of the 55 plants the state bans or restricts."

**Proof**
- Name reader, sealed set: `public/benchmark/resolver-frozen-sealed-v2.json`, keys `right`, `wrong`, `cant_tell`. The earlier set: 67 right, 15 wrong, 18 "Can't tell" (`public/benchmark/resolver-heldout.json`). Both are on the /method page.
- Those two tests did not score the paste box or the extension, which use their own matcher: `docs/story/DEVPOST.md:122`.
- What the extension does have is a fixed test on 10 cut-down real product pages: 8 are read as the right plant, and 2 say "Can't tell" (`tests/extension/pages.test.ts:38`, `tests/extension/pages.test.ts:56`). Ten pages I built against is a safety check, not an error rate.
- Rows checked against saved pages: `data/research/recheck.json`, keys `rows_checked` (14 + 37), `rows_total` (136 + 364), `rows_with_an_error` (0 + 4). That is 8%, with a 95% interval of 3% to 19% (`data/research/methods-note.md:53`). The rate is from before I fixed them.
- All 36 rows that met the three counting tests were read again too: 5 had a mistake, and none changed which rows count (same file, `counted_rows_checked`, `counted_rows_with_an_error`).
- Live check: `data/research/recheck2.json`, `rows_checked` 20, `counted_rows` 32, every `outcome` is "same". It was 1 to 3 hours later, and it can't find plants I missed.

**Don't say:** "The checker is 92% right." The row check is about my listing data, not the checker. The readers were Claude, an AI, and no botanist has checked the plant names (`data/research/methods-note.md:59`).

---

## 3. Why are Oregon and Washington ranges, not one number?

**Say:** "Each state's rule has one exemption I can't settle by myself. Oregon lets 'agricultural seed' through, and 2 of the 3 plants I found there are sold as tree or shrub seed, so it's 1 to 3. The only fennel Washington exempts is the bulbing kind, and some pages don't say which kind they sell, so it's 4 as I read it, or 3 if the state exempts all of it. I'd rather show you both numbers than pick the bigger one."

**Proof**
- `stats.json`, Oregon: `plants_counted` 3 of `listed_plants` 133; `open_question.plants_low` 1; `open_question.plants` Ailanthus altissima and Cytisus scoparius.
- `stats.json`, Washington: `plants_counted` 4 of `listed_plants` 132; `open_question.plants_low` 3; `open_question.plants` Foeniculum vulgare.
- Why, in full: `data/research/CODEBOOK.md:132`. Oregon's seed law wording: `data/research/CODEBOOK.md:150`. Fennel: `data/research/CODEBOOK.md:175`.
- Tests: `tests/research.test.ts:65` and `tests/research.test.ts:71`.

**If they push:** The range covers only that one question. A stricter or looser reading of shipping moves the counts more. Oregon would be 1 or 16, and Washington 3 or 14 (`if_exclusion_lists_not_counted`, `if_general_us_shipping_counted`).

---

## 4. Why don't you add the four states into one big number?

**Say:** "Because it would count the same thing more than once. It's the same 19 sellers in every state, and one listing can count in more than one state. The lists also do different jobs: Oregon's and Washington's rules bar sales, but being on California's list isn't a sales ban by itself. So I give you each state on its own: 6 of 62 in Minnesota, 3 of 175 in California."

**Proof**
- `stats.json`: `sellers_checked` 19; Minnesota `plants_counted` 6, `listed_plants` 62; California `plants_counted` 3, `listed_plants` 175.
- The overlap is real: tree of heaven (*Ailanthus altissima*) is a counted plant in Minnesota, California, Oregon (`states[].plants`).
- The rule is written down in `data/research/CODEBOOK.md:187` and `data/research/methods-note.md:18`.
- What each list does: `data/research/CODEBOOK.md:146` (California), `data/research/CODEBOOK.md:148` (Oregon), `data/research/CODEBOOK.md:154` (Washington).
- Minnesota's 6 are not all banned: 2 are "specially regulated" and can still be sold with rules (`plants_counted_by_kind`).

---

## 5. What does "Can't tell" mean? Isn't that just failing?

**Say:** "It means I couldn't match the name to exactly one plant, so I won't guess. If I see that a name fits a few plants, I show what each one is in your state, and on the website you can pick one. Some loose names still get read as just one plant, so check the scientific name on the card. A wrong 'you're fine' is worse than an honest 'I don't know'."

**Proof**
- The rule in code: no single plant means "Can't tell", with up to 4 possible plants listed (`lib/verdict.ts:194`, `lib/verdict.ts:174`).
- The extension card lists the possible plants as text and has no pick button yet (`lib/verdict.ts:197`).
- A loose name read as one plant: type "Bittersweet" for New York and the checker answers for Solanum dulcamara, "not on any list". Type "Oriental bittersweet" and it says banned from sale. I ran both at this commit.
- Test: "says can't tell for an unknown name, never a guess", `tests/verdict.test.ts:31`.
- Real pages: 2 of the 10 test pages end in "Can't tell", because their botanical name is missing or misspelled (`tests/extension/pages.test.ts:62`).
- It is a different answer from "Not on any list I check" (`lib/copy.ts:14`), and that one carries its own warning: "That is not a guarantee" (`lib/verdict.ts:66`).
- "Can't tell" in the listing data is about shipping, not names: 87 of 500 rows left out because the page didn't settle whether the shop ships there (`rows_by_outcome.shipping_cant_tell`; rows, not plants).

---

## 6. You found sellers offering listed plants. Why won't you name them?

**Say:** "Because I can't show that anyone broke a law, and I don't want people to read it that way. I only read what the pages said on one day, and I never placed an order, so a shop could still block the sale at checkout. The public file numbers the sellers instead, and researchers can ask me for the full version."

**Proof**
- `stats.json`: `seller_names` is "replaced with numbers".
- What the data does not claim: `data/research/CODEBOOK.md:194`. Checkout limit: `data/research/CODEBOOK.md:184`. Full version on request: `data/research/CODEBOOK.md:81`.
- Tests: "gives no seller name or link while the copy is anonymous" (`tests/research.test.ts:147`) and "drops the seller's name, links, quote, cultivar and unknown notes" (`tests/research.test.ts:94`).
- In fairness to sellers: in my separate 6-shop audit, 32 of 74 listings were already blocked by the shop in every state where the plant is on a law list (`public/data/audit-public.json`, `counts.page_blocks_every_listed_state`, `counts.page_confirms_species`).

**If they push:** The numbers are a courtesy, not a lock. Someone could still match a row to a shop by plant and price, and the codebook says so (`data/research/CODEBOOK.md:83`).

---

## 7. Why did the checker call plants "advice" when Minnesota bans or restricts them?

**Say:** "That's a real gap, and a review of my own data turned it up. When I first built the lists, the state's page wouldn't open for my reader without a human check, so for Minnesota the checker only has an advisory council's ratings. So it says 'advice, not a law' for 52 of the 55 plants Minnesota bans or restricts. I've since read the official list for my listing data, and loading it into the checker is the next fix."

**Proof**
- The 55: `data/research/state-lists.csv`, rows for MN, counted by `list_kind`: 17 "Prohibited (eradicate)" + 16 "Prohibited (control)" + 22 "Restricted". Another 7 are "Specially regulated", which makes the 62 on /data.
- I ran all 55 names through the checker (`verdictFor`) with the live bundle: 52 say advice, 1 is on the federal weed list, 1 says "Can't tell" (Thladiantha dubia) and 1 says it's not on any list (Alopecurus arundinaceus).
- Minnesota's rows in the bundle all come from one list, "Minnesota Invasive Species Advisory Council Ratings": 311 rows, all advice.
- The bundle says so itself: `missing_lists.MN` is "No verified direct roster", with the note "The index reports a human-verification challenge."

**If they push:** The card does tell a Minnesota shopper that I don't have the state's weed-law list (`extension/src/content.ts:211`). But a note under a too-weak answer is not as good as the right answer.

---

## 8. What does the extension really do on a real shop page?

**Say:** "Nothing, until you press 'Check this page'. Then it reads the plant name on that one page and checks it on your own computer against the lists I have for your state. If it can read a name, it puts a card in the corner with the answer, and a source for each of those lists that names the plant. It can suggest native swaps or draft a report, but you send the report yourself, and it never touches the shop's cart."

**Proof**
- It runs only on the button press: `extension/src/popup.ts:23`. Its permissions are `storage`, `activeTab` and `scripting`, with no standing access to any site: `extension/manifest.json:6`.
- What it reads: the page's product data, its title, its heading and a labelled botanical name (`extension/src/content.ts:49`). It "never sends anything" (`extension/src/content.ts:3`), and the lists ship inside it (`extension/src/content.ts:15`).
- It prints "I read this as: ..." so you can catch a misread (`extension/src/content.ts:188`), then each list row with a link and its date, or "no date printed" (`extension/src/content.ts:206`, `lib/copy.ts:83`).
- Site and extension share one verdict function: `lib/verdict.ts:28`. Tests compare their answers: `tests/site-ext-agree-1.test.ts`, `-2`, `-3`.
- Report drafts say "I never send it": `extension/src/content.ts:133`. An office email is filled in for 3 states (`lib/offices.ts:7`).
- Tested on 10 saved product pages from 2 shop layouts, cut down and made anonymous: `tests/extension/pages.test.ts:12`.

**If they push:** The card has a button called "Fix my cart". It only suggests plants and copies a list for you (`extension/src/content.ts:122`). My made-up demo shop shows the card without a button press, because the page loads the same script itself (`extension/src/content.ts:2`).

**Don't say:** "It works on every shop." Two layouts are tested. On a page with no readable plant name it says "Can't tell", or shows no card at all (`extension/src/content.ts:238`).

---

## 9. Who would use this, and who would pay?

**Say:** "It's for someone buying a plant online who doesn't know their state's rules, and it's free for them. Nobody pays for it today, and I haven't tested a price. My best guess at a payer is a plant seller, who has to know which states to block: in my audit, 32 of 74 listings were blocked everywhere my law lists had the plant, and 32 left at least one state open. That's a guess, and asking a few sellers is how I'd check it."

**Proof**
- The need: researchers found 61% of 1,285 invasive plants still for sale in the U.S., at 1,330 sellers (`docs/story/DEVPOST.md:53`, `docs/story/DEVPOST.md:54`, with links to the study and the press release).
- Why buyers need help: an ecologist told Bridge Michigan that looking up state law before buying is "a lot to ask of a consumer" (`docs/story/DEVPOST.md:58`).
- Sellers already do some of this: `public/data/audit-public.json`, `counts`, from 6 shops: 32 of 74 listings blocked everywhere (`page_blocks_every_listed_state`), 32 with a listed state open (`page_leaves_a_listed_state_open`), 10 with no state list on the page. "Open" does not mean the sale is banned: a sale ban was in force for 6 of them. It used the lists I had that day, so a missing list can hide an open state.
- There is no evidence of paying users, a price or a pilot anywhere in this repo. Don't suggest there is.

**Don't say:** that the experts who wrote back endorse it or would pay. They gave advice: "Nobody here endorses Bad Seed" (`docs/FEEDBACK.md:5`).

---

## 10. What isn't done yet?

**Say:** "It isn't on the Chrome Web Store yet, so you have to load it by hand. Arizona and Massachusetts only get the federal list, and 23 other places are missing one list; for 9 of them it's the weed-law list, so answers there can be too weak. The lists don't update by themselves, and no botanist has checked my plant matches. Filling in those lists comes first, then scoring the extension on lots of real shop pages."

**Proof**
- Not in the store: the write-up tells people to use Developer mode and "Load unpacked" (`docs/story/DEVPOST.md:39`), and lists the store under "What's next" (`docs/story/DEVPOST.md:155`).
- Arizona and Massachusetts have no rows of their own in the bundle. What I tried is in `data/state-lists.json`, `not_loaded`. Test: `tests/state-lists.test.ts:148`.
- Places missing one list: `missing_lists` in the bundle, 23 entries (AL, AR, CO, CT, DC, HI, ID, IN, KS, KY, LA, ME, MN, MS, NM, NV, OK, OR, RI, TN, UT, WI, WY). For 9 of them it's the weed-law list. When a result there is clean or only advice, the card says which list is missing (`extension/src/content.ts:211`).
- Lists on a schedule: `docs/story/DEVPOST.md:156`. No botanist: `data/research/methods-note.md:59`.
- The extension's matcher isn't scored: `docs/story/DEVPOST.md:123`.
- Report emails: 3 states so far (`lib/offices.ts:7`). Everywhere else you add the address.
- Two ideas from experts aren't built: treating knotweeds as one group, and checking the states next door (`docs/story/DEVPOST.md:180`).
- The four-state listing data is one day, 19 sellers, and no big marketplace (`data/research/CODEBOOK.md:181`, `data/research/CODEBOOK.md:183`).
