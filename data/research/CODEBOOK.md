# Codebook: state-listed plants found for sale online in eight states

I read public plant listings and checked them against the official lists of eight states: Minnesota, California, Oregon, Washington, Wisconsin, Michigan, New York and Pennsylvania. Each row is one online listing for a plant on one of those lists. The lists don't all do the same thing, so read "The state lists" below before you compare states. I'm a student, and I built this for Bad Seed, a free plant checker.

**An AI did most of the reading.** Claude, an AI assistant, wrote the code, read the saved pages and Terms, and decided row by row which plant each listing was, using the rules below. A second AI reader then checked a random part of the rows. No botanist has checked them. "I" in this file means me working with that assistant.

<!-- numbers:start -->
## The numbers

**6 of 62 Minnesota-listed plants found for sale with shipping to Minnesota from 4 sellers, out of 19 I checked.**

- Read 2026-12-23. 106 rows, 10 counted.
- The plants: Amur maple (Acer ginnala), Tree of heaven (Ailanthus altissima), Autumn Olive (Elaeagnus umbellata), Callery pear (Pyrus calleryana), Black locust (Robinia pseudoacacia), Rowan mountain ash (Sorbus aucuparia).
- By list section: 1 Prohibited (eradicate), 3 Restricted, 2 Specially regulated.
- Rows not counted: 52 not an exact name match, 14 from sellers that don't ship the plant to the state, 25 where I can't tell about shipping, 5 not open to order.
- Plants counted under a different rule: 5 without shops that sell by season, 2 without `excluded_states_listed` rows, 8 with sold-out listings added, 14 with `us_general` rows added.

**3 of 175 California-listed plants found for sale with shipping to California from 2 sellers, out of 19 I checked.**

- Read 2026-12-23. 30 rows, 3 counted.
- The plants: joint-vetch (Aeschynomene spp.), tree of heaven (Ailanthus altissima), Scotch broom (Cytisus scoparius).
- Rows not counted: 11 not an exact name match, 1 from sellers that don't ship the plant to the state, 11 where I can't tell about shipping, 4 not open to order.
- Plants counted under a different rule: 3 without shops that sell by season, 1 without `excluded_states_listed` rows, 4 with sold-out listings added, 8 with `us_general` rows added.

**1 to 3 of 133 plants on Oregon's quarantine list found for sale with shipping to Oregon from 1 to 2 sellers, out of 19 I checked.**

- Why a range: 2 of the 3 are sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in ORS 633.511). If the state reads that to cover them, the count is 1. The lines below use my reading, 3.
- Read 2026-12-23. 146 rows, 5 counted.
- The plants: Tree of heaven (Ailanthus altissima), Butterfly bush (Buddleja davidii), Broom: Scotch (Cytisus scoparius).
- Rows not counted: 59 not an exact name match, 49 from sellers that don't ship the plant to the state, 28 where I can't tell about shipping, 5 not open to order.
- Plants counted under a different rule: 3 without shops that sell by season, 1 without `excluded_states_listed` rows, 3 with sold-out listings added, 16 with `us_general` rows added.
- Kept apart: 4 plant names are on Oregon's weed list, but I found no sale rule for them. None of them passed the same counting rule. No row is for these plants.

**3 to 4 of 132 plants on Washington's quarantine list found for sale with shipping to Washington from 3 to 4 sellers, out of 19 I checked.**

- Why a range: 1 of the 4 is common fennel, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 3. The lines below use my reading, 4.
- Read 2026-12-23. 218 rows, 14 counted.
- The plants: Italian arum (Arum italicum), butterfly bush (Buddleia davidii), common fennel (Foeniculum vulgare), meadow clary (Salvia pratensis).
- Rows not counted: 79 not an exact name match, 43 from sellers that don't ship the plant to the state, 23 where I can't tell about shipping, 6 not open to order.
- Plants counted under a different rule: 4 without shops that sell by season, 3 without `excluded_states_listed` rows, 4 with sold-out listings added, 14 with `us_general` rows added.
- Kept apart: 57 plant names are on Washington's weed list, but I found no sale rule for them. 1 of them passed the same counting rule: black locust (Robinia pseudoacacia), 4 listings from 3 sellers. 53 rows are for these plants, and none is in the headline.

**14 of 145 Wisconsin-listed plants found for sale with shipping to Wisconsin from 9 sellers, out of 19 I checked.**

