/**
 * The research dataset (data/research): CSV reading and writing, the anonymous public copy, and every headline number.
 * Nothing here is typed in by hand: the numbers come from the rows. Method and column meanings: data/research/CODEBOOK.md.
 */
export type Row = Record<string, string>;

export function parseCsv(text: string): Row[] {
  const cells: string[][] = [[]];
  let cell = "", quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { cells[cells.length - 1].push(cell); cell = ""; }
    else if (ch === "\n") { cells[cells.length - 1].push(cell); cell = ""; cells.push([]); }
    else if (ch !== "\r") cell += ch;
  }
  if (cell !== "" || cells[cells.length - 1].length) cells[cells.length - 1].push(cell);
  const [head, ...body] = cells.filter((r) => r.length > 0 && !(r.length === 1 && r[0] === ""));
  if (!head) return [];
  return body.map((r, i) => {
    if (r.length !== head.length) throw new Error(`CSV line ${i + 2} has ${r.length} cells, expected ${head.length}`);
    return Object.fromEntries(head.map((h, j) => [h, r[j]]));
  });
}

export function toCsv(rows: Row[], columns: readonly string[]): string {
  const q = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [columns, ...rows.map((r) => columns.map((c) => r[c] ?? ""))].map((r) => r.map(q).join(",")).join("\n") + "\n";
}

/** What the quoted shipping text was, in words that do not give the shop away. */
export const EVIDENCE_WORDS: Record<string, string> = {
  names_state: "The seller's text names this state as one it ships to.",
  all_lower_48: "The seller's text says it ships to all 48 lower states, or to every state.",
  excluded_states_listed: "The listing names the states it does not ship to, and this state is not one of them.",
  us_general: "Only general text about shipping in the U.S.; this state is not confirmed.",
  restriction_list_only: "The listing names states it does not ship to, but nothing says where it does ship.",
  restriction_unclear: "Shop-wide text covers this state, but a limit may be missing from this listing.",
  excludes_state: "The listing or the shop says it does not ship to this state.",
  none: "No shipping text found that settles it.",
};

export const PUBLIC_COLUMNS = ["row_id", "state", "list_entry", "list_kind", "list_source_url", "list_name", "scientific_name_matched", "match_confidence", "seller", "date_checked_pt", "price_shown", "available_when_checked", "ships_to_state", "evidence_type", "ships_to_state_evidence", "cant_tell", "notes"] as const;
export const NAMED_COLUMNS = ["row_id", "state", "list_entry", "list_kind", "list_source_url", "list_name", "scientific_name_matched", "match_confidence", "seller", "listing_url", "listing_title", "date_checked_pt", "price_shown", "available_when_checked", "ships_to_state", "evidence_type", "ships_to_state_evidence", "evidence_url", "cant_tell", "notes"] as const;

/** Shops that take orders all year and ship in season; the page shows no stock count. */
export const SEASONAL = "Sold by season; the price range can include multi-plant packs.";

/** Notes that mark the rows behind a state's open question. The range in the headline is counted from them. */
export const OREGON_SEED_NOTE = "Tree or shrub seed; Oregon exempts agricultural seed and I read that as not covering this. Noted on counted rows only.";
export const FENNEL_NOTE = "Fennel sold for its leaves or as microgreens; the list exempts only bulbing fennel.";

export const PA_SEED_NOTE = "Seed of a listed plant; Pennsylvania leaves noxious weed seed to its seed rule, which does not name this one. Noted on counted rows only.";

