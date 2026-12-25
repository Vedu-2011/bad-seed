// Adds five lists to public-data/live/shop_names.json, so an everyday name that means different plants in different places says "Can't tell":
//   shared: names USDA PLANTS gives to one plant and USDA's GRIN Taxonomy gives to another one ("star jasmine", "maidenhair fern"), with the plants;
//   also:   names that keep their answer, with the plants on a list that GRIN gives the name to as well, for the states that list those ("pampas grass");
//   crosses: garden plants on no list that are a parent of a garden hybrid ("red maple" → Freeman maple), with the hybrids I have: with a variety's name in
//           front the plant may be the hybrid, which shops sell under the parent's name;
//   loose:  names made of a word that describes and a whole group ("climbing rose", "pink azalea") that USDA gives to one plant and GRIN doesn't.
//   family: names that are one plant alone and the end of many cousins' names ("live oak", "St. John's wort"), so a word in front leaves them open.
// Run after shop-names.mjs, with the same folder: node scripts/shared-shop-names.mjs <folder with the GRIN files>
// It asks USDA PLANTS where a few dozen plants are native (one small request each; answers are kept in .cache/native-l48.json).
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { DESCRIBES, GARDEN_HYBRIDS, GROUPS } from "./describing-words.mjs";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node scripts/shared-shop-names.mjs <folder with the GRIN files>");
const OUT = "public-data/live/shop_names.json";
const live = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const bundled = path.resolve(".cache/shared-names-reader.mjs");
fs.mkdirSync(".cache", { recursive: true });
await build({ stdin: { contents: 'export { buildIndex, matchName } from "./lib/match"; export { normalizeKey } from "./lib/clean";', resolveDir: process.cwd(), loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: bundled, logLevel: "error" });
const { buildIndex, matchName, normalizeKey } = await import(bundled);

const bundle = live("bundle.json");
const shop = live("shop_names.json");
const index = buildIndex(bundle.taxa, live("names_other.json"));
const nameOf = new Map([...shop.plants.map(([sym, name]) => [sym, name]), ...[...index.bySymbol.values()].map((t) => [t.usda_symbol, t.accepted_name])]);
const species = (name) => name.replace("×", "").split(" ").slice(0, 2).join(" ");
const onList = new Set(bundle.entries.map((e) => e.usda_symbol));
const listed = new Set(bundle.taxa.filter((t) => onList.has(t.usda_symbol)).map((t) => species(t.accepted_name)));

// Plants GRIN says people grow: for food, or in a garden or landscape (its code ENVIRON).
const table = (file) => {
  const [head, ...lines] = fs.readFileSync(path.join(dir, file), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const cols = head.split("\t");
  return lines.map((l) => Object.fromEntries(l.split("\t").map((v, i) => [cols[i], v])));
};
const latin = (n) => species(n.replace(/ x (?=[a-z])/g, " ×"));
const rows = new Map(table("taxonomy_species.txt").map((r) => [r.taxonomy_species_id, r]));
const today = (r) => rows.get(r.current_taxonomy_species_id) ?? r;
const names = new Map(); // a plant's names in GRIN, old and new, by its name today
for (const r of rows.values()) names.set(latin(today(r).name), (names.get(latin(today(r).name)) ?? new Set()).add(latin(r.name)));
const uses = table("taxonomy_use.txt").filter((u) => rows.has(u.taxonomy_species_id));
const used = (code, type = /^/) => new Set(uses.filter((u) => code.test(u.economic_usage_code) && type.test(u.usage_type ?? "")).flatMap((u) => { const now = latin(today(rows.get(u.taxonomy_species_id)).name); return [now, ...(names.get(now) ?? [])]; }));
const grown = used(/^(?:FOOD|ENVIRON)$/);
const food = used(/^FOOD$/);
const garden = used(/^ENVIRON$/);
const planted = new Set([...food, ...used(/^ENVIRON$/, /ornamental|lawn/), ...used(/^FORAGE$/)]); // sold for a garden, a lawn, a field or a kitchen, not only to hold a dune

const CACHE = ".cache/native-l48.json";
const seen = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
/** Is the plant native in the lower 48 states, by USDA PLANTS? */
async function isNative(symbol) {
  if (symbol.startsWith("GRIN-")) return false; // USDA PLANTS, which lists the plants that grow wild here, doesn't have it
  if (!(symbol in seen)) {
    const r = await fetch(`https://plantsservices.sc.egov.usda.gov/api/PlantProfile?symbol=${symbol}`);
    if (!r.ok) throw new Error(`USDA PLANTS answered ${r.status} for ${symbol}`);
    const profile = await r.json();
    if (profile.Symbol !== symbol) throw new Error(`USDA PLANTS sent ${profile.Symbol} for ${symbol}`);
    seen[symbol] = (profile.NativeStatuses ?? []).filter((s) => s.Region === "L48").map((s) => s.Status);
    fs.writeFileSync(CACHE, JSON.stringify(seen));
    await new Promise((done) => setTimeout(done, 250));
  }
  return seen[symbol].includes("N");
}

const grin = new Map(); // name → the plants GRIN gives it to
for (const [sym, , , commons] of shop.plants) for (const n of commons) grin.set(normalizeKey(n), (grin.get(normalizeKey(n)) ?? new Set()).add(sym));
const inGrin = new Set(); // "species|name", from GRIN's own file: shop_names.json leaves out names the site already had
for (const r of table("taxonomy_common_name.txt")) if (r.language_description === "English" && rows.has(r.taxonomy_species_id)) {
  const now = latin(today(rows.get(r.taxonomy_species_id)).name);
  for (const n of [now, ...(names.get(now) ?? [])]) inGrin.add(`${n}|${normalizeKey(r.name).replace(/ /g, "")}`);
}
/** The one plant USDA's data gives an everyday name to, or null. */
const usdaPlant = (key) => {
  if (!index.byKey.has(key) || index.sciKeys.has(key) || index.sureNames.has(key)) return null;
  return matchName(key, index, { suggest: false }).usda_symbol;
};

const listPrints = (own, key) => bundle.entries.some((e) => e.usda_symbol === own && ` ${normalizeKey(e.listed_as.replace(/[()]/g, " "))} `.includes(` ${key} `));
/** Should this name offer several plants instead of answering with `own`? `given`: GRIN gives own the name too. */
async function isShared(key, own, others, given) {
  const mine = species(nameOf.get(own));
  // GRIN calls the garden one "Japanese sago palm", and the other sago palms are nothing like it: that is the same plant.
  // A name the state's own list prints beside its plant stays, when nobody grows the other one ("Chinese clematis").
  if (!given && listPrints(own, key) && !others.some((sym) => grown.has(species(nameOf.get(sym))))) return false;
  if (!given) return listed.has(mine) || !grown.has(mine) || !longer(own, key) || others.some((sym) => nameOf.get(sym).split(" ")[0] === mine.split(" ")[0]);
  const kinds = others.map((sym) => species(nameOf.get(sym)));
  const sold = kinds.filter((k) => grown.has(k));
  // A listed plant keeps its name, unless nobody grows it and a cousin on no list is grown under the same name ("Japanese sedge").
  // The same when the other one is a native garden plant: "goat's rue" and "wild buckwheat" are what native nurseries call theirs.
  if (listed.has(mine)) {
    const rivals = others.filter((sym) => { const k = species(nameOf.get(sym)); return garden.has(k) && !listed.has(k); });
    if (!planted.has(mine) && rivals.some((sym) => nameOf.get(sym).split(" ")[0] === mine.split(" ")[0])) return true;
    if (!rivals.length || (await isNative(own))) return false;
    for (const sym of rivals) if (await isNative(sym)) return true;
    return false;
  }
  if (!sold.length) return kinds.some((k) => k.split(" ")[0] === mine.split(" ")[0]) && !(await isNative(own)); // "French lavender" is two lavenders
  // USDA calls the other one by this name and a word more: "upright prairie coneflower" is the prairie coneflower shops sell.
  if (others.some((sym) => grown.has(species(nameOf.get(sym))) && (index.bySymbol.get(sym)?.common_names ?? []).some((c) => normalizeKey(c).endsWith(` ${key}`)))) return true;
  return !grown.has(mine) || !(await isNative(own)); // USDA's names are made for wild plants of the U.S.; for a garden plant from elsewhere GRIN counts as much
}

/** Does GRIN give the plant a longer name that ends in this one? */
const longer = (own, key) => shop.plants.some(([sym, name, , commons]) => species(name) === species(nameOf.get(own)) && commons.some((c) => normalizeKey(c).endsWith(` ${key}`)));
const GOODS = / (?:plant|tree|vine|bush|shrub|flower)$/;
const asked = new Set(shop.ask.map(normalizeKey));
const shared = [];
const also = [];
for (const [key, symbols] of [...grin].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const own = usdaPlant(key);
  if (!own) continue;
  const mine = species(nameOf.get(own));
  // A genus covers its own species: "pear" is any Pyrus, also in GRIN's eyes.
  const others = [...symbols].filter((sym) => nameOf.get(sym).includes(" ") && species(nameOf.get(sym)) !== mine && nameOf.get(sym).split(" ")[0] !== nameOf.get(own));
  if (!others.length || shop.sure.some((n) => normalizeKey(n) === key.replace(GOODS, ""))) continue;
  if (await isShared(key, own, others, [...symbols].some((sym) => species(nameOf.get(sym)) === mine) || inGrin.has(`${mine}|${key.replace(/ /g, "")}`))) { shared.push([key, [own, ...others]]); continue; }
  const onLists = others.filter((sym) => onList.has(sym));
  if (onLists.length) also.push([key, own, onLists]);
}
// "Elephant ear plant" is as unclear as "elephant ear".
for (const key of index.byKey.keys()) {
  const bare = key.replace(/ plant$/, "");
  const own = bare !== key && bare.includes(" ") && !grin.has(key) && usdaPlant(key);
  if (!own || (usdaPlant(bare) && !shared.some(([k]) => k === bare))) continue;
  const symbols = [...new Set([...(grin.get(bare) ?? []), ...(index.byKey.get(bare) ?? []).map((h) => h.taxon.usda_symbol)])].filter((sym) => nameOf.get(sym).includes(" "));
  const others = symbols.filter((sym) => species(nameOf.get(sym)) !== species(nameOf.get(own)));
  if (others.length) shared.push([key, [own, ...others]]);
}
// "Sanguinaria" is the genus of one plant (bloodroot) and USDA's Spanish name for another.
for (const [word, sym] of Object.entries(shop.single ?? {})) {
  const own = usdaPlant(word);
  if (own && species(nameOf.get(own)) !== species(nameOf.get(sym)) && !shared.some(([k]) => k === word)) shared.push([word, [own, sym]]);
}
const isShareName = new Set(shared.map(([key]) => key));
const flat = new Map([...grin].map(([key, symbols]) => [key.replace(/ /g, ""), symbols])); // "lemongrass" is "lemon grass"
const loose = [...index.byKey.keys()].filter((key) => {
  const words = key.split(" ");
  if (!isShareName.has(key) && GOODS.test(key) && [...asked, ...GROUPS].includes(key.replace(GOODS, ""))) return !!usdaPlant(key); // "honeysuckle vine"
  if (words.length < 2 || isShareName.has(key) || !words.slice(0, -1).every((w) => DESCRIBES.includes(w)) || !GROUPS.includes(words.at(-1)) || ["common", "garden", "wild"].includes(words[0])) return false;
  const own = usdaPlant(key);
  const mine = own && species(nameOf.get(own));
  if (own && !listed.has(mine) && GARDEN_HYBRIDS.includes(words.at(-1)) && !["sweet", "water"].includes(words[0])) return true; // whatever GRIN says
  return !!own && ![...(flat.get(words.join("")) ?? [])].some((sym) => species(nameOf.get(sym)) === mine);
}).sort();

// "Live oak" is one plant and the end of the names of many other oaks, so "Joan Lionetti Live Oak" can be any of them: with a word in front these stay open.
// Garden plants on a list keep their answer (its variety is said to be unchecked), and so do food crops unless the name is very wide.
const [FEW, MANY] = [2, 5]; // other species of the genus whose names end in this one
const endings = new Map();
const ending = (sym, name) => { const w = normalizeKey(name).split(" "); w.slice(1).forEach((_, i) => { const k = w.slice(i + 1).join(""); endings.set(k, (endings.get(k) ?? new Set()).add(species(nameOf.get(sym)))); }); };
for (const t of index.bySymbol.values()) for (const c of t.common_names) ending(t.usda_symbol, c);
for (const [sym, , , commons] of shop.plants) for (const c of commons) ending(sym, c);
const rivals = new Map(also.map(([key, , symbols]) => [key, symbols.map((sym) => species(nameOf.get(sym)))]));
const family = [...index.byKey.keys()].filter((key) => {
  const own = key.includes(" ") && !isShareName.has(key) && !loose.includes(key) && usdaPlant(key);
  if (!own) return false;
  const mine = species(nameOf.get(own));
  const isCousin = (k) => k.split(" ")[0] === mine.split(" ")[0];
  // "Asparagus fern" means the listed one, and GRIN gives it to a garden cousin too: "Plumosa Asparagus Fern" is the cousin.
  if (rivals.get(key)?.some((k) => isCousin(k) && planted.has(k))) return true;
  if (listed.has(mine) && planted.has(mine)) return false;
  const others = [...(endings.get(key.replace(/ /g, "")) ?? [])].filter((k) => k !== mine);
  // "Pink trumpet tree" and "silver trumpet tree" are Tabebuias, and USDA's plain "trumpet tree" is a Cecropia.
  if (others.filter((k) => !isCousin(k) && (planted.has(k) || food.has(k))).length >= FEW) return true;
  return others.filter(isCousin).length >= (food.has(mine) ? MANY : FEW);
}).sort();

const symbolOf = new Map([...nameOf].filter(([, name]) => name.replace("×", "").split(" ").length === 2).map(([sym, name]) => [latin(name), sym]));
const crossed = new Map();
for (const r of rows.values()) {
  const hybrid = latin(today(r).name);
  if (!r.hybrid_parentage || r.hybrid_parentage === "\\N" || !garden.has(hybrid)) continue;
  for (const [, genus, second] of r.hybrid_parentage.matchAll(/\b([A-Z][a-z]*)\.?\s+([a-z-]{3,})/g)) {
    const parent = `${genus.length < 3 ? r.name.split(" ")[0] : genus} ${second}`;
    if (parent !== hybrid && !food.has(parent) && !listed.has(parent) && symbolOf.has(parent)) crossed.set(parent, (crossed.get(parent) ?? new Set()).add(hybrid));
  }
}
const crosses = [...crossed].map(([parent, hybrids]) => [symbolOf.get(parent), [...hybrids].flatMap((h) => symbolOf.get(h) ?? [])]).sort(([a], [b]) => (a < b ? -1 : 1));

const lines = fs.readFileSync(OUT, "utf8").split("\n").filter((l) => !/^"(?:shared|also|crosses|loose|family)":/.test(l));
const at = lines.findIndex((l) => l.startsWith('"plants":'));
fs.writeFileSync(OUT, [...lines.slice(0, at), `"shared": ${JSON.stringify(shared)},`, `"also": ${JSON.stringify(also)},`, `"crosses": ${JSON.stringify(crosses)},`, `"loose": ${JSON.stringify(loose)},`, `"family": ${JSON.stringify(family)},`, ...lines.slice(at)].join("\n"));
console.log(`${shared.length} names shared by several plants (${shared.filter(([, [own]]) => onList.has(own)).length} of a listed plant), ${also.length} kept with a listed plant beside them, ${crosses.length} parents of garden hybrids, ${loose.length} loose names, ${family.length} that stay open with a word in front, ${Object.keys(seen).length} plants looked up`);
