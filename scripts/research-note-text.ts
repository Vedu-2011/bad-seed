/** The methods note (data/research/methods-note.md). Every number comes from stats.json, recheck.json, recheck2.json or recheck3.json. scripts/research-note.mjs writes it and prints the PDF. */
import { ERRORS_IN_SHORT, NY_REGULATED, liveSentence, liveTotal, plantSpan, recheckTotal, sellerSpan, shippingTextSentence, stateList, STATE_NAMES, type LiveRecheck, type Recheck, type Stats } from "../lib/research";

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** 95% Wilson interval for k errors in n random rows. */
export function wilson(k: number, n: number): [number, number] {
  const z = 1.96, p = k / n, d = 1 + (z * z) / n, mid = p + (z * z) / (2 * n), half = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, (mid - half) / d), (mid + half) / d];
}
const table = (head: string[], rows: (string | number)[][]) => [head, head.map(() => "---"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** The shop pages were read on read_date_pt. The last four states' list wording was checked again, and the note finished, on this day. */
const FINISHED = "2026-12-25";

export function methodsNote(stats: Stats, rounds: Recheck[], liveRounds: LiveRecheck[], ccBy: boolean): string {
  const S = stats.states, by = Object.fromEntries(S.map((s) => [s.state, s]));
  const skip = stats.sellers_skipped, skipped = Object.values(skip).reduce((a, b) => a + b, 0);
  const live = liveTotal(liveRounds);
  const total = recheckTotal(rounds), [lo, hi] = wilson(total.rows_with_an_error, total.rows_checked);
  const rowsTotal = S.reduce((a, s) => a + s.listing_rows, 0);
  const counted = S.reduce((a, s) => a + s.rows_counted, 0);
  const across = (label: string, f: (s: Stats["states"][number]) => number | string) => [label, ...S.map(f)];
  const wa = by.WA.weed_list_only!, or = by.OR.weed_list_only!;
  return `# Listed plants for sale online: methods note

Vedhanth (GitHub: Vedu-2011), high-school student. Read ${longDate(stats.read_date_pt).replace(/, \d{4}$/, "")}, finished ${longDate(FINISHED)}.

**Question.** How many plants on a state's official noxious weed or quarantine list are offered online with shipping to that state? I read ${stats.sellers_checked} online plant sellers against eight state lists on one day. This is a count of what pages say. I bought nothing.

## What I found

${table(["State", "Official list", "List date", "Listed plants", "Found for sale", "Sellers", "Rows read", "Rows counted"], [
    ["MN", "[Department of Agriculture, Noxious Weed List](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf)", "Jan 30, 2026"],
    ["CA", "[Food and Agriculture, noxious weeds, 3 CCR 4500](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf)", "Jun 22, 2021, [amended](https://www.cdfa.ca.gov/plant/docs/2024/4500_Final_Approval_202402.pdf) Jul 1, 2024"],
    ["OR", "[Department of Agriculture, quarantine, OAR 603-052-1200](https://secure.sos.state.or.us/oard/viewSingleRule.action?ruleVrsnRsn=317876)", "Oct 1, 2024"],
    ["WA", "[Department of Agriculture, quarantine, WAC 16-752-610](https://lawfilesext.leg.wa.gov/law/wsr/2026/02/26-02-069.htm)", "Feb 7, 2026"],
    ["WI", "[Department of Natural Resources, ch. NR 40](https://docs.legis.wisconsin.gov/code/admin_code/nr/001/40.pdf)", "Nov 2024 register"],
    ["MI", "[Prohibited and restricted species](https://www.michigan.gov/invasives/id-report/prohibitedrestricted)", "none printed"],
    ["NY", "[Environmental Conservation, 6 NYCRR 575](https://extapps.dec.ny.gov/docs/lands_forests_pdf/islist.pdf)", "Sep 10, 2014"],
    ["PA", "[Department of Agriculture, noxious weed lists](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists)", "none printed"],
  ].map(([st, list, date]) => [STATE_NAMES[st], list, date, by[st].listed_plants, `**${plantSpan(by[st])}**`, sellerSpan(by[st]), by[st].listing_rows, by[st].rows_counted]))}

**Why three of these are ranges.** ${S.flatMap((s) => (s.open_question ? [`${s.state_name}: ${s.open_question.caveat}`] : [])).join(" ")} The higher number is my reading, and the rest of this note uses it.

Don't add the states together: it is the same ${stats.sellers_checked} sellers, and one listing can count in more than one state. The lists also do different things. Oregon, Washington, Wisconsin, Michigan and Pennsylvania bar sale of the plants counted here, with some exceptions. California's list is not by itself a ban on sales. ${by.MN.plants_counted_by_kind["Specially regulated"] ?? 0} of Minnesota's ${by.MN.plants_counted} are "specially regulated" and can still be sold under the list's rules. ${by.NY.plants_counted_by_kind[NY_REGULATED] ?? 0} of New York's ${by.NY.plants_counted} are "regulated" and can be sold with a warning label; the rest are barred from sale. Wisconsin's list changes on January 1, 2027.

## Method

Claude, an AI assistant, read the pages and wrote the code, following the written rules below. "I" includes that work.

**Sellers.** The starting list was ${stats.sellers_checked + skipped} major online plant sellers and marketplaces, picked by judgment. It is not a random sample. I kept a seller only if its robots.txt allows its product pages and I found nothing in its Terms against automated reading. That left ${stats.sellers_checked}, and no big marketplace. I skipped ${skipped}: ${skip.terms_forbid_automated_reading} have Terms that forbid it, ${skip.robots_bars_ai_robots} bar AI robots, ${skip.terms_unclear_or_limiting} have unclear or limiting Terms, ${skip.no_terms_found_or_blocked} had no Terms I could find or read, and ${skip.no_connection} did not load. Sellers are numbered, not named, in the public file.

**Search.** I searched each seller's public product list (${stats.product_addresses_read.toLocaleString("en-US")} product addresses in all) for every listed scientific name, the other names the state prints, and USDA PLANTS synonyms. I also searched titles for common names. Then I opened the pages that could be a listed plant.

**What counts.** A listing counts only if all three are true:

1. The page prints the listed scientific name or a listed synonym. A common name alone does not count.
2. The seller's text shows shipping to the state: it names the state, or says all 48 lower states, or it ships in the U.S. and names the states it does not ship to, and this state is not one. "We ship in the U.S." alone is "can't tell" and does not count.
3. The page let you order it that day.

**Left out.** ${counted} rows count. The other ${rowsTotal - counted} stay in the file with the reason, such as sold out, shipping not clear, a garden crop form (like flowering carrot), a cultivar or hybrid a state exempts, or bulbing fennel. ${wa.listed_plants} Washington names and ${or.listed_plants} Oregon names are on a weed list, but I found no sale rule for them. Their rows (${wa.listing_rows} in Washington, ${or.listing_rows || "none"} in Oregon) are in "rows read" but never in a count. ${wa.plants.length} in Washington (${wa.plants.map((p) => p.list_common).join(", ")}) and ${or.plants.length || "none"} in Oregon would pass the same three tests.

## How much the count moves under other rules

${table(["Plants counted", ...S.map((s) => s.state)], [
    across("**My reading**", (s) => `**${s.plants_counted}**`),
    across("Leave out the plants in question (OR and PA seed, WA fennel)", (s) => s.open_question?.plants_low ?? "–"),
    across("Drop listings where shipping comes from a list of excluded states", (s) => s.if_exclusion_lists_not_counted),
    across("Drop shops that sell by season", (s) => s.if_seasonal_not_counted.plants),
    across("Leave out one seller, the one that matters most in that state", (s) => s.fewest_without_one_seller),
    across("Add sold-out listings", (s) => s.if_sold_out_counted),
    across("Add shops that only say they ship in the U.S.", (s) => s.if_general_us_shipping_counted),
  ])}

The shipping rule moves the counts most. The counts are small, and they lean on a few sellers.

## Checks

**Against the saved pages.** A second AI reader compared a seeded random sample with the saved pages, in ${rounds.length} rounds: ${rounds.map((r) => `${r.rows_checked} of ${r.rows_total} rows for ${stateList(r.states)} (${r.rows_with_an_error} with an error)`).join(", then ")}. Together that is ${total.rows_with_an_error} of ${total.rows_checked}, or ${pct(total.rows_with_an_error / total.rows_checked)} (95% interval ${pct(lo)} to ${pct(hi)}). It also read all ${total.counted_rows_checked} rows that met the three tests (${total.counted_rows_checked - counted} of them for the plant kept apart) and found ${total.counted_rows_with_an_error} with an error. ${ERRORS_IN_SHORT} All are fixed and listed in the codebook, and the rate is from before the fixes. Errors bunch by shop, so the real uncertainty is wider than that interval.

**Against the live shops.** ${liveSentence(live)} ${shippingTextSentence(live)} This tests the reading, not how listings change over weeks.

## Limits

- **The reader and the checkers are Claude, an AI, not people.** Two readers of the same kind can share a blind spot. No botanist has checked the plant names.
- **A hand-picked group of sellers on one December day.** The counts are not market rates. A plant I did not find may still be sold under another name or on a site I could not read.
- **Some shipping text is thin.** Some counted rows rest on a shop-wide line, such as free shipping to the lower 48 states or a table of shipping prices, not a promise about that plant.
- **The page is not the checkout.** A shop may block an order later. Nothing here says a seller broke a law.

## Get the data

The listings, state lists, codebook, check results and the code that computes the numbers are in \`data/research\` and \`scripts\` at [github.com/Vedu-2011/bad-seed](https://github.com/Vedu-2011/bad-seed), and on the [Bad Seed data page](https://bad-seed.vercel.app/data).${ccBy ? " The data is free to use with credit under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)." : ""} Researchers can request the version with seller names and listing URLs. Corrections are welcome as a GitHub issue.
`;
}
