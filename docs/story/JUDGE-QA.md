# Judge Q&A: the 10 hardest questions about Bad Seed

**Numbers checked at 6a2e862** (branch `story-qa`). Line numbers are for that commit, except `extension/src/content.ts`, found again on Dec 23 (ck2 200). If the data changes, check them again before using this page.

Each answer is meant to be said out loud in well under a minute. The proof under it is for looking up, not for reading out.
In the proof lines, `stats.json` means `data/research/stats.json`, and "bundle" means `public-data/live/bundle.json`, the data the site and the extension both use.

---

## 1. How do you know a plant is really banned?

**Say:** "I only say 'Banned from sale' when I have a quoted line that bars or limits selling the plant, from the state's rule or an official page about it, and the card shows you that line. Right now that covers 13 states. If a law list I've loaded names the plant but I have no sale line, I just say it's on that list. If the only list I have is advice, I say 'advice, not a law'."

**Proof**
- The words for each kind of answer: `lib/copy.ts:9` (banned), `lib/copy.ts:10` (law list), `lib/copy.ts:13` (advice).
- A row marked as a sale ban with no quoted law line can't load (`lib/schema.ts:37`), and the wording code drops it to "law list" anyway (`lib/copy.ts:84`).
- The quote is what the card prints: `lib/verdict.ts:77`.
- Test: "never says banned from sale without a quoted line, even if the row claims it", `tests/verdict.test.ts:37`.
- Where the quotes come from (`sale_quote_where` in the bundle): the rule's own text for AR, FL, MS, NH, OH, TX (Texas from Cornell's copy of the rule); an official page or list that explains the rule for CT, ME, MN, MT, NY, PA, UT.
- The 13 states, counted from the bundle (rows with `legal_effect: sale_ban` and a `sale_quote`): AR, CT, FL, ME, MN, MS, MT, NH, NY, OH, PA, TX, UT.
- All 6,150 list rows in the bundle by `legal_effect`: 591 sale ban, 2,421 on a law list, 15 allowed with rules, 3,123 advice.

**If they push:** Not every quote is a flat ban. Florida's says the plant "shall only be sold out of state upon approval", and Mississippi's has "except under special permit". The answer can also be too weak: where I haven't loaded the weed-law list, a banned plant can read as advice (question 7). And Oregon's and Washington's quarantine rules do bar sales, but the checker only says "On Oregon's noxious weed list", because I haven't loaded a quoted sale line for those two. I'd rather be too weak than say "banned" without a line to show. Also, for seven of the 13 states the quote comes from an official page or list about the rule, not the rule itself, so the card says "The state says", not "The law says". Each row links its source, so open it and show them.

---

## 2. How often is the checker wrong?

**Say:** "It often can't tell, and sometimes it's wrong. On 100 real shop titles, the website's checker named the right plant on 15, got 1 wrong, and said 'Can't tell' on 84. An AI wrote the answer key for that test. On 100 made-up titles it got 64 right and 12 wrong, but I'd already seen some mistakes on those, so it isn't a clean test. The worst miss I know of was Minnesota, where 52 of 55 banned or restricted plants came up as 'advice' until I loaded the state's own list, and five other places still have that gap. In my listing data, a second AI reader checked 51 of 500 rows and found a mistake in 4, and the 20 rows I reloaded from the live shops all matched."