- Read 2026-12-23. 163 rows, 18 counted.
- The plants: Amur maple (Acer tataricum ssp. ginnala), Tree of heaven (Ailanthus altissima), Siberian peashrub (Caragana arborescens), Crown vetch (Coronilla varia), Scotch broom (Cytisus scoparius), Autumn olive (Elaeagnus umbellata), Dame’s rocket (Hesperis matronalis), Lyme grass or sand ryegrass (Leymus arenarius), White mulberry (Morus alba), Woodland forget-me-not (Myosotis sylvatica), Sawtooth oak (Quercus acutissima), Black locust (Robinia pseudoacacia), Garden heliotrope (Valeriana officinalis), Chinese wisteria (Wisteria sinensis).
- By list section: 3 Prohibited, 1 Prohibited or restricted, by county, 10 Restricted.
- Rows not counted: 73 not an exact name match, 13 from sellers that don't ship the plant to the state, 57 where I can't tell about shipping, 2 not open to order.
- Plants counted under a different rule: 11 without shops that sell by season, 9 without `excluded_states_listed` rows, 16 with sold-out listings added, 26 with `us_general` rows added.

**0 of 23 Michigan-listed plants found for sale with shipping to Michigan from 0 sellers, out of 19 I checked.**

- Read 2026-12-23. 5 rows, 0 counted.
- The plants: none.
- Rows not counted: 0 not an exact name match, 3 from sellers that don't ship the plant to the state, 2 where I can't tell about shipping, 0 not open to order.
- Plants counted under a different rule: 0 without shops that sell by season, 0 without `excluded_states_listed` rows, 0 with sold-out listings added, 0 with `us_general` rows added.

**6 of 75 New York-listed plants found for sale with shipping to New York from 5 sellers, out of 19 I checked.**

- Read 2026-12-23. 121 rows, 31 counted.
- The plants: Japanese Barberry (Berberis thunbergii), Japanese Virgin's Bower (Clematis terniflora), Winter Creeper (Euonymus fortunei), Chinese Silver Grass (Miscanthus sinensis), Golden Bamboo (Phyllostachys aurea), Black Locust (Robinia pseudoacacia).
- By list section: 2 Prohibited, 4 Regulated (may be sold with a warning label).
- Rows not counted: 26 not an exact name match, 29 from sellers that don't ship the plant to the state, 18 where I can't tell about shipping, 17 not open to order.
- Plants counted under a different rule: 6 without shops that sell by season, 4 without `excluded_states_listed` rows, 8 with sold-out listings added, 8 with `us_general` rows added.

**4 to 5 of 164 Pennsylvania-listed plants found for sale with shipping to Pennsylvania from 2 to 3 sellers, out of 19 I checked.**

- Why a range: 1 of the 5, Tree-of-heaven, is in the count only because of seed. Pennsylvania's law (3 Pa.C.S. 1511(c)) sends the seed of noxious weeds to the state's seed rule, 7 Pa. Code Chapter 111, and that rule doesn't name this plant. If the state reads that to allow the seed, the count is 4. The lines below use my reading, 5.
- Read 2026-12-23. 83 rows, 10 counted.
- The plants: Tree-of-heaven (Ailanthus altissima), Japanese Barberry (Berberis thunbergii), Japanese privet (Ligustrum japonicum), Chinese privet (Ligustrum sinense), Callery pear (Pyrus calleryana).
- By list section: 1 Noxious weed, Class A, 4 Noxious weed, Class B.
- Rows not counted: 20 not an exact name match, 27 from sellers that don't ship the plant to the state, 15 where I can't tell about shipping, 11 not open to order.
- Plants counted under a different rule: 5 without shops that sell by season, 4 without `excluded_states_listed` rows, 6 with sold-out listings added, 8 with `us_general` rows added.

Sellers: 19 read (33,842 product addresses), 87 skipped: 28 because their Terms forbid automated reading, 9 because their robots.txt bars AI robots, 9 because their Terms were unclear or limiting, 30 because I found no Terms page, or the site blocked it, 11 because the site did not load.

Second check, Minnesota and California (2026-12-23, random seed 20261223): A second AI reader compared 14 random rows of 136 with the saved pages and found no errors. It also checked all 13 counted rows, with no errors. Its remarks led to a few small changes, listed in the codebook.

Changed after the checks:

- One counted mountain ash listing is a potted tree, and the shop's chart that names Minnesota is for bare-root plants. Its evidence went from `names_state` to the weaker `excluded_states_listed`. It still counts.
- One uncounted listing for mountain ash cuttings went from `yes` to `cant_tell` for the same reason.
- One uncounted St. John's wort listing went from `none` to `us_general`.
- Notes now say when a price is for 10 packets, and what the list says about specially regulated plants.
- A separate review of the files led to new seller numbers, rows ordered by those numbers, standard plant spellings, and one wrong saltcedar synonym removed. No counts changed.

Second check, Oregon and Washington (2026-12-23, random seed 20261224): A second AI reader compared 37 random rows of 364 with the saved pages and found 4 with an error (11%). It also checked all 23 counted rows, with 5 errors. In the Oregon and Washington round, that was eight different rows. Six gave only the smallest size's price, and two missed a line about where the shop doesn't ship. None changed which rows count. Everything it found is fixed, and the changes are listed in the codebook.

