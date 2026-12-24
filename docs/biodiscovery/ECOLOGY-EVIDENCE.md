# Ecology evidence: invasive plants for sale, and why the listing is the place to catch them

Job 700 (lane fx4), Dec 24 2026. Every source below was opened that day. The plain lines are what `/method` shows (`lib/evidence.ts`) and
what the BioDiscovery write-up uses. Under each one are the exact words I checked it against.

How I read each one: `curl` with a plain user agent for the paper abstracts (Crossref, and Europe PMC for two) and the Minnesota page.
Two sites refused `curl` (403): the BioScience full text and the USDA APHIS page. I read those two through a page-reading tool, in two
separate passes that agreed. That tool returns short pieces of the page, so for those two the quoted words are short.

## The short version

1. **Listed plants are easy to buy.** 61% of 1,285 invasive plant species were still for sale in the US (source 1), and more than 500
   were on online auction sites worldwide (source 5).
2. **Plants are sold close to where they already invade.** About half of 89 invasive plants were sold by a nursery within 21 km of a
   recorded invasion (source 2).
3. **More places sold means more plants that take hold.** In historic US sales, wider sale predicted a plant growing wild, but it was
   a poor predictor of which plants turned invasive (source 3).
4. **The rules stop at the state line.** States regulate 0 to 162 plants each and neighbors share 16.8% on average (source 4). A
   federal permit covers only the federal list (source 7). Online sellers are mostly out of state (source 8, Minnesota).
5. **A label at the moment of buying changed bids in one experiment.** People bid $1.01 to $1.66 less for a plant labeled invasive
   (source 6).

So the listing is where a buyer in one state meets a seller in another, and nothing on the page says what the buyer's state lists.
That is the gap Bad Seed fills: it reads the plant name on the listing and checks it against the buyer's own state lists.

## What none of these show

- **No source tests a warning on an online shop listing.** Source 6 is an auction experiment with labels on plants. I have not measured
  whether Bad Seed changes what anyone buys.
- **No source shows that a sale caused an invasion.** Source 2 says so in its own words. Source 3 says sales explain establishment
  (growing wild) and are a poor predictor of invasion.
