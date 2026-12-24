# What "6 of 74" means

Job fx5 701, Dec 24 2026. Every number here is printed by `scripts/impact/shop-interval.py` into `docs/impact/shop-interval.json`
from `docs/impact/audit-listings.csv` (one row per listing, shop letters only). No shop is named anywhere in this folder.

Run it again: `python3 -B scripts/impact/shop-interval.py | cmp - docs/impact/shop-interval.json` (same numbers every run), and
`python3 -B scripts/impact/test_shop_interval.py` (4 checks).

## The short version
- **What I counted.** On Dec 20 2026 I read 15,465 listings at 6 online plant shops that I picked. 74 of them name a plant that is on a state
  or federal weed law list. On 6 of those 74 pages (8.1%), the shop's own "does not ship to" list leaves open a state where selling that plant
  is banned today.
- **It is a floor, not a rate.** On 12 more pages I could not tell. If every one of them were a find, it would be 18 of 74 (24.3%). So if I read
  each state's rule right, the count on the pages I read is at least 6 and at most 18.
- **A standard check gives 3.8% to 16.6%, and it is too tidy.** It counts the 12 pages I could not tell as "no" (leave them out and it is 6 of 62,
  9.7%, range 4.5% to 19.5%). It also treats every page as separate. Pages for the same plant tend to match: all 3 Scotch broom pages were open,
  and only 2 of the 38 butterfly bush pages were. Grouping the pages by plant gives 0% to 25.7%.
- **It says nothing about shops I did not read.** I picked the six. Nobody drew them at random, so no range here is a rate for online plant
  shops in general.
- **It is about pages, not deliveries.** I placed no orders. 5 of the 6 were sold out that day.