**Proof**
- Real shop titles: 15 right, 1 wrong, 84 "Can't tell" in the paste box, and 14 right, 1 wrong, 85 "Can't tell" in the extension from the title alone. One run on the frozen reader, Dec 23 2026 (`public/benchmark/shop-titles.json`, plan and limits in `scripts/benchmark/shop-titles/README.md`). It got 13 of the 50 titles picked because the shop's text names a listed plant, and 2 of the 50 ordinary ones. 11 of the 100 name no single plant. It gave up on 73 of the other 89. For 10 titles the plant isn't in the app's names, so it couldn't have got those right. The titles come from 8 shops, saved in one night, and AI wrote the answers.
- Made-up titles, set 1: 64 right, 12 wrong, 24 "Can't tell" in the paste box, and 59 right, 12 wrong, 29 "Can't tell" in the extension, on my first test set (`heldout.csv`). Saved in `public/benchmark/app-heldout.json` and shown on /method; I ran it again on Dec 23 and got the same. 10 of the 100 titles name no single species, so "Can't tell" was right there. The test titles aren't in the repo (`scripts/benchmark/README.md`).
- A judge can repeat this one: the 100 practice titles in `scripts/benchmark/dev.csv` give 89 right, 0 wrong, 11 "Can't tell" (`public/benchmark/app-dev.json`; `tests/app-reader-score.test.ts` runs it every time). I tuned on that set, so it isn't a fair test.
- Before Dec 23 the paste box got 27 right and 9 wrong on the same made-up titles. The new reader answers many more, and 3 more of its answers are wrong. I froze it before I scored it, and I haven't changed it or gone through the 12 since.
- Don't mix these up with the higher scores on /method. Those are for the shop audit's name reader, a separate program: 67 right, 15 wrong, 18 "Can't tell" on the same titles, and 88, 0 and 12 on a second, sealed set (`public/benchmark/resolver-heldout.json`, `public/benchmark/resolver-frozen-sealed-v2.json`; `docs/story/DEVPOST.md`, the lines under the results table).
- On whole shop pages, not just titles, I have no error rate, only a fixed test on 10 cut-down real product pages: 8 are read as the right plant, and 2 say "Can't tell" (`tests/extension/pages.test.ts:38`, `tests/extension/pages.test.ts:56`). Ten pages I built against is a safety check, not an error rate. On a real page the extension also reads the page's own labels, so its title score is only part of what it does.
- Rows checked against saved pages: `data/research/recheck.json`, keys `rows_checked` (14 + 37), `rows_total` (136 + 364), `rows_with_an_error` (0 + 4). That is 8%, with a 95% interval of 3% to 19% (`data/research/methods-note.md:53`). The rate is from before I fixed them.
- All 36 rows that met the three counting tests were read again too: 5 had a mistake, and none changed which rows count (same file, `counted_rows_checked`, `counted_rows_with_an_error`).
- Live check: `data/research/recheck2.json`, `rows_checked` 20, `counted_rows` 32, every `outcome` is "same". It was 1 to 3 hours later, and it can't find plants I missed.
- The Minnesota miss, before and after: question 7.

**If they push:** 84 "Can't tell" is a lot, and it's the biggest thing to fix. I'd rather it says nothing than names the wrong plant: on the real titles it was right 15 times out of 16 when it gave a name. On the made-up ones that was 64 times out of 76, so check the plant name it shows you first. If it can't tell, type just the plant's name. This test scores plant names only, not whether each state's answer is right.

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

**Say:** "Because it would count the same thing more than once. It's the same 19 sellers in every state, and one listing can count in more than one state. The lists also do different jobs: Oregon's and Washington's rules bar sales. California has a rule that bars selling its noxious weeds as nursery stock, but the 3 plants I found there were sold as seed, and I couldn't settle whether the rule covers seed. So I give you each state on its own: 6 of 62 in Minnesota, 3 of 175 in California."

**Proof**
- `stats.json`: `sellers_checked` 19; Minnesota `plants_counted` 6, `listed_plants` 62; California `plants_counted` 3, `listed_plants` 175.
- The overlap is real: tree of heaven (*Ailanthus altissima*) is a counted plant in Minnesota, California, Oregon (`states[].plants`).
- The rule is written down in `data/research/CODEBOOK.md:187` and `data/research/methods-note.md:18`.
- What each list does: `data/research/CODEBOOK.md:146` (California), `data/research/CODEBOOK.md:148` (Oregon), `data/research/CODEBOOK.md:154` (Washington).
- Minnesota's 6 are not all banned: 2 are "specially regulated" and can still be sold with rules (`plants_counted_by_kind`).

---

## 5. What does "Can't tell" mean? Isn't that just failing?

**Say:** "It means I'm not sure which plant it is, or whether the state's list means that plant, so I won't guess. If I see that a name fits a few plants, I show what each one is in your state, and on the website you can pick one. Some loose names still get read as just one plant, so check the scientific name on the card. A wrong 'you're fine' is worse than an honest 'I don't know'."

**Proof**
- The rule in code: no single plant means "Can't tell", with up to 4 possible plants listed (`lib/verdict.ts:259`, `lib/verdict.ts:191`).
- The second case: the name fits one plant, but the list may mean a different kind of it (`lib/verdict.ts:278`). Example: "American cranberrybush" in Ohio.
- The extension card lists the possible plants as text and has no pick button yet (`lib/verdict.ts:263`).
- A loose name read as one plant: type "Bittersweet" for New York and the checker answers for Solanum dulcamara, "not on any list". Type "Celastrus orbiculatus", the banned one, and it says banned from sale. "Oriental bittersweet" says "Can't tell" and shows two plants, because the name fits both. I ran all three at this commit, on the site's code and the extension's.
- Test: "says can't tell for an unknown name, never a guess", `tests/verdict.test.ts:31`.
- Real pages: 2 of the 10 test pages end in "Can't tell", because their botanical name is missing or misspelled (`tests/extension/pages.test.ts:62`).
- It is a different answer from "Not on any list I check" (`lib/copy.ts:14`), and that one carries its own warning: "That is not a guarantee" (`lib/verdict.ts:67`).
- "Can't tell" in the listing data is about shipping, not names: 87 of 500 rows left out because the page didn't settle whether the shop ships there (`rows_by_outcome.shipping_cant_tell`; rows, not plants).

