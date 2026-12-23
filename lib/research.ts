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
];

/** Plant name without the quoted cultivar: some cultivars are sold by one shop only, so they would point at it. */
export const withoutCultivar = (name: string) => name.replace(/\s*['‘’].*$/, "").trim();

/** A row for the public file. `named` is the one switch that keeps seller names, listing URLs and quotes. */
export function publicRow(r: Row, pseudonym: Map<string, string>, named: boolean): Row {
  if (named) return Object.fromEntries(NAMED_COLUMNS.map((c) => [c, r[c] ?? ""]));
  const seller = pseudonym.get(r.seller);
  if (!seller) throw new Error(`No pseudonym for the seller of ${r.row_id}`);
  const evidence = EVIDENCE_WORDS[r.evidence_type];
  if (!evidence) throw new Error(`Unknown evidence type on ${r.row_id}: ${r.evidence_type}`);
  const out = {
    ...r,
    seller,
    scientific_name_matched: withoutCultivar(r.scientific_name_matched),
    ships_to_state_evidence: evidence,
    notes: PUBLIC_NOTES.filter((n) => r.notes.includes(n)).join(" "),
  } as Row;
  return Object.fromEntries(PUBLIC_COLUMNS.map((c) => [c, out[c] ?? ""]));
}

export const STATE_NAMES: Record<string, string> = { MN: "Minnesota", CA: "California" };
const EXACT = new Set(["exact name", "exact synonym"]);
const CONFIRMED = new Set(["names_state", "all_lower_48", "excluded_states_listed"]);

export const isExact = (r: Row) => EXACT.has(r.match_confidence);
export const shipsConfirmed = (r: Row) => r.ships_to_state === "yes" && r.cant_tell === "false" && CONFIRMED.has(r.evidence_type);
/** The headline rule: exact listed name or listed synonym, shipping to the state confirmed, and in stock when I read the page. */
export const counts = (r: Row) => isExact(r) && shipsConfirmed(r) && r.available_when_checked === "yes";

const uniq = (rows: Row[], key: string) => [...new Set(rows.map((r) => r[key]))].sort();
const tally = (rows: Row[], key: string) =>
  Object.fromEntries(uniq(rows, key).map((k) => [k, rows.filter((r) => r[key] === k).length]));

export function stateStats(rows: Row[], lists: Row[], state: string, sellersChecked: number) {
  const mine = rows.filter((r) => r.state === state);
  const entries = lists.filter((l) => l.state === state);
  const listed = new Set(entries.map((l) => l.list_name));
  for (const r of mine) if (!listed.has(r.list_name)) throw new Error(`${r.row_id}: "${r.list_name}" is not on the ${state} list file`);
  const hit = mine.filter(counts);
  const plants = uniq(hit, "list_name");
  const sellers = uniq(hit, "seller");
  const name = STATE_NAMES[state] ?? state;
  const kindOf = (p: string) => entries.find((l) => l.list_name === p)!.list_kind;
  const plantRows = plants.map((p) => {
    const of = hit.filter((r) => r.list_name === p);
    return { list_name: p, list_common: entries.find((l) => l.list_name === p)!.list_common, list_kind: kindOf(p), listings: of.length, sellers: uniq(of, "seller").length, evidence: uniq(of, "evidence_type") };
  });
  const exact = mine.filter(isExact);
  return {
    state,
    state_name: name,
    listed_plants: entries.length,
    listed_by_kind: tally(entries, "list_kind"),
    listing_rows: mine.length,
    rows_counted: hit.length,
    plants_counted: plants.length,
    sellers_counted: sellers.length,
    sellers_with_any_row: uniq(mine, "seller").length,
    plants_counted_by_kind: tally(plantRows as unknown as Row[], "list_kind"),
    plants: plantRows,
    /** Every row lands in exactly one of these, first match wins. */
    rows_by_outcome: (() => {
      const o = { counted: 0, not_an_exact_match: 0, does_not_ship_to_state: 0, shipping_cant_tell: 0, ships_but_not_in_stock: 0 };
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
    if_exclusion_lists_not_counted: uniq(hit.filter((r) => r.evidence_type !== "excluded_states_listed"), "list_name").length,
    headline: `${plants.length} of ${entries.length} ${name}-listed plants found for sale with shipping to ${name} from ${sellers.length} ${sellers.length === 1 ? "seller" : "sellers"}, out of ${sellersChecked} I checked.`,
  };
}

export type Method = { read_date_pt: string; sellers_checked: number; sellers_skipped: Record<string, number>; product_addresses_read: number; seconds_between_requests: number };

export function computeStats(rows: Row[], lists: Row[], method: Method) {
  if (new Set(rows.map((r) => r.row_id)).size !== rows.length) throw new Error("Repeated row_id");
  return {
    made_by: "scripts/research-stats.ts",
    ...method,
    seller_names: rows.every((r) => /^Seller \d{2}$/.test(r.seller)) ? "replaced with numbers" : "named",
    states: ["MN", "CA"].map((s) => stateStats(rows, lists, s, method.sellers_checked)),
  };
}
export type Stats = ReturnType<typeof computeStats>;
