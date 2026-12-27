/**
 * Builds lib/unsure-names.json: everyday names one plant alone can't claim, so the reader says "Can't tell" instead of picking.
 *
 * The app's names come from USDA PLANTS, which gives many everyday names to a single plant ("star jasmine" to Jasminum multiflorum) though
 * shops use them for another. A second public list, GRIN Taxonomy (USDA Agricultural Research Service), says who else has the name.
 *   shared: names USDA gives to one plant and GRIN gives to a different one, with the other plants' USDA symbols. Names in
 *           lib/shared-names.json `used` are left out: people in the US mean USDA's plant by them.
 *   kinds:  the words that, in front of a name, make it another plant ("coast" live oak is not live oak), from both lists and by hand
 *           (lib/shared-names.json `kinds`). "*" means any word: three or more other plants have a name that ends in it.
 *
 * Usage: node scripts/unsure-names.mjs <folder with GRIN's taxonomy_species.txt and taxonomy_common_name.txt>
 * GRIN's download is only read as text. It is not in this repo.
 */
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = process.argv[2];
if (!dir) throw new Error("Give the folder with GRIN's taxonomy files.");
const out = path.resolve(".cache/unsure-lib.mjs");
await build({
  stdin: { contents: 'export { normalizeKey } from "./lib/clean"; export { buildIndex, usdaPlant } from "./lib/match";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
});
const { normalizeKey, buildIndex, usdaPlant } = await import(`${pathToFileURL(out)}?t=${Date.now()}`);
const json = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const table = (file, columns) => {
  const [head, ...rows] = fs.readFileSync(path.join(dir, file), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
  const at = columns.map((c) => head.indexOf(c));
  if (at.includes(-1)) throw new Error(`${file} has no ${columns[at.indexOf(-1)]} column`);
  return rows.map((r) => at.map((i) => r[i]));
};
/** Genus and species only: a subspecies is not a different plant here. */
const species = (name) => normalizeKey(name).replace(/×/g, "").replace(/ x /, " ").split(" ").filter(Boolean).slice(0, 2).join(" ");
/** "Orchidtree", "orchid tree", "elephant's-ear" and "elephant ear plant" are one name. */
const loose = (key) => key.split(" ").filter((w, i, all) => i === 0 || i < all.length - 1 || !/^plants?$/.test(w)).map((w) => w.replace(/s$/, "")).join("");

// --- GRIN: which species a name means today, and which species each everyday name is given to
const grin = new Map(table("taxonomy_species.txt", ["taxonomy_species_id", "current_taxonomy_species_id", "name"]).map(([id, current, name]) => [id, { current, name }]));
const today = (id) => species(grin.get(grin.get(id).current)?.name ?? grin.get(id).name);
const renamed = new Map();
for (const [id, { name }] of grin) renamed.set(species(name), (renamed.get(species(name)) ?? new Set()).add(today(id)));
const grinNames = new Map(); // loose name → species
const grinWords = []; // [everyday name, species]
for (const [id, language, name] of table("taxonomy_common_name.txt", ["taxonomy_species_id", "language_description", "name"])) {
  if (!/^English/.test(language) || !grin.has(id)) continue;
  const key = normalizeKey(name);
  if (!key) continue;
  grinNames.set(loose(key), (grinNames.get(loose(key)) ?? new Set()).add(today(id)));
  grinWords.push([key, today(id)]);
}

// --- USDA: the app's own names
const { taxa } = json("public-data/live/bundle.json");
const other = json("public-data/live/names_other.json");
const plants = [...taxa.map((t) => [t.usda_symbol, t.accepted_name, t.synonyms, t.common_names]), ...other];
const index = buildIndex(taxa, other, undefined, { shared: {}, kinds: {}, genera: "" });
const settled = new Set([...json("lib/shared-names.json").used.names.map(normalizeKey), ...index.sureNames]);
/** Every species name GRIN or USDA has for this plant. */
const namesOf = new Map(plants.map(([symbol, accepted, synonyms]) => [symbol, new Set([accepted, ...synonyms].map(species).flatMap((s) => [s, ...(renamed.get(s) ?? [])]))]));
const symbolsOf = new Map();
for (const [symbol, names] of namesOf) for (const n of names) symbolsOf.set(n, [...(symbolsOf.get(n) ?? []), symbol]);
const near = (a, b) => { // "epigeios" and "epigejos", "piluliferum" and "pilulifer": one name spelled two ways
  const stem = (w) => w.replace(/(?:ense|ensis|us|um|a|is|e|er|ii|i)$/, "").replace(/j/g, "i").replace(/yan/g, "ian").replace(/iferu?$/, "ifer");
  return a.length > 4 && stem(a) === stem(b);
};
/** The same plant: the same species in either list, a species of the genus USDA names, or GRIN's "spp." of the plant's own genus. */
const isSame = (symbol, name) => {
  const [genus, word] = name.split(" ");
  return [...namesOf.get(symbol)].some((n) => {
    const [g, w] = n.split(" ");
    return n === name || (g === genus && (!w || !word || word === "spp" || near(w, word)));
  });
};

const one = (key) => (index.sciKeys.has(key) ? null : usdaPlant(key, index)); // the plant this name means alone, or null
const shared = {};
for (const key of index.byKey.keys()) {
  const symbol = !settled.has(key) && one(key);
  if (!symbol) continue;
  const second = [...(grinNames.get(loose(key)) ?? [])].filter((s) => !isSame(symbol, s));
  if (second.length) shared[key] = [...new Set(second.flatMap((s) => (symbolsOf.get(s) ?? []).filter((x) => species(index.bySymbol.get(x).accepted_name) === index.bySymbol.get(x).accepted_name.toLowerCase().replace(/×/g, ""))))].sort();
}

const spelled = new Map(); // loose name → the ways USDA spells it
for (const key of index.byKey.keys()) if (key.includes(" ") || !index.sciKeys.has(key)) spelled.set(loose(key), [...(spelled.get(loose(key)) ?? []), key]);
const MAX_FRONT = 3;
const kinds = {};
const others = {}; // name → the other species whose names end in it
for (const [key, name, own] of [...plants.flatMap(([symbol, accepted, , commons]) => commons.map((c) => [normalizeKey(c), species(accepted), symbol])), ...grinWords]) {
  const words = key.split(" ");
  for (let at = 1; at <= MAX_FRONT && words.length - at >= 2; at++) {
    for (const base of spelled.get(loose(words.slice(at).join(" "))) ?? []) {
      const symbol = shared[base] ? null : one(base);
      if (!symbol || own === symbol || isSame(symbol, name)) continue;
      (others[base] ??= new Set()).add(name);
      kinds[base] = [...new Set([...(kinds[base] ?? []), ...words.slice(0, at)])].sort();
    }
  }
}
const MANY_KINDS = 3; // "St. John's wort" and "forget-me-not" are whole families of plants, so no unknown word in front of them is safe.
for (const base in kinds) kinds[base] = others[base].size >= MANY_KINDS && !settled.has(base) ? "*" : kinds[base].join(" ");
for (const { name, words } of json("lib/shared-names.json").kinds) for (const key of spelled.get(loose(normalizeKey(name))) ?? []) {
  if (kinds[key] !== "*") kinds[key] = [...new Set([...(kinds[key]?.split(" ") ?? []), ...words])].sort().join(" ");
}
/** Genus words the extension wouldn't know, because it has only the plants it needs. */
const genera = [...index.species.keys()].filter((g) => /^[a-z]{3,}$/.test(g)).sort().join(" ");
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
const rows = (o) => Object.entries(sorted(o)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n");
fs.writeFileSync("lib/unsure-names.json", `{
 "about": "Built by scripts/unsure-names.mjs; do not edit. shared: names USDA PLANTS gives to one plant and GRIN Taxonomy gives to a different one, with the other plants USDA has. kinds: words that make the name another plant when they come in front of it (* is any word). genera: every genus USDA has.",
 "source": "GRIN Taxonomy, USDA Agricultural Research Service, download of 2026-11-23, compared with the USDA PLANTS names in public-data/live",
 "source_url": "https://npgsweb.ars-grin.gov/gringlobal/taxon/abouttaxonomy",
 "shared": {\n${rows(shared)}\n },
 "kinds": {\n${rows(kinds)}\n },\n "genera": ${JSON.stringify(genera)}\n}\n`);
console.log(`lib/unsure-names.json: ${Object.keys(shared).length} shared names, ${Object.keys(kinds).length} names with kinds, ${(fs.statSync("lib/unsure-names.json").size / 1024).toFixed(0)} KB`);
