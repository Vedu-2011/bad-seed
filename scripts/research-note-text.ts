/** The methods note (data/research/methods-note.md). Every number comes from stats.json, recheck.json or recheck2.json. scripts/research-note.mjs writes it and prints the PDF. */
import { liveSentence, recheckTotal, shippingTextSentence, STATE_NAMES, type LiveRecheck, type Recheck, type Stats } from "../lib/research";

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** 95% Wilson interval for k errors in n random rows. */
export function wilson(k: number, n: number): [number, number] {
  const z = 1.96, p = k / n, d = 1 + (z * z) / n, mid = p + (z * z) / (2 * n), half = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, (mid - half) / d), (mid + half) / d];
}
const table = (head: string[], rows: (string | number)[][]) => [head, head.map(() => "---"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export function methodsNote(stats: Stats, rounds: Recheck[], live: LiveRecheck, ccBy: boolean): string {
  const S = stats.states, by = Object.fromEntries(S.map((s) => [s.state, s]));
  const skip = stats.sellers_skipped, skipped = Object.values(skip).reduce((a, b) => a + b, 0);
  const total = recheckTotal(rounds), [lo, hi] = wilson(total.rows_with_an_error, total.rows_checked);
  const rowsTotal = S.reduce((a, s) => a + s.listing_rows, 0);
  const counted = S.reduce((a, s) => a + s.rows_counted, 0);
  const without = (st: string, ...names: string[]) => by[st].plants.filter((p) => !names.includes(p.list_name)).length;
  const across = (label: string, f: (s: Stats["states"][number]) => number | string) => [label, ...S.map(f)];
  const only = (states: string[], names: string[]) => (s: Stats["states"][number]) => (states.includes(s.state) ? without(s.state, ...names) : "–");
  const wa = by.WA.weed_list_only!, or = by.OR.weed_list_only!;
  return `# Listed plants for sale online: methods note

Vedhanth (GitHub: Vedu-2011), high-school student. ${longDate(stats.read_date_pt)}.

**Question.** How many plants on a state's official noxious weed or quarantine list are offered online with shipping to that state? I read ${stats.sellers_checked} online plant sellers against four state lists on one day. This is a count of what pages say. I bought nothing.

## What I found

${table(["State", "Official list", "List date", "Listed plants", "Found for sale, shipping to the state", "Sellers", "Rows read", "Rows counted"], [
    ["MN", "Department of Agriculture, Noxious Weed List", "Jan 30, 2026"],
    ["CA", "Food and Agriculture, noxious weeds, 3 CCR 4500", "Jun 22, 2021, plus the Jul 1, 2024 amendment"],
    ["OR", "Department of Agriculture, quarantine, OAR 603-052-1200", "Oct 1, 2024"],
    ["WA", "State Department of Agriculture, quarantine, WAC 16-752-610", "Feb 7, 2026"],
  ].map(([st, list, date]) => [STATE_NAMES[st], list, date, by[st].listed_plants, `**${by[st].plants_counted}**`, by[st].sellers_counted, by[st].listing_rows, by[st].rows_counted]))}

Don't add the states together: it is the same ${stats.sellers_checked} sellers, and one listing can count in more than one state. The lists also do different things. Oregon's and Washington's rules bar sale. California's list is not by itself a ban on sales. ${by.MN.plants_counted_by_kind["Specially regulated"] ?? 0} of Minnesota's ${by.MN.plants_counted} are "specially regulated" and can still be sold under the list's rules.

## Method

Claude, an AI assistant, read the pages and wrote the code, following the written rules below. "I" includes that work.

**Sellers.** The starting list was ${stats.sellers_checked + skipped} major online plant sellers and marketplaces, picked by judgment. It is not a random sample. I kept a seller only if its robots.txt allows its product pages and I found nothing in its Terms against automated reading. That left ${stats.sellers_checked}, and no big marketplace. I skipped ${skipped}: ${skip.terms_forbid_automated_reading} have Terms that forbid it, ${skip.robots_bars_ai_robots} bar AI robots, ${skip.terms_unclear_or_limiting} have unclear or limiting Terms, ${skip.no_terms_found_or_blocked} had no Terms I could find or read, and ${skip.no_connection} did not load. Sellers are numbered, not named, in the public file.

**Search.** I searched each seller's public product list (${stats.product_addresses_read.toLocaleString("en-US")} product addresses in all) for every listed scientific name, the other names the state prints, and USDA PLANTS synonyms. I also searched titles for common names. Then I opened the pages that could be a listed plant.

**What counts.** A listing counts only if all three are true:

1. The page prints the listed scientific name or a listed synonym. A common name alone does not count.
2. The seller's text shows shipping to the state: it names the state, or says all 48 lower states, or it ships in the U.S. and names the states it does not ship to, and this state is not one. "We ship in the U.S." alone is "can't tell" and does not count.
3. The page let you order it that day.

**Left out.** ${counted} rows count. The other ${rowsTotal - counted} stay in the file with the reason, such as sold out, shipping not clear, a garden crop form (like flowering carrot), a cultivar or hybrid a state exempts, or bulbing fennel. Seed mixes are not in the file. ${wa.listed_plants} Washington names and ${or.listed_plants} Oregon names are on a weed list, but I found no sale rule for them. Their rows (${wa.listing_rows} in Washington, ${or.listing_rows || "none"} in Oregon) are in "rows read" but never in a count. ${wa.plants.length} in Washington (${wa.plants.map((p) => p.list_common).join(", ")}) and ${or.plants.length || "none"} in Oregon would pass the same three tests.

## How much the count moves under other rules

${table(["Plants counted", ...S.map((s) => s.state_name)], [
    across("**As published**", (s) => `**${s.plants_counted}**`),
    across("Drop listings where shipping comes from a list of excluded states", (s) => s.if_exclusion_lists_not_counted),
    across("Drop shops that sell by season", (s) => s.if_seasonal_not_counted.plants),
    across("Leave out one seller, the one that matters most in that state", (s) => s.fewest_without_one_seller),
    across("Add sold-out listings", (s) => s.if_sold_out_counted),
    across("Add shops that only say they ship in the U.S.", (s) => s.if_general_us_shipping_counted),
    across("Drop butterfly bush", only(["OR", "WA"], ["Buddleja davidii", "Buddleia davidii"])),
    across("Drop fennel", only(["WA"], ["Foeniculum vulgare"])),
    across("Read Oregon's seed exemption to cover tree and shrub seed", only(["OR"], ["Ailanthus altissima", "Cytisus scoparius"])),
  ])}

The shipping rule moves the counts most. They are small, and they lean on a few sellers.

## Checks

**Against the saved pages.** A second AI reader compared a seeded random sample with the saved pages, in two rounds: ${rounds.map((r) => `${r.rows_checked} of ${r.rows_total} rows for ${r.states.map((c) => STATE_NAMES[c]).join(" and ")} (${r.rows_with_an_error} with an error)`).join(", then ")}. Together that is ${total.rows_with_an_error} of ${total.rows_checked}, or ${pct(total.rows_with_an_error / total.rows_checked)} (95% interval ${pct(lo)} to ${pct(hi)}). It also read all ${total.counted_rows_checked} rows that met the three tests (${total.counted_rows_checked - counted} of them for the plant kept apart) and found ${total.counted_rows_with_an_error} with an error. ${total.what_the_errors_were} All are fixed. The rate is from before the fixes. Errors bunch by shop: one shop's price mistake was also in rows the first sample had missed. So the real uncertainty is wider than that interval.

**Against the live shops.** ${liveSentence(live)} It read the same listing and shipping pages the first reader used, and only rows that counted. ${shippingTextSentence(live)} So this tests the reading, not how listings change over weeks. The row-by-row result is in \`recheck2.json\`.

## Limits

- **The reader and the checkers are Claude, an AI, not people.** Two readers of the same kind can share a blind spot. No botanist has checked the plant names.
- **Oregon's seed exemption is my reading.** The rule exempts "agricultural seed." The tree of heaven and Scotch broom listings are seeds, and I read the exemption as not covering tree and shrub seed. The state may read it differently.
- **Fennel is a kitchen herb.** Washington's rule exempts only bulbing fennel. I counted fennel sold for its leaves or as microgreens because the pages print *Foeniculum vulgare* and don't sell it as a bulbing kind. The microgreen pages don't say either way.
- **A hand-picked group of sellers on one December day.** The counts are not market rates. A plant I did not find may still be sold under another name or on a site I could not read.
- **Some shipping text is thin.** Some counted rows rest on a shop-wide line, such as free shipping to the lower 48 states or a table of shipping prices, not a promise about that plant.
- **The page is not the checkout.** A shop may block an order later. Nothing here says a seller broke a law.

## Get the data

The listings, state lists, codebook, check results and the code that computes the numbers are in \`data/research\` and \`scripts\` at [github.com/Vedu-2011/bad-seed](https://github.com/Vedu-2011/bad-seed), and on the [Bad Seed data page](https://bad-seed.vercel.app/data).${ccBy ? " The data is free to use with credit under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)." : ""} Researchers can request the version with seller names and listing URLs. Corrections are welcome as a GitHub issue.

Official lists: [Minnesota](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf), [California](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf) and its [2024 amendment](https://www.cdfa.ca.gov/plant/docs/2024/4500_Final_Approval_202402.pdf), [Oregon](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876), [Washington](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm). Plant synonyms: USDA PLANTS Database.
`;
}