/** Only these note sentences may appear in the anonymous copy. Anything else is dropped, so a new note can't leak a shop. */
export const PUBLIC_NOTES = [
  "Page prints Acer tataricum ssp. ginnala, a USDA synonym.",
  "Page prints Rhamnus frangula, a USDA synonym.",
  "Page prints Coronilla varia, the older name the state list also prints.",
  "The page prints a common name but not the scientific name.",
  "Minnesota's list phases this cultivar out of production from 2026 through 2028, so it is kept out of the counts.",
  "Cultivar the state list exempts.",
  "'Rose Glow' is on the state's list of restricted cultivars.",
  "Garden crop form of the listed species; kept out of the counts.",
  "Cultivated parsnip, which the list exempts.",
  "A subspecies the list does not name.",
  "The list entry covers the whole genus.",
  "The list gives this plant a three-year production phase-out, after which its sale will be prohibited.",
  "The list says sellers must label this plant with planting advice.",
  "The price is for 10 packets.",
  SEASONAL,
  "The page names only the genus for this plant.",
  "The cultivar name differs from the one the list exempts, so it is kept out to be safe.",
  "The page prints a hybrid or cultivar name, not the listed species by itself.",
  "Another shop prints this cultivar as a hybrid.",
  "Bulbing fennel, which the list exempts.",
  FENNEL_NOTE,
  OREGON_SEED_NOTE,
  PA_SEED_NOTE,
  "Wisconsin lists only some forms of this plant, and this is not one of them.",
  "It is a fruitless (male) form.",
  "The page misspells the scientific name.",
  "The page sells cuttings for grafting from several mulberry kinds together.",
  "A variety the list does not name.",
  "The page would not load for me, so the plant is known only from its web address and no stock or price is recorded.",
  "The page describes a New Zealand clematis that shares an old name with the listed plant, so it is kept out of the counts.",
  "The price is for the first of two sizes.",
];

/** Letters only, with "subsp." read as "ssp.": pages and the USDA list write it both ways. */
const letters = (s: string) => s.toLowerCase().replace(/\bsubsp\b/g, "ssp").replace(/[^a-z]/g, "");
/**
 * The plant name for the public file: the listed name or synonym found in what the page printed, else its first two words.
 * Never the printed text itself, because an odd cultivar or a spelling mistake can lead straight to the shop.
 */
