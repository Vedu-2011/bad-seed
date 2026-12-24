# Science sentence check: BioDiscovery write-up and /method

Job 700 (lane fx4), Dec 24 2026. I re-opened the source for every scientific sentence that day and compared the words.
The write-up lives outside git in `~/Hackathons/_data/biodiscovery/` (`devpost.md`, `writeup-science.md`). Copies from before this job
sit beside them as `*.before-700`. The old text of write-up section 1 is also saved here: `devpost-section1-old.txt`.

## Changed (old → new)

| # | Where | Old | New | Why |
|---|---|---|---|---|
| 1 | /method, Native swaps | USDA doesn't publish sun or soil needs, so I don't claim a swap fits your yard. | I don't check sun, soil or water needs, so I don't claim a swap fits your yard. | Wrong. USDA PLANTS does publish them for some plants: its characteristics data for deerbrush (CEIN3) has 81 fields, with Shade Tolerance, soil texture, pH and Drought Tolerance. The true reason is that the app doesn't read them |
| 2 | devpost.md §1; writeup-science.md §1 | [21 km] is the median distance people travel to buy landscaping plants [S4] | devpost: the sentence is gone; the table row says "about half (49) were sold by a nursery within 21 km of a place where that plant was already recorded as invading". science file: "In the paper, 21 km is the median distance between a retail nursery and the towns of the customers who reviewed it; the university's news story calls it the distance people go to buy landscaping plants" | The paper measures reviewer-to-nursery distance. Only the news story uses the looser wording |
| 3 | devpost.md §1; writeup-science.md §1 | They concluded that horticulture "could be seeding invasions" for 73 of the 89 species | The quote stays, followed by: "That means at least one nursery sold the plant inside the area where models say it could invade. It is a risk, not a proven cause." The science file also adds that the authors do not aim to show a causal link | The number is about modeled suitable range. The paper says "our intent is not to establish a causal link between a horticultural sale and a species's invasion" |
| 4 | devpost.md §1; writeup-science.md §2 | **The mechanism is propagule pressure:** … | Ecologists call [it] propagule pressure. It "has been proposed as a primary driver of biological invasions" [S5]. (science file: "The proposed mechanism is…") | The source says "has been proposed", not that it is settled |
| 5 | devpost.md §1; writeup-science.md §2 | One shop can put the same plant into thousands of yards. / A plant shop is a way to release a plant into thousands of yards. | Removed | No source for "thousands of yards" |
| 6 | devpost.md §1 | So selling a plant helps it take hold. Whether it then becomes invasive depends on other things | wider sale predicted which plants established … But which of them became invasive may depend more on other things | The study is a statistical link in historic records, and its own words are "may better predict" |
| 7 | writeup-science.md §2 | Selling a plant makes it easier for the plant to **establish**. Whether it then becomes **invasive** depends on | Plants sold in more places were more likely to **establish**. Whether one then becomes **invasive** may depend more on | Same as 6 |
| 8 | devpost.md §1; writeup-science.md §1 | Many were brought in on purpose. | Removed | No source was cited for it. (Lehan et al. 2013 would support it, but I only opened its abstract and it adds nothing the next sentence doesn't say) |
| 9 | devpost.md §6 and §8; writeup-science.md header | For S1, S3, S5 and S16 I read the abstracts | For S1, S5, S16, S24 and S25 I read the abstracts… I read S3 (full text) and S26 through an AI page-reading tool | True account of what was read today |
| 10 | devpost.md §1 | three bullets (S1, S3, S3) | a table of eight sources, each with "what it found" and "what it does not show", then "Why the listing is the place to check" and "What nobody has shown" | Job step 1 |

New on /method: the section "What studies say about invasive plants for sale" (`lib/evidence.ts`), eight sources, each with what it
doesn't show, and the two closing paragraphs. Checked words: `ECOLOGY-EVIDENCE.md`.

## Checked and kept (source re-opened Dec 24 2026, words match)

| Sentence | Source | Result |
|---|---|---|
| Invasive species: "a non-native organism whose introduction causes or is likely to cause" harm…, "with regard to a particular ecosystem" | Executive Order 13751, Federal Register Dec 8 2016, section 2 (govinfo) | match |
| "The sale of ornamental nonnative plants is a primary pathway of invasive plant introduction into the US" | Beaury, Patrick & Bradley 2021, abstract | match |
| 1,285 / 61% / 50% of state-regulated / 20% of federal noxious weeds; vendors in all lower 48 states; "likely a symptom of disjointed state regulations" | same abstract | match |
| 1,330 nurseries, garden centers and online retailers; "Nearly all states had at least one of their regulated plants sold in a neighboring state"; "major inconsistencies" | UMass Amherst news story, 2021 | match (a news story, labeled as one) |
| 672 nurseries, 89 invasive plants, half within 21 km, 73 of 89, 25 of 89 | Beaury et al. 2023, abstract | match |
| "a strong predictor of establishment, but only marginally significant and a poor predictor of invasive success"; eight locations; "like plant traits and local scale processes" | Fertakos & Bradley 2024, abstract | match |
| 16.8% average overlap between neighboring states | Beaury, Fusco, Allen & Bradley 2021, abstract | match |
| About 80% of the invasive plants Morey's group looked at could be bought online | CBS Minnesota, April 2025 | match (a news story; I did not find the study itself, and the write-up says it is a news story) |
| Black locust: native to the Appalachian and Ozark ranges, now in all 48 states | NC State Extension | match |
| Orchardgrass sits on New Jersey's restricted weed seed list | NJ Department of Agriculture | match |
| Oregon allows only approved seedless butterfly bush cultivars | Oregon Department of Agriculture | match |
| Washington: quarantined, except accepted sterile cultivars (less than 2% viable seed) | Washington State Noxious Weed Control Board | match |
| Cal-IPC and CDFA quotes on /method and in the write-up ("are not laws, but are policy guidelines"; "A-rated pests are prohibited from entering the state"; watch-list plants "are not currently invasive in California") | Cal-IPC About and Inventory pages; CDFA | match |
| RISCC viewer shows which states regulate a plant | RISCC viewer page | match |
| Chance of 9 or more of 16 plants by luck is about 1 in 1,000; 8+ of 15 = 0.003; 2+ of 7 = 0.40; strict count 7+ of 16 = about 1 in 95; ratios 2.8× and 2.9× | recomputed today (hypergeometric, 710 plants, 137 or 121 listed) | match |

## Seen, not changed (outside this job)

- Gallery card `10-biology.png` (uploaded set) says "Sales help a plant take hold." Same overreach as row 6. A truer line of the same
  length: "Plants sold in more places were more likely to take hold." I did not touch gallery images.
- `docs/story/DEVPOST.md` (the CrackleHacks write-up) uses only the 61% of 1,285 and 1,330 lines, which match.

## What stays weak

(As of job 700. Job fx4 800 below replaces the first and third lines.)

- Five of the six papers were read as abstracts only.
- Two sources (BioScience full text, USDA APHIS) were read through an AI page-reading tool because the sites refused a plain download.
- Four of the eight sources come from one research group.
- No source tests a warning on a shop listing. Whether Bad Seed changes a purchase is not measured.

## After the reviewer's attack (same day)

A fresh reviewer (Opus) opened the eight sources and attacked the new section. What I changed because of it:

| # | Old (my first draft) | New | Why |
|---|---|---|---|
| R1 | The shop page … doesn't say what the buyer's state lists. | Some shop pages say which states they won't ship to. I didn't find a study that checked how often. | No source checked this, and my own audit saw pages that exclude states |
| R2 | For any other weed, USDA says no federal permit is needed | To move other noxious weeds inside the US, USDA says you don't need one | USDA's sentence is only about moving a weed "within the United States", not importing |
| R3 | many online sellers are in another state | Minnesota says most online sellers of species that could be invasive there are out of state. | One state's page was read as a national fact. The page says "species", not plants |
| R4 | That finding shaped the app. | The 2024 study shaped the app: sales alone are a poor guide to which plants turn invasive. | "That finding" pointed at the wrong paragraph after the rewrite |
| R5 | [propagule pressure] "has been proposed as a primary driver" | It is part of a plant's introduction history, which "has been proposed as a primary driver…" | The quote's subject is introduction history |
| R6 | More places sold means more plants that take hold. | Plants sold in more places were more likely to take hold. | The first wording read as cause |
| R7 | (source 1, does not show) | added: "whether a plant was sold in a state that bans it" | "50% of state-regulated species" could be misread as sold where banned |
| R8 | plants sold in more places were more likely to end up growing wild; old US plant sale records | more likely to establish, which means keep a wild population going on their own; non-native garden plants sold in the US in the past | "Established" is narrower than "growing wild" |
| R9 | sellers in other states | out-of-state sellers | The page says "out of state", which can include other countries |
| R10 | Does not show: US shops | A count for the US | The survey included eBay; the abstract gives no separate US numbers |
| R11 | Sold next to where they are already spreading. | Sold within 21 km of a recorded invasion. | 21 km is not "next to", and a record is not proof of spread today |
| R12 | a page-reading tool | an AI page-reading tool | Say plainly that an AI tool read those two pages |
| R13 | people bid $1.01 to $1.66 less; 0 to 162 plants; It compares the rules | were willing to pay … less on average; kinds of plants; compares the rules with each other and with where the plants grow | Closer to the abstracts |
| R14 | Two studies … show how big the supply still is | show how many invasive species are still offered for sale | Both count species offered, not how many plants |

Not changed, and why:
- The reviewer said the heading "Plant one of these instead" on the result card is firmer than /method's caveat. That is the result page, which this job does not restyle or reword.
- Gallery card `10-biology.png` still says "Sales help a plant take hold." (see above).

## Job fx4 800 (Dec 24 2026): the full papers

I read the free full copies (table in `ECOLOGY-EVIDENCE.md`), then rechecked every sentence that leans on a paper. Backups of the
write-up files: `*.before-fx4-800` in `~/Hackathons/_data/biodiscovery/`.

| # | Where | Old | New | Why |
|---|---|---|---|---|
| F1 | /method and devpost §1, source 1 "does not show" | "whether a plant was sold in a state that bans it" | removed; now "146 regulated species were on offer in a state that regulates them" | Wrong. The full paper reports this (p. 5). Row R7 above added the mistake, because only the abstract had been read |
| F2 | /method and devpost §1 | "I did not find a study that checked this" (shops naming states they won't ship to) | "only 16% of the nursery offers it found on Google named states the shop won't ship to, and 4% labeled the plant as a problem" | Wrong. The same paper checked it (p. 5) |
| F3 | same | "were still for sale, including 50% of state-regulated species" | "on offer from at least one seller between 2017 and 2019, including about half of the species a state or the federal government regulates" | The paper's 688 regulated species include federally regulated ones (p. 5). The abstract says "state-regulated" |
| F4 | devpost §1 | (missing) | "What cuts against me": the authors say their counts "suggest" state rules cut sales inside the state; 93% is weak evidence for it; the Minnesota project found regulation did not change how many samples it could get | Both results bear on the app's story, so both have to be said |
| F5 | /method and devpost §1 | sales history predicted which plants established | kept, with the Québec study beside it: the link did not hold once related plants were accounted for | A test by another group (Lavoie et al. 2016, Table 3) |
| F6 | /method and devpost §1 | (missing) | Dong et al. 2024, online sales in China | Another group; it also shows invasive plants were on offer less often |
| F7 | same, source 8 | "Real purchases online, or a warning in a browser" | adds: 76 plant buyers near Minneapolis and St. Paul, about 4 in 10 did not bid less | From the authors' 2009 draft, not the journal version |
| F8 | devpost opener | "About 80% … could be bought online" (news story) | "looked for 77 kinds … bought plant material for 82% of them", from the project's own page, "early results", "no published paper" | The original source behind the news story |
| F9 | devpost, first count; §3; limit 2; rubric table | 23 of 36 (64%), one-shop test further down | one shop has 22 of the 36, 4 of 14 without it, and a 95% range of 8% to 83% that treats each shop as one group, beside the number | `scripts/shop_range.py`, `results/shop-range.json` |
| F10 | devpost §1, §6, §8; science file | abstracts only for S1, S5, S16, S24, S25 | S1 and S29 in full; S30's main text; S25's 2009 draft; abstracts for S5, S16, S24 | True account of what was read |

**The range by shop.** Without butterfly bush only 5 shops have a listing: 19 of 22, 1 of 7, 0 of 2, 3 of 4, 0 of 1. Whole shops redrawn: 7.7% to 83.3%.
Survey-style, 4 degrees of freedom: 10% to 100%. Each listing alone: 48% to 78%. With butterfly bush: 61% to 92%.

**Two blind reviewers** scored Scientific Accuracy on the old and new text without knowing which was which, in opposite orders: 7.0 and 6.6 for the old, 7.8 and 7.8 for the new.
They found more, and these are fixed after the scores (the scores are not re-taken):

| # | Was | Now | Why |
|---|---|---|---|
| G1 | "So inside a state, its rules seem to work" (my first draft) | "how well state rules work is an open question" | The paper says "suggests". Most plants are regulated in few states, so 93% out of state is expected. Minnesota's project points the other way |
| G2 | "only cold hardiness still counted" (my first draft) | "plants that take more cold, and suit a narrower range of climate zones, were more likely to grow wild" | Lavoie Table 3 keeps two: cold, and the width of the zone range |
| G3 | "the fair comparison is the 710" | "the closest comparison I have … not a perfect match" | The 710 include farm, water and seed weeds |
| G4 | "not small-sample luck" | "would be rare in a random draw"; strict count about 1 in 100 added | `new-result.json`: 0.00097 and 0.011 |
| G5 | law-only result given with no conclusion | "on law alone there is no gap to report", with the 2021 study's finding that sellers fall as more states regulate a plant | The paper, p. 5 and Figure 2 |
| G6 | "lists that each state's own experts wrote" | "lists that state agencies, state laws and plant councils keep" | Some lists are statutes or seed rules |
| G7 | /method: "I read", "I opened each one" | "What was read", "Claude opened each one for me" | True account |
| G8 | 16% beside 64 of 74 | adds that the counts are not like for like | The study includes plants no state regulates |

**What is weak now**

- Three papers (sources 3, 5 and 6) are still abstracts only. Source 5 is free at the publisher, but the page asks for a human check, so a person has to open it.
- Two sources were read through an AI page-reading tool.
- Four of the ten sources come from one research group.
- No source tests a warning on a shop listing.
- The baseline is all law-listed plants. Law-listed garden plants would be fairer, and I have no such list.
- 23 of 36 comes from 5 shops that I picked. Only more shops can narrow the range.
- Gallery card `10-biology.png` still says "Sales help a plant take hold." After the Québec study that is firmer than the evidence. Truer: "Plants sold in more places were more likely to take hold." Images were outside this job.
- The demo video says "The more often a plant is brought in and sold, the better its chance to take hold." That is the 2024 study's finding, stated without the Québec result.