Changed after the checks:

- One shop's prices covered only its smallest size. 14 Washington rows now show the full range of sizes in stock. The same mistake was in 5 Minnesota and California rows that were not in the first check's sample, and those are fixed too.
- 10 uncounted butterfly bush rows from one shop went from `us_general` to `excluded_states_listed`, because the page lists places it does not ship to and the state is not one. All 10 were sold out.
- Oregon's butterfly bush entry now includes the exemption the state prints with it. In the list file, 57 Washington weed-list names have a new read date, because I checked them against the state's 2026 document.
- One fennel row lost a note its page did not support, and eight rows for two butterfly bush cultivars now say that another shop prints them as hybrids.
- One Washington row went from `exact synonym` to `exact name`, because *Buddleja* and *Buddleia* are two spellings of one name.
- A separate review of the files led to clearer wording about Oregon's seed exemption, Washington's sale rule and butterfly bush hybrids. No counts changed.

Second check, Wisconsin, Michigan, New York and Pennsylvania (2026-12-23, random seed 20261226): A second AI reader compared 38 random rows of 372 with the saved pages and found 7 with an error (18%). It also checked all 59 counted rows, with 2 errors. In the round for Wisconsin, Michigan, New York and Pennsylvania, it was eight different rows. Two were listings of another clematis that shares an old name with the listed one, two had a wrong or missing price, two missed what the shop says about shipping, and two had a note about a page that never loaded. Two of the eight changed the count: one New York row left it and one Wisconsin row joined it. Everything it found is fixed, and the changes are listed in the codebook.

Changed after the checks:

- One counted New York listing for sweet autumn clematis describes a New Zealand clematis that shares an old name with it. It is now `other` and no longer counts. An uncounted listing with the same mix-up is `other` too. The plant still counts in New York through another shop.
- One Wisconsin crown vetch listing went from `cant_tell` to `excluded_states_listed`. Its page names three states the shop does not ship to, and Wisconsin is not one. It now counts.
- One shop's prices were missing or incomplete. I read all of that shop's pages again, in every state's rows. 29 rows have a new price, and five rows that said `yes` for stock are really sold out. One of the five is an Oregon row. None of the five counted before.
- Two rows from another shop had a price that covered a three-pack. They now show single plants only.
- Seven uncounted bush clover and reed canary grass rows from one shop went from `us_general` to `all_lower_48`, because their small bags are covered by the shop's free shipping line.
- Three rows for pages that never loaded now say that the plant is known only from the web address.
- A separate review of the finished files found one more. A counted New York black locust listing went from `excluded_states_listed` to `names_state`, because the shop's bare-root shipping chart names New York. The count did not change.

Live check, Minnesota, California, Oregon and Washington (2026-12-23, random seed 20261225): I also loaded 20 of the 32 rows behind the headline numbers for Minnesota, California, Oregon and Washington again from the live shops, picked at random with at least two per state that has any (15 listing pages, since one page can count in several states), 1 to 3 hours after the first read. An AI reader that hadn't seen the first answers read them. All 20 matched: same plant, same price, still open to order, still shipping to the state. This can't find plants I missed. For 8 of the rows, the second reader relied on a different kind of shipping text than the first. In 3 of them (Minnesota) one reader used a list of excluded states and the other didn't, so Minnesota's count without those lists depends partly on the reader.

Live check, Wisconsin, New York and Pennsylvania (2026-12-23, random seed 20261227): I also loaded 20 of the 59 rows behind the headline numbers for Wisconsin, New York and Pennsylvania again from the live shops, picked at random with at least two per state that has any (20 listing pages, since one page can count in several states), 0 to 9 hours after the first read. An AI reader that hadn't seen the first answers read them. 13 of the 20 matched outright: same plant, same price, still open to order, still shipping to the state. The other 7 did not. In four, the text I gave the reader had left out the shop's list of states. In two, it had left out a larger size's price. In one, the reader took the shipping line more strictly. Claude, who knew the first answers, read those newly loaded pages again and kept the first reading each time. This can't find plants I missed. For one of the rows, the second reader relied on a different kind of shipping text than the first. It doesn't involve a list of excluded states.
<!-- numbers:end -->

## Files