export function publicName(printed: string, known: string[]): string {
  if (!printed) return "";
  const found = known.filter((k) => letters(printed).includes(letters(k))).sort((a, b) => b.length - a.length)[0];
  return found ?? printed.replace(/['‘’"].*$/, "").trim().split(/\s+/).slice(0, 2).map((w, i) => (i ? w.toLowerCase() : w)).join(" ");
}

/** A row for the public file. `named` is the one switch that keeps seller names, listing URLs and quotes. */
export function publicRow(r: Row, pseudonym: Map<string, string>, named: boolean, knownNames: string[] = [r.list_name]): Row {
  if (named) return Object.fromEntries(NAMED_COLUMNS.map((c) => [c, r[c] ?? ""]));
  const seller = pseudonym.get(r.seller);
  if (!seller) throw new Error(`No pseudonym for the seller of ${r.row_id}`);
  const evidence = EVIDENCE_WORDS[r.evidence_type];
  if (!evidence) throw new Error(`Unknown evidence type on ${r.row_id}: ${r.evidence_type}`);
  const out = {
    ...r,
    seller,
    scientific_name_matched: publicName(r.scientific_name_matched, knownNames),
    ships_to_state_evidence: evidence,
    notes: PUBLIC_NOTES.filter((n) => r.notes.includes(n)).join(" "),
  } as Row;
  return Object.fromEntries(PUBLIC_COLUMNS.map((c) => [c, out[c] ?? ""]));
}

/** What Minnesota's list says about specially regulated plants that turned up for sale (list updated 1/30/2026). They can still be sold. */
export const SPECIAL_RULES: Record<string, string> = {
  "Acer ginnala": "Sellers must label it with planting advice.",
  "Acer platanoides": "Sellers must label it with planting advice.",
  "Acer tataricum": "Sellers must label it with planting advice.",
  "Sorbus aucuparia": "It’s in a three-year production phase-out. After that, its sale will be prohibited.",
};

export const STATE_NAMES: Record<string, string> = { MN: "Minnesota", CA: "California", OR: "Oregon", WA: "Washington", WI: "Wisconsin", MI: "Michigan", NY: "New York", PA: "Pennsylvania" };
/** States whose list has sections with different rules, or that differ in how firm the ban is: say how many counted plants are in each. */
export const BY_SECTION = ["MN", "WI", "NY", "PA"];
/** New York's six regulated plants. They can still be sold, with the warning label 6 NYCRR 575 asks for. */
export const NY_REGULATED = "Regulated (may be sold with a warning label)";
/** Oregon and Washington each have a rule that names plants barred from sale (a quarantine) and a longer weed list. Only the rule's plants are in the headline. */
export const isWeedListOnly = (listKind: string) => /no sale rule found/.test(listKind);
const EXACT = new Set(["exact name", "exact synonym"]);
const CONFIRMED = new Set(["names_state", "all_lower_48", "excluded_states_listed"]);

export const isExact = (r: Row) => EXACT.has(r.match_confidence);
export const shipsConfirmed = (r: Row) => r.ships_to_state === "yes" && r.cant_tell === "false" && CONFIRMED.has(r.evidence_type);
/** The headline rule: exact listed name or listed synonym, shipping to the state confirmed, and open to order when I read the page. */
export const counts = (r: Row) => isExact(r) && shipsConfirmed(r) && r.available_when_checked === "yes";

/** One exemption per state that might cover plants I counted. `why` explains the plants that would drop out. */
type Question = { high: number; low: number; out: { list_common: string }[] };
const isAre = (k: number) => (k === 1 ? "is" : "are");
const OPEN_QUESTIONS: Record<string, { note: string; why: (q: Question) => string }> = {
  OR: { note: OREGON_SEED_NOTE, why: (q) => `${q.out.length} of the ${q.high} ${isAre(q.out.length)} sold as tree or shrub seed. Oregon's rule exempts "agricultural seed" (defined in ORS 633.511). If the state reads that to cover them, the count is ${q.low}.` },
  WA: { note: FENNEL_NOTE, why: (q) => `${q.out.length} of the ${q.high} ${isAre(q.out.length)} ${q.out.map((p) => p.list_common).join(", ")}, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is ${q.low}.` },
  PA: { note: PA_SEED_NOTE, why: (q) => `${q.out.length} of the ${q.high}, ${q.out.map((p) => p.list_common).join(", ")}, ${isAre(q.out.length)} in the count only because of seed. Pennsylvania's law (3 Pa.C.S. 1511(c)) sends the seed of noxious weeds to the state's seed rule, 7 Pa. Code Chapter 111, and that rule doesn't name ${q.out.length === 1 ? "this plant" : "these plants"}. If the state reads that to allow the seed, the count is ${q.low}.` },
};
export const span = (low: number, high: number) => (low === high ? `${high}` : `${low} to ${high}`);
/** "3" for a firm count, "1 to 3" where a state has an open question. */
export const plantSpan = (s: { plants_counted: number; open_question?: { plants_low: number } }) => span(s.open_question?.plants_low ?? s.plants_counted, s.plants_counted);
export const sellerSpan = (s: { sellers_counted: number; open_question?: { sellers_low: number } }) => span(s.open_question?.sellers_low ?? s.sellers_counted, s.sellers_counted);

/** "Oregon and Washington", "Wisconsin, Michigan, New York and Pennsylvania" */
export const stateList = (codes: string[]) => codes.map((c) => STATE_NAMES[c] ?? c).join(", ").replace(/, ([^,]+)$/, " and $1");

const uniq = (rows: Row[], key: string) => [...new Set(rows.map((r) => r[key]))].sort();
const tally = (rows: Row[], key: string) =>
  Object.fromEntries(uniq(rows, key).map((k) => [k, rows.filter((r) => r[key] === k).length]));

export function stateStats(rows: Row[], lists: Row[], state: string, sellersChecked: number) {
  const all = rows.filter((r) => r.state === state);
  const everyEntry = lists.filter((l) => l.state === state);
  const byName = new Map(everyEntry.map((l) => [l.list_name, l]));
  if (byName.size !== everyEntry.length) throw new Error(`A plant is on the ${state} list file twice`);
  for (const r of all) if (byName.get(r.list_name)?.list_kind !== r.list_kind) throw new Error(`${r.row_id}: "${r.list_name}" (${r.list_kind}) is not on the ${state} list file`);
  const name = STATE_NAMES[state] ?? state;
  const plantRows = (hit: Row[]) =>
    uniq(hit, "list_name").map((p) => {
      const of = hit.filter((r) => r.list_name === p), l = byName.get(p)!;
      return { list_name: p, list_common: l.list_common, list_kind: l.list_kind, listings: of.length, sellers: uniq(of, "seller").length, evidence: uniq(of, "evidence_type") };
    });

  const entries = everyEntry.filter((l) => !isWeedListOnly(l.list_kind));
  const weedEntries = everyEntry.filter((l) => isWeedListOnly(l.list_kind));
  const mine = all.filter((r) => !isWeedListOnly(r.list_kind));
  const weedRows = all.filter((r) => isWeedListOnly(r.list_kind));
  const hit = mine.filter(counts), weedHit = weedRows.filter(counts);
  const plants = plantRows(hit);
  const sellers = uniq(hit, "seller");
  const exact = mine.filter(isExact);
  const question = OPEN_QUESTIONS[state];
  const firm = question ? hit.filter((r) => !r.notes.includes(question.note)) : hit;
  const low = uniq(firm, "list_name"), sellersLow = uniq(firm, "seller").length;
  const out = plants.filter((p) => !low.includes(p.list_name));
  const open = out.length ? { plants_low: low.length, sellers_low: sellersLow, plants: out.map((p) => p.list_name), caveat: question.why({ high: plants.length, low: low.length, out }) } : undefined;
  const listed = weedEntries.length ? `plants on ${name}'s quarantine list` : `${name}-listed plants`;
  return {
    state,
    state_name: name,
    listed_plants: entries.length,
    listed_by_kind: tally(entries, "list_kind"),
    listing_rows: all.length,
    rows_counted: hit.length,
    plants_counted: plants.length,
    sellers_counted: sellers.length,
    sellers_with_any_row: uniq(all, "seller").length,
    plants_counted_by_kind: tally(plants as unknown as Row[], "list_kind"),
    plants,
    /** Every row lands in exactly one of these, first match wins. */
    rows_by_outcome: (() => {
      const o = { counted: 0, not_an_exact_match: 0, does_not_ship_to_state: 0, shipping_cant_tell: 0, ships_but_not_in_stock: 0, ...(weedEntries.length && { on_weed_list_only: weedRows.length }) };
      for (const r of mine) {
        if (counts(r)) o.counted++;
        else if (!isExact(r)) o.not_an_exact_match++;
        else if (r.ships_to_state === "no") o.does_not_ship_to_state++;
        else if (!shipsConfirmed(r)) o.shipping_cant_tell++;
        else o.ships_but_not_in_stock++;
      }
      return o;
    })(),
    if_general_us_shipping_counted: uniq(exact.filter((r) => r.available_when_checked === "yes" && (shipsConfirmed(r) || r.evidence_type === "us_general")), "list_name").length,
    if_sold_out_counted: uniq(exact.filter(shipsConfirmed), "list_name").length,
    if_seasonal_not_counted: { plants: uniq(hit.filter((r) => !r.notes.includes(SEASONAL)), "list_name").length, sellers: uniq(hit.filter((r) => !r.notes.includes(SEASONAL)), "seller").length },
    if_exclusion_lists_not_counted: uniq(hit.filter((r) => r.evidence_type !== "excluded_states_listed"), "list_name").length,
    /** The lowest count left after taking out any one seller: how much this state leans on a single shop. */
    fewest_without_one_seller: sellers.length ? Math.min(...sellers.map((x) => uniq(hit.filter((r) => r.seller !== x), "list_name").length)) : 0,
    /** Plants on the state's weed list but not in its sale rule. Same counting rule, never part of the headline. */
    ...(weedEntries.length && { weed_list_only: { listed_plants: weedEntries.length, listing_rows: weedRows.length, rows_counted: weedHit.length, sellers_counted: uniq(weedHit, "seller").length, plants: plantRows(weedHit) } }),
    /** Only for a state with an exemption that could be read more widely: the lower count, the plants that would drop out, and why. */
    ...(open && { open_question: open }),
    headline: `${span(low.length, plants.length)} of ${entries.length} ${listed} found for sale with shipping to ${name} from ${span(out.length ? sellersLow : sellers.length, sellers.length)} ${sellers.length === 1 ? "seller" : "sellers"}, out of ${sellersChecked} I checked.`,
  };
}

export type Method = { read_date_pt: string; sellers_checked: number; sellers_skipped: Record<string, number>; product_addresses_read: number; seconds_between_requests: number };

export function computeStats(rows: Row[], lists: Row[], method: Method) {
  if (new Set(rows.map((r) => r.row_id)).size !== rows.length) throw new Error("Repeated row_id");
  const states = Object.keys(STATE_NAMES).filter((s) => lists.some((l) => l.state === s));
  for (const r of rows) if (!states.includes(r.state)) throw new Error(`${r.row_id}: no list for ${r.state}`);
  return {
    made_by: "scripts/research-stats.ts",
    ...method,
    seller_names: rows.every((r) => /^Seller \d{2}$/.test(r.seller)) ? "replaced with numbers" : "named",
    states: states.map((s) => stateStats(rows, lists, s, method.sellers_checked)),
  };
}
export type Stats = ReturnType<typeof computeStats>;

/** data/research/recheck.json has one of these per round: a second reader compared a seeded random sample of rows with the saved pages. */
export type Recheck = { states: string[]; seed: number; date_pt: string; rows_total: number; rows_checked: number; rows_with_an_error: number; counted_rows_checked: number; counted_rows_with_an_error: number; changed_after: string[]; what_the_errors_were?: string };
export function recheckSentence(r: Recheck): string {
  const pct = Math.round((r.rows_with_an_error / r.rows_checked) * 100);
  const errors = r.rows_with_an_error === 0 ? "found no errors" : `found ${r.rows_with_an_error} with an error (${pct}%)`;
  const counted = r.counted_rows_with_an_error === 0 ? "with no errors" : `with ${r.counted_rows_with_an_error} ${r.counted_rows_with_an_error === 1 ? "error" : "errors"}`;
  const fixed = !r.changed_after.length ? "" : r.rows_with_an_error + r.counted_rows_with_an_error ? " Everything it found is fixed, and the changes are listed in the codebook." : " Its remarks led to a few small changes, listed in the codebook.";
  const what = r.what_the_errors_were ? ` ${r.what_the_errors_were}` : "";
  return `A second AI reader compared ${r.rows_checked} random rows of ${r.rows_total} with the saved pages and ${errors}. It also checked all ${r.counted_rows_checked} counted rows, ${counted}.${what}${fixed}`;
}
/** What the second reader's errors were, in short. recheck.json has the long version for each round, and the codebook prints it. */
export const ERRORS_IN_SHORT = "Most were wrong prices, shipping lines or notes. Two changed a count: one New York row left it and one Wisconsin row joined it.";
/** All rounds together. Each round drew its own random sample from its own rows. */
export function recheckTotal(rounds: Recheck[]): Recheck {
  const sum = (k: "rows_total" | "rows_checked" | "rows_with_an_error" | "counted_rows_checked" | "counted_rows_with_an_error") => rounds.reduce((a, r) => a + r[k], 0);
  return {
    ...rounds[0], states: rounds.flatMap((r) => r.states), rows_total: sum("rows_total"), rows_checked: sum("rows_checked"), rows_with_an_error: sum("rows_with_an_error"),
    counted_rows_checked: sum("counted_rows_checked"), counted_rows_with_an_error: sum("counted_rows_with_an_error"), changed_after: rounds.flatMap((r) => r.changed_after),
    ...(rounds.some((r) => r.what_the_errors_were) && { what_the_errors_were: rounds.flatMap((r) => r.what_the_errors_were ?? []).join(" ") }),
  };
}

/**
 * data/research/recheck2.json: some counted listings loaded again from the live shop pages and read by an AI reader that never saw the first answers.
 * Only row ids and outcomes. "changed" and "gone" say what the shop did after the first read. "first_read_wrong" says the first read was a mistake.
 */
export type LiveOutcome = "same" | "changed" | "gone" | "first_read_wrong";
export type LiveRecheck = { /** The states this round drew from. */ states: string[]; seed: number; date_pt: string; hours_after_first_read: { from: number; to: number }; counted_rows: number; rows_checked: number; pages_loaded: number; /** Rows where the second reader rested "ships to the state" on another kind of shipping text than the first, and the ones among them where either reader used a list of excluded states. */ other_shipping_text: { row_ids: string[]; excluded_states_row_ids: string[] }; /** Rows where the blind reader and the first read did not agree by themselves, out of how many in that round, and how Claude settled them. */ settled?: { row_ids: string[]; of: number; how: string }; rows: { row_id: string; outcome: LiveOutcome; what_changed?: string }[] };
/** Both live rounds together. Each drew its own random sample from its own states' counted rows. */
export function liveTotal(rounds: LiveRecheck[]): LiveRecheck {
  const sum = (k: "counted_rows" | "rows_checked" | "pages_loaded") => rounds.reduce((a, r) => a + r[k], 0);
  const settled = rounds.flatMap((r) => r.settled ?? []);
  return {
    ...rounds[0], states: rounds.flatMap((r) => r.states), counted_rows: sum("counted_rows"), rows_checked: sum("rows_checked"), pages_loaded: sum("pages_loaded"),
    hours_after_first_read: { from: Math.min(...rounds.map((r) => r.hours_after_first_read.from)), to: Math.max(...rounds.map((r) => r.hours_after_first_read.to)) },
    other_shipping_text: { row_ids: rounds.flatMap((r) => r.other_shipping_text.row_ids), excluded_states_row_ids: rounds.flatMap((r) => r.other_shipping_text.excluded_states_row_ids) },
    rows: rounds.flatMap((r) => r.rows),
    ...(settled.length && { settled: { row_ids: settled.flatMap((s) => s.row_ids), of: settled.reduce((a, s) => a + s.of, 0), how: settled.map((s) => s.how).join(" ") } }),
  };
}
export const liveCount = (l: LiveRecheck, o: LiveOutcome) => l.rows.filter((r) => r.outcome === o).length;
export function liveSentence(l: LiveRecheck, named = false): string {
  const { from, to } = l.hours_after_first_read;
  const where = named ? ` for ${stateList(l.states)}` : "";
  const [same, changed, gone, wrong] = (["same", "changed", "gone", "first_read_wrong"] as const).map((o) => liveCount(l, o));
  const what = [...new Set(l.rows.filter((r) => r.outcome === "changed").map((r) => r.what_changed ?? "see the file"))].join(", ");
  const rest = [changed && `${changed} had changed (${what})`, gone && `${gone} ${gone === 1 ? "was" : "were"} gone`, wrong && `${wrong} ${wrong === 1 ? "was" : "were"} wrong the first time and ${wrong === 1 ? "is" : "are"} fixed`].filter(Boolean);
  const open = l.settled?.row_ids.length ?? 0, round = l.settled && l.settled.of < l.rows_checked ? `, all in the newest round of ${l.settled.of},` : "";
  const result = open ? `${same - open} of the ${l.rows_checked} matched outright: same plant, same price, still open to order, still shipping to the state. The other ${l.rows_checked - same + open}${round} did not. ${rest.length ? `${rest.join("; ")}. ` : ""}${l.settled!.how}` : same === l.rows_checked ? `All ${same} matched: same plant, same price, still open to order, still shipping to the state.` : `${same} matched on plant, price, stock and shipping; ${rest.join("; ")}.`;
  return `I also loaded ${l.rows_checked} of the ${l.counted_rows} rows behind the headline numbers${where} again from the live shops, picked at random with at least two per state that has any (${l.pages_loaded} listing pages, since one page can count in several states), ${from === to ? `about ${from}` : `${from} to ${to}`} hours after the first read. An AI reader that hadn't seen the first answers read them. ${result} This can't find plants I missed.`;
}
/** How far the two readers differed on which shipping text settles it. Only lists of excluded states have their own row in the sensitivity numbers. */
export function shippingTextSentence(l: LiveRecheck): string {
  const all = l.other_shipping_text.row_ids.length, ex = l.other_shipping_text.excluded_states_row_ids;
  if (!all) return "";
  const where = stateList(Object.keys(STATE_NAMES).filter((s) => ex.some((id) => id.startsWith(s))));
  const head = `For ${all === 1 ? "one" : all} of the rows, the second reader relied on a different kind of shipping text than the first.`;
  return ex.length ? `${head} In ${ex.length} of them (${where}) one reader used a list of excluded states and the other didn't, so ${where}'s count without those lists depends partly on the reader.` : `${head} ${all === 1 ? "It doesn't" : "None of them"} involve a list of excluded states.`;
}

const SKIP_WORDS: Record<string, string> = {
  terms_forbid_automated_reading: "their Terms forbid automated reading",
  robots_bars_ai_robots: "their robots.txt bars AI robots",
  terms_unclear_or_limiting: "their Terms were unclear or limiting",
  no_terms_found_or_blocked: "I found no Terms page, or the site blocked it",
  no_connection: "the site did not load",
};

/** The numbers block of CODEBOOK.md, so the codebook can't disagree with the data. */
export function codebookNumbers(stats: Stats, rounds: Recheck[], live: LiveRecheck[]): string {
  const kinds = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => `${v} ${k}`).join(", ");
  const skipped = Object.entries(stats.sellers_skipped);
  return [
    "## The numbers",
    ...stats.states.flatMap((s) => {
      const o = s.rows_by_outcome;
      return [
        "", `**${s.headline}**`, "",
        ...(s.open_question ? [`- Why a range: ${s.open_question.caveat} The lines below use my reading, ${s.plants_counted}.`] : []),
        `- Read ${stats.read_date_pt}. ${s.listing_rows} rows, ${s.rows_counted} counted.`,
        `- The plants: ${s.plants.length ? s.plants.map((p) => `${p.list_common} (${p.list_name})`).join(", ") : "none"}.`,
        ...(BY_SECTION.includes(s.state) && s.plants.length ? [`- By list section: ${kinds(s.plants_counted_by_kind)}.`] : []),
        `- Rows not counted: ${o.not_an_exact_match} not an exact name match, ${o.does_not_ship_to_state} from sellers that don't ship the plant to the state, ${o.shipping_cant_tell} where I can't tell about shipping, ${o.ships_but_not_in_stock} not open to order.`,
        `- Plants counted under a different rule: ${s.if_seasonal_not_counted.plants} without shops that sell by season, ${s.if_exclusion_lists_not_counted} without \`excluded_states_listed\` rows, ${s.if_sold_out_counted} with sold-out listings added, ${s.if_general_us_shipping_counted} with \`us_general\` rows added.`,
        ...(s.weed_list_only ? [`- Kept apart: ${s.weed_list_only.listed_plants} plant names are on ${s.state_name}'s weed list, but I found no sale rule for them. ${s.weed_list_only.plants.length ? `${s.weed_list_only.plants.length} of them passed the same counting rule: ${s.weed_list_only.plants.map((p) => `${p.list_common} (${p.list_name}), ${p.listings} ${p.listings === 1 ? "listing" : "listings"} from ${p.sellers} ${p.sellers === 1 ? "seller" : "sellers"}`).join("; ")}.` : "None of them passed the same counting rule."}${s.weed_list_only.listing_rows ? ` ${s.weed_list_only.listing_rows} rows are for these plants, and none is in the headline.` : " No row is for these plants."}`] : []),
      ];
    }),
    "",
    `Sellers: ${stats.sellers_checked} read (${stats.product_addresses_read.toLocaleString("en-US")} product addresses), ${skipped.reduce((a, [, v]) => a + v, 0)} skipped: ${skipped.map(([k, v]) => `${v} because ${SKIP_WORDS[k] ?? k}`).join(", ")}.`,
    ...rounds.flatMap((r) => [
      "", `Second check, ${stateList(r.states)} (${r.date_pt}, random seed ${r.seed}): ${recheckSentence(r)}`,
      ...(r.changed_after.length ? ["", "Changed after the checks:", "", ...r.changed_after.map((f) => `- ${f}`)] : []),
    ]),
    ...live.flatMap((l) => ["", `Live check, ${stateList(l.states)} (${l.date_pt}, random seed ${l.seed}): ${[liveSentence(l, true), shippingTextSentence(l)].filter(Boolean).join(" ")}`]),
  ].join("\n");
}

export function putNumbers(codebook: string, block: string): string {
  const [a, b] = ["<!-- numbers:start -->", "<!-- numbers:end -->"];
  const i = codebook.indexOf(a), j = codebook.indexOf(b);
  if (i < 0 || j < i) throw new Error("CODEBOOK.md lost its numbers markers");
  return `${codebook.slice(0, i + a.length)}\n${block}\n${codebook.slice(j)}`;
}