---

## 6. You found sellers offering listed plants. Why won't you name them?

**Say:** "Because I can't show that anyone broke a law, and I don't want people to read it that way. I only read what the pages said on one day, and I never placed an order, so a shop could still block the sale at checkout. And 5 of the 6 were sold out the day I read them. The public file numbers the sellers instead, and researchers can ask me for the full version."

**Proof**
- `stats.json`: `seller_names` is "replaced with numbers".
- What the data does not claim: `data/research/CODEBOOK.md:194`. Checkout limit: `data/research/CODEBOOK.md:184`. Full version on request: `data/research/CODEBOOK.md:81`.
- Tests: "gives no seller name or link while the copy is anonymous" (`tests/research.test.ts:147`) and "drops the seller's name, links, quote, cultivar and unknown notes" (`tests/research.test.ts:94`).
- In fairness to sellers: in my separate 6-shop audit, 32 of 74 listings were already blocked by the shop in every state where the plant is on a law list (`public/data/audit-public.json`, `counts.page_blocks_every_listed_state`, `counts.page_confirms_species`).

**If they push:** The numbers are a courtesy, not a lock. Someone could still match a row to a shop by plant and price, and the codebook says so (`data/research/CODEBOOK.md:83`).

---

## 7. Didn't your checker get Minnesota wrong?

**Say:** "It did: 52 of the 55 plants Minnesota bans or restricts came up as 'advice, not a law', because the state's page wouldn't open for my reader and I only had an advisory council's ratings. A review caught it on December 23, and I loaded the state's official list the same day. Now, by scientific name, 53 of them say banned and 2 say 'Depends on the variety', but a few common names, like purple loosestrife, still say 'Can't tell' because they fit more than one plant. Five other places, like Tennessee and Alabama, still have the same gap."

**Proof**
- The 55: `data/research/state-lists.csv`, rows for MN, counted by `list_kind`: 17 "Prohibited (eradicate)" + 16 "Prohibited (control)" + 22 "Restricted". Another 7 are "Specially regulated", which makes the 62 on /data.
- Before (commit 66b6eee), I ran all 55 scientific names through the site's code: 52 said advice, 1 was on the federal weed list, and 2 said they were on no list (Alopecurus arundinaceus, Thladiantha dubia). The extension differed on one: it said "Can't tell" for Thladiantha dubia.
- After (this commit), same 55 names: 53 say banned from sale, 2 say "Depends on the variety" (Pastinaca sativa, Berberis thunbergii), 0 say advice, 0 say "not on any list". Site and extension agree.
- By common name (the first one in my data for each of the 55): 46 say banned, 2 say "Depends on the variety", and 7 say "Can't tell", such as purple loosestrife, Johnsongrass and Oriental bittersweet. The answer for those lists each possible plant, and marks the banned one as banned from sale in Minnesota.
- Tests: `tests/minnesota.test.ts:27` runs all 55, `tests/minnesota.test.ts:42` covers the other 7, and `tests/minnesota.test.ts:22` checks that the checker and /data use the same list.
- Minnesota in the bundle now: 56 sale-ban rows, 6 allowed with rules, 311 advice. The list and its date: `data/state-lists.json:366`, dated 2026-01-30.
- The places with only advice rows and no weed-law list: AL, DC, IN, RI, TN. Question 10 counts more places without that list because CT, WI, WY are marked as missing it too, but have a law list loaded. Wyoming's is the weed council's copy of the state's list, not the state's own page.

**If they push:** Minnesota still isn't complete. Its separate list of banned water plants isn't loaded, and the bundle says so (`missing_lists.MN`: "Minnesota Rules, part 6216.0250, lists prohibited invasive water plants apart from the noxious weed list.").

**Before you say "now":** the fix has to be on the live site. Look up tree of heaven for Minnesota there. It should say "Banned from sale".

---

## 8. What does the extension really do on a real shop page?

**Say:** "Nothing, until you press 'Check this page'. Then it reads the plant name on that one page and checks it on your own computer against the lists I have for your state. If it can read a name, it puts a card in the corner with the answer, and when it's sure which plant it is, a source for each list that names it. It can suggest native swaps or draft a report, but you send the report yourself, and it never touches the shop's cart."

