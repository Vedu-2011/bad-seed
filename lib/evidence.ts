/**
 * What published studies and agencies say about invasive plants for sale, shown on /method.
 * I opened every link on Dec 24, 2026. `read` says how much of the source I read, and `notShown` says what the source does not show.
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
    shows: "Of 1,285 plant species identified as invasive in the US, 61% were still offered for sale, including 50% of the species a state regulates and 20% of federal noxious weeds.",
    notShown: "How many plants were sold, who bought them, whether a plant was sold in a state that bans it, or whether any of them spread from a garden.",
    read: "abstract",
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
    read: "abstract",
  },
  {
    id: "state-rules",
    who: "Beaury, Fusco, Allen and Bradley, 2021",
    where: "Journal of Applied Ecology",
    url: "https://doi.org/10.1111/1365-2664.13934",
    shows: "The lower 48 states regulate anywhere from 0 to 162 kinds of plants each, and neighboring states share only 16.8% of their regulated plants on average.",
    notShown: "Anything about shops or buyers. It compares the rules with each other and with where the plants grow, as they stood when the study was done.",
    read: "abstract",
  },
  {
    id: "online-trade",
    who: "Humair, Humair, Kuhn and Kueffer, 2015",
    where: "Conservation Biology",
    url: "https://doi.org/10.1111/cobi.12579",
    shows: "A daily watch of 10 big online auction sites found more than 500 recognized invasive plant species on offer around the world.",
    notShown: "A count for the US, or anything about US state lists. It counts what was offered, not who bought it or where it was planted.",
    read: "abstract",
  },
  {
    id: "labels",
    who: "Yue, Hurley and Anderson, 2011",
    where: "Agricultural Economics",
    url: "https://doi.org/10.1111/j.1574-0862.2010.00510.x",
    shows: "In an auction experiment, people were willing to pay $1.01 to $1.66 less on average for a plant labeled invasive, and $0.35 more for one labeled native and not invasive.",
    notShown: "Real purchases online, or a warning from a browser extension. It is an experiment with labels on plants.",
    read: "abstract",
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
