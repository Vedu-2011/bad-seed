# What "6 of 74" means

Job fx5 701, Dec 24 2026. Every number here is printed by `scripts/impact/shop-interval.py` into `docs/impact/shop-interval.json`
from `docs/impact/audit-listings.csv` (one row per listing, shop letters only). No shop is named anywhere in this folder.

Run it again: `python3 -B scripts/impact/shop-interval.py | cmp - docs/impact/shop-interval.json` (same numbers every run), and
`python3 -B scripts/impact/test_shop_interval.py` (4 checks).

## The short version
- **What I counted.** On Dec 20 2026 I read 15,465 listings at 6 online plant shops that I picked. 74 of them name a plant that is on a state
  or federal weed law list. On 6 of those 74 pages (8.1%), the shop's own "does not ship to" list leaves open a state where selling that plant
  is banned today.
- **It is a floor, not a rate.** 12 more pages could not be settled. If every one of them were a find, it would be 18 of 74 (24.3%). So on the
  pages I read, the true count is between 6 and 18.
- **The usual range is 3.8% to 16.6%, and it is too tidy.** It treats the 74 listings as 74 separate draws. They are not: one shop sells a plant
  to a state or it doesn't. All 3 Scotch broom listings were open, and only 2 of the 38 butterfly bush listings were. Redraw whole plants instead
  of single listings and the range is 0% to 25.7%.
- **It says nothing about shops I did not read.** I picked the six. Nobody drew them at random, so no range here is a rate for online plant
  shops in general.
- **It is about pages, not deliveries.** I placed no orders. 5 of the 6 were sold out that day.

## The six finds
| Shop | Plant | State left open | Listings | The state's rule, opened Dec 24 2026 |
|---|---|---|---:|---|
| E | Scotch broom, *Cytisus scoparius* | California | 3 | "Noxious weeds are prohibited from being produced, held or offered for sale as nursery stock in California" ([CDFA nursery manual, section 3, citing CCR 3060.3](https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm)). That page names the rule, not the plant; Scotch broom is on the CCR 4500 list it points to |
| B | Butterfly bush, *Buddleja davidii* | Washington | 1 | On the quarantine list as "Buddleia davidii (except accepted sterile cultivars)" ([WAC 16-752-610](https://app.leg.wa.gov/WAC/default.aspx?cite=16-752-610), effective 2/7/26) |
| B | Italian arum, *Arum italicum* | Washington | 1 | On the same list, with no exception |
| A | Butterfly bush, *Buddleja davidii* | Oregon and Washington | 1 | Oregon: only approved seedless varieties may be sold ([Oregon Department of Agriculture](https://www.oregon.gov/oda/nursery-christmas-tree/Pages/butterfly-bush.aspx)) |

Three plants, four shop-and-plant pairs, three shops. Six listings is really four decisions by three sellers.

## The sample
| Step | Count | Source |
|---|---:|---|
| Shops read (picked by me) | 6 | `public/data/audit-public.json` `sellers_read` |
| Listings read | 15,465 | `listings_read` |
| Matched to a USDA plant by my name matcher | 2,181 | `matched_to_usda_plant` |
| Of those, on a state or federal law list | 112 | `on_a_state_law_list_by_resolver` |
| Product page names the same species | **74** (0.48% of all listings read) | `page_confirms_species` |
| Species among the 74 | 16 | `shop-interval.json` `what_was_sampled.species` |

Listings my matcher could not read never reached the 112, so 74 is not every regulated plant these shops sell. One shop has 36 of the 74.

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

## The ranges, each one answering a different question
| How the 74 are treated | 95% range | What it assumes |
|---|---|---|
| 74 separate draws (Wilson) | 3.8% to 16.6% | Each listing is independent. This is the range already in the CrackleHacks write-up |
| 74 separate draws (exact) | 3.0% to 16.8% | Same, with the exact binomial method |
| Whole shops redrawn, 20,000 times | 2.4% to 12.5% | Listings in one shop go together. Only 6 shops, so this is rough |
| Shops as clusters, survey formula, 5 degrees of freedom | 2.8% to 13.5% | Same idea, worked out by formula |
| Whole plants redrawn, 20,000 times | 0.0% to 25.7% | Listings of one plant go together |
| Whole shop-and-plant pairs redrawn | 1.3% to 19.4% | A shop decides once per plant |
| **Widest of all** | **0% to 25.7%** | |

Reading them:
- **By shop, the rate is even.** The three shops with a find are at 1 of 10, 2 of 11 and 3 of 36. Take any one shop out and the rate stays between
  6.3% and 9.0%. The headline does not lean on one shop. (The shop ranges come out a little narrower than Wilson. With 6 shops that is noise, not
  extra certainty, so I do not use them to tighten anything.)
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
2. Sellers already block most of it: 32 of 74 pages block every state whose law list names the plant.
3. 21 of 74 pages are open in a state whose law list names the plant but where selling it is still legal. No shop rule and no sale ban stands
   in the way there. A warning on the page is the only check, and that is the gap Bad Seed is built for.

## What it cannot say
1. A rate for all online plant shops. I picked six.
2. That any banned plant was delivered. I placed no orders, a checkout can still block a state, and 5 of the 6 were sold out that day.
3. The full count at these six shops. 12 pages could not be settled, and listings my matcher missed were never checked.
4. Anything about other days. One read, Dec 20 2026.
5. A legal finding. "Ban in force" is my reading of each state's own page, not a lawyer's.
6. How many people Bad Seed would help. Nobody has measured its users yet.

## Text for the write-up (plain, ready to paste)
> **How sure is 6 of 74?** It is 8.1% of the pages I read, and a floor. I could not settle 12 more pages; if every one were a find it would be
> 18 of 74. Counted as 74 separate listings, the 95% range is 3.8% to 16.6%. But one shop sells a plant to a state or it doesn't: all 3 Scotch
> broom listings were open and only 2 of 38 butterfly bush ones were. Redrawing whole plants gives 0% to 25.7%. I picked the six shops, so none
> of this is a rate for online plant shops in general. I placed no orders, and 5 of the 6 were sold out that day.