| File | What it is |
|---|---|
| `listings.csv` | One row per listing per state. Sellers are numbered (Seller 01, Seller 02…). No listing links. |
| `state-lists.csv` | Every entry on the state lists, with the exact list text and the other names I searched for. |
| `stats.json` | Every number above. `scripts/research-stats.ts` computes it from the two CSV files. |
| `method.json` | How many sellers I read and skipped, and when. |
| `recheck.json` | The result of each second check of the rows: one for Minnesota and California, one for Oregon and Washington, and one for the four states I added last. |
| `recheck2.json`, `recheck3.json` | The live checks. `states` says which states' rows each one drew from. They show which counted rows I loaded again from the shops, and whether each was the same, changed, gone, or wrong the first time. `other_shipping_text` lists the rows where the two readers relied on different kinds of shipping text. `settled` lists the rows where the blind reader and the first read did not agree by themselves, and how Claude settled them. One counted Wisconsin row, `WI-053`, joined the count after the live check was drawn, so it could not be picked. |
| `methods-note.pdf`, `methods-note.md` | A two-page summary of the question, method, checks and limits, for researchers. |

**Researchers can request the full version with seller names and listing URLs.**

Seller numbers were drawn at random and stay the same between versions. The copy also leaves out listing titles, the seller's own shipping words and cultivar names, because a search for those can lead straight to the shop. Someone could still match a row to a shop by plant and price, so treat the numbers as a courtesy, not a guarantee.

## Columns in `listings.csv`

| Column | Meaning |
|---|---|
| `row_id` | State code plus a number. |
| `state` | `MN`, `CA`, `OR`, `WA`, `WI`, `MI`, `NY` or `PA`: the state whose list this row was checked against. A listing for a plant on more than one list has a row for each state. |
| `list_entry` | The state list's entry, laid out as common name – scientific name, with any exemption or county limit it carries. I fixed small misprints in names, and a few entries differ slightly from the page, as noted under "The state lists". I cut a "more information" link from Oregon's butterfly bush entry. New York prints its exempt cultivars on a separate page, so I added them after a semicolon. |
| `list_kind` | The list section. Minnesota: Prohibited (eradicate), Prohibited (control), Restricted, Specially regulated. California: Noxious weed (3 CCR 4500). Oregon: Quarantine, A list; Quarantine, B list; Weed policy list only (no sale rule found). Washington: Quarantine; Noxious weed list only, Class A, B or C (no sale rule found). Wisconsin: Prohibited; Restricted; Prohibited or restricted, by county. Michigan: Prohibited; Restricted. New York: Prohibited; Regulated (may be sold with a warning label). Pennsylvania: Noxious weed, Class A, B or C, with the federal noxious weeds that Class C takes in marked. |
| `list_source_url` | The official document I read. |
| `list_name` | The entry's scientific name, without authors. Matches `list_name` in `state-lists.csv`. |
| `scientific_name_matched` | The listed name or synonym I found on the page. I give the standard spelling and leave out cultivars, because a shop's own spelling can lead to it. Blank if the page prints no scientific name. |
| `match_confidence` | `exact name`: the page prints the listed scientific name. *Buddleja* and *Buddleia* count as one spelling. `exact synonym`: it prints another name for the same plant that the state list or the USDA PLANTS name list gives. `other`: anything weaker, such as a common name only, a garden crop form, or a cultivar the list treats differently. |
| `seller` | The seller's number. |
| `date_checked_pt` | The day I read the listing, Pacific time. |
| `price_shown` | The price on the page, lowest to highest if there were several sizes. If any size could be ordered, only the sizes in stock are included. Some prices come from the page's data, not its visible text. Blank if none was shown. |
| `available_when_checked` | `yes` if the page let you order it, `no` if it was sold out or not orderable, or `unclear`. One shop takes orders all year and ships by season, and its pages show no stock count. Its rows say `yes`, with "Sold by season" in `notes`. |
| `ships_to_state` | `yes`, `no` or `cant_tell`. |
| `evidence_type` | What the seller's text was. See the next table. |
| `ships_to_state_evidence` | The same thing in words. The full version has the seller's own words, sometimes from two pages joined with " / ", and links to those pages. A few of those words are in the page's data, not its visible text. |
| `cant_tell` | `true` when I could not confirm shipping to the state either way. |
| `notes` | Anything that affects how to read the row. |

### How shipping was shown (`evidence_type`)

| Value | What the page said | `ships_to_state` |
|---|---|---|
| `names_state` | The seller's text names this state as one it ships to. | yes |
| `all_lower_48` | The seller says it ships to all 48 lower states, or to every state. | yes |
| `excluded_states_listed` | The seller ships in the U.S., the listing names the states it does not ship to, and this state is not one of them. | yes |
| `us_general` | Only a general line about shipping in the U.S. | cant_tell |
| `restriction_list_only` | A list of states it does not ship to, with no line saying where it does ship. | cant_tell |
| `restriction_unclear` | The shop-wide line covers the state, but a limit may be missing from this listing. | cant_tell |
| `none` | Nothing that settles it. | cant_tell |
| `excludes_state` | The listing or the shop says it does not ship to this state. | no |

`excluded_states_listed` is my reading of the page, not a promise by the seller. The numbers above say how the count changes without it.

## The counting rule

A row counts toward the headline only if all three are true:

