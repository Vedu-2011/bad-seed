# Rules for the second, larger listing check

Written Friday, December 25, 2026, and committed before any shop page was opened for this check. If a rule changes after the pages are read, the change goes in "Changes after the rules" at the bottom, with the reason. The rules above it stay as they were.

## Why a second check

The first check (December 20) found 6 of 74 listings open in a state where a ban on selling that plant is in force. 74 is a small number, and it came from six shops. This check asks the same question at other shops.

## What I already knew when I wrote this

- The product lists used here were saved on December 23 for the plant-list research. I had counted how many listings match, by shop and by plant. I had not looked at the shipping text or outcomes for this check.
- Some of these pages were read on December 23 for that research. It found 3 California-listed plants for sale with shipping to California, so I already know a few California pages exist. This check is new for the other states and is not a blind test for California.
- Only about 14 of the listings are for plants on a California list, and 2 are on the federal list. So the California count will be small whatever the pages say.

## Which listings are in it (the frame)

1. **Shops:** the 19 sellers whose robots.txt and Terms allowed this kind of reading on December 23. No shop gets added later.
2. **Listings:** every product in their saved public product lists (33,842 addresses).
3. **Match:** the title goes through the same name matcher as the first check, with no AI and no typo fixing. Five shops' lists have no titles, only page addresses, so the words in the address are used.
4. **Kept** if the plant is on at least one state or federal list row marked as a law list in the same list file as the first check (sha256 starting `20dbc7be`).
5. **Removed:** the 112 listings opened for the first check, which include all of the 74.

That leaves **286 listings, 12 shops, 104 plants**. None of the 12 shops was in the first check. I read all 286, so there is no draw to make. Seed `20261225` fixes the reading order and picks the 60 for the second reader. The saved frame file has sha256 starting `fcc51d2b`.

If two shops hold most of the listings, the total mostly describes those two. One shop holds 118 of the 286. The result is always shown by shop as well.

## How pages are read

- robots.txt and Terms are read again on the day. If either now bars this reading, the shop is skipped and counted.
- One request at a time per shop, at least 6 seconds apart. Public product pages and the shop's public shipping page only. No login, cart, order, form or message to a seller.
- If a shop refuses (403, 429, a robot test), that page gets no second try. After two refusals the shop is stopped, and its unread listings are counted as "could not read". I never work around a block.
- A page that is gone (404, or sent to another page) is counted as "gone".

## What goes in the bottom number (n)

Same as the first check: listings whose own page names the same plant the matcher chose. The page's scientific name must be the listed name or a synonym that the list or USDA gives. Hybrids, genus-only pages and common-name-only pages are left out and counted. So n will be below 286.

## When a state is "open"

**Page rule (same as the first check).** The listing's own page gives a list of states it does not ship to, and this state is not on it. A page that lists the only states it does ship to is read the same way in reverse. No list on the page means "no state list", which is not a hit.

**Shop rule (the research codebook).** The state is also open if the shop's own shipping page says it ships to every state or all 48 lower states, or names this state, and the listing does not exclude it. A general line like "we ship in the U.S." does not settle it.

## What counts as a hit

**Measure 1, the same test as the first check.** The page confirms the plant. The page rule leaves open at least one state that lists the plant. That state's official rule bars selling that plant on the day I read it. No exemption covers the listing. Compared with 6 of 74.

- Being on a weed list is not enough. I need the official text that bars sale.
- A rule that starts later is not in force. A rule about weed seed mixed into other seed is not a sale ban on the plant.
- If I can't read the official text, the outcome is "can't tell".

**Measure 2, California and the federal list.** Compared with the 3 of the first 74 that were open in California.

- *California:* the plant is on 3 CCR 4500. 3 CCR 3060.3 says a plant on that list "may not be produced, held or offered for sale as nursery stock." The state's code defines nursery stock as "any plant for planting, propagation, or ornamentation" (section 5005) and says "plant" includes seed (section 5007), so seed listings count. "Sold to California" means California is open. I report the page rule and the shop rule separately, and the page rule is the one compared with 3 of 74.
- *Federal:* the plant is on 7 CFR 360.200. 7 CFR 360.300 says no one may move one between states without a permit. It is a hit if the page or shop rule leaves open any state other than the shop's own, and the page mentions no permit. The rule covers every variety of a listed species.
- If a list entry names only one variety or subspecies, the page has to name that form.
- Crops and garden forms of a listed species that are sold as food, such as artichoke, are not hits.
- California adds A- and B-rated plants to 3060.3 on January 1, 2027. That is not in force on the reading day, so it doesn't count here.

**Butterfly bush in Oregon and Washington:** handled as before. Oregon's approved sterile varieties and the hybrids it names are exempt. Other plants sold as sterile are "can't tell".

**Stock:** sold-out listings still count, as they did before (5 of the 6 were sold out). The number in stock is reported next to the total.

## Unclear listings

Each listing gets one outcome, using its strongest state: hit, can't tell, open but sale not banned, exempt, no state list, or blocked in every state that lists it. Unclear ones stay in n and are never counted as hits. I also show the highest the count could be if every unclear one were a hit.

## Second reader

A fresh AI reader who has not seen my outcomes judges every hit and 60 others drawn with the seed, mixed together, from the saved page text. I report how often we agree, before any fix. Where we disagree I read the page again, and both the first and final counts are published. The first reader is code plus an AI, and the second reader is an AI. **No person has checked them.**

## The numbers

- Rate = hits divided by n, with a 95 percent Wilson interval.
- Listings from one shop are alike, so I also give the count by shop, a range from redrawing whole shops, and the same for plants.
- One extra comparison, set now: hits among only the listings whose page gives a state list. For the first check that is 6 of 64.
- If the two checks disagree, both are printed. They are not added together into one rate, because the shops are different.

