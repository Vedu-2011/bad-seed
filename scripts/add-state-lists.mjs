// Loads data/state-lists.json (official state lists read by hand after the first data build) into the app's data.
// make-live-bundle.mjs calls addStateLists() on every rebuild. Run alone, it fixes public-data/live/ in place; a second run changes nothing.
// Run: node scripts/add-state-lists.mjs   (DATA_ROOT overrides ~/Hackathons/_data/cracklehacks)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const STATE_LISTS = JSON.parse(fs.readFileSync(new URL("../data/state-lists.json", import.meta.url), "utf8"));
const neverSwap = new Set(Object.keys(JSON.parse(fs.readFileSync(new URL("../lib/swap-exclude.json", import.meta.url), "utf8")).genera));

const key = (n) => n.toLowerCase().replace(/\bx\s+|×\s*/g, "×").replace(/\bsubsp\.|\bssp\./g, "ssp.").replace(/\s+/g, " ").trim();
const genusOf = (name) => name.replace(/^[×x]\s*/, "").split(" ")[0];

/** Plant name → USDA symbol, by accepted name first, then synonym. A name that fits none or two plants stops the build. */
function resolver(taxa) {
  const accepted = new Map();
  const synonym = new Map();
  const put = (m, n, sym) => m.set(key(n), (m.get(key(n)) ?? new Set()).add(sym));
  for (const t of taxa) {
    put(accepted, t.accepted_name, t.usda_symbol);
    for (const s of t.synonyms) put(synonym, s, t.usda_symbol);
  }
  return (row) => {
    if (row.symbol) return row.symbol;
    const hits = [...(accepted.get(key(row.name)) ?? synonym.get(key(row.name)) ?? [])];
    if (hits.length !== 1) throw new Error(`add-state-lists: "${row.name}" fits ${hits.length} USDA plants (${hits.join(", ")}); set "symbol" in data/state-lists.json`);
    return hits[0];
  };
}

/** One list row in the app's shape (lib/schema.ts ListEntry). */
function entryFor(list, row, usda_symbol) {
  const limits = [list.limit, row.limit].flat().concat(row.one_kind && `This row names ${row.one_kind}, one kind of ${row.name}.`).filter(Boolean);
  return {
    usda_symbol, state: list.state, list_kind: list.list_kind, list_name: list.list_name,
    source_url: row.source_url ?? list.source_url, as_of: row.as_of ?? list.as_of, read_on: row.read_on ?? list.read_on, legal_effect: list.legal_effect, listed_as: row.listed_as,
    ...(limits.length ? { limits } : {}),
    ...(row.one_kind ? { one_kind: row.one_kind, variety_only: true } : {}),
    ...(row.some_kinds ? { variety_only: true } : {}),
    ...(row.genus_wide ? { genus_wide: true } : {}),
    ...(row.not_for ? { not_for: row.not_for } : {}),
    ...(list.sale_quote ? { sale_quote: list.sale_quote, sale_quote_where: list.sale_quote_where } : {}),
  };
}

/** `extra` = name-only plants (taxa_other.json) that a list may promote into the bundle. Rows without a USDA plant come back in `skipped`. */
export function addStateLists(taxa, entries, extra, data = STATE_LISTS) {
  const core = new Map(taxa.map((t) => [t.usda_symbol, t]));
  const spare = extra.filter((t) => !core.has(t.usda_symbol));
  const spareBy = new Map(spare.map((t) => [t.usda_symbol, t]));
  const find = resolver([...taxa, ...spare]);
  const names = new Set(data.lists.map((l) => `${l.state}|${l.list_name}`));
  const added = [];
  const skipped = [];
  const seen = new Set();
  for (const list of data.lists) for (const row of list.rows) {
    if (row.no_usda) { skipped.push(`${list.state} | ${row.listed_as} | ${row.no_usda}`); continue; }
    const sym = find(row);
    if (!core.has(sym)) {
      if (!spareBy.has(sym)) throw new Error(`add-state-lists: ${sym} is in no data file`);
      core.set(sym, spareBy.get(sym));
    }
    const plant = core.get(sym);
    // Names the list prints that USDA doesn't have: common names (also_called) and scientific names (also_named).
    const fresh = (names, have) => (names ?? []).filter((n) => !have.some((c) => c.toLowerCase() === n.toLowerCase()));
    const commons = fresh(row.also_called, plant.common_names);
    const synonyms = fresh(row.also_named, plant.synonyms);
    if (commons.length || synonyms.length) core.set(sym, { ...plant, common_names: [...plant.common_names, ...commons], synonyms: [...plant.synonyms, ...synonyms] });
    const e = entryFor(list, row, sym);
    const id = JSON.stringify(e);
    if (!seen.has(id)) { seen.add(id); added.push(e); }
  }
  return { taxa: [...core.values()], entries: [...entries.filter((e) => !names.has(`${e.state}|${e.list_name}`)), ...added], added, skipped };
}

