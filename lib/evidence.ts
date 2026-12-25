/**
 * What published studies and agencies say about invasive plants for sale, shown on /method.
 * Every link was opened on Dec 24, 2026. `read` says how much of the source was read, and `notShown` says what the source does not show.
 * The exact words I checked each line against are in docs/biodiscovery/ECOLOGY-EVIDENCE.md.
 */
export type Evidence = { id: string; who: string; where: string; url: string; shows: string; notShown: string; read: string };

export const EVIDENCE_OPENED = "2026-12-24";

export const EVIDENCE: readonly Evidence[] = [
  {
    id: "for-sale",
    who: "Beaury, Patrick and Bradley, 2021",
    where: "Frontiers in Ecology and the Environment",
    url: "https://doi.org/10.1002/fee.2392",
    shows: "Of 1,285 plant species identified as invasive in the US, 61% were on offer from at least one seller between 2017 and 2019, including about half of the species a state or the federal government regulates and 20% of federal noxious weeds. 146 regulated species were on offer in a state that regulates them.",
    notShown: "How many plants were sold, who bought them, or whether any of them spread from a garden. Each plant was searched for once. Most offers of regulated plants (93%) came from sellers outside the states that regulate them.",
    read: "the full paper (the authors' accepted copy)",
  },
  {
    id: "near-invasions",
    who: "Beaury and others, 2023",
    where: "BioScience",
    url: "https://doi.org/10.1093/biosci/biad069",
    shows: "Looking at 672 nurseries that sold 89 invasive plants, about half of the plants (49 of 89) were sold by a nursery within 21 km of a place where that plant was already recorded as invading.",
    notShown: "That a sale caused an invasion. The authors write that their aim is not to show a causal link between a sale and a plant's invasion.",
    read: "abstract, and the full text through an AI page-reading tool",
  },
  {
    id: "establishment",
    who: "Fertakos and Bradley, 2024",
    where: "Ecology Letters",
    url: "https://doi.org/10.1111/ele.14494",
    shows: "Among non-native garden plants sold in the US in the past, those sold in more places were more likely to establish, which means keep a wild population going on their own. That sales history was a poor guide to which ones became invasive.",
    notShown: "That selling a plant makes it invasive, or anything about today's online shops. It is about plants sold in the past.",
    read: "abstract only; no free full copy was found",
  },
  {
    id: "establishment-quebec",
    who: "Lavoie, Joly, Bergeron, Guay and Groeneveld, 2016",
    where: "Ecology and Evolution",
    url: "https://doi.org/10.1002/ece3.2471",
    shows: "This earlier study asked a similar question in Québec, with 684 garden plants from ten nursery catalogs printed between 1817 and 1894. Plants in more catalogs were more likely to grow wild, but once the authors accounted for related plants acting alike, only cold still counted: plants that take more cold, and suit a narrower range of climate zones, were more likely to grow wild. The number of catalogs did not help tell which plants became invasive.",
    notShown: "The rest of North America, or shops today. Its models explain only about a quarter of the differences between plants, and the authors say using their model of which plants grow wild to predict a new plant would be risky.",
    read: "the full paper",
  },
  {
    id: "state-rules",
    who: "Beaury, Fusco, Allen and Bradley, 2021",
    where: "Journal of Applied Ecology",
    url: "https://doi.org/10.1111/1365-2664.13934",
    shows: "The lower 48 states regulate anywhere from 0 to 162 kinds of plants each, and neighboring states share only 16.8% of their regulated plants on average.",
    notShown: "Anything about shops or buyers. It compares the rules with each other and with where the plants grow, as they stood when the study was done.",
    read: "abstract only; the publisher's page blocked my tools",
  },
  {
    id: "online-trade",
    who: "Humair, Humair, Kuhn and Kueffer, 2015",
    where: "Conservation Biology",
    url: "https://doi.org/10.1111/cobi.12579",
    shows: "A daily watch of 10 big online auction sites found more than 500 recognized invasive plant species on offer around the world.",
    notShown: "A count for the US, or anything about US state lists. It counts what was offered, not who bought it or where it was planted.",
    read: "abstract only; no free full copy was found",
  },
  {
    id: "online-trade-china",
    who: "Dong and others, 2024",
    where: "Ecological Applications",
    url: "https://doi.org/10.1002/eap.2811",
    shows: "On China's largest online wholesale site, non-native garden plants that already grow wild there were 3.7 to 5.2 times more likely to be for sale than those that don't. Among the ones that grow wild, the invasive ones were on offer less often (22%) than the rest (31%).",
    notShown: "US shops or US lists, or that online sales made the plants spread. The authors say online trade is too recent to explain most of them. It is one website, checked in 2019.",
    read: "the main text (the University of Konstanz's copy)",
  },
  {
    id: "labels",
    who: "Yue, Hurley and Anderson, 2011",
    where: "Agricultural Economics",
    url: "https://doi.org/10.1111/j.1574-0862.2010.00510.x",
    shows: "In an auction experiment, people were willing to pay $1.01 to $1.66 less on average for a plant labeled invasive, and $0.35 more for one labeled native and not invasive.",
    notShown: "Real purchases online, or a warning from a browser extension. The authors' 2009 draft says it was 76 plant buyers in the Minneapolis and St. Paul area, that a good share of them did not bid less, and that applying it to other people needs caution.",
    read: "abstract, and the authors' 2009 draft in full",
  },
  {
    id: "federal-rule",
    who: "USDA APHIS, Federal Noxious Weeds page",
    where: "US Department of Agriculture",
    url: "https://www.aphis.usda.gov/organism-soil-imports/federal-noxious-weeds",
    shows: "You need a federal permit to bring a federal noxious weed into the US or move it between states. To move other noxious weeds inside the US, USDA says you don't need one, and to ask the states about their rules.",
    notShown: "How often listed plants are sold or shipped. It states the rule, not how well it is followed.",
    read: "the page, through an AI page-reading tool",
  },
  {
    id: "out-of-state",
    who: "Minnesota DNR, Online sales page",
    where: "Minnesota Department of Natural Resources",
    url: "https://www.dnr.state.mn.us/invasives/ais/ais-online-sales.html",
    shows: "Minnesota says many species that could be invasive there are sold online, mostly by out-of-state sellers, and that it asks sellers of prohibited species to stop offering them to Minnesota buyers.",
    notShown: "Any counts. It is one state's page, and it sits in the part of the site about invasive species in water.",
    read: "the page",
  },
];
