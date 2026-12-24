// Builds public-data/live/ from the two data lanes (read-only inputs):
//   ck2 (USDA PLANTS join): _data/cracklehacks/data/out/{bundle,entries,taxa_other,swaps_by_state}.json
//   ck4 (official lists):   _data/cracklehacks/lists/out/lists.json + SALE-EVIDENCE.md + DATA-NOTES.md
// Output: bundle.json (taxa + entries with legal effect, limits, sale quotes, missing lists),
//         names_other.json (name-only plants so unlisted plants say "Not on any list", web app only),
//         swaps_by_state.json (trimmed to listed plants).
// Run: node scripts/make-live-bundle.mjs           writes to .cache/rebuild/ so you can compare it first
//      node scripts/make-live-bundle.mjs --write   overwrites public-data/live/
//      (DATA_ROOT overrides ~/Hackathons/_data/cracklehacks)
// A rebuild is NOT the same as the data in git (checked Dec 23, 2026). The rows and plants match, but:
//   - as_of becomes today, and the plants come out in another order.
//   - 522 rows in 9 states get other sale quotes: SALE-EVIDENCE.md was edited after the bundle in git was made.
//   - 180 swap lists come out shorter: ash, elm and state-listed groups were taken out of the git copy and the gaps
//     refilled with other native plants by a one-time step. This script only takes them out.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { markWatch } from "./california-count.mjs";
import { rekey } from "./rekey.mjs";
import { applyAuditFixes, AUDIT_FIXES, fixNamesOther } from "./audit-fixes.mjs";
import { addStateLists, groupsIn, keepSwaps, STATE_LISTS } from "./add-state-lists.mjs";

const ROOT = process.env.DATA_ROOT ?? path.join(os.homedir(), "Hackathons/_data/cracklehacks");
const OUT = process.argv.includes("--write") ? "public-data/live" : ".cache/rebuild";
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const TODAY = new Date().toISOString().slice(0, 10);

const ck2 = read("data/out/bundle.json");
const ck2Entries = read("data/out/entries.json");
const other = read("data/out/taxa_other.json");
const swapsByState = read("data/out/swaps_by_state.json");
const rows = read("lists/out/lists.json"); // the export ck2 joined against

// --- sale quotes: "- **KEY** · <where>. “quote” ..." in SALE-EVIDENCE.md
const quotes = new Map();
for (const line of fs.readFileSync(path.join(ROOT, "lists/SALE-EVIDENCE.md"), "utf8").split("\n")) {
  const m = line.match(/^- \*\*([A-Z0-9.-]+)\*\* · ([^“]*?)\s*“([^”]+)”/);
  if (m) quotes.set(m[1], { where: m[2].replace(/\.$/, "").trim(), quote: m[3].trim() });
}

// --- lists a state has that were not loaded: the CSV coverage table in DATA-NOTES.md
const STATE_CODES = JSON.parse(fs.readFileSync("lib/states.json", "utf8"));
const codeByName = Object.fromEntries(Object.entries(STATE_CODES).map(([k, v]) => [v, k]));
const missing = {};
for (const line of fs.readFileSync(path.join(ROOT, "lists/DATA-NOTES.md"), "utf8").split("\n")) {
  const c = line.split("|").map((s) => s.trim());
  if (c.length < 7 || !/^L\d+$/.test(c[1])) continue;
  const [, , juris, kind, count, status, note] = c;
  const code = codeByName[juris];
  if (!code || Number(count) > 0) continue;
  if (/equivalent source|no separate roster/i.test(status)) continue; // covered by another row
  (missing[code] ??= []).push({ kind: kind === "noxious" ? "noxious" : "invasive", status, note });
}

// --- join ck2 entries back to their ck4 row for legal effect + limits
const rowKey = (state, listName, sci) => `${state}|${listName}|${sci}`;
const rowBy = new Map(rows.map((r) => [rowKey(r.state, r.list_name, r.scientific_name), r]));
const norm = (n) => n.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/-\s+/g, "-").replace(/\s+/g, " ").trim();
// ck4 fixed some names after ck2's join (e.g. the federal list names only one variety). Find that row.
function fallbackRow(e) {
  const want = norm(e.listed_as);
  const same = rows.filter((r) => r.state === e.state && r.list_name === e.list_name);
  const exact = same.filter((r) => norm(r.scientific_name) === want);
  if (exact.length === 1) return { row: exact[0], infra: false };
  const infra = same.filter((r) => /^(var|subsp|ssp)\.? /.test(norm(r.scientific_name).slice(want.length + 1)) && norm(r.scientific_name).startsWith(want + " "));
  return infra.length === 1 ? { row: infra[0], infra: true } : null;
}

const fmtList = (xs, max = 6) => (xs.length > max ? `${xs.slice(0, max).join(", ")} and ${xs.length - max} more` : xs.join(", "));
const MATERIAL = { seed_lots: "only as a weed seed in seed sold for planting" };

