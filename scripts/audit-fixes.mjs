// Applies data/audit-fixes.json (the Dec 23, 2026 source audit, docs/SOURCE-AUDIT-FIXES.md) to the app's data.
// make-live-bundle.mjs calls applyAuditFixes() on every rebuild. Run alone, it fixes public-data/live/ in place; a second run changes nothing.
// Run: node scripts/audit-fixes.mjs   (DATA_ROOT overrides ~/Hackathons/_data/cracklehacks)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { groupsIn, keepSwaps } from "./add-state-lists.mjs";
import { markWatch } from "./california-count.mjs";

export const AUDIT_FIXES = JSON.parse(fs.readFileSync(new URL("../data/audit-fixes.json", import.meta.url), "utf8"));

const inList = (e, x) => e.state === x.state && (!x.list_name || e.list_name === x.list_name);
/** The row with these fields changed. null or an empty list takes the field out. */
const withFields = (e, set) => Object.fromEntries(Object.entries({ ...e, ...set }).filter(([, v]) => v !== null && !(Array.isArray(v) && v.length === 0)));
/** What every row of a list shares: its link, dates, effect and quote. */
const SHARED = ["state", "list_kind", "list_name", "source_url", "as_of", "read_on", "legal_effect", "sale_quote", "sale_quote_where", "sale_quote_url"];

function fixTaxa(taxa, extra, data) {
  const core = new Map(taxa.map((t) => [t.usda_symbol, t]));
  for (const t of data.taxa) {
    if (!core.has(t.id)) core.set(t.id, { usda_symbol: t.id, accepted_name: t.accepted_name, synonyms: t.synonyms, common_names: t.common_names, growth_habit: "", native_states: [] });
  }
  const spare = new Map(extra.map((t) => [t.usda_symbol, t]));
  for (const sym of new Set(data.add.flatMap((a) => a.rows.map((r) => r.symbol)))) {
    if (core.has(sym)) continue;
    if (!spare.has(sym)) throw new Error(`audit-fixes: ${sym} is in no data file`);
    core.set(sym, spare.get(sym));
  }
  for (const [sym, n] of Object.entries(data.names)) {
    const t = core.get(sym);
    if (!t) throw new Error(`audit-fixes: no plant ${sym} to rename`);
    const drop = new Set(n.drop ?? []);
    const merge = (have, more = []) => {
      const kept = have.filter((x) => !drop.has(x));
      return [...kept, ...more.filter((x) => !kept.some((k) => k.toLowerCase() === x.toLowerCase()))];
    };
    core.set(sym, { ...t, common_names: merge(t.common_names, n.commons), synonyms: merge(t.synonyms, n.synonyms) });
  }
  for (const sym of data.drop_taxa ?? []) core.delete(sym);
  return [...core.values()];
}