1. `match_confidence` is `exact name` or `exact synonym`.
2. `ships_to_state` is `yes`.
3. `available_when_checked` is `yes`.

Every other row stays in the file so you can apply your own rule.

**Why Oregon, Washington and Pennsylvania are ranges.** Each state's rule has one exemption that might cover a plant I counted. The higher number is my reading. The lower one leaves out the counted rows in question, which are marked in `notes` ("Tree or shrub seed" for Oregon, "Fennel sold for its leaves or as microgreens" for Washington, "Seed of a listed plant" for Pennsylvania). The range covers only that one question. The other rules listed under each state can move a count further.

For Oregon and Washington, the headline also covers only the plants in the state's quarantine rule, which is the rule about sales. Plants that are only on the state's weed list are counted apart, on their own line in the numbers. To leave them out of the file yourself, drop every row where `list_kind` says "no sale rule found".

## The state lists

**Minnesota.** Minnesota Department of Agriculture, "Noxious Weed List," updated January 30, 2026, read December 23, 2026 from the copy at the [Minnesota Legislative Reference Library](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf). What the list says about each section:

- Prohibited Eradicate: "Must be eradicated by killing the above- and below-ground parts of the plant."
- Prohibited Control: "Must be controlled to prevent the maturation and spread of propagating parts."
- Both prohibited sections: "These species cannot be transported illegally, propagated, or sold in Minnesota."
- Restricted Noxious Weeds: "May not be sold or transported illegally in Minnesota."
- Specially Regulated Plants: "must be handled, controlled, or eradicated according to specified regulations." These can still be sold under the rules the list prints. Amur maple, Norway maple and Tatarian maple need a label with planting advice. Rowan mountain ash is in a "three-year production phase-out period, after which sale of this species will be prohibited." They are counted because the list names them, and the numbers above show them separately. **So a counted plant is a listed plant, not always a plant that is barred from sale.**

