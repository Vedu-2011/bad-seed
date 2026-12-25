# Judge Q&A: the 22 hardest questions about Bad Seed

**Numbers and line numbers checked on Dec 23, 2026** (branch `story-line-check`), and again on Dec 25 after four branches were joined (`join-dec25`). The checks I ran by hand in questions 5 and 7 are from earlier that day, at commit 6a2e862. After the data fixes the site's answers were run again and are the same; the extension's weren't run again. If the data changes, check them again before using this page.

Each answer is meant to be said out loud in well under a minute. The proof under it is for looking up, not for reading out.
In the proof lines, `stats.json` means `data/research/stats.json`, and "bundle" means `public-data/live/bundle.json`, the data the site and the extension both use.

---

## 1. How do you know a plant is really banned?

**Say:** "I only say 'Banned from sale' when I have a quoted line that bars or limits selling the plant, from the state's rule or an official page about it, and the card shows you that line. Right now that covers 13 states. If a law-list row in the app names the plant but I have no sale line, I just say it's on that list. If the only list I have is advice, I say 'advice, not a law', except in Indiana, where the page sometimes cites a state rule."

**Proof**
- The words for each kind of answer: `lib/copy.ts:9` (banned), `lib/copy.ts:10` (law list), `lib/copy.ts:13` (advice).
- A row marked as a sale ban with no quoted law line can't load (`lib/schema.ts:39`), and the wording code drops it to "law list" anyway (`lib/copy.ts:92`).
- Indiana is the exception: its council's page also says when a state rule covers a plant (77 plants). I haven't read those rules, so that list's line says "a state rule may apply" and quotes the page (`cites_rule` in `data/audit-fixes.json`).
- The quote is what the card prints: `lib/verdict.ts:77`.
- Test: "never says banned from sale without a quoted line, even if the row claims it", `tests/verdict.test.ts:37`.
- Where the quotes come from (`sale_quote_where` in the bundle): the rule's own text for AR, FL, MS, NH, OH, TX (Texas from [Cornell's copy of the rule](https://www.law.cornell.edu/regulations/texas/4-Tex-Admin-Code-SS-19-300)); an official page or list that explains the rule for CT, ME, MN, MT, NY, PA, UT.
- The 13 states, counted from the bundle (rows with `legal_effect: sale_ban` and a `sale_quote`): AR, CT, FL, ME, MN, MS, MT, NH, NY, OH, PA, TX, UT.
- All 6,317 list rows in the bundle by `legal_effect`: 596 sale ban, 2,496 on a law list, 15 allowed with rules, 3,210 advice.

**If they push:** Not every quote is a flat ban. Florida's says the plant "shall only be sold out of state upon approval", and Mississippi's has "except under special permit". The answer can also be too weak: where I haven't loaded the weed-law list, or I missed an entry on one I did load, a banned plant can read as advice (questions 7 and 18). And Oregon's and Washington's quarantine rules do bar sales, but the checker only says "On Oregon's noxious weed list", because I haven't loaded a quoted sale line for those two. I'd rather be too weak than say "banned" without a line to show. Also, for seven of the 13 states the quote comes from an official page or list about the rule, not the rule itself, so the card says "The state says", not "The law says". Each row links its source, so open it and show them.

---

## 2. How often is the checker wrong?

**Say:** "It often can't tell, and sometimes it's wrong. On 100 real shop titles, the website's checker named the right plant on 15, got 1 wrong, and said 'Can't tell' on 84. An AI wrote the answer key for that test. On 100 made-up titles it got 64 right and 14 wrong, but I'd already seen some mistakes on those, so it isn't a clean test. The worst miss I know of was Minnesota, where 52 of 55 banned or restricted plants came up as 'advice' until I loaded the state's own list, and five other places still have that gap. In my listing data, a second AI reader checked 89 of 872 rows and found a mistake in 11. I also reloaded 40 rows from the live shops. 33 matched outright, and for the other 7, Claude reread the page and kept the first reading."

**Proof**
- Real shop titles: 15 right, 1 wrong, 84 "Can't tell" in the paste box, and 14 right, 1 wrong, 85 "Can't tell" in the extension from the title alone. One run on the frozen reader, Dec 23 2026, before I added the missing plants and names and made small fixes to the reader (not run again since) (`public/benchmark/shop-titles.json`, plan and limits in `scripts/benchmark/shop-titles/README.md`). It got 13 of the 50 titles picked because the shop's text names a listed plant, and 2 of the 50 ordinary ones. 11 of the 100 name no single plant. It gave up on 73 of the other 89. For 10 titles the plant isn't in the app's names, so it couldn't have got those right. The titles come from 8 shops, saved in one night, and AI wrote the answers.
- Made-up titles, set 1: 64 right, 14 wrong, 22 "Can't tell" in the paste box, and 59 right, 14 wrong, 27 "Can't tell" in the extension, on my first test set (`heldout.csv`). Saved in `public/benchmark/app-heldout.json` and shown on /method; I ran it again on Dec 23 after adding missing plants and names. That turned 2 "Can't tell" answers into wrong ones: the app now knows water hyacinth's newer Latin name, but it answers with the older one. 10 of the 100 titles name no single species, so "Can't tell" was right there. The test titles aren't in the repo (`scripts/benchmark/README.md`).
- A judge can repeat this one: the 100 practice titles in `scripts/benchmark/dev.csv` give 89 right, 0 wrong, 11 "Can't tell" (`public/benchmark/app-dev.json`; `tests/app-reader-score.test.ts` runs it every time). I tuned on that set, so it isn't a fair test.
- All 14 wrong answers are the right plant under an older Latin name: Japanese knotweed (5), Brazilian peppertree (5) and water hyacinth (4). My answer key uses the newer name, so they count as wrong.
- Before Dec 23 the paste box got 27 right and 9 wrong on the same made-up titles. The new reader answers many more, and 5 more of its answers are wrong. I froze it before I scored it. Since then I added plants and names, and I made two small fixes: it skips a quantity like "x2" after the name, and it says "Can't tell" for more bare names that could be several plants, like "Barberry". I scored the made-up titles again after those fixes and got the same numbers.
- Don't mix these up with the higher scores on /method. Those are for the shop audit's name reader, a separate program: 67 right, 15 wrong, 18 "Can't tell" on the same titles, and 88, 0 and 12 on a second, sealed set (`public/benchmark/resolver-heldout.json`, `public/benchmark/resolver-frozen-sealed-v2.json`; both are on /method).
- On whole shop pages, not just titles, I have no error rate, only a fixed test on 10 cut-down real product pages: 8 are read as the right plant, and 2 say "Can't tell" (`tests/extension/pages.test.ts:39`, `tests/extension/pages.test.ts:57`). Ten pages I built against is a safety check, not an error rate. On a real page the extension also reads the page's own labels, so its title score is only part of what it does.
- Rows checked against saved pages: `data/research/recheck.json`, keys `rows_checked` (14 + 37 + 38), `rows_total` (136 + 364 + 372), `rows_with_an_error` (0 + 4 + 7). That is 12%, with a 95% interval of 7% to 21% (`data/research/methods-note.md:56`). The rate is from before I fixed them.
- All 95 rows that met the three counting tests were read again too (13 + 23 + 59): 7 had a mistake (0 + 5 + 2). Two changed a count: one New York row left it and one Wisconsin row joined it (same file, `counted_rows_checked`, `counted_rows_with_an_error`).
- Live check, two rounds of 20 rows out of the 91 behind the headline numbers: `data/research/recheck2.json` (all 20 the same) and `data/research/recheck3.json` (13 matched outright; its `settled` key lists the other 7, where Claude reread the page and kept the first reading). It was 0 to 9 hours after the first read, and it can't find plants I missed.
- The Minnesota miss, before and after: question 7.

**If they push:** 84 "Can't tell" is a lot, and it's the biggest thing to fix. I'd rather it says nothing than names the wrong plant: on the real titles it was right 15 times out of 16 when it gave a name. On the made-up ones that was 64 times out of 78, and the other 14 were the right plant under an older Latin name, so check the plant name it shows you first. If it can't tell, type just the plant's name. This test scores plant names only, not whether each state's answer is right.

**Don't say:** "The checker is 88% right." The row check is about my listing data, not the checker. The readers were Claude, an AI, and no botanist has checked the plant names (`data/research/methods-note.md:62`).

---

## 3. Why are Oregon, Washington and Pennsylvania ranges, not one number?

**Say:** "Each state's rule has one exemption I can't settle by myself. Oregon lets 'agricultural seed' through, and 2 of the 3 plants I found there are sold as tree or shrub seed, so it's 1 to 3. The only fennel Washington exempts is the bulbing kind, and some pages don't say which kind they sell, so it's 4 as I read it, or 3 if the state exempts all of it. In Pennsylvania I found tree of heaven only as seed, and the state's seed rule doesn't name that plant, so it's 4 to 5. I'd rather show you both numbers than pick the bigger one."

**Proof**
- `stats.json`, Oregon: `plants_counted` 3 of `listed_plants` 133; `open_question.plants_low` 1; `open_question.plants` Ailanthus altissima and Cytisus scoparius.
- `stats.json`, Washington: `plants_counted` 4 of `listed_plants` 132; `open_question.plants_low` 3; `open_question.plants` Foeniculum vulgare.
- `stats.json`, Pennsylvania: `plants_counted` 5 of `listed_plants` 164; `open_question.plants_low` 4 (2 to 3 sellers); `open_question.plants` Ailanthus altissima. State law, 3 Pa.C.S. 1511(c), sends noxious weed seed to the seed rule, 7 Pa. Code Chapter 111: `data/research/CODEBOOK.md:68`.
- Why, in full: `data/research/CODEBOOK.md:178`. Oregon's seed law wording: `data/research/CODEBOOK.md:196`. Fennel: `data/research/CODEBOOK.md:265`.
- Tests: `tests/research.test.ts:65` and `tests/research.test.ts:71`.

**If they push:** The range covers only that one question. A stricter or looser reading of shipping moves the counts more. Oregon would be 1 or 16, and Washington 3 or 14 (`if_exclusion_lists_not_counted`, `if_general_us_shipping_counted`).

---

## 4. Why don't you add the eight states into one big number?

**Say:** "Because it would count the same thing more than once. It's the same 19 sellers in every state, and one listing can count in more than one state. The lists also do different jobs: Oregon's and Washington's rules bar sales, Minnesota lets two of the plants I found be sold with extra rules, and California has a rule that bars selling its noxious weeds as nursery stock, but the 3 plants I found there were sold as seed, and I couldn't settle whether the rule covers seed. So I give you each state on its own: 6 of 62 in Minnesota, 3 of 175 in California."

**Proof**
- `stats.json`: `sellers_checked` 19; Minnesota `plants_counted` 6, `listed_plants` 62; California `plants_counted` 3, `listed_plants` 175.
- The overlap is real: tree of heaven (*Ailanthus altissima*) is a counted plant in Minnesota, California, Oregon, Wisconsin and Pennsylvania (`states[].plants`).
- The rule is written down in `data/research/CODEBOOK.md:277` and `data/research/methods-note.md:22`.
- What each list does: `data/research/CODEBOOK.md:192` (California), `data/research/CODEBOOK.md:194` (Oregon), `data/research/CODEBOOK.md:200` (Washington).
- Minnesota's 6 are not all banned: 2 are "specially regulated" and can still be sold with rules (`plants_counted_by_kind`).

---

## 5. What does "Can't tell" mean? Isn't that just failing?

**Say:** "It means I'm not sure which plant it is, or whether the state's list means that plant, so I won't guess. If I see that a name fits a few plants, I show what each one is in your state, and on the website you can pick one. You can also type the plant's name yourself, on the website or in the extension, and get the answer for that plant. Some loose names still get read as just one plant, so check the scientific name on the card. A wrong 'you're fine' is worse than an honest 'I don't know'."

**Proof**
- The rule in code: no single plant means "Can't tell", with up to 4 possible plants listed (`lib/verdict.ts:345-356`, `lib/verdict.ts:243`).
- The second case: the name fits one plant, but the list may mean a different kind of it (`lib/verdict.ts:362`). Example: "American cranberrybush" in Ohio.
- The extension card lists the possible plants as text and has no pick button for them, but it has a box to type the plant's name (`extension/src/content.ts:247`). The website has the buttons (`components/verdict/VerdictCard.tsx:72`).
- A loose name read as one plant: type "Bittersweet" for New York and the checker answers for Solanum dulcamara, "not on any list". Type "Celastrus orbiculatus", the banned one, and it says banned from sale. "Oriental bittersweet" says "Can't tell" and shows two plants, because the name fits both. I ran all three at commit 6a2e862, on the site's code and the extension's.
- Test: "says can't tell for an unknown name, never a guess", `tests/verdict.test.ts:31`.
- Real pages: 2 of the 10 test pages end in "Can't tell", because their botanical name is missing or misspelled (`tests/extension/pages.test.ts:64`, `tests/extension/pages.test.ts:65`).
- It is a different answer from "Not on any list I check" (`lib/copy.ts:14`), and that one carries its own warning: "That is not a guarantee" (`lib/verdict.ts:67`).
- "Can't tell" in the listing data is about shipping, not names: 179 of 872 rows left out because the page didn't settle whether the shop ships there (`rows_by_outcome.shipping_cant_tell`; rows, not plants).

---

## 6. You found sellers offering listed plants. Why won't you name them?

**Say:** "Because I can't show that anyone broke a law, and I don't want people to read it that way. I only read what the pages said on one day, and I never placed an order, so a shop could still block the sale at checkout. In my separate 6-shop audit I found 6 listings open to a state that bans the sale, and 5 of the 6 were sold out the day I read them. The public listing file numbers the sellers instead, and researchers can ask me for the full version."

**Proof**
- `stats.json`: `seller_names` is "replaced with numbers".
- What the data does not claim: `data/research/CODEBOOK.md:285`. Checkout limit: `data/research/CODEBOOK.md:274`. Full version on request: `data/research/CODEBOOK.md:127`.
- Tests: "gives no seller name or link while the copy is anonymous" (`tests/research.test.ts:166`) and "drops the seller's name, links, quote, cultivar and unknown notes" (`tests/research.test.ts:104`).
- In fairness to sellers: in my separate 6-shop audit, 32 of 74 listings were already blocked by the shop in every state where the plant is on a law list (`public/data/audit-public.json`, `counts.page_blocks_every_listed_state`, `counts.page_confirms_species`).

**If they push:** The numbers are a courtesy, not a lock. Someone could still match a row to a shop by plant and price, and the codebook says so (`data/research/CODEBOOK.md:129`).

---

## 7. Didn't your checker get Minnesota wrong?

**Say:** "It did: 52 of the 55 plants Minnesota bans or restricts came up as 'advice, not a law', because the state's page wouldn't open for my reader and I only had an advisory council's ratings. A review caught it on December 23, and I loaded the state's official list the same day. Now, by scientific name, 53 of them say banned and 2 say 'Depends on the variety', but a few common names, like purple loosestrife, still say 'Can't tell' because they fit more than one plant. Five other places, like Tennessee and Alabama, still have the same gap."

**Proof**
- The 55: `data/research/state-lists.csv`, rows for MN, counted by `list_kind`: 17 "Prohibited (eradicate)" + 16 "Prohibited (control)" + 22 "Restricted". Another 7 are "Specially regulated", which makes the 62 on /data.
- Before (commit 66b6eee), I ran all 55 scientific names through the site's code: 52 said advice, 1 was on the federal weed list, and 2 said they were on no list (Alopecurus arundinaceus, Thladiantha dubia). The extension differed on one: it said "Can't tell" for Thladiantha dubia.
- After (commit 6a2e862), same 55 names: 53 say banned from sale, 2 say "Depends on the variety" (Pastinaca sativa, Berberis thunbergii), 0 say advice, 0 say "not on any list". Site and extension agree.
- By common name (the first one in my data for each of the 55): 46 say banned, 2 say "Depends on the variety", and 7 say "Can't tell", such as purple loosestrife, Johnsongrass and Oriental bittersweet. The answer for those lists each possible plant, and marks the banned one as banned from sale in Minnesota.
- Tests: `tests/minnesota.test.ts:27` runs all 55, `tests/minnesota.test.ts:42` covers the other 7, and `tests/minnesota.test.ts:22` checks that the checker and /data use the same list.
- Minnesota in the bundle now: 56 sale-ban rows, 6 allowed with rules, 324 advice. The list and its date: `data/state-lists.json:366`, dated 2026-01-30.
- The places with only advice rows and no weed-law list: AL, DC, IN, RI, TN. Question 10 counts more places without that list because CT, WI, WY are marked as missing it too, but have a law list loaded. Wyoming's is the weed council's copy of the state's list, not the state's own page.

**If they push:** Minnesota still isn't complete. Its separate list of banned water plants isn't loaded, and the bundle says so (`missing_lists.MN`: "Minnesota Rules, part 6216.0250, lists prohibited invasive water plants apart from the noxious weed list.").

**Before you say "now":** the fix has to be on the live site. Look up tree of heaven for Minnesota there. It should say "Banned from sale".

---

## 8. What does the extension really do on a real shop page?

**Say:** "Nothing, until you press 'Check this page'. Then it reads the plant name on that one page and checks it on your own computer against the lists I have for your state. If it can read a name, it puts a card in the corner with the answer, and when it's sure which plant it is, a source for each list that names it. It can suggest native swaps or draft a report, but you send the report yourself, and it never touches the shop's cart."

**Proof**
- It runs only on the button press: `extension/src/popup.ts:23`. Its permissions are `storage`, `activeTab` and `scripting`, with no standing access to any site: `extension/manifest.json:6`.
- What it reads: the page's product data, its title, its heading and a labelled botanical name (`extension/src/content.ts:65`). It "never sends anything" (`extension/src/content.ts:3`), and the lists ship inside it (`extension/src/content.ts:17`).
- It prints "I read this as: ..." so you can catch a misread (`extension/src/content.ts:243`), then each list row with a link and its date, or "no date printed" (`extension/src/content.ts:265`, `lib/copy.ts:100`).
- Site and extension share one verdict function: `lib/verdict.ts:30`. Tests compare their answers on every common name of a listed plant in 6 states (CA, NY, CT, OH, FL, MN): `tests/site-ext-agree-1.test.ts` to `tests/site-ext-agree-6.test.ts`.
- Report drafts say "I never send it": `extension/src/content.ts:145`. An office email is filled in for 3 states (`lib/offices.ts:7`).
- Tested on 10 saved product pages from 2 shop layouts, cut down and made anonymous: `tests/extension/pages.test.ts:39`, `tests/extension/pages.test.ts:57`.

**If they push:** On most real shop titles it still says "Can't tell" (question 2). The card has a button called "Fix my cart". It only suggests plants and copies a list for you (`extension/src/content.ts:134`). My made-up demo shop shows the card without a button press, because the page loads the same script itself (`extension/src/content.ts:2`).

**Don't say:** "It works on every shop." Two layouts are tested. On a page with no readable plant name it says "Can't tell", or shows no card at all (`extension/src/content.ts:327`).

---

## 9. Who would use this, and who would pay?

**Say:** "It's for someone buying a plant online who doesn't know their state's rules, and it's free for them. Nobody pays for it today, and I haven't tested a price. My best guess at a payer is a plant seller, who has to know which states to block: in my audit, 32 of 74 listings were blocked everywhere my law lists had the plant, and 32 left at least one state open. That's a guess, and asking a few sellers is how I'd check it."

**Proof**
- The need: researchers found 61% of 1,285 invasive plants still for sale in the U.S., at 1,330 sellers (/method, with a link to the study; the write-up doesn't use this number any more).
- Why buyers need help: an ecologist told Bridge Michigan that looking up state law before buying is "a lot to ask of a consumer" (same section).
- Sellers already do some of this: `public/data/audit-public.json`, `counts`, from 6 shops: 32 of 74 listings blocked everywhere (`page_blocks_every_listed_state`), 32 with a listed state open (`page_leaves_a_listed_state_open`), 10 with no state list on the page. "Open" does not mean the sale is banned: a sale ban was in force for 6 of them. It used the lists I had that day, so a missing list can hide an open state.
- There is no evidence of paying users, a price or a pilot anywhere in this repo. Don't suggest there is.

**Don't say:** that the experts who wrote back endorse it or would pay. They gave advice: "Nobody here endorses Bad Seed" (`docs/FEEDBACK.md:5`).

---

## 10. What isn't done yet?

**Say:** "It isn't on the Chrome Web Store yet, so you have to load it by hand. Arizona and Massachusetts only get the federal list, and 23 other places are marked as missing a list; for 8 of them it's the weed-law list, so some answers there can be too weak. 41 plants join Wisconsin's list on January 1, and they aren't in the app yet. The lists don't update by themselves, and no botanist has checked my plant matches. Next I'd fill in those lists, cut down the 'Can't tell' answers, and test it on lots of real shop pages."

**Proof**
- Not in the store: the write-up tells people to use Developer mode and "Load unpacked" (`docs/story/DEVPOST.md`, "The real extension"), and lists the store under "What's next" (same file).
- Arizona and Massachusetts have no rows of their own in the bundle. What I tried is in `data/state-lists.json`, `not_loaded`. Test: `tests/state-lists.test.ts:148`.
- Places missing one list: `missing_lists` in the bundle, 23 entries (AL, AR, CO, CT, DC, HI, ID, IN, KS, KY, LA, ME, MN, MS, NM, NV, OK, OR, RI, TN, UT, WI, WY). For 8 of them it's the weed-law list. When a result there is clean or only advice, the card says which list is missing (`extension/src/content.ts:270`).
- 23 is what the app marks, not every gap: IL, MI, ND, NH, NJ, NY, SD, TX have no advice list loaded, and the app doesn't mark them. WI and WY have none either, and they're marked only for the weed-law list.
- The 41 Wisconsin plants: `missing_lists.WI` in the bundle, and the card says so for Wisconsin. The 135 entries I had missed are in now: question 18.
- Lists on a schedule: not built. The write-up says I still have to read them again (`docs/story/DEVPOST.md`, "What's next"). No botanist: `data/research/methods-note.md:62`.
- "Can't tell" on 84 of 100 real shop titles, and no error rate on whole shop pages: question 2.
- Report emails: 3 states so far (`lib/offices.ts:7`). Everywhere else you add the address.
- Two ideas from experts aren't built: treating knotweeds as one group, and checking the states next door (`docs/story/DEVPOST.md`, "Not in the app yet").
- The eight-state listing data is one day, 19 sellers, and no big marketplace (`data/research/CODEBOOK.md:271`, `data/research/CODEBOOK.md:273`).

---

## 11. You say 457 plants are listed in California. Are 457 plants banned there?

**Say:** "No. 457 is how many plants are listed noxious or invasive on at least one of four lists. 268 are on a law list: California's own or the federal one. The other 189 have no line of their own on a law list. They're on a council's invasive plant list or the state's own weed ratings, and neither of those is a law. That's why I say 'listed noxious or invasive' and not 'banned', and the card tells you which kind of list it is."

**Proof**
- The split is in the write-up: `docs/story/DEVPOST.md`, "Results", under the shop audit table. The count comes from the bundle: distinct plants with a CA or US row (`docs/story/NUMBERS.md`, the recount's "California" line).
- For 4 of the 189, a law list has a line for the species or the whole genus, so the card shows that law list: Scotch thistle, spotted knapweed, Dalmatian toadflax (as subspecies *dalmatica*) and Egyptian broomrape. `tests/california-count.test.ts` lists them.
- 35 of the 189 are there only because of the state's own weed ratings: question 22.
- 76 more plants are only named on a watch list, and I don't count them: question 21.
- The words the card uses: `lib/copy.ts:10` (law list), `lib/copy.ts:13` (advice, not a law).
- The "some" in my tagline is 3 plants on California's own noxious weed list, all sold as seed (`docs/story/DEVPOST.md`, the last row of the results table; /data names the three).

**Don't say:** "457 plants are banned in California."

---

## 12. You found 6 listings out of 74. Is that the rate for online plant shops?

**Say:** "No. It's 6 shops I picked, not a random sample, so it only tells you about those 6. One shop had 3 of the 6 listings, and 36 of the 74. Without that shop it's 3 of 38. And 5 of the 6 were sold out that day. What it shows is that a shop page can leave open a state that bans the sale. It doesn't show how often that happens everywhere."

**Proof**
- The counts: `public/data/audit-public.json`, `counts.open_and_sale_ban_in_force` 6, `counts.page_confirms_species` 74, `counts.sellers_read` 6.
- Shop by shop: `public/data/audit-by-shop.json`. The limits are written out on /audit and in short in `docs/story/DEVPOST.md`, "Honest limits".
- The plants were Italian arum, butterfly bush and Scotch broom. The states were California, Oregon and Washington (same audit file, `headline_sentences`).
- 22 more listings were open only where the plant is listed but its sale isn't banned today (18 are in New Jersey, where a ban starts in 2030), or where that variety is exempt. 4 more I couldn't settle. I don't count any of those (`counts.open_and_sale_not_banned_or_exempt`, `counts.open_but_cant_tell`).

**If they push:** "Open" means the page doesn't rule the state out. I placed no orders, so checkout might still have blocked it.

---

## 13. Your audit says California bans selling Scotch broom. Why doesn't your app say "banned"?

**Say:** "Because the app only says 'banned' when it has the quoted line loaded, and for California it doesn't yet. So it says 'On California's noxious weed list', which is true but weaker. In the audit, the state's selling rule was read for each open listing. California's bars selling its noxious weeds as nursery stock, and those Scotch brooms were sold as plants. What I couldn't settle is whether that rule covers seed."

**Proof**
- California's rule is 3 CCR 3060.3, linked on /data. The seed question is there too, and in the last row of the results table in `docs/story/DEVPOST.md`.
- Claude read the selling rules for the audit, from official pages (`docs/story/DEVPOST.md`, "How I built it", Shop audit). `data/research/CODEBOOK.md:192` says the rule wasn't checked there. That line is about the separate eight-state data.
- Test: "Scotch broom: on the CA, OR and WA noxious lists, never 'banned from sale' (no quoted sale line)", `tests/live.test.ts:38`.
- The rule that needs a quote: `lib/schema.ts:39`, `lib/copy.ts:92`.

**If they push:** This is the kind of miss I chose. The app can be weaker than the law, but it shouldn't claim a ban it can't show you.

---

## 14. Doesn't this already exist?

**Say:** "Good lookups exist. RISCC has a viewer: you pick a plant, and it lists the states and Canadian provinces that regulate it. The Regulated Plants Database covers 13 countries and blocs. But you have to leave the shop page and look it up there. Mine works on the shop page, right where you're about to buy. For 13 states so far, the card shows the state's own words about sales right there. Then it helps you swap in a native plant, when I have one, or report the listing if the plant is on a law list, except New Jersey's for now. RISCC links a sheet with the states' wording too, and its view is wider: it shows all the states at once, and mine checks one state at a time."

**Proof**
- RISCC's viewer is named and linked in the write-up (`docs/story/DEVPOST.md`, "Results"). The database isn't in it any more. Claude opened [RISCC's viewer](https://www.riscctools.org/regulatory-visualization/) and the [Regulated Plants Database's method page](https://regulatedplants.unu.edu/method/) ("13 countries and blocs") on Dec 23, 2026. RISCC's page also links [a sheet](https://docs.google.com/spreadsheets/d/1XdmtsDxd4A3fURZixemEsAvCmYQ8_XM9d10WezWCWlg/edit) with the states' own wording, including the Pennsylvania line my card quotes. My 13 states are listed under question 1.
- Works on the page: `extension/src/content.ts:65`. Swaps and reports: `lib/actions.ts:30`, `lib/actions.ts:81`, `extension/src/content.ts:145`.

**Don't say:** "first", "only" or "nobody else does this". I can't prove any of those. Don't say RISCC leaves out the states' wording, either: it has it. Dr. Bradley also told me about a state-by-state database (`docs/FEEDBACK.md`), so experts already use tools like these.

---

## 15. Were you allowed to read those shops' pages?

**Say:** "I tried to be careful about that. For the eight-state data I read each seller's Terms and robots.txt first, and I skipped 87 sellers, mostly because their rules said no, or I couldn't find or read their rules. That left 19. For the 6-shop audit I checked Terms too. I used public pages only, with no logins and no orders. I didn't ask any seller for permission, and I say that in the codebook."

**Proof**
- How sellers were picked, and "No seller was asked for permission": `data/research/CODEBOOK.md:250`. The 87 skipped, by reason: `data/research/CODEBOOK.md:75`.
- The 6-shop audit: one request every 2 seconds, robots.txt obeyed, no logins, no orders (`public/data/audit-public.json:26`). My notes on the 6 shops' Terms name the shops, so they aren't in the repo.

**If they push:** One thing went wrong. The reader for the state data was set to 6 seconds between requests, but it timed a site's `www` address separately, so a few requests to the same shop were less than a second apart. I fixed it before the Oregon and Washington pages, and it's written down in `data/research/CODEBOOK.md:252`.

---

## 16. How much of this did AI do?

**Say:** "A lot of the building. Claude Code wrote most of the code from my plans, and Codex wrote some scripts and reviewed changes. I designed the app and chose the rules, like only saying 'banned' when I can quote the line. AI also did most of the reading for my shop data, and I say so there. But when you check a plant, no AI runs. It's plain code and lists, and it links the source for each list that names your plant."

**Proof**
- Who did what, and no AI in the app or extension: `docs/story/DEVPOST.md`, "How AI helped".
- One function decides every verdict, from the lists: `lib/verdict.ts:30`.
- The listing data: "An AI did most of the reading", `data/research/CODEBOOK.md:5`.
- AI wrote the answers for the 100 real shop titles too: `scripts/benchmark/shop-titles/README.md:6`.

**Don't say:** "I wrote all the code" or "I read every page myself."

---

## 17. How do you pick the native swaps? Could a swap be a bad plant too?

**Say:** "Code picks from plants USDA lists as native in your state, and it never suggests one that's on your state's lists. I also took out ash and elm, because the emerald ash borer kills ash and Dutch elm disease kills American elm. The big limit is that only 40 listed plants have a swap so far. And it doesn't know your sun or soil, so check that for your yard."

**Proof**
- The rule: `lib/actions.ts:30`. Ash and elm: `lib/swap-exclude.json:3`, `lib/swap-exclude.json:4`.
- Test: "no swap is a plant the app itself flags in that state", `tests/review-070.test.ts:60`.
- Coverage: `public-data/live/swaps_by_state.json` has 1,928 plant-and-state swap lists, for 48 states and D.C. They cover 40 different listed plants.

**If they push:** "Native in your state" is a whole-state answer. A plant can be native on one side of a state and not the other.

---

## 18. How do you know your lists are right and up to date?

**Say:** "Each row links the official or council list it came from, with the day it was read, so you can check it yourself. I had Claude compare 420 sampled rows with the lists. 408 passed, 3 failed, and 9 couldn't be checked. The bigger problem was what wasn't there: at least 135 list entries had never made it into the app, 48 of them from law lists. I've added those now and fixed the 3. But that check can't see a plant my first read of a list missed, so I still can't promise the lists are complete. The lists were all read between December 20 and 23, and they don't update by themselves, so a rule that changes next month won't show up until I read that list again. That's why the date is on the card, and why I tell people to check with their state office before they buy."

**Proof**
- The check: `docs/SOURCE-AUDIT.md` (Dec 23). The entries it found missing are in `docs/source-audit/dropped.json`: 135 with `covered` false, from 43 of the lists, 48 not advisory. The fixes are in `data/audit-fixes.json`, and `tests/audit-fixes.test.ts` checks them. It took up to 5 rows per list, so it's a check, not an error rate for the whole file.
- Wisconsin was missing more. The 20 that are on its list today are in now. The 41 that start on January 1, 2027 aren't, because the app can't hold a future start date yet, so it would call them listed today.
- One you can try: type saltcedar and pick North Dakota. Before the fix the app said "Not on any list". Now it says "On North Dakota's noxious weed list".
- The bundle's rows carry `source_url`, `as_of` and `read_on`. 2,320 of the rows have no printed date, and the card says "no date printed" for those (`lib/copy.ts:100`).
- The card prints each source with its date: `extension/src/content.ts:265`.
- Re-reading on a schedule isn't built. The write-up says I still have to read the lists again: `docs/story/DEVPOST.md`, "What's next".
- Arizona and Massachusetts: their own sites turned my reader away, so I left their state lists out instead of using a copy I couldn't check (`data/state-lists.json:523`, `data/state-lists.json:535`).

**If they push:** A review already caught one big gap, in Minnesota. That's question 7.

---

## 19. Did you build this during the event?

**Say:** "Yes, all the code, and the list data the app uses. Before December 20 I planned it with Claude's help: picking the idea, reading state rules, and writing down how the app should work. On December 19 the federal list and 7 states' lists were also downloaded and searched to write 40 test cases. My first commit is December 20 at 11:09 in the morning, and code was allowed from 8:15 that day."

**Proof**
- First commit: Dec 20 2026, 11:09 AM PT (`git log --reverse`).
- The start time, and no code before it: `docs/RULES.md:4`, `docs/RULES.md:6`. The prep notes, which say no code existed yet: `docs/PREP.md:1`.
- The write-up says the same: `docs/story/DEVPOST.md`, "How I built it", the paragraph that starts "Before Dec 20".

---

## 20. What do you do with what people type or look at?

**Say:** "The extension checks the page on your own computer and sends nothing. It only runs when you press the button. The website is different: when you paste a list, it goes to my site so the site can answer, and it's in the page's web address. There's no account, and I never ask for your name."

**Proof**
- The extension: "never sends anything" (`extension/src/content.ts:3`), the lists ship inside it (`extension/src/content.ts:17`), and it runs on the button press (`extension/src/popup.ts:23`).
- The website form sends the list in the address: `components/design/Hero.tsx:35`, read by `app/result/page.tsx:22`.

**If they push:** Because the list is in the address, it can sit in your browser history, and the company that hosts my site may log it. Don't paste anything private. It only needs plant names.

**Don't say:** "Nothing ever leaves your computer." That's true for the extension's check, not for the website.

---

## 21. Why don't you count the plants on California's watch list?

**Say:** "Because the group that keeps the list, Cal-IPC, says watch plants 'are not currently invasive in California.' It thinks they're at high risk of becoming invasive. 76 plants are only named on that watch list, so I left them out of my 457. The app still shows them. For butterfly bush, the card says it's on California's invasive plant watch list, and that's advice, not a law."

**Proof**
- Cal-IPC's words: https://www.cal-ipc.org/plants/inventory/ (read Dec 23, 2026). The class of each plant (High, Moderate, Limited or Watch) is in its CSV, read Dec 20, and in `public-data/live/lists.json` as `list_class`.
- The count: `node scripts/california-count.mjs` prints 533 on any list, 268 on a law list, 189 with no line of their own on a law list (the script prints "only on advice lists"), 76 only on the watch list. `tests/california-count.test.ts` checks it against the number the site shows.
- A watch plant that is also on a law list still counts. The law list is the reason.
- One of the 76, Japanese dodder, has no line of its own on a law list, but the law lists name dodders as a group. So its card says "Depends on the variety", and the group is already in the 457.

**Weak spots, say them if asked**
- Some other states' lists have watch plants too. I haven't split those out yet, so their cards still say "invasive list", and `/method` says so.

**Don't say:** "Watch-list plants are safe to plant."

---

## 22. Some of those plants are rated by the state itself. Why do you call that advice?

**Say:** "Fair point. 35 of the 189 are there only because California's agriculture department rates them as weeds. That's the state, not a council, so 'advice' is a soft word for it. The department says its ratings 'are not laws, but are policy guidelines', so I don't call them law either."

**Proof**
- The department's words: https://www.cdfa.ca.gov/plant/ipc/encycloweedia/winfo_weedratings.html (read Dec 23, 2026).
- The 35: 26 are on no other list I check, and 9 are also on Cal-IPC's watch list. `tests/california-count.test.ts` counts them.
- The ratings I use are dated June 22, 2021 (`CDFA Weed Pest Ratings` in `public-data/live/bundle.json`).

**Weak spots, say them if asked**
- A rating can have teeth. The same page says A-rated pests "are prohibited from entering the state". 14 of the 35 are A-rated, and for 13 of them my card still says "advice, not a law". The other is Egyptian broomrape, one of the 4 in question 11.

**Don't say:** "Those ratings are only a suggestion."
