// Converts ck4's lists.json (keyed by scientific name) into the DataBundle contract. No USDA symbols yet: ck2's taxa will replace the made-up keys.
import fs from "node:fs";
const rows = JSON.parse(fs.readFileSync("public-data/live/lists.json", "utf8"));
const sym = (n) => "SN-" + n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const taxa = new Map(); const entries = []; const seen = new Set();
for (const r of rows) {
  const name = r.accepted_name || r.scientific_name;
  const id = sym(name);
  const t = taxa.get(id) ?? { usda_symbol: id, accepted_name: name, synonyms: [], common_names: [], growth_habit: "unknown", native_states: [] };
  for (const s of [r.scientific_name, ...(r.synonyms ?? [])]) if (s && s !== name && !t.synonyms.includes(s)) t.synonyms.push(s);
  for (const c of r.common_names ?? []) if (!t.common_names.includes(c)) t.common_names.push(c);
  taxa.set(id, t);
  const key = [id, r.state, r.list_kind, r.list_id].join("|");
  if (seen.has(key)) continue; seen.add(key);
  entries.push({ usda_symbol: id, state: r.state, list_kind: r.list_kind, list_name: r.list_name, source_url: r.source_url, as_of: r.as_of });
}
fs.writeFileSync("public-data/live/bundle.json", JSON.stringify({ is_sample: false, as_of: "2026-12-20", taxa: [...taxa.values()], entries, swaps: [] }));
console.log("taxa", taxa.size, "entries", entries.length, "states", [...new Set(entries.map((e) => e.state))].join(","));
