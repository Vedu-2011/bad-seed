# Codebook: state-listed plants found for sale online in Minnesota, California, Oregon and Washington

I read public plant listings and checked them against four states' official lists: the noxious weed lists of Minnesota and California, and the quarantine and weed lists of Oregon and Washington. Each row is one online listing for a plant on one of those lists. The lists don't all do the same thing, so read "The state lists" below before you compare states. I'm a student, and I built this for Bad Seed, a free plant checker.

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

Sellers: 19 read (33,842 product addresses), 87 skipped: 28 because their Terms forbid automated reading, 9 because their robots.txt bars AI robots, 9 because their Terms were unclear or limiting, 30 because I found no Terms page, or the site blocked it, 11 because the site did not load.

Second check, Minnesota and California (2026-12-23, random seed 20261223): A second AI reader compared 14 random rows of 136 with the saved pages and found no errors. It also checked all 13 counted rows, with no errors. Its remarks led to a few small changes, listed in the codebook.

Changed after the checks:

- One counted mountain ash listing is a potted tree, and the shop's chart that names Minnesota is for bare-root plants. Its evidence went from `names_state` to the weaker `excluded_states_listed`. It still counts.
- One uncounted listing for mountain ash cuttings went from `yes` to `cant_tell` for the same reason.
- One uncounted St. John's wort listing went from `none` to `us_general`.
- Notes now say when a price is for 10 packets, and what the list says about specially regulated plants.
- A separate review of the files led to new seller numbers, rows ordered by those numbers, standard plant spellings, and one wrong saltcedar synonym removed. No counts changed.

Second check, Oregon and Washington (2026-12-23, random seed 20261224): A second AI reader compared 37 random rows of 364 with the saved pages and found 4 with an error (11%). It also checked all 23 counted rows, with 5 errors. That is eight different rows. Six gave only the smallest size's price, and two missed a line about where the shop doesn't ship. None changed which rows count. Everything it found is fixed, and the changes are listed in the codebook.

Changed after the checks:

- One shop's prices covered only its smallest size. 14 Washington rows now show the full range of sizes in stock. The same mistake was in 5 Minnesota and California rows that were not in the first check's sample, and those are fixed too.
- 10 uncounted butterfly bush rows from one shop went from `us_general` to `excluded_states_listed`, because the page lists places it does not ship to and the state is not one. All 10 were sold out.
- Oregon's butterfly bush entry now includes the exemption the state prints with it. In the list file, 57 Washington weed-list names have a new read date, because I checked them against the state's 2026 document.
- One fennel row lost a note its page did not support, and eight rows for two butterfly bush cultivars now say that another shop prints them as hybrids.
- One Washington row went from `exact synonym` to `exact name`, because *Buddleja* and *Buddleia* are two spellings of one name.
- A separate review of the files led to clearer wording about Oregon's seed exemption, Washington's sale rule and butterfly bush hybrids. No counts changed.

Live check (2026-12-23, random seed 20261225): I also loaded 20 of the 32 rows behind the headline numbers again from the live shops, picked at random with at least two per state (15 listing pages, since one page can count in several states), 1 to 3 hours after the first read. An AI reader that hadn't seen the first answers read them. All 20 matched: same plant, same price, still open to order, still shipping to the state. This can't find plants I missed. For 8 of the rows, the second reader relied on a different kind of shipping text than the first. In 3 of them (Minnesota) one reader used a list of excluded states and the other didn't, so Minnesota's count without those lists depends partly on the reader.
<!-- numbers:end -->

## Files