function limitsFor(r) {
  const out = [];
  let varietyOnly = false;
  const cs = typeof r.cultivar_scope === "string" ? r.cultivar_scope : "";
  if (cs.startsWith("only:")) { varietyOnly = true; out.push(`Only these varieties are listed: ${cs.slice(5).split(",").join(", ")}`); }
  else if (Array.isArray(r.cultivars) && r.cultivars.length) { varietyOnly = true; out.push(`Only these varieties are listed: ${r.cultivars.join(", ")}`); }
  if (Array.isArray(r.excluded_cultivars) && r.excluded_cultivars.length) { varietyOnly = true; out.push(`These varieties are not listed: ${r.excluded_cultivars.join(", ")}`); }
  if (Array.isArray(r.listed_subtaxa) && r.listed_subtaxa.length) { varietyOnly = true; out.push(`Only these are listed: ${r.listed_subtaxa.join(", ")}`); }
  if (Array.isArray(r.excluded_taxa) && r.excluded_taxa.length) out.push(`Not listed: ${fmtList(r.excluded_taxa)}`);
  if (r.condition) out.push(`The list says: ${r.condition}`);
  if (r.material_scope) out.push(`Listed ${MATERIAL[r.material_scope] ?? `for ${String(r.material_scope).replace(/_/g, " ")}`}`);
  if (Array.isArray(r.regions) && r.regions.length) out.push(`Regions named on the list: ${r.regions.join(", ")}`);
  if (r.islands_free_or_relatively_free) out.push(`Islands named on the list: ${r.islands_free_or_relatively_free}`);
  if (r.effective_on && r.effective_on > TODAY) out.push(`Takes effect ${r.effective_on}`);
  if (r.removal_effective_on) out.push(`Comes off the list ${r.removal_effective_on}`);
  if (r.propagation_effective_on && r.propagation_effective_on > TODAY) out.push(`Growing it for sale is banned from ${r.propagation_effective_on}`);
  if (r.sale_effective_on && r.sale_effective_on > TODAY) out.push(`Selling it is banned from ${r.sale_effective_on}`);
  return { limits: out, varietyOnly };
}

let downgraded = 0;
const joined = [];
const joinMiss = [];
for (const e of ck2Entries) {
  let r = rowBy.get(rowKey(e.state, e.list_name, e.listed_as));
  let infra = false;
  if (!r) { const f = fallbackRow(e); if (f) ({ row: r, infra } = f); }
  if (!r) { joinMiss.push(e); continue; }
  let legal = r.legal_effect;
  let sale;
  if (legal === "sale_ban") {
    const q = quotes.get(r.sale_evidence);
    const future = r.sale_effective_on && r.sale_effective_on > TODAY;
    if (q && !future) sale = { sale_quote: q.quote, sale_quote_where: q.where };
    else { legal = "on_law_list"; downgraded++; }
  }
  const lf = limitsFor(r);
  const limits = infra ? [`Only this kind is listed: ${r.scientific_name}`, ...lf.limits] : lf.limits;
  const varietyOnly = infra || lf.varietyOnly;
  joined.push({
    usda_symbol: e.usda_symbol, state: e.state, list_kind: e.list_kind, list_name: e.list_name,
    source_url: e.source_url, as_of: e.as_of, read_on: r.fetched_on, legal_effect: legal, listed_as: r.source_entry || e.listed_as,
    ...(limits.length ? { limits } : {}), ...(varietyOnly ? { variety_only: true } : {}), ...sale,
  });
}
if (joinMiss.length) console.warn("rows not joined (dropped):", joinMiss.length, joinMiss.slice(0, 3));

// Rows that name one species or hybrid but were filed under the genus go to that plant (scripts/rekey-rules.json).
const rekeyed = rekey(ck2.taxa, joined, other);
// Official state lists read after ck4's export (data/state-lists.json).
const stated = addStateLists(rekeyed.taxa, rekeyed.entries, other);
// What the source audit found missing or on the wrong plant (data/audit-fixes.json).
const { taxa: coreTaxa, entries: fixed } = applyAuditFixes(stated.taxa, stated.entries, other);
// Cal-IPC's Watch rows say so on the row (scripts/california-count.mjs).
const entries = markWatch(fixed, rows);

const listed = new Set(entries.map((e) => e.usda_symbol));
const states = [...new Set(entries.map((e) => e.state))].filter((s) => s !== "US").sort();

// swaps: keep only listed plants, per state we offer, and never a genus in lib/swap-exclude.json (ash: emerald ash borer).
const swaps = {};
for (const s of states) {
  const kept = keepSwaps(swapsByState[s], listed, coreTaxa, groupsIn(s, entries, coreTaxa));
  if (Object.keys(kept).length) swaps[s] = kept;
}

const pick = (t) => ({ usda_symbol: t.usda_symbol, accepted_name: t.accepted_name, synonyms: t.synonyms, common_names: t.common_names, growth_habit: t.growth_habit, native_states: t.native_states });
const coreSyms = new Set(coreTaxa.map((t) => t.usda_symbol));
const bundle = {
  is_sample: false,
  as_of: TODAY,
  taxa: coreTaxa.map(pick),
  entries,
  swaps: [],
  missing_lists: { ...Object.fromEntries(states.filter((s) => missing[s]).map((s) => [s, missing[s]])), ...STATE_LISTS.still_missing, ...AUDIT_FIXES.missing_lists },
};
const namesOther = fixNamesOther(other.filter((t) => !coreSyms.has(t.usda_symbol)).map((t) => [t.usda_symbol, t.accepted_name, t.synonyms, t.common_names]));

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "bundle.json"), JSON.stringify(bundle));
fs.writeFileSync(path.join(OUT, "names_other.json"), JSON.stringify(namesOther));
fs.writeFileSync(path.join(OUT, "swaps_by_state.json"), JSON.stringify(swaps));
console.log({ taxa: bundle.taxa.length, entries: entries.length, states: states.length, sale_ban: entries.filter((e) => e.legal_effect === "sale_ban").length, downgraded, quotes: quotes.size, names_other: namesOther.length, missing_states: Object.keys(bundle.missing_lists).length });
