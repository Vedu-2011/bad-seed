// Builds public-data/live/shop_names.json: everyday plant names ("tomato", "tall fescue") from USDA's GRIN Taxonomy, for shop titles only.
// USDA PLANTS, which the lists are matched to, has few names for crops and garden plants. GRIN has them.
// Source: https://npgsweb.ars-grin.gov/gringlobal/uploads/documents/taxonomy_data.cab (release of Nov 23, 2026). Unpack it, then:
//   node scripts/shop-names.mjs <folder with taxonomy_common_name.txt, taxonomy_species.txt, taxonomy_genus.txt and taxonomy_use.txt>
// The names never touch a list: a plant keeps its USDA symbol when USDA has it, and gets "GRIN-<number>" when it doesn't.
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node scripts/shop-names.mjs <folder with the GRIN files>");
const NONE = "\\N";
function rows(file) {
  const [head, ...lines] = fs.readFileSync(path.join(dir, file), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const cols = head.split("\t");
  return lines.map((l) => Object.fromEntries(l.split("\t").map((v, i) => [cols[i], v])));
}
const live = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const key = (n) => n.toLowerCase().replace(/×\s*/g, "x ").replace(/\b(?:notho)?(?:subsp|ssp)\./g, "subsp.").replace(/\s+/g, " ").trim();

const species = new Map(rows("taxonomy_species.txt").map((r) => [r.taxonomy_species_id, r]));
const genera = new Map(rows("taxonomy_genus.txt").map((r) => [r.taxonomy_genus_id, r]));
const usda = [...live("bundle.json").taxa.map((t) => [t.usda_symbol, t.accepted_name, t.synonyms]), ...live("names_other.json")];
const accepted = new Map(usda.map(([sym, name]) => [key(name), sym]));
const older = new Map();
for (const [sym, , synonyms] of usda) for (const s of synonyms) older.set(key(s), (older.get(key(s)) ?? new Set()).add(sym));
const oldNames = new Map(); // GRIN's own old names for a plant
for (const r of species.values()) if (r.current_taxonomy_species_id !== r.taxonomy_species_id) oldNames.set(r.current_taxonomy_species_id, [...(oldNames.get(r.current_taxonomy_species_id) ?? []), r.name]);

/** USDA's symbol for a GRIN plant: the same accepted name, else the one plant USDA files that name or GRIN's old names under. */
function symbolOf(id, name) {
  const direct = accepted.get(key(name));
  if (direct) return direct;
  const under = older.get(key(name));
  if (under) return under.size === 1 ? [...under][0] : null;
  const viaOld = new Set((oldNames.get(id) ?? []).filter((n) => n.split(" ").length === name.split(" ").length).flatMap((n) => accepted.get(key(n)) ?? []));
  if (viaOld.size > 1) return null;
  return viaOld.size ? [...viaOld][0] : `GRIN-${id}`;
}

// Species a list row prints. A plant USDA doesn't have can't be joined to its row, so its names never answer: they go in "ask".
const latin = (n) => n.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/ x /g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 2).join(" ");
const onARow = new Set(live("bundle.json").entries.flatMap((e) => (e.listed_as ? [latin(e.listed_as)] : [])));
// Names shops give to another plant than GRIN or USDA does, to a whole genus, or to things that are not plants. Checked by hand; they never answer.
const LOOSE = ["american boxwood", "armenian cucumber", "asparagus fern", "autumn cherry", "bittersweet", "blue bottle", "butter daisy", "butterfly fern", "butterfly orchid tree", "california lilac", "candy corn", "carosello cucumber", "chinese bamboo", "chinese strawberry guava", "coffee bean tree", "common milk thistle", "coral bells", "corn plant", "corn vine", "cow parsnip", "dragon's blood tree", "devil's apple", "dwarf cattail", "dwarf japanese knotweed", "egyptian wheat", "elephant ear", "elephant ears", "elephant's ear", "elephant's ears", "emerald fern", "feather grass", "flag", "flag iris", "grape vine", "horse tomato", "hybrid rugosa rose", "japanese lilac", "japanese plum", "jelly cucumber", "lace fern", "love apple", "miracle berry", "money tree", "mother-in-law", "orange", "pea shrub", "peanut butter fruit", "peanut butter tree", "persimmon", "persimmon tree", "peruvian tomato", "popcorn plant", "potato bush", "potato vine", "privet hedge", "purple-flower morning-glory", "ramp", "ramps", "rape", "rapeseed", "raspberry bush", "rhubarb chard", "rose bush", "rose bushes", "salmon raspberry", "serpent cucumber", "shamrock", "silver dollar", "silver dollar eucalyptus", "silver dollar plant", "silver dollar tree", "snake cucumber", "snake grass", "snake plant", "snow plant", "soapberry", "soapberry tree", "squash", "star cucumber", "string bean plant", "summer squash", "timber bamboo", "tomato tree", "turk's turban", "water bamboo", "wild calla-lily", "wild peach", "white turmeric", "winter pea", "winter squash"];
// Everyday names that need no second word: every shop means this one plant by them, whatever variety stands next to it. Checked by hand (see meaningOf in
// lib/shopnames.ts). Left out on purpose: pear, kiwi, pea, cabbage, onion, raspberry, strawberry, quince, walnut and the like, which are sold as several species.
const SURE = ["alfalfa", "apple", "arugula", "avocado", "beet", "beetroot", "breadfruit", "broccoli", "cardoon", "castor bean", "catnip", "cauliflower", "celeriac", "celery", "chokecherry", "corn", "cowpea", "cucumber", "dumb cane", "edamame", "eggplant", "goldenseal", "horseradish", "jackfruit", "jimsonweed", "kiwano", "kohlrabi", "leek", "lemon balm", "lentil", "lettuce", "loquat", "lychee", "mango", "nectarine", "okra", "oleander", "orchardgrass", "papaya", "peach", "peanut", "pecan", "pineapple", "pomegranate", "potato", "safflower", "sapodilla", "soursop", "soybean", "spearmint", "spinach", "strawflower", "sunchoke", "switchgrass", "tomato", "turmeric", "watermelon", "windmill palm"];
const ask = new Set(LOOSE);
// Plants GRIN says are grown as food. A list that has one of them means the wild plant, so a plant on a list never counts as a crop here.
const listed = new Set(live("bundle.json").entries.map((e) => e.usda_symbol));
const food = new Set(rows("taxonomy_use.txt").filter((r) => r.economic_usage_code === "FOOD").map((r) => species.get(r.taxonomy_species_id)?.current_taxonomy_species_id));
const crops = new Set();
const unsure = []; // [name, species]
const plants = new Map(); // symbol → [symbol, accepted name, [], names]
let skipped = 0;
for (const r of rows("taxonomy_common_name.txt")) {
  if (r.language_description !== "English" || !/[a-z]/i.test(r.name)) continue;
  let sym, name;
  if (r.taxonomy_species_id !== NONE) {
    const s = species.get(r.taxonomy_species_id);
    const now = species.get(s?.current_taxonomy_species_id) ?? s;
    if (!now || /\bspp?\.$/.test(now.name)) { skipped++; continue; }
    name = now.name.replace(/ x (?=[a-z])/g, " ×");
    sym = symbolOf(now.taxonomy_species_id, now.name);
    if (sym && food.has(now.taxonomy_species_id) && !listed.has(sym) && !onARow.has(latin(name))) crops.add(sym);
  } else {
    const g = genera.get(r.taxonomy_genus_id);
    name = (genera.get(g?.current_taxonomy_genus_id) ?? g)?.genus_name;
    if (!name) { skipped++; continue; }
    sym = accepted.get(key(name)) ?? `GRIN-G${r.taxonomy_genus_id}`;
  }
  // One name for several USDA plants, or a plant that may be on a list under another name: no answer.
  if (!sym || (sym.startsWith("GRIN-") && name.includes(" ") && onARow.has(latin(name)))) { unsure.push([r.name.trim().toLowerCase(), latin(name)]); continue; }
  if (!plants.has(sym)) plants.set(sym, [sym, name, [], []]);
  const names = plants.get(sym)[3];
  if (!names.some((n) => key(n) === key(r.name))) names.push(r.name.trim());
}
// A name of a subspecies USDA doesn't keep apart ("melon") still answers when GRIN gives it to the species too, and USDA has the species.
const speciesNames = new Set([...plants.values()].filter(([sym, name]) => !sym.startsWith("GRIN-") && name.split(" ").length === 2).flatMap(([, name, , names]) => names.map((n) => `${n.toLowerCase()}|${latin(name)}`)));
for (const [name, kind] of unsure) if (!speciesNames.has(`${name}|${kind}`)) ask.add(name);
const out = [...plants.values()].map((p) => [p[0], p[1], p[2], p[3].sort()]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
fs.writeFileSync("public-data/live/shop_names.json", `{"source": "USDA, Agricultural Research Service, GRIN Taxonomy, release of Nov 23, 2026",\n"ask": ${JSON.stringify([...ask].sort())},\n"sure": ${JSON.stringify(SURE)},\n"crops": ${JSON.stringify([...crops].sort())},\n"plants": [\n${out.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
const extra = out.filter(([s]) => s.startsWith("GRIN-")).length;
console.log(`${out.length} plants (${extra} not in USDA PLANTS), ${out.reduce((n, p) => n + p[3].length, 0)} names, ${ask.size} names that never answer, ${crops.size} food crops, ${skipped} rows skipped`);
