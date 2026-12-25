// Builds lib/crop-kinds.json: farm crops that share a species with a listed weed (grain sorghum and shattercane).
// A kind counts when USDA's GRIN Taxonomy records a food or forage use for it, and some state's list names its species with an
// everyday name that GRIN gives to one kind only ("Shattercane - Sorghum bicolor"). Such a list means the weed, not the crop.
// Run: node scripts/crop-kinds.mjs <folder with the GRIN files, see shop-names.mjs>
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node scripts/crop-kinds.mjs <folder with the GRIN files>");
function rows(file) {
  const [head, ...lines] = fs.readFileSync(path.join(dir, file), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const cols = head.split("\t");
  return lines.map((l) => Object.fromEntries(l.split("\t").map((v, i) => [cols[i], v])));
}
const live = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const latin = (n) => n.toLowerCase().replace(/×/g, "").replace(/nothosubsp\./g, "subsp.").replace(/\s+/g, " ").trim();
const speciesOf = (n) => latin(n).split(" ").slice(0, 2).join(" ");
const plain = (n) => ` ${n.toLowerCase().replace(/[^a-z]+/g, " ").trim()} `;

const species = new Map(rows("taxonomy_species.txt").map((r) => [r.taxonomy_species_id, r]));
const now = (id) => species.get(species.get(id)?.current_taxonomy_species_id)?.name ?? "";
const grown = new Set(rows("taxonomy_use.txt").filter((r) => r.economic_usage_code === "FOOD" || r.economic_usage_code === "FORAGE").map((r) => latin(now(r.taxonomy_species_id))));
const named = new Map(); // everyday name → every plant GRIN gives it to
for (const r of rows("taxonomy_common_name.txt")) {
  const plant = latin(now(r.taxonomy_species_id));
  if (r.language_description === "English" && plant) named.set(plain(r.name), (named.get(plain(r.name)) ?? new Set()).add(plant));
}

const bundle = live("bundle.json");
const nameOf = new Map(bundle.taxa.map((t) => [t.usda_symbol, t.accepted_name]));
const weeds = new Map(); // species → the weed's everyday name a list prints
for (const e of bundle.entries) {
  const name = nameOf.get(e.usda_symbol) ?? "";
  if (name.split(" ").length !== 2 || !e.listed_as || e.one_kind) continue; // a row marked `one_kind` already says so
  for (const [everyday, plants] of named) {
    const [only] = plants;
    if (plants.size === 1 && only !== speciesOf(name) && speciesOf(only) === speciesOf(name) && plain(e.listed_as).includes(everyday)) weeds.set(speciesOf(name), everyday.trim());
  }
}
const kinds = [...new Map([...bundle.taxa.map((t) => [t.usda_symbol, t.accepted_name]), ...live("names_other.json"), ...live("shop_names.json").plants].map(([sym, name]) => [sym, name]))]
  .filter(([, name]) => name.split(" ").length > 2 && weeds.has(speciesOf(name)) && grown.has(latin(name)))
  .sort(([, a], [, b]) => a.localeCompare(b));
fs.writeFileSync("lib/crop-kinds.json", `${JSON.stringify({
  source: "USDA GRIN Taxonomy, release of Nov 23, 2026: the kind has a food or forage use, and a state list names its species by a weed's everyday name that GRIN gives to one kind only",
  weeds: Object.fromEntries(weeds), kinds: Object.fromEntries(kinds),
}, null, 2)}\n`);
console.log(Object.fromEntries(weeds), Object.fromEntries(kinds));