## The six finds
| Shop | Plant | State left open | Listings | The state's rule, opened Dec 24 2026 |
|---|---|---|---:|---|
| E | Scotch broom, *Cytisus scoparius* | California | 3 | "Noxious weeds are prohibited from being produced, held or offered for sale as nursery stock in California" ([CDFA nursery manual, section 3, citing CCR 3060.3](https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm)). That page names the rule, not the plant; Scotch broom is on the CCR 4500 list it points to |
| B | Butterfly bush, *Buddleja davidii* | Washington | 1 | On the quarantine list as "Buddleia davidii (except accepted sterile cultivars)" ([WAC 16-752-610](https://app.leg.wa.gov/WAC/default.aspx?cite=16-752-610), effective 2/7/26). The ban on that list's plants: "It is prohibited to transport, buy, sell, offer for sale, or to distribute plants or plant parts of the regulated species" ([WAC 16-752-620](https://app.leg.wa.gov/WAC/default.aspx?cite=16-752-620)) |
| B | Italian arum, *Arum italicum* | Washington | 1 | On the same list, with no exception, under the same ban (WAC 16-752-620) |
| A | Butterfly bush, *Buddleja davidii* | Oregon and Washington | 1 | Oregon: only approved seedless varieties may be sold ([Oregon Department of Agriculture](https://www.oregon.gov/oda/nursery-christmas-tree/Pages/butterfly-bush.aspx)). Washington: the same two rules as Shop B's butterfly bush |

**Utah, found by the reviewer on Dec 24 and not in the headline.** The three Scotch broom pages also leave Utah open. Utah's list puts Scotch
broom in Class 4, the weeds "that pose a threat to the state through the retail sale or propagation in the nursery and greenhouse industry"
([Utah Department of Agriculture and Food, noxious weed list](https://ag.utah.gov/plant-industry/noxious-weed-control-resources/state-of-utah-noxious-weed-list), opened Dec 24 2026).
The Dec 20 audit never looked at Utah (see "What the audit skipped" below), and I have not read Utah's rule text itself, only its list page. The
count stays 6 either way, because these three pages are already finds for California. The published sentence still says "CA, OR, WA".

Three plants, four shop-and-plant pairs, three shops. Six listings is really four decisions by three sellers.

## The sample
| Step | Count | Source |
|---|---:|---|
| Shops read (picked by me) | 6 | `public/data/audit-public.json` `sellers_read` |
| Listings read | 15,465 | `listings_read` |
| Matched to a USDA plant by my name matcher | 2,181 | `matched_to_usda_plant` |
| Of those, on a state or federal law list (not counting lists my data files only as a sale ban; see below) | 112 | `on_a_state_law_list_by_resolver` |
| Product page names the same species | **74** (0.48% of all listings read) | `page_confirms_species` |
| Species among the 74 | 16 | `shop-interval.json` `what_was_sampled.species` |

Listings my matcher could not read never reached the 112, so 74 is not every regulated plant these shops sell. One shop has 36 of the 74.

### What the audit skipped (found by the reviewer, Dec 24; I checked it in the raw files)
The audit script kept a list row only when my data marks it "on a law list". 535 rows in 11 states are marked "sale ban" instead (Connecticut,
Florida, Maine, Mississippi, Montana, New Hampshire, New York, Ohio, Pennsylvania, Texas, Utah), and the script passed over them.
- **6 matched listings were never checked** because their plant is on a sale-ban list only: moneywort (2 listings, New Hampshire), seaberry
  (2, Maine), European mountain ash (1, Maine) and Japanese privet (1, Pennsylvania), at 3 shops. Their pages are unread. They are not in the 112 or the 74.
- **Among the 74 pages, the skipped states change nothing but Utah.** 54 of the 74 are plants with no row in those lists. Of the other 20, 5 block
  every such state, 1 gives no state list (already one of the 12 I could not tell), 11 are open only in New York, where the row says "Regulated"
  (may be sold with a label), and 3 are the Scotch broom pages, open in Utah.
- **One page has two name checks that disagree.** A butterfly bush page at Shop A is "confirmed" in one file and "genus or hybrid only" in another.
  It is one of the 4 "open, can't tell" pages, not a find. Without it the result would be 6 of 73, with 11 I could not tell.

## What the 74 pages did
| Outcome | Listings | Share |
|---|---:|---:|
| Shop blocks every state whose law list names the plant | 32 | 43.2% |
| **Open in a state where a sale ban is in force today** | **6** | **8.1%** |
| Open only where the plant is on the law list but selling it is still legal (18 of these are New Jersey, whose ban starts Jan 1 2030) | 21 | 28.4% |
| Open, but the variety is exempt | 1 | |
| Open, can't tell (3 sold as sterile butterfly bush, 1 New Mexico rule I could not read) | 4 | |
| Page gives no state list; plant is on a law list outside New Jersey | 8 | |
| Page gives no state list; plant is on a law list only in New Jersey | 2 | |
| Total | 74 | |

New Jersey's date: "Beginning January 1, 2030, the sale, distribution and/or export of any plant on this list is strictly prohibited"
([New Jersey Department of Agriculture](https://nj.gov/agriculture/divisions/pi/prog/InvasivePlants.shtml), opened Dec 24 2026).

## The ranges, each one answering a different question (for statistics readers)
| How the 74 are treated | 95% range | What it assumes |
|---|---|---|
| 74 separate draws (Wilson) | 3.8% to 16.6% | Each listing is independent. This is the range already in the CrackleHacks write-up |
| 74 separate draws (exact) | 3.0% to 16.8% | Same, with the exact binomial method |
| Whole shops redrawn, 20,000 times | 2.4% to 12.5% | Listings in one shop go together. Only 6 shops, so this is rough |
| Shops as clusters, survey formula, 5 degrees of freedom | 2.8% to 13.5% | Same idea, worked out by formula |
| Whole plants redrawn, 20,000 times | 0.0% to 25.7% | Listings of one plant go together |
| Whole shop-and-plant pairs redrawn | 1.3% to 19.4% | A shop decides once per plant |
| **Widest of the ranges above** | **0% to 25.7%** | Listings are grouped by shop and by plant at once. The reviewer redrew both together and got 0% to about 28% |

Reading them:
- **By shop, no one shop carries it.** The three shops with a find are at 1 of 10, 2 of 11 and 3 of 36. Take any one shop out and the rate stays
  between 6.3% and 9.0%. But three shops had no find, one of those had no page I could settle, and six shops are too few to say more. (The shop
  ranges come out a little narrower than Wilson. With 6 shops that is noise, not extra certainty, so I do not use them to tighten anything.)
- **By plant, it is lumpy.** Scotch broom 3 of 3, Italian arum 1 of 1, butterfly bush 2 of 38, and the other 13 plants 0 of 32. A different mix
  of plants would give a very different rate. This is the real weak point, and it is why the widest range starts at 0%.
- **Shops with a find:** 3 of 6. The exact range for that is 11.8% to 88.2%, which is to say six shops cannot give a share of shops.

Why the methods: the Wilson range is the one the NIST handbook recommends for a proportion, and its exact method is for small counts
([NIST/SEMATECH e-Handbook, section 7.2.4.1](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm), opened Dec 24 2026). Both assume
separate draws. Grouped data breaks that: "outcomes of individuals within a cluster are correlated rather than independent"
([Wu, Crespi & Wong 2012, *Contemporary Clinical Trials*](https://pmc.ncbi.nlm.nih.gov/articles/PMC3426610/), opened Dec 24 2026). That paper is
about medical trials; I use it only for that one idea.

## What it can say
1. On Dec 20 2026, at 3 of the 6 shops I read, at least one product page left open a state where selling that plant is banned.
2. Sellers already block a lot of it: 32 of 74 pages (43%) block every state whose law list names the plant.
3. 21 of 74 pages are open in a state whose law list names the plant but where selling it is still legal. The shop's state list does not stop
   those, so a warning could help there. Nobody has tested that, and I did not test checkout.

## What it cannot say
1. A rate for all online plant shops. I picked six.
2. That any banned plant was delivered. I placed no orders, a checkout can still block a state, and 5 of the 6 were sold out that day.
3. The full count at these six shops. On 12 pages I could not tell, listings my matcher missed were never checked, and 6 listings on
   sale-ban-only lists were skipped.
4. Anything about other days. One read, Dec 20 2026.
5. A legal finding. "Ban in force" is how Claude read each state's own page for me, not a lawyer's opinion.
6. How many people Bad Seed would help. Nobody has measured its users yet.

## Text for the write-up (plain, ready to paste)
> **How sure is 6 of 74?** 6 is the lowest it can be, if each state's rule was read right. On 12 more pages I could not tell, so the count
> on these 74 pages is from 6 to 18. 6 of 74 is 8.1%. With only 74 pages, the true share could be as low as 3.8% or as high as 16.6% (95% range), and that counts the
> 12 pages as "no". It also depends on the plant: all 3 Scotch broom pages were open, and only 2 of the 38 butterfly bush pages were. When I
> group the pages by plant, the range is 0% to 25.7%. I picked the six shops myself, so this is not a rate for all online plant shops. I placed
> no orders, and 5 of the 6 open pages were sold out that day.