/** `extra` = name-only plants (taxa_other.json) that an added row may promote into the bundle. */
export function applyAuditFixes(taxa, entries, extra, data = AUDIT_FIXES) {
  let rows = entries.filter((e) => !data.drop.some((d) => inList(e, d) && e.usda_symbol === d.symbol));
  for (const c of data.change) {
    const hits = rows.filter((e) => inList(e, c) && e.usda_symbol === c.symbol);
    const moved = c.set.usda_symbol && rows.some((e) => inList(e, c) && e.usda_symbol === c.set.usda_symbol);
    if (hits.length !== 1 && !(hits.length === 0 && moved)) throw new Error(`audit-fixes: ${c.state} ${c.list_name} has ${hits.length} rows for ${c.symbol}`);
    rows = rows.map((e) => (e === hits[0] ? withFields(e, c.set) : e));
  }
  const added = data.add.flatMap((a) => {
    const base = rows.find((e) => inList(e, a) && (!a.legal_effect || e.legal_effect === a.legal_effect));
    if (!base) throw new Error(`audit-fixes: no rows for ${a.list_name}`);
    const shared = Object.fromEntries(SHARED.filter((k) => base[k] !== undefined).map((k) => [k, base[k]]));
    return a.rows.map(({ symbol, ...own }) => ({ usda_symbol: symbol, ...shared, ...own }));
  });
  const same = (e) => `${e.state}|${e.list_name}|${e.usda_symbol}|${e.listed_as}`;
  const have = new Set(rows.map(same));
  const byKey = new Map(added.map((e) => [same(e), e]));
  rows = rows.map((e) => byKey.get(same(e)) ?? e); // a row this file added before takes the file's current fields
  rows = [...rows, ...added.filter((e) => !have.has(same(e)))];
  for (const s of data.set_all) rows = rows.map((e) => (inList(e, s) && (!s.with_quote || e.sale_quote) ? withFields(e, s.set) : e));
  // A council's page that cites a state rule for a plant: keep its words on the row, so the app never calls that plant "just advice" (lib/copy.ts citesRule).
  for (const c of data.cites_rule ?? []) {
    for (const [symbol, says] of Object.entries(c.rows)) {
      const hits = rows.filter((e) => inList(e, c) && e.usda_symbol === symbol);
      if (hits.length !== 1) throw new Error(`audit-fixes: ${c.state} ${c.list_name} has ${hits.length} rows for ${symbol}`);
      const line = `The same page says: “${says}”. I haven't read that rule myself, so check it before you buy or sell.`;
      rows = rows.map((e) => (e === hits[0] ? { ...e, limits: [...(e.limits ?? []).filter((l) => !l.startsWith("The same page says: ")), line] } : e)); // a corrected quote replaces the old one
    }
  }
  for (const sym of data.drop_taxa ?? []) if (rows.some((e) => e.usda_symbol === sym)) throw new Error(`audit-fixes: ${sym} still has rows, so it can't be dropped`);
  return { taxa: fixTaxa(taxa, extra, data), entries: rows, added: added.filter((e) => !have.has(same(e))) };
}

/** names_other.json rows, less a common name so broad that it would pick one obscure plant ("nightshade"). */
export const fixNamesOther = (rows, data = AUDIT_FIXES) => rows.map(([sym, name, syns, commons]) => [sym, name, syns, commons.filter((c) => !(data.names_other_drop?.[sym] ?? []).includes(c))]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = process.env.DATA_ROOT ?? path.join(os.homedir(), "Hackathons/_data/cracklehacks");
  const live = (f) => path.join("public-data/live", f);
  const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
  const pick = (t) => ({ usda_symbol: t.usda_symbol, accepted_name: t.accepted_name, synonyms: t.synonyms, common_names: t.common_names, growth_habit: t.growth_habit, native_states: t.native_states });
  const bundle = read(live("bundle.json"));
  const { taxa, entries: fixed, added } = applyAuditFixes(bundle.taxa, bundle.entries, read(path.join(root, "data/out/taxa_other.json")).map(pick));
  const entries = markWatch(fixed, read(live("lists.json"))); // rows written again here would lose their watch mark
  const listed = new Set(entries.map((e) => e.usda_symbol));
  const old = read(live("swaps_by_state.json"));
  const raw = read(path.join(root, "data/out/swaps_by_state.json"));
  // Swap lists already in the app stay as they are, less any plant a new row now lists. Only newly listed plants get a list from the raw file.
  const before = new Set(bundle.entries.map((e) => e.usda_symbol));
  const swaps = {};
  for (const s of Object.keys(old)) {
    const fresh = Object.fromEntries(Object.entries(raw[s] ?? {}).filter(([k]) => listed.has(k) && !before.has(k)));
    const kept = keepSwaps({ ...old[s], ...fresh }, listed, taxa, groupsIn(s, entries, taxa));
    if (Object.keys(kept).length) swaps[s] = kept;
  }
  const core = new Set(taxa.map((t) => t.usda_symbol));
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(live("bundle.json"), JSON.stringify({ ...bundle, taxa, entries, missing_lists: sorted({ ...bundle.missing_lists, ...AUDIT_FIXES.missing_lists }) }));
  fs.writeFileSync(live("names_other.json"), JSON.stringify(fixNamesOther(read(live("names_other.json")).filter(([s]) => !core.has(s)))));
  fs.writeFileSync(live("swaps_by_state.json"), JSON.stringify(sorted(swaps)));
  console.log(`${added.length} rows added; now ${taxa.length} plants, ${entries.length} rows, ${listed.size} listed`);
}