- **Four of the eight (1 to 4) come from one research group** (Bethany Bradley's lab at UMass Amherst). They are not four independent
  checks.
- **I read abstracts, not full papers, for 1, 3, 4, 5 and 6.** I use only what the abstracts say.

## The eight sources

### 1. Beaury, Patrick & Bradley 2021, *Frontiers in Ecology and the Environment* 19(10):550-556
Link: https://doi.org/10.1002/fee.2392 · read: abstract (Crossref)
- **Plain line:** Of 1,285 plant species identified as invasive in the US, 61% were still offered for sale, including 50% of the
  species a state regulates and 20% of federal noxious weeds.
- **Their words:** "Using the Google search engine and a database of nursery catalogs, we found that 61% of 1285 plant species
  identified as invasive in the US remain available through the plant trade, including 50% of state‐regulated species and 20% of
  federal noxious weeds. Vendors offering invasive plants were located in all lower 48 states." Also: "The sale of ornamental
  nonnative plants is a primary pathway of invasive plant introduction into the US."
- **Does not show:** how many plants were sold, who bought them, or whether any of them spread from a garden.

### 2. Beaury et al. 2023, *BioScience* 73(9):635-642
Link: https://doi.org/10.1093/biosci/biad069 · read: abstract (Crossref), full text through a page-reading tool, and the university's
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
- **Plain line:** In old US plant sale records, plants sold in more places were more likely to end up growing wild, but that did
  little to predict which of them became invasive.
- **Their words:** "Introduction history, including propagule pressure and residence time, has been proposed as a primary driver of
  biological invasions." "Introduction history was highly significant and a strong predictor of establishment, but only marginally
  significant and a poor predictor of invasive success. Propagule pressure predicted establishment better than residence time, with
  species likely to be established if they were introduced to only eight locations." "…other characteristics, like plant traits and
  local scale processes, may better predict whether a species becomes invasive."
- **Does not show:** that selling a plant makes it invasive, or anything about today's online shops. The records are historic, and the
  link is a statistical one.

### 4. Beaury, Fusco, Allen & Bradley 2021, *Journal of Applied Ecology* 58(9):1957-1966
Link: https://doi.org/10.1111/1365-2664.13934 · read: abstract (Crossref)
- **Plain line:** The lower 48 states regulate anywhere from 0 to 162 plants each, and neighboring states share only 16.8% of their
  regulated plants on average.
- **Their words:** "Using plant regulations for the lower 48 United States…" "States regulate from 0 to 162 plant taxa, with an
  average of only 16.8% overlap of regulated taxa between adjacent states. Up to 137 plants may be present but unregulated in a state,
  and only 110 of 553 listed taxa were regulated in one or more states where they were not yet present."
- **Does not show:** anything about shops or buyers. It compares the rules as they stood when the study was done.

### 5. Humair, Humair, Kuhn & Kueffer 2015, *Conservation Biology* 29(6):1658-1665
Link: https://doi.org/10.1111/cobi.12579 · read: abstract (Crossref and Europe PMC, same words)
- **Plain line:** A daily watch of 10 big online auction sites found more than 500 recognized invasive plant species on offer around
  the world.
- **Their words:** "Using an automated search algorithm, we surveyed, on a daily basis, e‐commerce trade on 10 major online auction
  sites (including eBay) of approximately three‐fifths of the world's spermatophyte flora. Many recognized invasive plant species (>500
  species)… were traded daily worldwide on the internet." "Our results indicate that biosecurity is not effectively regulating online
  plant trade. In the future, automated monitoring of e‐commerce may help prevent the spread of invasive species".
- **Does not show:** US shops or US state lists. It counts what was offered, not who bought it or where it was planted. It is from 2015.

### 6. Yue, Hurley & Anderson 2011 (online Oct 2010), *Agricultural Economics* 42(2):195-205
Link: https://doi.org/10.1111/j.1574-0862.2010.00510.x · read: abstract (Crossref)
- **Plain line:** In an auction experiment, people bid $1.01 to $1.66 less for a plant labeled invasive, and $0.35 more for one
  labeled native and not invasive.
- **Their words:** "a second price auction was used to elicit the willingness to pay (WTP) for plants with and without labels. On
  average, we found a $0.35 premium for plants labeled as noninvasive and native and a $1.01 to $1.66 discount for plants labeled as
  invasive." "Overall, our results suggest that labeling plants as invasive or native could be a viable strategy for reducing the
  introduction of invasive plants."
- **Does not show:** real purchases online, or a warning from a browser extension. It is an experiment with labels on plants.

### 7. USDA APHIS, "Federal Noxious Weeds" (page last modified Sept 18 2026)
Link: https://www.aphis.usda.gov/organism-soil-imports/federal-noxious-weeds · read: the page, through a page-reading tool
- **Plain line:** A federal permit is needed to bring in or move a federal noxious weed between states. For any other weed, USDA says
  no federal permit is needed and tells you to ask the states about their rules.
- **Their words:** "USDA requires permits for the importation and/or interstate movement of Federal noxious weeds (FNWs)" (under
  7 CFR 360). "You do not need a Federal permit to move a non-Federal noxious weed within the United States." "Contact the States
  directly to ask about their restrictions and requirements."
- **Does not show:** how often listed plants are sold or shipped. It states the rule, not how well it is followed.

### 8. Minnesota DNR, "Online sales"
Link: https://www.dnr.state.mn.us/invasives/ais/ais-online-sales.html · read: the page (curl)
- **Plain line:** Minnesota says many species that could be invasive there are sold online, mostly by sellers in other states, and
  that it asks sellers of prohibited species to stop offering them to Minnesota buyers.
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
