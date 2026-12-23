import { z } from "zod";
import raw from "../public/data/audit-public.json";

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
    page_confirms_species: z.number().int().positive(),
    open_and_sale_ban_in_force: z.number().int().nonnegative(),
    sale_ban_listings_by_shop_count: z.number().int().nonnegative(),
  }),
  limits: z.array(z.string()),
  species: z.array(z.object({ species: z.string(), state_rows_by_outcome: z.record(z.string(), z.number()) })),
});
const data = AuditData.parse(raw);
const c = data.counts;

/** The plants behind the sale-ban count, by the common names in the approved sentence. */
const SALE_BAN_PLANTS: Record<string, string> = {
  "Arum italicum": "Italian arum",
  "Buddleja davidii": "butterfly bush",
  "Cytisus scoparius": "Scotch broom",
};
const SALE_BAN_STATES = "CA, OR, WA";

/** Species the data counts as open where a sale ban is in force (a test checks they match SALE_BAN_PLANTS). */
export const saleBanSpecies = data.species.filter((s) => (s.state_rows_by_outcome.sale_banned ?? 0) > 0).map((s) => s.species).sort();

export const AUDIT = {
  /** The big number on /audit, and the short line it opens. The exact sentence always follows it. */
  found: c.open_and_sale_ban_in_force,
  of: c.page_confirms_species,
  sentence:
    `${c.open_and_sale_ban_in_force} of ${c.page_confirms_species} listings whose pages name a regulated plant leave open a state where the state's sale ban is in force today (${Object.values(SALE_BAN_PLANTS).join(", ")}; ${SALE_BAN_STATES}), at ${c.sale_ban_listings_by_shop_count} of ${c.sellers_read} shops. I placed no order, so this shows what the pages allow, not what was delivered.`,
  source: `my read of the public product pages of ${c.sellers_read} online plant sellers, each checked against that state's own rule about selling the plant`,
  readDate: data.read_date,
  dataUrl: "/data/audit-public.json",
  saleBanPlants: Object.keys(SALE_BAN_PLANTS).sort(),
  /** The 3 limits a shopper needs most: no order placed, the sample size, and sterile butterfly-bush cultivars. */
  limits: [data.limits[0], data.limits[1], ...data.limits.filter((l) => /sterile/i.test(l))].filter(Boolean),
};