/** Genera a state's list names as a whole group (Cirsium spp.). */
export function groupsIn(state, entries, taxa) {
  const genera = new Map(taxa.filter((t) => !/\s/.test(t.accepted_name)).map((t) => [t.usda_symbol, t.accepted_name]));
  return new Set(entries.filter((e) => e.state === state && !e.one_kind && genera.has(e.usda_symbol)).map((e) => genera.get(e.usda_symbol)));
}

/** A state's swap lists: only for listed plants, never a genus in lib/swap-exclude.json or a group the state lists. */
export function keepSwaps(bySymbol, listed, taxa, groups = new Set()) {
  const genus = new Map(taxa.map((t) => [t.usda_symbol, genusOf(t.accepted_name)]));
  return Object.fromEntries(Object.entries(bySymbol ?? {})
    .map(([k, v]) => [k, v.filter((sym) => !neverSwap.has(genus.get(sym)) && !groups.has(genus.get(sym)))])
    .filter(([k, v]) => listed.has(k) && v.length));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = process.env.DATA_ROOT ?? path.join(os.homedir(), "Hackathons/_data/cracklehacks");
  const live = (f) => path.join("public-data/live", f);
  const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
  const pick = (t) => ({ usda_symbol: t.usda_symbol, accepted_name: t.accepted_name, synonyms: t.synonyms, common_names: t.common_names, growth_habit: t.growth_habit, native_states: t.native_states });
  const bundle = read(live("bundle.json"));
  // Rows from the first data build were all read on the day the bundle was built.
  const dated = bundle.entries.map((e) => (e.read_on ? e : { ...e, read_on: bundle.as_of }));
  const { taxa, entries, added, skipped } = addStateLists(bundle.taxa, dated, read(path.join(root, "data/out/taxa_other.json")).map(pick));
  const swaps = read(live("swaps_by_state.json"));
  const rawSwaps = read(path.join(root, "data/out/swaps_by_state.json"));
  const listed = new Set(entries.map((e) => e.usda_symbol));
  for (const s of new Set(STATE_LISTS.lists.map((l) => l.state))) {
    const kept = keepSwaps(rawSwaps[s], listed, taxa, groupsIn(s, entries, taxa));
    if (Object.keys(kept).length) swaps[s] = kept;
  }
  const missing_lists = { ...bundle.missing_lists, ...STATE_LISTS.still_missing };
  const core = new Set(taxa.map((t) => t.usda_symbol));
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(live("bundle.json"), JSON.stringify({ ...bundle, taxa, entries, missing_lists: sorted(missing_lists) }));
  fs.writeFileSync(live("names_other.json"), JSON.stringify(read(live("names_other.json")).filter(([s]) => !core.has(s))));
  fs.writeFileSync(live("swaps_by_state.json"), JSON.stringify(sorted(swaps)));
  console.log(`${added.length} rows from ${STATE_LISTS.lists.length} lists; now ${taxa.length} plants, ${entries.length} rows`);
  for (const s of skipped) console.log("  no USDA plant: " + s);
}
