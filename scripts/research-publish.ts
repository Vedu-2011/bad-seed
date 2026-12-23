/**
 * Makes data/research/listings.csv, state-lists.csv and method.json from the private folder (kept outside git).
 * The public copy is ANONYMOUS unless --named is passed: that one flag keeps seller names, listing URLs and quotes.
 *   npx esbuild scripts/research-publish.ts --bundle --platform=node --format=esm | node --input-type=module - <private folder> [--named]
 * Then run scripts/research-stats.ts.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import { join } from "node:path";
import { NAMED_COLUMNS, PUBLIC_COLUMNS, parseCsv, publicRow, STATE_NAMES, toCsv, type Method, type Row } from "../lib/research";

const args = process.argv.slice(2);
const named = args.includes("--named");
const from = args.find((a) => !a.startsWith("--") && a !== "-");
if (!from) throw new Error("Say where the private folder is.");
const out = join(process.cwd(), "data/research");
const read = (p: string) => readFileSync(join(from, p), "utf8");

const rows = parseCsv(read("listings-private.csv"));
const sellers: { host: string; name?: string; decision: string; reason: string }[] = JSON.parse(read("terms/sellers.json"));
const kept = sellers.filter((s) => s.decision === "kept");

// Numbers are drawn at random once and kept in the private folder, so they stay the same and follow no pattern.
const keyFile = join(from, "seller-key.json");
const key: Record<string, string> = existsSync(keyFile) ? JSON.parse(readFileSync(keyFile, "utf8")) : {};
const fresh = kept.map((s) => s.name!).filter((n) => !key[n]);
while (fresh.length) {
  const [n] = fresh.splice(randomInt(fresh.length), 1);
  key[n] = `Seller ${String(Object.keys(key).length + 1).padStart(2, "0")}`;
}
writeFileSync(keyFile, JSON.stringify(key, null, 1));


const STATES = Object.keys(STATE_NAMES);
const LIST_COLUMNS = ["state", "list_kind", "list_entry", "list_common", "list_name", "synonyms_on_state_list", "synonyms_from_usda", "list_source_url", "list_as_of", "date_read"];
const lists: Row[] = STATES.flatMap((s) =>
  (JSON.parse(read(`lists/${s.toLowerCase()}.json`)) as Record<string, string | string[]>[]).map((l) => ({
    ...(l as Row), list_name: l.name as string,
    synonyms_on_state_list: (l.state_synonyms as string[]).join("; "), synonyms_from_usda: (l.usda_synonyms as string[]).join("; "),
  })),
);
writeFileSync(join(out, "state-lists.csv"), toCsv(lists, LIST_COLUMNS));

// Order the rows by seller NUMBER and number them again: the private file is sorted by shop name, and that order would give names away.
const known = new Map(lists.map((l) => [`${l.state} ${l.list_name}`, [l.list_name, ...l.synonyms_on_state_list.split("; "), ...l.synonyms_from_usda.split("; ")].filter(Boolean)]));
const sortKey = (r: Row) => [STATES.indexOf(r.state), r.list_name, key[r.seller]].join("|");
const ordered = [...rows].sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0));
const seen: Record<string, number> = {};
const ids: Record<string, string> = {};
const pub = ordered.map((r) => {
  const row_id = `${r.state}-${String((seen[r.state] = (seen[r.state] ?? 0) + 1)).padStart(3, "0")}`;
  ids[r.row_id] = row_id;
  return { ...publicRow(r, new Map(Object.entries(key)), named, known.get(`${r.state} ${r.list_name}`)), row_id };
});
writeFileSync(join(from, "row-key.json"), JSON.stringify(ids, null, 1)); // private row id -> public row id
writeFileSync(join(out, "listings.csv"), toCsv(pub, named ? NAMED_COLUMNS : PUBLIC_COLUMNS));

const skipped: Record<string, number> = {};
for (const s of sellers) if (s.decision === "skipped") skipped[s.reason] = (skipped[s.reason] ?? 0) + 1;
const method: Method = {
  read_date_pt: rows.map((r) => r.date_checked_pt).sort().at(-1)!,
  sellers_checked: kept.length,
  sellers_skipped: skipped,
  product_addresses_read: JSON.parse(read("terms/catalog-count.json")).unique_product_addresses,
  seconds_between_requests: 6,
};
writeFileSync(join(out, "method.json"), JSON.stringify(method, null, 2) + "\n");
console.log(`${pub.length} rows, ${lists.length} list entries, ${named ? "NAMED" : "anonymous"}`);
if (named) console.log("Named copy: now fix the lines in CODEBOOK.md that say sellers are numbered and links are left out, and add rows for listing_url, listing_title and evidence_url to its column table. A test fails until those columns are explained.");