**California.** California Department of Food and Agriculture, ["California Noxious Weeds"](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf) (as of June 22, 2021), with the [amendment that took effect July 1, 2024](https://www.cdfa.ca.gov/plant/docs/2024/4500_Final_Approval_202402.pdf). This list, Title 3, section 4500 of the California Code of Regulations, names plants that are noxious weeds. Being on it is not by itself a ban on sales. California's quarantine and seed rules are separate, and I did not check them here.

**Oregon.** Oregon Department of Agriculture, [rule 603-052-1200, "Quarantine; Noxious Weeds"](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876), in effect October 1, 2024, read December 23, 2026. The rule says: "All plants listed in section (3) of this rule are prohibited from transport, purchase, sale or offering for sale in the State of Oregon." Its A list and B list both fall under that sentence.

- The rule exempts "agricultural seed." [Oregon's seed law](https://www.oregonlegislature.gov/bills_laws/ors/ors633.html) (ORS 633.511) says that means "fiber, forage and grass crop seed and any other kind of seed or bulblet commonly recognized in this state as agricultural seed or as lawn or turf seed," as the state's director of agriculture may decide. Seed listings are in this file. The tree of heaven and Scotch broom listings counted for Oregon are both seeds. I read the exemption as not covering tree and shrub seeds, but that is my reading, not the state's. That is why Oregon is a range: the lower number leaves both out.
- The rule also covers the federal noxious weed list by reference. I left those plants out unless Oregon names them too, so this is not every plant the rule covers.
- A few plants are only on the department's [weed policy list](https://www.oregon.gov/oda/Documents/Publications/Weeds/NoxiousWeedPolicyClassification.pdf). I found no sale rule for them.

**Washington.** Washington State Department of Agriculture, [WAC 16-752-610, as adopted in WSR 26-02-069](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm), in effect February 7, 2026, read December 23, 2026. The part that bars sales is the next section, WAC 16-752-620. I read it in the state's copy of the chapter certified August 12, 2025. That section says it is prohibited "to transport, buy, sell, offer for sale, or to distribute plants or plant parts of the regulated species," and "to sell, offer for sale, or distribute seed packets of the seed, flower seed blends, or wildflower mixes of these regulated species."

- It names seed packets. I count seed listings of any size.

- Washington's [weed list for 2026](https://www.nwcb.wa.gov/pdfs/scientific-name-2026.pdf) (read December 23, 2026) is longer than its quarantine list. I found no sale rule for the plants that are only there, and black locust is one of them. The numbers above count names: one entry for beach grasses is split into three.

**Wisconsin.** Wisconsin Department of Natural Resources, [chapter NR 40 of the Administrative Code](https://docs.legis.wisconsin.gov/code/admin_code/nr/001/40.pdf), "Invasive Species Identification, Classification and Control," as printed in the November 2024 register, read December 23, 2026 and checked again December 25. For prohibited species, "no person may transport, possess, transfer, or introduce" them. For restricted plants the same sentence leaves out "possess." The rule says "transfer" means "to buy, sell, trade, barter, exchange, give or receive or to offer to" do so. So both sections cover sales. "Introduce" covers planting.

- **Exceptions.** The state can issue permits for research, public display and other purposes. Moving a plant by accident is not a violation if the person took "reasonable precautions." Plants can be moved or given away to be identified or disposed of. Multiflora rose can be sold as rootstock for ornamental roses. The rule has a few narrower exceptions too.
- **Dates.** The rule began September 1, 2009, most later plants were added May 1, 2015, and a few entries changed May 1, 2017. The rule prints a date beside each restricted plant added after 2009.
- The rule's definition of a species "includes seeds, propagules and individual living specimens," and it takes in cultivars and hybrids. So a seed listing counts, and there is no range.
- Fourteen plants are prohibited in some counties and restricted in the others. Those have their own `list_kind`. The counties after "except in" in `list_entry` are the ones where the plant is restricted. It is prohibited in the rest of the state.
- A few entries leave out cultivars, for example "except all cultivars" for Amur maple. Those cultivars are marked `other`. The restricted section also gives plants that were already in the state when they were listed, and that aren't prohibited in any county, a phase-out of 3 years (5 for trees and shrubs). For the plants on this list, that time is over.
- **The list changes on January 1, 2027.** The department's [page on regulated species](https://dnr.wisconsin.gov/topic/Invasives/RegulatedSpecies) links to a summary of the changes, and says the page itself is still being updated. Plants with a phase-out may still be shipped into the state in 2027 if they were ordered before November 20, 2026. I used the list in force on the day I read the shops.

**Michigan.** State of Michigan, [prohibited and restricted species](https://www.michigan.gov/invasives/id-report/prohibitedrestricted), land and water plants, from a copy I saved December 20, 2026. The page prints no list date. On December 23 the site turned away my reader, so I did not load it again. [State law](https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-324-41303) says a person "shall not knowingly possess a live organism" on either list, with some exceptions. The list is short, and most of it is water plants.

- **What it bars.** The state's page says that for both sections it is "unlawful to possess, introduce, import, sell or offer that species for sale as a live organism, except under certain circumstances." In the law itself, possession is MCL 324.41303 and introducing a plant is MCL 324.41305.
- **Exceptions.** The law allows handing a plant in to be identified, work to control or destroy it, permits for education or research, and restricted water plants held under a state order. Sterile purple loosestrife cultivars that the state has approved are not on the list (MCL 324.41301).
- **Dates.** Those two sections took effect March 30, 2004. The state has added plants by order since then, and its page doesn't say when each one joined.
- Callery pear, two buckthorns and Japanese barberry join the restricted list on January 1, 2028. From then it will be unlawful to introduce, import, sell or propagate them, or to possess them with intent to distribute. They are not on the list used here.
- The page also lists starry stonewort, which is an alga, and cylindro, which is a bacterium. I left both out because this file is only about plants. Wisconsin and New York list algae in sections of their own, and I left those out too.
- Michigan's seed law has its own weed seed list. I did not use it.
- **The count is zero.** Autumn olive is the only listed plant I found on sale at these shops, and none of its listings both ships to Michigan for sure and was open to order.

**New York.** New York State Department of Environmental Conservation, [Prohibited and Regulated Invasive Species](https://extapps.dec.ny.gov/docs/lands_forests_pdf/islist.pdf) (6 NYCRR Part 575), dated September 10, 2014, in effect since March 10, 2015, read December 23, 2026 and checked again December 25. The two sections do different things:

- Prohibited plants: no one may "sell, import, purchase, transport, introduce or propagate" them, or possess them with intent to do most of those things.
- Regulated plants can be possessed, sold, bought, propagated and transported. They can't be released where they could grow wild. The department says they "must be labeled in at least 14 point font with the warning: 'Invasive Species - Harmful to the Environment'." The numbers above show the two kinds separately. I did not record which listings show the warning.
- **Exceptions.** The rule exempts plants moved for disposal or identification, control work, accidents where the person took reasonable precautions, and people with a permit.
- **Dates.** Japanese barberry had one extra year of sales after the rule took effect. That year ended in March 2016, so it is treated like the other prohibited plants here.
- The state [exempts some cultivars](https://dec.ny.gov/nature/invasive-species/resources-regulations/regulations) of Japanese barberry, Chinese silver grass and winter creeper. Its page calls each one "Conditionally Exempt." Those are marked `other`.

**Pennsylvania.** Pennsylvania Department of Agriculture, [Controlled Plant and Noxious Weed lists](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists), read December 23, 2026 and checked again December 25. The page prints no list date. It says noxious weeds "cannot be sold, transported, planted, or otherwise propagated in Pennsylvania." Class A, B and C all fall under that sentence. The classes say how the state fights each weed, not whether it can be sold.

- **The law.** 3 Pa.C.S. 1515(b) makes it a violation "to distribute, cultivate or propagate any noxious weed" in the state. The one exception it prints is a permit for education or research.
- **Dates.** That law is [Act 46 of 2017](https://www.legis.state.pa.us/WU01/LI/LI/US/HTM/2017/0/0046..HTM), signed October 30, 2017, in effect 60 days later. A plant the state adds later counts 60 days after it is published in the Pennsylvania Bulletin. The page doesn't give those dates plant by plant.
- Class C takes in the federal noxious weed list, so I included those plants. They are most of the names. No listing for them counted. I left out one federal entry, *Caulerpa taxifolia*, because it is an alga. Starry stonewort is an alga too, but Pennsylvania prints it by name among its own Class A weeds, so it is one of the names here. No shop had it.
- Pennsylvania's own entry for Japanese blood grass names only the cultivar 'Red Baron'. The federal list names the whole species, *Imperata cylindrica*, so Class C covers the rest of it. It has one row here, under the state's entry.
- State law (3 Pa.C.S. 1511(c)) says the seed of a noxious weed is handled under [7 Pa. Code Chapter 111](https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/007/chapter111/chap111toc.html), the state's seed rule. That rule has its own list of prohibited weed seeds, and tree of heaven is not on it. The one tree of heaven listing counted here is seed. I count it because the department's sentence has no exception for seed, and because Act 46 defines a noxious weed as a plant or plant part "in any stage of development." The act also overrides two sections of Chapter 111 (111.22 and 111.23) where they conflict with it. How the two fit together for seed is the state's call, so the lower number leaves this listing out.
- The state [exempts some cultivars](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/exempted-varieties-information-application) of Japanese barberry, glossy buckthorn and privet. Those are marked `other`.
- I did not use the Pennsylvania Invasive Species Council's list, because it is advice and not a rule.

**Checking the last four lists against the states' own text.** On December 25, 2026 a second AI reader compared 98 rows of `state-lists.csv` with the saved state documents: 25 picked at random from each of Wisconsin, New York and Pennsylvania, and all 23 from Michigan. 90 matched.

- Four left something out. Three Wisconsin entries didn't name their counties, and New York's Japanese barberry entry didn't name the exempt cultivars. The same gap was in 11 more Wisconsin entries and two more New York ones. All 17 are fixed. No counts changed.
- Four differ in small ways, and I left them. New York prints *Centaurea maculosa* as a "misapplied" name for spotted knapweed, and I list it as a plain synonym. New York prints *Polygonum sachalinensis*, and I use the standard spelling, *sachalinense*. Two Pennsylvania thistle entries have a comma where the state prints "or" (the check caught one, and I found the other later). Pennsylvania misspells *Alliaria*, and `list_name` corrects it.

## How I found the listings

- **Sellers.** I looked at the Terms and the robots.txt file of each seller first, and re-read both on the day I read the shop. I kept a seller only if its robots.txt allows its product pages and I found nothing in its Terms against automated reading. The numbers above say how many I skipped and why. No seller was asked for permission.
- **Search.** I did not use any shop's search box. I read each kept seller's public product list (its product feed or its sitemap) and searched it for every list entry: the listed scientific name, other names the state prints, and synonyms in the USDA PLANTS name list. I also searched titles for common names. Then I read the matching titles and opened the pages that could be the listed plant.
- **Pace.** One request at a time per site, set to 6 seconds apart. The timer counted a site's `www` address separately, so a few requests to the same shop came less than a second apart. For the Oregon and Washington pages I fixed that, and both addresses shared one timer. Public pages only. No logins, carts, orders or captchas.
- **Decisions.** Code read the price, stock, plant name and shipping text from the saved pages. Claude decided one by one whether each page was the listed plant.
- **Same shops, same product lists.** For every state after Minnesota and California I searched the product lists I had already read, and reused a saved page when I had it.
- **Left out.** Seed mixes (even though Washington's rule names flower seed blends), pages that only mention a listed plant, different species with a similar name, ordinary vegetable carrots, parsnips and blackberries, grain sorghum, garden foxgloves and impatiens where they are not the listed plant, and listings the seller shows for reference but says it will not sell.

### Calls I made on plant names

- **Japanese barberry (Minnesota).** The list restricts named cultivars and exempts others. Cultivars in the state's production phase-out (January 1, 2026 to December 31, 2028) and exempt cultivars are marked `other` and not counted, because the restricted entry does not cover them yet. Rowan mountain ash is in a phase-out too, but it is counted because it has its own entry on the list.
- **Garden forms.** Flowering carrot, parsnip, artichoke, cardoon, chufa, cereal rye and cutleaf blackberry belong to listed species but are sold as crops or garden flowers. They are marked `other` and not counted.
- **Cultivars (Wisconsin, New York, Pennsylvania).** If a state exempts a cultivar by name, or exempts all cultivars of a plant, its listings are marked `other`. A cultivar the state does not exempt counts as the listed plant when its page prints the listed name.
- **Sweet autumn clematis (New York).** *Clematis paniculata* is an old name for it, and also the name of a New Zealand plant. Two pages with that name describe the New Zealand plant, so they are marked `other`.
- **Subspecies.** Amur maple is counted under Amur maple only, not also under Tatarian maple.
- **Butterfly bush (Oregon and Washington).** Both states list *Buddleja davidii* (Washington spells it *Buddleia*). Both allow the sterile cultivars on [Oregon's approved list](https://www.oregon.gov/oda/nursery-christmas-tree/Pages/butterfly-bush.aspx). That page also names hybrids Oregon does not regulate, and says their fertility has not been assessed. Washington's weed board says crosses with *Buddleja davidii* as one parent are not regulated. All of those are marked `other`, and so are pages that print a hybrid name or only a cultivar name. A listing counts only if its page prints the listed species for that plant. One counted cultivar is sold as a hybrid by another shop, and its note says so. Without that cultivar the plant still counts in both states. I am stricter than the states here: both assume a plant labeled "butterfly bush" is the listed species, and I don't count a page that prints only the common name.
- **Fennel (Washington).** The only fennel the rule exempts is the bulbing kind. Fennel sold for its leaves, bronze fennel and fennel microgreen seed are counted, because their pages print *Foeniculum vulgare* and don't describe a bulb. The microgreen pages don't say which kind theirs is, so Washington is a range, and the lower number leaves fennel out. These are ordinary kitchen herbs.
- **Reed canary grass (Oregon).** Oregon's rule lists only the striped garden form, ribbongrass. Plain reed canary grass is not counted as that plant.
- **Whole genus.** California lists all *Aeschynomene*. Any species in it matches that entry.

## Limits

- **This is a sample of sellers, not the whole market.** No big marketplace is in it, because their rules bar this kind of reading or I could not read their rules. Marketplaces and social media may look very different.
- **Zero found does not mean zero sold.** A seller may use a name I didn't search for, and a sitemap page with no name in its address could be missed.
- **One day.** Stock, prices and shipping rules change, and it was December.
- **The page is not the checkout.** A shop may block an order at checkout, even when its page doesn't say so. I placed no orders.
- **Prices may be for more than one plant.** Some shops list single plants and packs together, and one price is for 10 packets.
- **California entries.** The second check compared California rows with my saved copy of the list entries, not with the state's own document.
- **Every state's rows are for the same day and the same shops.** A new state adds a list, not new sellers. One listing can be counted in more than one state, so don't add the state numbers together.
- **One shop carries some plants alone.** In New York and Pennsylvania every counted Japanese barberry listing is from one shop, which names the states it ships to in one line for the whole shop. The other shops that sell the listed barberry say they don't ship it there. `fewest_without_one_seller` in `stats.json` shows how far each count falls without its most important seller.
- **Names are the seller's.** I can't tell if the plant sent would be the plant named.
- **Minnesota's web page.** The agriculture department's own web page asks visitors to prove they are human and does not allow automated readers past that step, so I did not go past it. I used the department's PDF at the Legislative Reference Library instead. A change made after January 30, 2026 could be missing. The PDF does not print the restricted barberry cultivars or their phase-out dates. Those come from the state booklet ["Minnesota Noxious Weeds"](https://files.dnr.state.mn.us/eco/invasives/noxious-weeds.pdf), 2026 edition.
- **Land plants only for Minnesota.** The state's separate list of prohibited invasive water plants (Minnesota Rules, part 6216.0250) is not covered.

## What this data does not claim

- It does not say that any seller broke a law. It says what a list prints and what a page prints.
- It makes no claim about legality beyond the words on the lists.
- Nothing was bought, and nothing here shows that a plant was delivered.
- A listing may be changed or gone by the time you read this.

## Related work

- Minnesota Invasive Terrestrial Plants and Pests Center, University of Minnesota. ["Spread of invasive plants into Minnesota through e-commerce."](https://mitppc.umn.edu/research/research-projects/spread-invasive-plants-minnesota-through-e-commerce) That project bought plants to test the pathway. Mine only reads pages. It is not part of that project.
- Maher J, Stringham OC, Moncayo S, Wood L, Lassaline CR, Virtue J, Cassey P (2023). ["Weed wide web: characterising illegal online trade of invasive plants in Australia."](https://doi.org/10.3897/neobiota.87.104472) *NeoBiota* 87: 45–72.
- USDA Natural Resources Conservation Service. PLANTS Database, for plant synonyms.
