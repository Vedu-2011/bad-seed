# Ecology evidence: invasive plants for sale, and why the listing is the place to catch them

Jobs 700 and fx4 800 (lane fx4), Dec 24 2026. Every source below was opened that day. The plain lines are what `/method` shows (`lib/evidence.ts`) and
what the BioDiscovery write-up uses. Under each one are the exact words I checked it against.

How I read each one: `curl` with a plain user agent for the paper abstracts (Crossref, and Europe PMC for two) and the Minnesota page.
Two sites refused `curl` (403): the BioScience full text and the USDA APHIS page. I read those two through an AI page-reading tool, in two
separate passes that agreed. That tool returns short pieces of the page, so for those two the quoted words are short.

**Full papers (job fx4 800).** I looked for a legal free copy of every paper I had read only as an abstract, and read what I found from start to end:

| # | Paper | Legal full text | Read |
|---|---|---|---|
| 1 | Beaury, Patrick & Bradley 2021 | yes: the authors' accepted copy, UMass Amherst library, https://hdl.handle.net/20.500.14394/37691 | in full, 14 pages |
| 2 | Beaury et al. 2023 | yes, free at the publisher, but it blocks downloads | through an AI page-reading tool (job 700) |
| 3 | Fertakos & Bradley 2024 | none found (OpenAlex: closed; the university pages have the abstract only) | abstract |
| 4 | Lavoie et al. 2016 (new) | yes, open access (CC BY), PubMed Central PMC5513274 | in full |
| 5 | Beaury, Fusco, Allen & Bradley 2021 | free at the publisher, but its page asks for a check that you are human. I did not go around it | abstract |
| 6 | Humair et al. 2015 | none I could open (publisher: subscription; University of Freiburg's record has no file; the other copies are closed) | abstract |
| 7 | Dong et al. 2024 (new) | yes: University of Konstanz library copy | main text, pages 1 to 9 |
| 8 | Yue, Hurley & Anderson 2011 | no free copy of the journal version. The authors' 2009 draft is free (AgEcon Search) | abstract, plus the 2009 draft in full, 32 pages |

Page numbers below are the pages of those copies, not the journal's.

## The short version

1. **Many listed plants are still for sale.** 61% of 1,285 invasive plant species were on offer in the US between 2017 and 2019 (source 1), and more than 500
   were on online auction sites worldwide (source 6).
2. **Plants are sold close to where they already invade.** About half of 89 invasive plants were sold by a nursery within 21 km of a
   recorded invasion (source 2).
3. **Plants sold in more places were more likely to take hold in the US. A Québec study only partly agrees.** For US garden plants, sales history predicted which ones established (source 3). In Québec it did too at first, but not once related plants were accounted for (source 4). Neither found it a good guide to which plants turned invasive.
4. **The rules stop at the state line.** States regulate 0 to 162 plants each and neighbors share 16.8% on average (source 5). 93% of offers of regulated plants came from sellers outside the states that regulate them (source 1). Inside the US, a federal permit is needed only for plants on the federal list (source 9). Minnesota says most online sellers of species that could be invasive there are out of state (source 10).
5. **Listings often don't say.** Of the nursery offers source 1 found on Google, 4% labeled the plant as a problem and 16% said there were states the shop won't ship to.
6. **A label changed what people would pay in one experiment.** They were willing to pay $1.01 to $1.66 less on average for a plant labeled invasive (source 8).

So the listing is where the buyer picks the plant, often from a seller in another state. Some shop pages say which states they won't ship to: 64 of the 74 I read for my shop check did (`public/data/audit-public.json`: 74 pages, 10 with no state list). That is six shops I picked, and only plants on a law list, so it is not comparable with the 16% above. Bad Seed reads the plant name on the listing and checks it against the buyer's own state lists.

## What none of these show

- **No source tests a warning on an online shop listing.** Source 8 is an auction experiment with labels on plants. I have not measured
  whether Bad Seed changes what anyone buys.
- **No source shows that a sale caused an invasion.** Source 2 says so in its own words. Source 3 says sales explain establishment
  (growing wild) and are a poor predictor of invasion. In source 4 even the first half went away once related plants were accounted for.
- **Four of the ten (1, 2, 3 and 5) come from one research group** (Bethany Bradley's lab at UMass Amherst). They are not four independent
  checks. Sources 4, 6, 7 and 8 are from four other groups.
- **I read only the abstracts of 3, 5 and 6.** I use only what the abstracts say.
- **How well state rules work is open.** Source 1's authors write that their counts suggest "that regulations effectively reduce within-state invasive plant sales" (p. 8): a smaller share of regulated plants is for sale, and 93% of offers come from outside the states that regulate them. The 93% is weak evidence, because most plants are regulated in only a few states. The Minnesota buying project found that regulation "did not ultimately influence the number of samples that could be received for a species" (https://mitppc.umn.edu/research/research-projects/spread-invasive-plants-minnesota-through-e-commerce).

## The ten sources

### 1. Beaury, Patrick & Bradley 2021, *Frontiers in Ecology and the Environment* 19(10):550-556
Link: https://doi.org/10.1002/fee.2392 · read: abstract (Crossref), and the authors' accepted copy in full
- **Plain line:** Of 1,285 plant species identified as invasive in the US, 61% were on offer from at least one seller between 2017 and 2019, including about half of the species a state or the federal government regulates and 20% of federal noxious weeds. 146 regulated species were on offer in a state that regulates them.
- **How they did it (p. 4):** each of 1,285 species was searched for once between August 2017 and December 2019, on Google (first three pages of results) and in a database of nursery catalogs, so the results "represent a static period in time". "Available" means at least one seller in the lower 48 states offered it.
- **What they found (pp. 5 and 8):** 778 of 1,285 (61%), from 1,330 sellers. 688 of the 1,285 are regulated by a state or the federal government, and "nearly 50% of these (n = 343)" were for sale. 20 of 98 federal noxious weeds (20%); half of those offers were one garden variety of cogongrass. "Most instances in which vendors offered regulated plants (93%) occurred outside of states where species were regulated. However, we found 146 species offered for sale in the same state where their sale was regulated", from 232 sellers in 34 states.
- **On the listing itself (p. 5):** "Few vendors labeled invasive species as problematic (4% of Google nursery sales) or identified restrictions on shipping species to certain states (16% of Google nursery sales)."
- **Also (abstract):** "The sale of ornamental nonnative plants is a primary pathway of invasive plant introduction into the US."
- **Does not show:** How many plants were sold, who bought them, or whether any of them spread from a garden. Each plant was searched for once. Most offers of regulated plants (93%) came from sellers outside the states that regulate them. "In a state" goes by where the seller is, not where the plant is shipped. Some offers may be sterile varieties that a state allows (pp. 7-8).

### 2. Beaury et al. 2023, *BioScience* 73(9):635-642
Link: https://doi.org/10.1093/biosci/biad069 · read: abstract (Crossref), full text through an AI page-reading tool, and the university's
news story (https://www.umass.edu/news/article/study-finds-plant-nurseries-are-exacerbating-climate-driven-spread-80-invasive-species)
- **Plain line:** Looking at 672 nurseries that sold 89 invasive plants, about half of the plants (49 of 89) were sold by a nursery
  within 21 km of a place where that plant was already recorded as invading.
- **Their words (abstract):** "Using a data set of 672 nurseries selling 89 invasive plants… Half of the species were sold by a
  nursery within 21 kilometers of an observed record of invasion. Under the current climate, horticulture could be seeding invasions
  for 73 of the 89 species studied, and horticulture could facilitate climate-driven range expansion of 25 of 89 species."
- **Their words (full text, through the reader):** "49 of the 89 ornamental invasives were sold within 21 km of an observed record of
  invasion"; "Most species (73 of 89) were sold by at least one nursery within their potential invaded range"; "our intent is not to
  establish a causal link between a horticultural sale and a species's invasion". The 21 km comes from retail nurseries "with customer
  reviews at a median distance of 21 km".
- **News story:** "55% of the invasive species were sold within 21 kilometers (13 miles) of an observed invasion—the median distance
  people across the U.S. go to buy landscaping plants". 49 of 89 is 55%, so the two agree.
- **Does not show:** that a sale caused an invasion. "73 of 89" means at least one nursery sold the plant inside the area the models
  rate as suitable for it. The 21 km is how far customer reviewers were from retail nurseries, which the news story words more loosely.

### 3. Fertakos & Bradley 2024, *Ecology Letters* 27(8)
Link: https://doi.org/10.1111/ele.14494 · read: abstract (Crossref and Europe PMC, same words)
- **Plain line:** Among non-native garden plants sold in the US in the past, those sold in more places were more likely to establish, which means keep a wild population going on their own. That sales history was a poor guide to which ones became invasive.
- **Their words:** "Introduction history, including propagule pressure and residence time, has been proposed as a primary driver of
  biological invasions." "Introduction history was highly significant and a strong predictor of establishment, but only marginally
  significant and a poor predictor of invasive success. Propagule pressure predicted establishment better than residence time, with
  species likely to be established if they were introduced to only eight locations." "…other characteristics, like plant traits and
  local scale processes, may better predict whether a species becomes invasive."
- **Does not show:** that selling a plant makes it invasive, or anything about today's online shops. It is about plants sold in the past ("historically available as ornamental plants"), and the link is a statistical one. "Establish" means a wild population that keeps itself going.

### 4. Lavoie, Joly, Bergeron, Guay & Groeneveld 2016, *Ecology and Evolution* 6(20):7188-7198
Link: https://doi.org/10.1002/ece3.2471 · read: the full paper (PubMed Central PMC5513274)
- **Why it is here:** another group (Université Laval and Montréal), and it tests source 3's claim somewhere else.
- **Plain line:** This earlier study asked a similar question in Québec, with 684 garden plants from ten nursery catalogs printed between 1817 and 1894. Plants in more catalogs were more likely to grow wild, but once the authors accounted for related plants acting alike, only cold still counted: plants that take more cold, and suit a narrower range of climate zones, were more likely to grow wild. The number of catalogs did not help tell which plants became invasive.
- **What they found (section 3, Table 3):** 188 of 684 plants (27%) naturalized and 43 of those became invasive. Number of catalogs counted in the standard model of naturalization (0.897, p < .0001). In the model that allows for related plants, the significant variables fell "from ten to two", both about cold hardiness, and number of catalogs was not one of them. It is in neither model of invasiveness. "Hardiness is the main factor explaining naturalization in Québec."
- **They also say (discussion):** other studies often find sales "an important, if not the most important, determinant of naturalization". So this is a limit on source 3, not a disproof.
- **Does not show:** The rest of North America, or shops today. Its models explain only about a quarter of the differences between plants, and the authors say using their model of which plants grow wild to predict a new plant would be risky. ("only about a quarter of the variation was explained"). "Naturalize" is their word for a wild population that keeps itself going.

### 5. Beaury, Fusco, Allen & Bradley 2021, *Journal of Applied Ecology* 58(9):1957-1966
Link: https://doi.org/10.1111/1365-2664.13934 · read: abstract (Crossref)
- **Plain line:** The lower 48 states regulate anywhere from 0 to 162 kinds of plants each, and neighboring states share only 16.8% of their regulated plants on average.
- **Their words:** "Using plant regulations for the lower 48 United States…" "States regulate from 0 to 162 plant taxa, with an
  average of only 16.8% overlap of regulated taxa between adjacent states. Up to 137 plants may be present but unregulated in a state,
  and only 110 of 553 listed taxa were regulated in one or more states where they were not yet present."
- **Does not show:** anything about shops or buyers. It compares the rules with each other and with where the plants grow, as they stood when the study was done. The paper counts "taxa"; I say "kinds of plants".

### 6. Humair, Humair, Kuhn & Kueffer 2015, *Conservation Biology* 29(6):1658-1665
Link: https://doi.org/10.1111/cobi.12579 · read: abstract (Crossref and Europe PMC, same words)
- **Plain line:** A daily watch of 10 big online auction sites found more than 500 recognized invasive plant species on offer around
  the world.
- **Their words:** "Using an automated search algorithm, we surveyed, on a daily basis, e‐commerce trade on 10 major online auction
  sites (including eBay) of approximately three‐fifths of the world's spermatophyte flora. Many recognized invasive plant species (>500
  species)… were traded daily worldwide on the internet." "Our results indicate that biosecurity is not effectively regulating online
  plant trade. In the future, automated monitoring of e‐commerce may help prevent the spread of invasive species".
- **Does not show:** a count for the US, or anything about US state lists (the abstract gives no separate US numbers). It counts what was offered, not who bought it or where it was planted. It is from 2015.

### 7. Dong, Dong, Fu, Yang, Dai, Luo, Gao, Yu & van Kleunen 2024, *Ecological Applications* 34(1):e2811
Link: https://doi.org/10.1002/eap.2811 · read: the main text (University of Konstanz library copy)
- **Why it is here:** another group (China and Germany), and it looks at today's online shops, which source 3 does not.
- **Plain line:** On China's largest online wholesale site, non-native garden plants that already grow wild there were 3.7 to 5.2 times more likely to be for sale than those that don't. Among the ones that grow wild, the invasive ones were on offer less often (22%) than the rest (31%).
- **What they found (pp. 1, 3-5):** 13,718 non-native garden plants checked on China's largest online wholesale site between 29 July and 15 August 2019; 987 (7.3%) were for sale. Plants that had naturalized, invasive or not, were "3.7–5.2 times more likely to be available for purchase". Naturalized but not invasive 31%, invasive 22% (p = 0.014).
- **Does not show:** US shops or US lists, or that online sales made the plants spread. The authors say online trade is too recent to explain most of them. It is one website, checked in 2019. In their words, "the recent increase in online trade cannot be responsible for the majority of naturalizations" (p. 7).

### 8. Yue, Hurley & Anderson 2011 (online Oct 2010), *Agricultural Economics* 42(2):195-205
Link: https://doi.org/10.1111/j.1574-0862.2010.00510.x · read: abstract (Crossref), and the authors' 2009 draft in full (AgEcon Search)
- **Plain line:** In an auction experiment, people were willing to pay $1.01 to $1.66 less on average for a plant labeled invasive, and $0.35 more for one labeled native and not invasive.
- **Their words:** "a second price auction was used to elicit the willingness to pay (WTP) for plants with and without labels. On
  average, we found a $0.35 premium for plants labeled as noninvasive and native and a $1.01 to $1.66 discount for plants labeled as
  invasive." "Overall, our results suggest that labeling plants as invasive or native could be a viable strategy for reducing the
  introduction of invasive plants."
- **From the 2009 draft (its dollar numbers differ from the journal's, so I quote only the journal's):** 76 people from the Minneapolis and St. Paul area who had bought garden plants that year, in April 2008 (pp. 7-8, 15). Everyone bid without labels first and with labels second (pp. 11-12), so the order was not mixed. 57% bid less for plants labeled non-native and invasive, and 64% for plants labeled native and invasive (p. 21), so about 4 in 10 did not bid less. "generalization of the results to a broader population should be made with caution" (p. 8).
- **Does not show:** Real purchases online, or a warning from a browser extension. The authors' 2009 draft says it was 76 plant buyers in the Minneapolis and St. Paul area, that a good share of them did not bid less, and that applying it to other people needs caution.

### 9. USDA APHIS, "Federal Noxious Weeds" (page last modified Sept 18 2026)
Link: https://www.aphis.usda.gov/organism-soil-imports/federal-noxious-weeds · read: the page, through an AI page-reading tool
- **Plain line:** You need a federal permit to bring a federal noxious weed into the US or move it between states. To move other noxious weeds inside the US, USDA says you don't need one, and to ask the states about their rules.
- **Their words:** "USDA requires permits for the importation and/or interstate movement of Federal noxious weeds (FNWs)" (under
  7 CFR 360). "You do not need a Federal permit to move a non-Federal noxious weed within the United States." "Contact the States
  directly to ask about their restrictions and requirements."
- **Does not show:** how often listed plants are sold or shipped. It states the rule, not how well it is followed.

### 10. Minnesota DNR, "Online sales"
Link: https://www.dnr.state.mn.us/invasives/ais/ais-online-sales.html · read: the page (curl)
- **Plain line:** Minnesota says many species that could be invasive there are sold online, mostly by out-of-state sellers, and that it asks sellers of prohibited species to stop offering them to Minnesota buyers.
- **Their words:** "Many species that could be invasive in Minnesota are available from online sellers, the majority of which are out
  of state. In the case of prohibited invasive species, the DNR will contact the seller to request that they stop offering the species
  for sale to Minnesota buyers."
- **Does not show:** any counts. It is one state's page, and it sits in the part of the site about invasive species in water.

## Opened but not used
- Reichard & White 2001, *BioScience*: the full text is behind a paywall and I could read only the title. I make no claim from it.
- A Minnesota legislative PDF: I had no tool to read it. Not used.
- Lehan et al. 2013 (*American Journal of Botany*, https://doi.org/10.3732/ajb.1300061), van Kleunen et al. 2018 (*Biological
  Reviews*, https://doi.org/10.1111/brv.12402) and Fantle-Lepczyk et al. 2022 (https://doi.org/10.1016/j.scitotenv.2021.151318):
  abstracts opened; left out to keep the list short.
