import { z } from "zod";
import raw from "../public/data/audit-public.json";
import byShop from "../public/data/audit-by-shop.json";
import interval from "../docs/impact/shop-interval.json";

/**
 * The shop-audit headline (codex review 050: counts come from the data, not typed in).
 * Data: public/data/audit-public.json, ck3's anonymized export (shops are "Shop A"–"Shop F"), copied from
 * ~/Hackathons/_data/cracklehacks/audit/out/audit-public.json and published so readers can check the counts.
 * Wording: ck3's approved sentence, ~/Hackathons/_data/cracklehacks/audit/FACTS.md (F34). Never "32 of 74" as a problem count.
 */
const AuditData = z.object({
  read_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  counts: z.object({
    sellers_read: z.number().int().positive(),
    listings_read: z.number().int().positive(),
    matched_to_usda_plant: z.number().int().positive(),
    on_a_state_law_list_by_resolver: z.number().int().positive(),
    page_confirms_species: z.number().int().positive(),
    page_gives_no_state_list: z.number().int().nonnegative(),
    open_and_sale_ban_in_force: z.number().int().nonnegative(),
    sale_ban_listings_by_shop_count: z.number().int().nonnegative(),
  }),
  limits: z.array(z.string()),
  species: z.array(z.object({ species: z.string(), state_rows_by_outcome: z.record(z.string(), z.number()) })),
});
const data = AuditData.parse(raw);
const c = data.counts;
/** How the 6-shop check got from every listing it read down to the pages it counts. Used on /method. */
export const AUDIT_COUNTS = c;

/** The plants behind the sale-ban count, by the common names in the approved sentence. */
const SALE_BAN_PLANTS: Record<string, string> = {
  "Arum italicum": "Italian arum",
  "Buddleja davidii": "butterfly bush",
  "Cytisus scoparius": "Scotch broom",
};
const SALE_BAN_STATES = "CA, OR, WA";

/** Species the data counts as open where a sale ban is in force (a test checks they match SALE_BAN_PLANTS). */
export const saleBanSpecies = data.species.filter((s) => (s.state_rows_by_outcome.sale_banned ?? 0) > 0).map((s) => s.species).sort();

/** Pages per shop (scripts/audit-by-shop.py), so the page can say how much rests on the shop with the most pages. */
const shops = z.array(z.object({ shop: z.string(), page_confirms_species: z.number().int(), open_and_sale_ban_in_force: z.number().int(), of_those_in_stock: z.number().int() })).parse(byShop.shops);
const top = shops.reduce((a, b) => (b.page_confirms_species > a.page_confirms_species ? b : a));
const rest = shops.filter((s) => s !== top);
const restFound = rest.reduce((n, s) => n + s.open_and_sale_ban_in_force, 0);
const restOf = rest.reduce((n, s) => n + s.page_confirms_species, 0);

/** How sure the count is (scripts/impact/shop-interval.py; plain words in docs/impact/SHOP-RESULT.md). */
const sure = z.object({
  headline: z.object({ finds: z.number().int(), listings: z.number().int(), rate_pct: z.number() }),
  finds_by_species: z.record(z.string(), z.object({ finds: z.number().int(), listings: z.number().int() })),
  ranges_95: z.object({ independent_wilson: z.tuple([z.number(), z.number()]), by_species_bootstrap: z.object({ range: z.tuple([z.number(), z.number()]) }) }),
  unknowns: z.object({
    open_but_cant_tell: z.number().int(),
    no_state_list_and_listed_outside_new_jersey: z.number().int(),
    ceiling_if_every_unknown_is_a_find: z.object({ finds: z.number().int() }),
  }),
}).parse(interval);
if (sure.headline.finds !== c.open_and_sale_ban_in_force || sure.headline.listings !== c.page_confirms_species) throw new Error("docs/impact/shop-interval.json is out of date: rerun scripts/impact/shop-interval.py");
const broom = sure.finds_by_species["Cytisus scoparius"], bush = sure.finds_by_species["Buddleja davidii"];
if (!broom || !bush || broom.finds !== broom.listings) throw new Error("docs/impact/shop-interval.json no longer matches the sentence on /audit");
const unsettled = sure.unknowns.open_but_cant_tell + sure.unknowns.no_state_list_and_listed_outside_new_jersey;

const soldOut = c.open_and_sale_ban_in_force - shops.reduce((n, s) => n + s.of_those_in_stock, 0);

export const AUDIT = {
  /** Said right under the headline sentence: an open page isn't the same as a plant in stock. */
  stock: `${soldOut} of the ${c.open_and_sale_ban_in_force} were sold out that day. I counted which states a page leaves open, not what was in stock.`,
  /** What "leave open" means, said once in a shopper's words. A page with no state list at all is not counted as open. */
  openMeans: "“Leave open” means the page names the states it won’t ship to, and that state is not one of them.",
  /** The count is a floor, and the percent has a wide range. */
  howSure: `If each state’s rule was read right, the count on these pages is at least ${c.open_and_sale_ban_in_force} and at most ${sure.unknowns.ceiling_if_every_unknown_is_a_find.finds}: on ${unsettled} more pages I could not tell. ${c.open_and_sale_ban_in_force} of ${c.page_confirms_species} is ${sure.headline.rate_pct}%. A count this small is shaky: a standard check gives ${sure.ranges_95.independent_wilson[0]}% to ${sure.ranges_95.independent_wilson[1]}%, and that counts those ${unsettled} pages as “no”. It also treats every page as separate, but pages for the same plant tend to match: all ${broom.listings} Scotch broom pages were open, and only ${bush.finds} of the ${bush.listings} butterfly bush pages were. Grouping the pages by plant gives ${sure.ranges_95.by_species_bootstrap.range[0]}% to ${sure.ranges_95.by_species_bootstrap.range[1]}%. I picked the shops myself, so none of this is a rate for all online shops.`,
  /** The same count with and without the biggest shop. */
  biggestShop: `One shop gave ${top.page_confirms_species} of the ${c.page_confirms_species} listings and ${top.open_and_sale_ban_in_force} of the ${c.open_and_sale_ban_in_force} I found. Without it, it’s ${restFound} of ${restOf} (${((100 * restFound) / restOf).toFixed(1)}%), at ${rest.filter((s) => s.open_and_sale_ban_in_force > 0).length} of ${rest.length} shops.`,
  /** The big number on /audit, and the short line it opens. The exact sentence always follows it. */
  found: c.open_and_sale_ban_in_force,
  of: c.page_confirms_species,
  /** Pages that say which states they won't ship to (the rest give no state list). Used on /method. */
  withStateList: c.page_confirms_species - c.page_gives_no_state_list,
  sentence:
    `${c.open_and_sale_ban_in_force} of ${c.page_confirms_species} listings whose pages name a regulated plant leave open a state where the state's sale ban is in force today (${Object.values(SALE_BAN_PLANTS).join(", ")}; ${SALE_BAN_STATES}), at ${c.sale_ban_listings_by_shop_count} of ${c.sellers_read} shops. I placed no order, so this shows what the pages allow, not what was delivered.`,
  source: `my read of the public product pages of ${c.sellers_read} online plant sellers, each checked against that state's own rule about selling the plant`,
  readDate: data.read_date,
  dataUrl: "/data/audit-public.json",
  saleBanPlants: Object.keys(SALE_BAN_PLANTS).sort(),
  /** The 3 limits a shopper needs most: no order placed, the sample size, and sterile butterfly-bush cultivars. */
  limits: [data.limits[0], data.limits[1], ...data.limits.filter((l) => /sterile/i.test(l))].filter(Boolean),
};
