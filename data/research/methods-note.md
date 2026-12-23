# Listed plants for sale online: methods note

Vedhanth (GitHub: Vedu-2011), high-school student. December 23, 2026.

**Question.** How many plants on a state's official noxious weed or quarantine list are offered online with shipping to that state? I read 19 online plant sellers against four state lists on one day. This is a count of what pages say. I bought nothing.

## What I found

| State | Official list | List date | Listed plants | Found for sale, shipping to the state | Sellers | Rows read | Rows counted |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Minnesota | Department of Agriculture, Noxious Weed List | Jan 30, 2026 | 62 | **6** | 4 | 106 | 10 |
| California | Food and Agriculture, noxious weeds, 3 CCR 4500 | Jun 22, 2021, plus the Jul 1, 2024 amendment | 175 | **3** | 2 | 30 | 3 |
| Oregon | Department of Agriculture, quarantine, OAR 603-052-1200 | Oct 1, 2024 | 133 | **1 to 3** | 1 to 2 | 146 | 5 |
| Washington | State Department of Agriculture, quarantine, WAC 16-752-610 | Feb 7, 2026 | 132 | **3 to 4** | 3 to 4 | 218 | 14 |

**Why two of these are ranges.** Oregon: 2 of the 3 are sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in ORS 633.511). If the state reads that to cover them, the count is 1. Washington: 1 of the 4 is common fennel, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 3. The higher number is my reading, and the rest of this note uses it.

Don't add the states together: it is the same 19 sellers, and one listing can count in more than one state. The lists also do different things. Oregon's and Washington's rules bar sale. California's list is not by itself a ban on sales. 2 of Minnesota's 6 are "specially regulated" and can still be sold under the list's rules.

## Method

Claude, an AI assistant, read the pages and wrote the code, following the written rules below. "I" includes that work.

**Sellers.** The starting list was 106 major online plant sellers and marketplaces, picked by judgment. It is not a random sample. I kept a seller only if its robots.txt allows its product pages and I found nothing in its Terms against automated reading. That left 19, and no big marketplace. I skipped 87: 28 have Terms that forbid it, 9 bar AI robots, 9 have unclear or limiting Terms, 30 had no Terms I could find or read, and 11 did not load. Sellers are numbered, not named, in the public file.

**Search.** I searched each seller's public product list (33,842 product addresses in all) for every listed scientific name, the other names the state prints, and USDA PLANTS synonyms. I also searched titles for common names. Then I opened the pages that could be a listed plant.

**What counts.** A listing counts only if all three are true:

1. The page prints the listed scientific name or a listed synonym. A common name alone does not count.
2. The seller's text shows shipping to the state: it names the state, or says all 48 lower states, or it ships in the U.S. and names the states it does not ship to, and this state is not one. "We ship in the U.S." alone is "can't tell" and does not count.
3. The page let you order it that day.

**Left out.** 32 rows count. The other 468 stay in the file with the reason, such as sold out, shipping not clear, a garden crop form (like flowering carrot), a cultivar or hybrid a state exempts, or bulbing fennel. Seed mixes are not in the file. 57 Washington names and 4 Oregon names are on a weed list, but I found no sale rule for them. Their rows (53 in Washington, none in Oregon) are in "rows read" but never in a count. 1 in Washington (black locust) and none in Oregon would pass the same three tests.

## How much the count moves under other rules

| Plants counted | Minnesota | California | Oregon | Washington |
| --- | --- | --- | --- | --- |
| **My reading** | **6** | **3** | **3** | **4** |
| Leave out the plants in question (Oregon tree and shrub seed, Washington fennel) | – | – | 1 | 3 |
| Drop listings where shipping comes from a list of excluded states | 2 | 1 | 1 | 3 |
| Drop shops that sell by season | 5 | 3 | 3 | 4 |
| Leave out one seller, the one that matters most in that state | 3 | 1 | 1 | 3 |
| Add sold-out listings | 8 | 4 | 3 | 4 |
| Add shops that only say they ship in the U.S. | 14 | 8 | 16 | 14 |
| Drop butterfly bush | – | – | 2 | 3 |

The shipping rule moves the counts most. They are small, and they lean on a few sellers.

## Checks

**Against the saved pages.** A second AI reader compared a seeded random sample with the saved pages, in two rounds: 14 of 136 rows for Minnesota and California (0 with an error), then 37 of 364 rows for Oregon and Washington (4 with an error). Together that is 4 of 51, or 8% (95% interval 3% to 19%). It also read all 36 rows that met the three tests (4 of them for the plant kept apart) and found 5 with an error. That is eight different rows. Six gave only the smallest size's price, and two missed a line about where the shop doesn't ship. None changed which rows count. All are fixed. The rate is from before the fixes. Errors bunch by shop: one shop's price mistake was also in rows the first sample had missed. So the real uncertainty is wider than that interval.

**Against the live shops.** I also loaded 20 of the 32 rows behind the headline numbers again from the live shops, picked at random with at least two per state (15 listing pages, since one page can count in several states), 1 to 3 hours after the first read. An AI reader that hadn't seen the first answers read them. All 20 matched: same plant, same price, still open to order, still shipping to the state. This can't find plants I missed. It read the same listing and shipping pages the first reader used, and only rows that counted. For 8 of the rows, the second reader relied on a different kind of shipping text than the first. In 3 of them (Minnesota) one reader used a list of excluded states and the other didn't, so Minnesota's count without those lists depends partly on the reader. So this tests the reading, not how listings change over weeks. The row-by-row result is in `recheck2.json`.

## Limits

- **The reader and the checkers are Claude, an AI, not people.** Two readers of the same kind can share a blind spot. No botanist has checked the plant names.
- **Oregon's seed exemption is my reading.** I read "agricultural seed" as not covering tree and shrub seed. The state may read it differently.
- **Fennel is a kitchen herb.** I counted it because the pages print *Foeniculum vulgare* and don't sell it as a bulbing kind. The microgreen pages don't say either way.
- **A hand-picked group of sellers on one December day.** The counts are not market rates. A plant I did not find may still be sold under another name or on a site I could not read.
- **Some shipping text is thin.** Some counted rows rest on a shop-wide line, such as free shipping to the lower 48 states or a table of shipping prices, not a promise about that plant.
- **The page is not the checkout.** A shop may block an order later. Nothing here says a seller broke a law.

## Get the data

The listings, state lists, codebook, check results and the code that computes the numbers are in `data/research` and `scripts` at [github.com/Vedu-2011/bad-seed](https://github.com/Vedu-2011/bad-seed), and on the [Bad Seed data page](https://bad-seed.vercel.app/data). Researchers can request the version with seller names and listing URLs. Corrections are welcome as a GitHub issue.

Official lists: [Minnesota](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf), [California](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf) and its [2024 amendment](https://www.cdfa.ca.gov/plant/docs/2024/4500_Final_Approval_202402.pdf), [Oregon](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876), [Washington](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm). Plant synonyms: USDA PLANTS Database.