| File | What it is |
|---|---|
| `listings.csv` | One row per listing per state. Sellers are numbered (Seller 01, Seller 02…). No listing links. |
| `state-lists.csv` | Every entry on the state lists, with the exact list text and the other names I searched for. |
| `stats.json` | Every number above. `scripts/research-stats.ts` computes it from the two CSV files. |
| `method.json` | How many sellers I read and skipped, and when. |
| `recheck.json` | The result of each second check of the rows: one for Minnesota and California, one for Oregon and Washington. |
| `recheck2.json` | The live check: which counted rows I loaded again from the shops, and whether each was the same, changed, gone, or wrong the first time. `other_shipping_text` lists the rows where the two readers relied on different kinds of shipping text. |
| `methods-note.pdf`, `methods-note.md` | A two-page summary of the question, method, checks and limits, for researchers. |

**Researchers can request the full version with seller names and listing URLs.**

Seller numbers were drawn at random and stay the same between versions. The copy also leaves out listing titles, the seller's own shipping words and cultivar names, because a search for those can lead straight to the shop. Someone could still match a row to a shop by plant and price, so treat the numbers as a courtesy, not a guarantee.

## Columns in `listings.csv`

| Column | Meaning |
|---|---|
| `row_id` | State code plus a number. |
| `state` | `MN`, `CA`, `OR` or `WA`: the state whose list this row was checked against. A listing for a plant on more than one list has a row for each state. |
| `list_entry` | The entry as the state list prints it: common name – scientific name, with any exemption the entry carries. I cut a "more information" link from Oregon's butterfly bush entry. |
| `list_kind` | The list section. Minnesota: Prohibited (eradicate), Prohibited (control), Restricted, Specially regulated. California: Noxious weed (3 CCR 4500). Oregon: Quarantine, A list; Quarantine, B list; Weed policy list only (no sale rule found). Washington: Quarantine; Noxious weed list only, Class A, B or C (no sale rule found). |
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

**Why Oregon and Washington are ranges.** Each state's rule has one exemption that might cover a plant I counted. The higher number is my reading. The lower one leaves out the counted rows in question, which are marked in `notes` ("Tree or shrub seed" for Oregon, "Fennel sold for its leaves or as microgreens" for Washington). The range covers only that one question. The other rules listed under each state can move a count further.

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

## How I found the listings

- **Sellers.** I looked at the Terms and the robots.txt file of each seller first, and re-read both on the day I read the shop. I kept a seller only if its robots.txt allows its product pages and I found nothing in its Terms against automated reading. The numbers above say how many I skipped and why. No seller was asked for permission.
- **Search.** I did not use any shop's search box. I read each kept seller's public product list (its product feed or its sitemap) and searched it for every list entry: the listed scientific name, other names the state prints, and synonyms in the USDA PLANTS name list. I also searched titles for common names. Then I read the matching titles and opened the pages that could be the listed plant.
- **Pace.** One request at a time per site, set to 6 seconds apart. The timer counted a site's `www` address separately, so a few requests to the same shop came less than a second apart. For the Oregon and Washington pages I fixed that, and both addresses shared one timer. Public pages only. No logins, carts, orders or captchas.
- **Decisions.** Code read the price, stock, plant name and shipping text from the saved pages. Claude decided one by one whether each page was the listed plant.
- **Same shops, same product lists.** For Oregon and Washington I searched the product lists I had already read, and reused a saved page when I had it.
- **Left out.** Seed mixes (even though Washington's rule names flower seed blends), pages that only mention a listed plant, different species with a similar name, ordinary vegetable carrots, and listings the seller shows for reference but says it will not sell.

### Calls I made on plant names

- **Japanese barberry (Minnesota).** The list restricts named cultivars and exempts others. Cultivars in the state's production phase-out (January 1, 2026 to December 31, 2028) and exempt cultivars are marked `other` and not counted, because the restricted entry does not cover them yet. Rowan mountain ash is in a phase-out too, but it is counted because it has its own entry on the list.
- **Garden forms.** Flowering carrot, parsnip, artichoke, cardoon, chufa, cereal rye and cutleaf blackberry belong to listed species but are sold as crops or garden flowers. They are marked `other` and not counted.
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
- **Oregon and Washington rows are for the same day and the same shops.** They add two lists, not new sellers. One listing can be counted in more than one state, so don't add the state numbers together.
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