## When I stop

After all 286 are tried, or at 6 PM Pacific on Saturday, December 26, whichever is first. I do not add listings or shops after seeing a result.

## What is different from the first check

| | First check | This check |
|---|---|---|
| Shops | 6 | 12 others |
| Product lists | read the same day | saved December 23, pages read now |
| Titles | from the product feed | from the feed, or from the page address at five shops |
| Name on the page | the accepted name | also a synonym given by the list or USDA |
| State list on the page | the page layouts of those six shops | new layouts for the new shops |
| Shops that list only the states they do ship to | none seen | read as a state list |
| States with a separate sale-ban list (such as Maine and Ohio) | left out by mistake | still left out, so the two counts match |
| California | part of the total | also shown alone |
| Second look | 30 listings | every hit and 60 others |

## What this can't show

Listed for sale is not a sale, a delivery or a broken law. A shop may stop an order at checkout, and I place no orders. These are shops that allow automated reading, not the whole market.

## Changes after the rules

Added December 25, after the pages were read. None of these changes how a hit is decided.

- **One more outcome.** 19 pages say the shop can't sell the plant to anyone. The rules had no word for that, so it is its own outcome, "shop won't sell". These stay in n and are not hits. For reader agreement it counts as the same answer as "blocked". Without them the count is 11 of 173.
- **Six pages were left out by hand.** Three are category pages that show several products, two are hybrids, and one names the plant only in passing. If all three category pages were counted as hits, it would be 14 of 195.
- **What the second reader saw.** I gave it a cut of each page (the lines about shipping or selling, and the text around the plant's name) with the list of states and the saved rule texts. My script made that cut, so the second reader could not catch a state list my script missed. I looked through the counted pages for missed lists separately and found none, but I missed two (next line).
- **Two outcomes changed after a review.** Two pages say, next to every size, that the plant goes to one state only, California. My script and I had read them as "no state list". California doesn't list either plant, so both are now "blocked". The 11 and the 192 stay the same. Pages with a state list go from 25 to 27. A last search of the other pages for notes like this didn't run, because the command was refused. So there may be more.
- **State lists that visitors may not see.** One shop gives 13 of the 27 pages with a state list. Its list is in the page's code, not in the text on the page. One hit depends on it. Another shop's pages also hold a list of allowed states in their code, but it is switched off, so I didn't use it.
- **This was not a blind test for any state.** The rules above say it is new for the states other than California. That was wrong. For the plant-list research on December 23, I had already saved 171 of the 286 pages, including all 11 hits, and my notes had a yes or no on shipping for some state on 74 of them. They marked all 11 as open in Wisconsin. The rules say I had not looked at shipping answers for this check. But the notes were there, so don't treat this as blind.
- **The readers gave the same outcome on all 71 pages:** the same yes or no about some state with a ban being open, and the same open states. They differed on whether California's ban covers two of the listings (next line).
- **They did not agree about California.** The two California hits are seeds. The second reader left California out, because 3 CCR 3060.3 says "nursery stock" and doesn't settle whether seeds count. I count them, as the rules above say, because section 5007 of the state's code counts seed as a plant. Both listings are also open in Oregon and Wisconsin, so the 11 doesn't change. But the 2 in California is one reader's count.
- **Vermont's rule.** The text I saved is the final proposed filing. The state's agriculture agency says the rule took effect June 16, 2026. One hit (burning bush) rests on Vermont alone.
- **A second federal plant.** The list file ties velvet mesquite (*Prosopis velutina*) to the federal list, because 7 CFR 360.200 prints *Prosopis articulata* and USDA calls that a synonym. My first pass missed it. It gives no state list, so it is "can't tell".
- **One more check.** I added a line that shows how many hits are left if I read any one state's rule wrong.

### Added later on December 25, after the count was published on a branch

- **California seed: a correction.** I had counted two seed listings as open in California, as the rules above say. But my state data page says I couldn't settle whether 3 CCR 3060.3 covers seed, and the second reader hadn't counted them either. So both are now in their own group, "unclear", and California has none that count. This replaces the line about seed listings in "Measure 2" and "I count them" in the bullet above about California.
  - California by the page rule: was 2 of 192 (1.0%, 95 percent range 0.3 to 3.7). Now 0 of 192 (0.0%, 0 to 2.0), with 2 unclear.
  - The total stays at 11 of 192 (5.7%, 3.2 to 10.0; by shop 0.6 to 24.4; by plant 2.0 to 10.4). Both pages also leave open Wisconsin, which bans the sale and whose definition of a species includes seeds.
  - If neither listing counted for any state, it would be 9 of 192 (4.7%, 2.5 to 8.7; by shop 0.5 to 21.1; by plant 1.1 to 9.1).
- **Oregon.** Both hits in Oregon are these two seed listings. Oregon's rule exempts "agricultural seed". I read that as not covering tree and shrub seed, the same as on my state data page.
- **What the public table leaves out.** The table no longer has the shop number or the stock column. One shop holds more than half of the counted listings, so its number could be guessed, and a stock wording can point to a shop. The totals by shop, the range from redrawing whole shops, and the stock counts still come from those columns, which I keep in a private file. I also sorted the rows by plant and gave them new numbers, because the old order could be turned back into a list grouped by shop. I took shop and listing numbers and one quote from a shop page out of the notes above for the same reason. No count changed because of this. It's a courtesy, not a guarantee: someone could still match some listings to a shop, for example with the shop numbers in my state data.

### Added December 27, 2026

- **The last search ran.** The note above says a last search for state notes didn't run. It has now, on the 146 pages with no state list. A script found 121 different lines and Claude read all of them. None keeps the plant out of a state, so no outcome changed. No person has checked this. The method and the reasons are in `docs/checks/untested-results.md`.