**Proof**
- It runs only on the button press: `extension/src/popup.ts:23`. Its permissions are `storage`, `activeTab` and `scripting`, with no standing access to any site: `extension/manifest.json:6`.
- What it reads: the page's product data, its title, its heading and a labelled botanical name (`extension/src/content.ts:59`). It "never sends anything" (`extension/src/content.ts:3`), and the lists ship inside it (`extension/src/content.ts:15`).
- It prints "I read this as: ..." so you can catch a misread (`extension/src/content.ts:237`), then each list row with a link and its date, or "no date printed" (`extension/src/content.ts:257`, `lib/copy.ts:90`).
- Site and extension share one verdict function: `lib/verdict.ts:29`. Tests compare their answers on every common name of a listed plant in 6 states (CA, NY, CT, OH, FL, MN): `tests/site-ext-agree-1.test.ts` to `tests/site-ext-agree-6.test.ts`.
- Report drafts say "I never send it": `extension/src/content.ts:143`. An office email is filled in for 3 states (`lib/offices.ts:7`).
- Tested on 10 saved product pages from 2 shop layouts, cut down and made anonymous: `tests/extension/pages.test.ts:12`.

**If they push:** On most real shop titles it still says "Can't tell" (question 2). The card has a button called "Fix my cart". It only suggests plants and copies a list for you (`extension/src/content.ts:132`). My made-up demo shop shows the card without a button press, because the page loads the same script itself (`extension/src/content.ts:2`).

**Don't say:** "It works on every shop." Two layouts are tested. On a page with no readable plant name it says "Can't tell", or shows no card at all (`extension/src/content.ts:296`).

---

## 9. Who would use this, and who would pay?

**Say:** "It's for someone buying a plant online who doesn't know their state's rules, and it's free for them. Nobody pays for it today, and I haven't tested a price. My best guess at a payer is a plant seller, who has to know which states to block: in my audit, 32 of 74 listings were blocked everywhere my law lists had the plant, and 32 left at least one state open. That's a guess, and asking a few sellers is how I'd check it."

**Proof**
- The need: researchers found 61% of 1,285 invasive plants still for sale in the U.S., at 1,330 sellers (`docs/story/DEVPOST.md`, "Inspiration", with links to the study and the press release).
- Why buyers need help: an ecologist told Bridge Michigan that looking up state law before buying is "a lot to ask of a consumer" (same section).
- Sellers already do some of this: `public/data/audit-public.json`, `counts`, from 6 shops: 32 of 74 listings blocked everywhere (`page_blocks_every_listed_state`), 32 with a listed state open (`page_leaves_a_listed_state_open`), 10 with no state list on the page. "Open" does not mean the sale is banned: a sale ban was in force for 6 of them. It used the lists I had that day, so a missing list can hide an open state.
- There is no evidence of paying users, a price or a pilot anywhere in this repo. Don't suggest there is.

**Don't say:** that the experts who wrote back endorse it or would pay. They gave advice: "Nobody here endorses Bad Seed" (`docs/FEEDBACK.md:5`).

---

## 10. What isn't done yet?

**Say:** "It isn't on the Chrome Web Store yet, so you have to load it by hand. Arizona and Massachusetts only get the federal list, and 23 other places are marked as missing a list; for 8 of them it's the weed-law list, so some answers there can be too weak. The lists don't update by themselves, and no botanist has checked my plant matches. Next I'd fill in those lists, cut down the 'Can't tell' answers, and test it on lots of real shop pages."

**Proof**
- Not in the store: the write-up tells people to use Developer mode and "Load unpacked" (`docs/story/DEVPOST.md`, "The real extension"), and lists the store under "What's next" (same file).
- Arizona and Massachusetts have no rows of their own in the bundle. What I tried is in `data/state-lists.json`, `not_loaded`. Test: `tests/state-lists.test.ts:148`.
- Places missing one list: `missing_lists` in the bundle, 23 entries (AL, AR, CO, CT, DC, HI, ID, IN, KS, KY, LA, ME, MN, MS, NM, NV, OK, OR, RI, TN, UT, WI, WY). For 8 of them it's the weed-law list. When a result there is clean or only advice, the card says which list is missing (`extension/src/content.ts:262`).
- 23 is what the app marks, not every gap: IL, MI, ND, NH, NJ, NY, SD, TX have no advice list loaded, and the app doesn't mark them.
- Lists on a schedule: `docs/story/DEVPOST.md`, "What's next". No botanist: `data/research/methods-note.md:59`.
- "Can't tell" on 84 of 100 real shop titles, and no error rate on whole shop pages: question 2.
- Report emails: 3 states so far (`lib/offices.ts:7`). Everywhere else you add the address.
- Two ideas from experts aren't built: treating knotweeds as one group, and checking the states next door (`docs/story/DEVPOST.md`, "Not in the app yet").
- The four-state listing data is one day, 19 sellers, and no big marketplace (`data/research/CODEBOOK.md:181`, `data/research/CODEBOOK.md:183`).
