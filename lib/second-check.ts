import { z } from "zod";
import raw from "../public/data/audit-second-check.json";

/**
 * The second listing check (Dec 25, 12 other shops). Every number comes from docs/impact/audit-300/result.json, which
 * scripts/impact/audit-300.py makes from the public table; public/data holds the same two files (a test compares them).
 * Rules, set before any page was opened for this check: docs/impact/audit-300/RULES.md.
 */
const Share = z.object({ hits: z.number().int(), listings: z.number().int().positive(), rate_pct: z.number(), wilson_95: z.tuple([z.number(), z.number()]) });
const Range = z.tuple([z.number(), z.number()]);
const Both = z.object({ this_check: Share, first_check: Share });
const Count = z.record(z.string(), z.number().int());
const d = z.object({
  read_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  headline: Share,
  first_check: Share,
  ranges_95: z.object({ redraw_sellers: Range, redraw_plants: Range }),
  outcomes: Count,
  left_out: Count,
  ceiling_if_every_unclear_one_is_a_hit: Share,
  pages_with_a_state_list: Both,
  california_page_rule: Both,
  california_listings_cannot_tell: z.number().int(),
  federal: z.object({ listings: z.number().int(), hits: z.number().int(), cannot_tell: z.number().int() }),
  sellers: z.object({ read: z.number().int(), with_a_counted_listing: z.number().int(), with_a_hit: z.number().int() }),
  by_seller: z.record(z.string(), z.object({ hits: z.number().int(), listings: z.number().int() })),
  biggest_seller: z.object({ seller: z.string(), hits: z.number().int(), listings: z.number().int(), without_it: Share }),
  hits_by_plant: Count,
  hits_by_state: Count,
  hits_left_without_one_states_rule: Count,
  hits_by_stock: z.object({ in_stock: z.number().int(), season_only: z.number().int(), sold_out: z.number().int() }),
  two_readers: z.object({ read_twice: z.number().int(), same_outcome: z.number().int() }),
}).parse(raw);

const COMMON: Record<string, string> = {
  "acer ginnala": "Amur maple",
  "ailanthus altissima": "tree of heaven",
  "caragana arborescens": "Siberian pea shrub",
  "cytisus scoparius": "Scotch broom",
  "elaeagnus umbellata": "autumn olive",
  "euonymus alatus": "burning bush",
  "quercus acutissima": "sawtooth oak",
  "robinia pseudoacacia": "black locust",
};
const STATES: Record<string, string> = { CA: "California", IL: "Illinois", OR: "Oregon", VT: "Vermont", WI: "Wisconsin" };
const named = (names: Record<string, string>, key: string) => {
  const name = names[key];
  if (!name) throw new Error(`lib/second-check.ts has no name for ${key}`);
  return name;
};
const most = (c: Record<string, number>) => Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

/** This shop's state list is in the page's code, not in the text a visitor sees (RULES.md, "Changes after the rules"). */
const CODE_ONLY = "Seller 10";
const { hits, listings } = d.headline;
const tried = listings + Object.values(d.left_out).reduce((a, b) => a + b, 0);
const topState = most(d.hits_by_state)[0]![0];
const { without_it: rest, ...big } = d.biggest_seller;

export type Rate = z.infer<typeof Share>;
export const SECOND = {
  readDate: d.read_date,
  found: hits,
  of: listings,
  shops: d.sellers.read,
  table: [
    { what: "All listings I could count", first: d.first_check, second: d.headline },
    { what: "Only pages that list states", first: d.pages_with_a_state_list.first_check, second: d.pages_with_a_state_list.this_check },
    { what: "Open in California", first: d.california_page_rule.first_check, second: d.california_page_rule.this_check },
  ],
  sentence: `I tried ${tried} more listings at ${d.sellers.read} other shops. ${listings} give the plant’s scientific name, and ${hits} of those leave open a state whose rule bars selling it, at ${d.sellers.with_a_hit} shops.`,
  stock: `${d.hits_by_stock.in_stock} of the ${hits} were in stock, ${d.hits_by_stock.sold_out} was sold out, and ${d.hits_by_stock.season_only} showed a price and the seasons it’s available, but no stock line.`,
  /** Shown with the count, always: who checked it, and both ranges. */
  label: "AI + rules, not checked by a person.",
  range: `That’s ${d.headline.rate_pct.toFixed(1)}%, with a 95% range of ${d.headline.wilson_95.map((x) => x.toFixed(1)).join("% to ")}%. But listings from one shop are alike. Grouped by shop, the range is ${d.ranges_95.redraw_sellers.map((x) => x.toFixed(1)).join("% to ")}%.`,
  checked: `Two AI readers judged ${d.two_readers.read_twice} of the pages, including all ${hits}, and gave the same answer on ${d.two_readers.same_outcome}. The second one saw only the parts my script cut out of each page. No person has checked them.`,
  compare: `On all listings, the two checks are close, and their ranges overlap. On pages that list states, they are far apart, so I show both and don’t add them together. The shops and plants are different. The ranges in the table treat every listing as separate, so they look tighter than they are.`,
  plants: most(d.hits_by_plant).map(([p, k]) => `${named(COMMON, p)} (${k})`),
  states: most(d.hits_by_state).map(([s, k]) => `${named(STATES, s)} (${k})`),
  shopRows: Object.entries(d.by_seller).map(([seller, r]) => ({ seller, ...r })),
  shopsWithNone: d.sellers.read - d.sellers.with_a_counted_listing,
  limits: [
    `${big.seller} gave ${big.listings} of the ${listings} listings and ${big.hits} of the ${hits}. Without it, it’s ${rest.hits} of ${rest.listings} (${rest.rate_pct}%). Grouped by plant, the range is ${d.ranges_95.redraw_plants[0]}% to ${d.ranges_95.redraw_plants[1]}%.`,
    `${d.outcomes.no_state_list} of the ${listings} pages don’t say which states they ship to. I count those as “no”, so the real number could be higher. If every one of them were open to a state with a ban, it would be ${d.ceiling_if_every_unclear_one_is_a_hit.hits}.`,
    `${named(STATES, topState)} is open on ${d.hits_by_state[topState]} of the ${hits}. If I read its rule wrong, ${d.hits_left_without_one_states_rule[topState]} are left. One of them rests only on Vermont’s rule. I read the final proposed text, and the state says it took effect June 16, 2026.`,
    `${d.by_seller[CODE_ONLY]!.listings} of the listings are at a shop whose state list is in the page’s code, not in the text you see. One of the ${hits} depends on it.`,
    "Wisconsin, Illinois, Vermont and Oregon can allow some of this with a permit. No page I counted as found mentions one. States that keep their sale bans on a separate list are left out, as in the first check.",
    `Both California listings are seeds. California’s rule is about nursery stock, and its code counts seed as a plant, so I counted them. The second AI reader didn’t, because the rule doesn’t say if seeds count. On ${d.california_listings_cannot_tell} more California plants, the page doesn’t say if it ships there.`,
    `${d.federal.listings} listings are for plants on the federal weed list. I found none open: one shop page says it can’t sell the plant, and on the other I can’t tell.`,
    "Listed for sale is not a sale, a delivery or a broken law. I placed no order, and a shop may stop one at checkout.",
  ],
  csvUrl: "/data/audit-second-check.csv",
  jsonUrl: "/data/audit-second-check.json",
};
