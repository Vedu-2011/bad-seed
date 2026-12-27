import { z } from "zod";
import raw from "../public/data/audit-second-check.json";
import { UNTESTED } from "./untested";

/**
 * The second listing check (Dec 25, 12 other shops). Every number comes from docs/impact/audit-300/result.json, which
 * scripts/impact/audit-300.py makes from the public table; public/data holds the same two files (a test compares them).
 * The by-shop numbers also need to know which listings share a shop. That column is private, and only the totals are in the file.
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
  california_seed: z.object({
    unclear: z.number().int(),
    open_in_another_state_that_bans_the_sale: z.number().int(),
    changed_after_the_count_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    california_before: Share,
    california_after: Share,
    total_if_these_listings_did_not_count_at_all: Share.extend({ redraw_sellers: Range, redraw_plants: Range }),
  }),
  california_listings_cannot_tell: z.number().int(),
  federal: z.object({ listings: z.number().int(), hits: z.number().int(), cannot_tell: z.number().int() }),
  sellers: z.object({ read: z.number().int(), with_a_counted_listing: z.number().int(), with_a_hit: z.number().int() }),
  by_seller: z.array(z.object({ hits: z.number().int(), listings: z.number().int() })),
  state_list_only_in_the_page_code: z.object({ hits: z.number().int(), listings: z.number().int() }),
  biggest_seller: z.object({ hits: z.number().int(), listings: z.number().int(), without_it: Share }),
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
const STATES: Record<string, string> = { IL: "Illinois", OR: "Oregon", VT: "Vermont", WI: "Wisconsin" };
const named = (names: Record<string, string>, key: string) => {
  const name = names[key];
  if (!name) throw new Error(`lib/second-check.ts has no name for ${key}`);
  return name;
};
const most = (c: Record<string, number>) => Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

const { hits, listings } = d.headline;
const notes = UNTESTED.state_notes;
if (notes.pages !== d.outcomes.no_state_list || notes.missed !== 0) throw new Error("The search for missed state notes no longer fits this check: rewrite its line first.");
const tried = listings + Object.values(d.left_out).reduce((a, b) => a + b, 0);
const topState = most(d.hits_by_state)[0]![0];
const { without_it: rest, ...big } = d.biggest_seller;
const seed = d.california_seed, less = seed.total_if_these_listings_did_not_count_at_all, inCode = d.state_list_only_in_the_page_code;
const range = (r: readonly number[]) => `${r.map((x) => x.toFixed(1)).join("% to ")}%`;
const rate = (r: { hits: number; listings: number; rate_pct: number; wilson_95: readonly number[] }) => `${r.hits} of ${r.listings} (${r.rate_pct.toFixed(1)}%, range ${range(r.wilson_95)})`;

export type Rate = z.infer<typeof Share>;
export const SECOND = {
  /** Dates this check only, on /audit and /method: the GenHacks entry shows the first check. True only if it goes live that day, after 2 PM PT. */
  added: "Added Dec 26, 2026, after GenHacks closed.",
  readDate: d.read_date,
  found: hits,
  of: listings,
  shops: d.sellers.read,
  table: [
    { what: "All listings I could count", first: d.first_check, second: d.headline },
    { what: "Only pages that list states", first: d.pages_with_a_state_list.first_check, second: d.pages_with_a_state_list.this_check },
    { what: "Open in California, not counting seed", first: d.california_page_rule.first_check, second: d.california_page_rule.this_check },
  ],
  sentence: `I tried ${tried} more listings at ${d.sellers.read} other shops. ${listings} give the plant’s scientific name, and ${hits} of those leave open a state whose rule bars selling it, at ${d.sellers.with_a_hit} shops.`,
  stock: `${d.hits_by_stock.in_stock} of the ${hits} were in stock, ${d.hits_by_stock.sold_out} was sold out, and ${d.hits_by_stock.season_only} showed a price and the seasons it’s available, but no stock line.`,
  /** Shown with the count, always: who checked it, and both ranges. */
  label: "AI + rules, not checked by a person.",
  range: `That’s ${d.headline.rate_pct.toFixed(1)}%, with a 95% range of ${range(d.headline.wilson_95)}. But listings from one shop are alike. Grouped by shop, the range is ${range(d.ranges_95.redraw_sellers)}.`,
  /** Its own group, in plain sight: /data says the same thing about seed. */
  unclear: {
    count: `Unclear in California: ${seed.unclear} listings.`,
    why: `Both are sold as seed. California’s rule is about nursery stock, and I couldn’t settle whether it covers seed, so I don’t count them as open in California. They’re still in the ${hits}, because both pages also leave open Wisconsin, and its rule names seeds.`,
    correction: `At first I counted these ${seed.unclear} for California. I changed that after the count, because my state data page said the seed question wasn’t settled. California went from ${rate(seed.california_before)} to ${rate(seed.california_after)}. The ${hits} of ${listings} and its ranges didn’t change. If I left both seed listings out of the ${hits}, it would be ${rate(less)}. Grouped by shop, that range is ${range(less.redraw_sellers)}.`,
  },
  changedOn: seed.changed_after_the_count_on,
  checked: `Two AI readers judged ${d.two_readers.read_twice} of the pages, including all ${hits}, and agreed on ${d.two_readers.same_outcome} about whether the page leaves open some state that bans the sale. They differed on California for the ${seed.unclear} seed listings below. The second one saw only the parts my script cut out of each page. No person has checked them.`,
  compare: `On all listings, the two checks are close, and their ranges overlap. On pages that list states, they are far apart, so I show both and don’t add them together. The shops and plants are different. The ranges in the table treat every listing as separate, so they look tighter than they are.`,
  plants: most(d.hits_by_plant).map(([p, k]) => `${named(COMMON, p)} (${k})`),
  states: most(d.hits_by_state).map(([s, k]) => `${named(STATES, s)} (${k})`),
  shopRows: d.by_seller,
  shopsWithNone: d.sellers.read - d.sellers.with_a_counted_listing,
  limits: [
    `One shop gave ${big.listings} of the ${listings} listings and ${big.hits} of the ${hits}. Without it, it’s ${rest.hits} of ${rest.listings} (${rest.rate_pct}%). Grouped by plant, the range is ${d.ranges_95.redraw_plants[0]}% to ${d.ranges_95.redraw_plants[1]}%.`,
    `${d.outcomes.no_state_list} of the ${listings} pages don’t say which states they ship to. I count those as “no”, so the real number could be higher. If every one of them were open to a state with a ban, it would be ${d.ceiling_if_every_unclear_one_is_a_hit.hits}. On December 27, 2026, a script searched those ${notes.pages} pages for state notes I had missed. Claude read the ${notes.lines_read} lines it found, and none of them keeps the plant out of a state.`,
    `${named(STATES, topState)} is open on ${d.hits_by_state[topState]} of the ${hits}. If I read its rule wrong, ${d.hits_left_without_one_states_rule[topState]} are left. One of them rests only on Vermont’s rule. I read the final proposed text, and the state says it took effect June 16, 2026.`,
    `${inCode.listings} of the listings are at a shop whose state list is in the page’s code, not in the text you see. ${inCode.hits} of the ${hits} depends on it.`,
    "Wisconsin, Illinois, Vermont and Oregon can allow some of this with a permit. No page I counted as found mentions one. States that keep their sale bans on a separate list are left out, as in the first check.",
    `Oregon is open on ${d.hits_by_state.OR} of the ${hits}, the same ${seed.unclear} seed listings. Its rule exempts agricultural seed. I read that as farm grass and lawn seed, not tree and shrub seed.`,
    `On ${d.california_listings_cannot_tell} more California plants, the page doesn’t say if it ships there.`,
    `${d.federal.listings} listings are for plants on the federal weed list. I found none open: one shop page says it can’t sell the plant, and on the other I can’t tell.`,
    "Listed for sale is not a sale, a delivery or a broken law. I placed no order, and a shop may stop one at checkout.",
  ],
  csvUrl: "/data/audit-second-check.csv",
  jsonUrl: "/data/audit-second-check.json",
};
