# Listed plants for sale online: methods note

Vedhanth (GitHub: Vedu-2011), high-school student. Read December 23, finished December 25, 2026.

**Question.** How many plants on a state's official noxious weed or quarantine list are offered online with shipping to that state? I read 19 online plant sellers against eight state lists on one day. This is a count of what pages say. I bought nothing.

## What I found

| State | Official list | List date | Listed plants | Found for sale | Sellers | Rows read | Rows counted |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Minnesota | [Department of Agriculture, Noxious Weed List](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf) | Jan 30, 2026 | 62 | **6** | 4 | 106 | 10 |
| California | [Food and Agriculture, noxious weeds, 3 CCR 4500](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf) | Jun 22, 2021, [amended](https://www.cdfa.ca.gov/plant/docs/2024/4500_Final_Approval_202402.pdf) Jul 1, 2024 | 175 | **3** | 2 | 30 | 3 |
| Oregon | [Department of Agriculture, quarantine, OAR 603-052-1200](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876) | Oct 1, 2024 | 133 | **1 to 3** | 1 to 2 | 146 | 5 |
| Washington | [Department of Agriculture, quarantine, WAC 16-752-610](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm) | Feb 7, 2026 | 132 | **3 to 4** | 3 to 4 | 218 | 14 |
| Wisconsin | [Department of Natural Resources, ch. NR 40](https://docs.legis.wisconsin.gov/code/admin_code/nr/001/40.pdf) | Nov 2024 register | 145 | **14** | 9 | 163 | 18 |
| Michigan | [Prohibited and restricted species](https://www.michigan.gov/invasives/id-report/prohibitedrestricted) | none printed | 23 | **0** | 0 | 5 | 0 |
| New York | [Environmental Conservation, 6 NYCRR 575](https://extapps.dec.ny.gov/docs/lands_forests_pdf/islist.pdf) | Sep 10, 2014 | 75 | **6** | 5 | 121 | 31 |
| Pennsylvania | [Department of Agriculture, noxious weed lists](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists) | none printed | 164 | **4 to 5** | 2 to 3 | 83 | 10 |

**Why three of these are ranges.** Oregon: 2 of the 3 are sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in ORS 633.511). If the state reads that to cover them, the count is 1. Washington: 1 of the 4 is common fennel, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 3. Pennsylvania: 1 of the 5, Tree-of-heaven, is in the count only because of seed. Pennsylvania's law (3 Pa.C.S. 1511(c)) sends the seed of noxious weeds to the state's seed rule, 7 Pa. Code Chapter 111, and that rule doesn't name this plant. If the state reads that to allow the seed, the count is 4. The higher number is my reading, and the rest of this note uses it.

Don't add the states together: it is the same 19 sellers, and one listing can count in more than one state. The lists also do different things. Oregon, Washington, Wisconsin, Michigan and Pennsylvania bar sale of the plants counted here, with some exceptions. California's list is not by itself a ban on sales. 2 of Minnesota's 6 are "specially regulated" and can still be sold under the list's rules. 4 of New York's 6 are "regulated" and can be sold with a warning label; the rest are barred from sale. Wisconsin's list changes on January 1, 2027.

## Method

Claude, an AI assistant, read the pages and wrote the code, following the written rules below. "I" includes that work.

**Sellers.** The starting list was 106 major online plant sellers and marketplaces, picked by judgment. It is not a random sample. I kept a seller only if its robots.txt allows its product pages and I found nothing in its Terms against automated reading. That left 19, and no big marketplace. I skipped 87: 28 have Terms that forbid it, 9 bar AI robots, 9 have unclear or limiting Terms, 30 had no Terms I could find or read, and 11 did not load. Sellers are numbered, not named, in the public file.

**Search.** I searched each seller's public product list (33,842 product addresses in all) for every listed scientific name, the other names the state prints, and USDA PLANTS synonyms. I also searched titles for common names. Then I opened the pages that could be a listed plant.

**What counts.** A listing counts only if all three are true:

1. The page prints the listed scientific name or a listed synonym. A common name alone does not count.
2. The seller's text shows shipping to the state: it names the state, or says all 48 lower states, or it ships in the U.S. and names the states it does not ship to, and this state is not one. "We ship in the U.S." alone is "can't tell" and does not count.
3. The page let you order it that day.

**Left out.** 91 rows count. The other 781 stay in the file with the reason, such as sold out, shipping not clear, a garden crop form (like flowering carrot), a cultivar or hybrid a state exempts, or bulbing fennel. 57 Washington names and 4 Oregon names are on a weed list, but I found no sale rule for them. Their rows (53 in Washington, none in Oregon) are in "rows read" but never in a count. 1 in Washington (black locust) and none in Oregon would pass the same three tests.

## How much the count moves under other rules

| Plants counted | MN | CA | OR | WA | WI | MI | NY | PA |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **My reading** | **6** | **3** | **3** | **4** | **14** | **0** | **6** | **5** |
| Leave out the plants in question (OR and PA seed, WA fennel) | – | – | 1 | 3 | – | – | – | 4 |
| Drop listings where shipping comes from a list of excluded states | 2 | 1 | 1 | 3 | 9 | 0 | 4 | 4 |
| Drop shops that sell by season | 5 | 3 | 3 | 4 | 11 | 0 | 6 | 5 |
| Leave out one seller, the one that matters most in that state | 3 | 1 | 1 | 3 | 11 | 0 | 4 | 3 |
| Add sold-out listings | 8 | 4 | 3 | 4 | 16 | 0 | 8 | 6 |
| Add shops that only say they ship in the U.S. | 14 | 8 | 16 | 14 | 26 | 0 | 8 | 8 |

The shipping rule moves the counts most. The counts are small, and they lean on a few sellers.

## Checks

**Against the saved pages.** A second AI reader compared a seeded random sample with the saved pages, in 3 rounds: 14 of 136 rows for Minnesota and California (0 with an error), then 37 of 364 rows for Oregon and Washington (4 with an error), then 38 of 372 rows for Wisconsin, Michigan, New York and Pennsylvania (7 with an error). Together that is 11 of 89, or 12% (95% interval 7% to 21%). It also read all 95 rows that met the three tests (4 of them for the plant kept apart) and found 7 with an error. Most were wrong prices, shipping lines or notes. Two changed a count: one New York row left it and one Wisconsin row joined it. All are fixed and listed in the codebook, and the rate is from before the fixes. Errors bunch by shop, so the real uncertainty is wider than that interval.

**Against the live shops.** I also loaded 40 of the 91 rows behind the headline numbers again from the live shops, picked at random with at least two per state that has any (35 listing pages, since one page can count in several states), 0 to 9 hours after the first read. An AI reader that hadn't seen the first answers read them. 33 of the 40 matched outright: same plant, same price, still open to order, still shipping to the state. The other 7, all in the newest round of 20, did not. In four, the text I gave the reader had left out the shop's list of states. In two, it had left out a larger size's price. In one, the reader took the shipping line more strictly. Claude, who knew the first answers, read those newly loaded pages again and kept the first reading each time. This can't find plants I missed. For 9 of the rows, the second reader relied on a different kind of shipping text than the first. In 3 of them (Minnesota) one reader used a list of excluded states and the other didn't, so Minnesota's count without those lists depends partly on the reader. This tests the reading, not how listings change over weeks.

## Limits

- **The reader and the checkers are Claude, an AI, not people.** Two readers of the same kind can share a blind spot. No botanist has checked the plant names.
- **A hand-picked group of sellers on one December day.** The counts are not market rates. A plant I did not find may still be sold under another name or on a site I could not read.
- **Some shipping text is thin.** Some counted rows rest on a shop-wide line, such as free shipping to the lower 48 states or a table of shipping prices, not a promise about that plant.
- **The page is not the checkout.** A shop may block an order later. Nothing here says a seller broke a law.

## Get the data

The listings, state lists, codebook, check results and the code that computes the numbers are in `data/research` and `scripts` at [github.com/Vedu-2011/bad-seed](https://github.com/Vedu-2011/bad-seed), and on the [Bad Seed data page](https://bad-seed.vercel.app/data). The data is free to use with credit under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Researchers can request the version with seller names and listing URLs. Corrections are welcome as a GitHub issue.
