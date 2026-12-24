// The California headline: plants on a noxious or invasive list there, WITHOUT the plants that are only on Cal-IPC's watch list.
// Cal-IPC (https://www.cal-ipc.org/plants/inventory/, read Dec 23, 2026): “‘Watch’ species are not currently invasive in California.”
// The class (High, Moderate, Limited, Watch) comes from lists.json (list_class), matched through each app row's listed_as.
// Run: node scripts/california-count.mjs           prints the counts
//      node scripts/california-count.mjs --write   also marks the watch rows ("watch": true) in public-data/live/bundle.json
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const CAL_IPC = "Cal-IPC Inventory and Watch List";
const SEED_ONLY = /weed seed in seed sold for planting/i; // as in lib/copy.ts: a seed-law row never flags a live plant
const printed = (r) => r.source_entry || r.scientific_name;

/** Printed name → class, for every Cal-IPC row in lists.json. */
export function calIpcClasses(rows) {
  const out = new Map();
  for (const r of rows.filter((x) => x.state === "CA" && x.list_name === CAL_IPC)) {
    if (!r.list_class) throw new Error(`california-count: ${printed(r)} has no class`);
    if (out.has(printed(r)) && out.get(printed(r)) !== r.list_class) throw new Error(`california-count: ${printed(r)} has two classes`);
    out.set(printed(r), r.list_class);
  }
  return out;
}

function classOf(e, classes) {
  if (e.state !== "CA" || e.list_name !== CAL_IPC) return null;
  if (!classes.has(e.listed_as)) throw new Error(`california-count: no Cal-IPC class for ${e.listed_as}`);
  return classes.get(e.listed_as);
}

/** The app's rows with "watch": true on Cal-IPC's Watch rows, and on no other row. */
export function markWatch(entries, rows) {
  const classes = calIpcClasses(rows);
  return entries.map(({ watch: _old, ...e }) => (classOf(e, classes) === "Watch" ? { ...e, watch: true } : e));
}

/** Distinct plants with a row on a California or federal list on this day, split by their strongest row. */
export function californiaCount(entries, rows, today) {
  const classes = calIpcClasses(rows);
  const ended = (e) => (e.limits ?? []).some((l) => { const m = /^Comes off the list (\d{4}-\d{2}-\d{2})$/.exec(l); return m && today >= m[1]; });
  const plants = new Map();
  for (const e of entries) {
    if ((e.state !== "CA" && e.state !== "US") || ended(e) || (e.limits ?? []).some((l) => SEED_ONLY.test(l))) continue;
    const kind = e.legal_effect !== "advisory" ? "law" : classOf(e, classes) === "Watch" ? "watch" : "advice";
    const p = plants.get(e.usda_symbol) ?? { kinds: new Set(), own: false };
    p.kinds.add(kind);
    if (e.state === "CA" && kind !== "watch") p.own = true;
    plants.set(e.usda_symbol, p);
  }
  const all = [...plants.values()];
  const law = all.filter((p) => p.kinds.has("law")).length;
  const advice = all.filter((p) => !p.kinds.has("law") && p.kinds.has("advice")).length;
  const own = all.filter((p) => p.own).length;
  return { total: all.length, headline: law + advice, law, advice, watchOnly: all.length - law - advice, own, federalOnly: law + advice - own };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const file = "public-data/live/bundle.json";
  const bundle = JSON.parse(fs.readFileSync(file, "utf8"));
  const rows = JSON.parse(fs.readFileSync("public-data/live/lists.json", "utf8"));
  const c = californiaCount(bundle.entries, rows, new Date().toISOString().slice(0, 10));
  console.log(`${c.total} plants on any California or federal list`);
  console.log(`  ${c.law} on a law list`);
  console.log(`  ${c.advice} only on advice lists, watch list not counted`);
  console.log(`  ${c.watchOnly} only on Cal-IPC's watch list`);
  console.log(`headline: ${c.headline} (${c.own} on California's own lists, ${c.federalOnly} only on the federal list)`);
  if (process.argv.includes("--write")) {
    const entries = markWatch(bundle.entries, rows);
    fs.writeFileSync(file, JSON.stringify({ ...bundle, entries }));
    console.log(`${entries.filter((e) => e.watch).length} watch rows marked in ${file}`);
  }
}
