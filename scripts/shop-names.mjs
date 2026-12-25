// Builds public-data/live/shop_names.json: everyday plant names ("tomato", "tall fescue") from USDA's GRIN Taxonomy, for shop titles only.
// USDA PLANTS, which the lists are matched to, has few names for crops and garden plants. GRIN has them.
// Source: https://npgsweb.ars-grin.gov/gringlobal/uploads/documents/taxonomy_data.cab (release of Nov 23, 2026). Unpack it, then:
//   node scripts/shop-names.mjs <folder with taxonomy_common_name.txt, taxonomy_species.txt, taxonomy_genus.txt and taxonomy_use.txt>
// The names never touch a list: a plant keeps its USDA symbol when USDA has it, and gets "GRIN-<number>" when it doesn't.
import fs from "node:fs";
import path from "node:path";
import { DESCRIBES, GROUPS } from "./describing-words.mjs";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node scripts/shop-names.mjs <folder with the GRIN files>");
const NONE = "\\N";
function rows(file) {
  const [head, ...lines] = fs.readFileSync(path.join(dir, file), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const cols = head.split("\t");
  return lines.map((l) => Object.fromEntries(l.split("\t").map((v, i) => [cols[i], v])));
}
const CROP_KINDS = JSON.parse(fs.readFileSync("lib/crop-kinds.json", "utf8")).kinds;
const live = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const key = (n) => n.toLowerCase().replace(/×\s*/g, "x ").replace(/\b(?:notho)?(?:subsp|ssp)\./g, "subsp.").replace(/\s+/g, " ").trim();

const species = new Map(rows("taxonomy_species.txt").map((r) => [r.taxonomy_species_id, r]));
const genera = new Map(rows("taxonomy_genus.txt").map((r) => [r.taxonomy_genus_id, r]));
const usda = [...live("bundle.json").taxa.map((t) => [t.usda_symbol, t.accepted_name, t.synonyms]), ...live("names_other.json")];
const accepted = new Map(usda.map(([sym, name]) => [key(name), sym]));
const usdaName = new Map(usda.map(([sym, name]) => [sym, name]));
const older = new Map();
for (const [sym, , synonyms] of usda) for (const s of synonyms) older.set(key(s), (older.get(key(s)) ?? new Set()).add(sym));
const oldNames = new Map(); // GRIN's own old names for a plant
for (const r of species.values()) if (r.current_taxonomy_species_id !== r.taxonomy_species_id) oldNames.set(r.current_taxonomy_species_id, [...(oldNames.get(r.current_taxonomy_species_id) ?? []), r.name]);

// Species a list row prints. A plant USDA doesn't have can't be joined to its row, so its names never answer: they go in "ask".
const latin = (n) => n.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/ x /g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 2).join(" ");
const onARow = new Set(live("bundle.json").entries.flatMap((e) => (e.listed_as ? [latin(e.listed_as)] : [])));
// The two sources often spell one plant two ways (Psidium cattleyanum, P. cattleianum), so a plant with any Latin name within two letters of a listed one's, or
// with the same first two words, counts as listed too.
const onList = new Set(live("bundle.json").entries.map((e) => e.usda_symbol));
const listedLatin = new Map(); // genus → species word → the listed plants with that name
for (const [n, sym] of [...live("bundle.json").entries.flatMap((e) => (e.listed_as ? [[latin(e.listed_as), e.usda_symbol]] : [])), ...usda.filter(([sym]) => onList.has(sym)).flatMap(([sym, name, synonyms]) => [name, ...synonyms].map((s) => [latin(s), sym]))]) {
  const [genus, word] = n.split(" ");
  if (!word) continue;
  const words = listedLatin.get(genus) ?? new Map();
  listedLatin.set(genus, words.set(word, (words.get(word) ?? new Set()).add(sym)));
}
function letters(a, b) { // how many letters to change, add or drop to get from a to b
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const listedLike = (n) => {
  const [genus, word = ""] = latin(n).split(" ");
  return [...(listedLatin.get(genus) ?? [])].flatMap(([w, syms]) => (w === word || (Math.min(w.length, word.length) > 4 && letters(w, word) <= 2) ? [...syms] : []));
};
// The listed plants USDA PLANTS files one of these exact Latin names under.
const whole = (n) => n.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
const listedAs = new Map(usda.filter(([sym]) => onList.has(sym)).flatMap(([sym, name, synonyms]) => [name, ...synonyms].map((n) => [whole(n), sym])));
const filedUnder = (id, name) => [name, ...(oldNames.get(id) ?? [])].flatMap((n) => listedAs.get(whole(n)) ?? []);
const nearListed = (id, name) => [name, ...(oldNames.get(id) ?? [])].some((n) => listedLike(n).length > 0);

const FAMILY_RANK = /^(?:subsp|ssp|var|f|nothosubsp|x)\.?$/;
const wordsOf = (n) => n.toLowerCase().replace(/×/g, " ").split(/\s+/).filter((w) => w && !FAMILY_RANK.test(w));
/** The only item, or undefined when there are none or several. */
const only = (syms) => { const set = new Set(syms); return set.size === 1 ? [...set][0] : undefined; };
const squash = (n) => n.toLowerCase().replace(/[^a-z]+/g, "");
const noX = (n) => key(n).replace(/\bx /g, "");
const acceptedNoX = Map.groupBy(usda, ([, name]) => noX(name));
const sameType = new Set(); // GRIN's old names that are the plant itself, not one it folded in (its synonym code "S"): "plant's id|name"
for (const r of species.values()) if (r.current_taxonomy_species_id !== r.taxonomy_species_id && r.synonym_code !== "S") sameType.add(`${r.current_taxonomy_species_id}|${noX(r.name)}`);
const usdaCommons = new Map([...live("bundle.json").taxa.map((t) => [t.usda_symbol, t.common_names]), ...live("names_other.json").map((n) => [n[0], n[3] ?? []])].map(([sym, names]) => [sym, new Set(names.map(squash))]));
const grinToday = new Set([...species.values()].filter((r) => r.current_taxonomy_species_id === r.taxonomy_species_id).map((r) => noX(r.name)));
/**
 * The plant USDA has under a name that differs in more than spelling. Either only the hybrid sign differs ("Rheum ×rhabarbarum"), or GRIN gives USDA's name as its own
 * old one at another rank: its Citrus ×aurantium var. sinensis is USDA's Citrus ×sinensis. Left out: a type variety ("Viola sororia var. sororia"), which takes in the old
 * names of its whole species, and a name GRIN still uses for another plant.
 * GRIN folds several plants into one: its var. racemosa is the grapefruit, the hassaku and the kinkoji, and only the first is USDA's Citrus ×paradisi. So when USDA's name is
 * a plant folded in, an everyday name moves only if USDA gives it to that plant too, or GRIN notes it under that name ("as Citrus paradisi").
 */
function otherNameOf(id, name, common) {
  const signOnly = only((acceptedNoX.get(noX(name)) ?? []).map(([sym]) => sym));
  if (signOnly) return signOnly;
  const [, second, third] = wordsOf(name);
  if (third === second) return undefined;
  const joins = (oldNames.get(id) ?? []).filter((n) => !grinToday.has(noX(n))).flatMap((n) => (acceptedNoX.get(noX(n)) ?? []).map(([sym]) => [noX(n), sym]));
  const sym = only(joins.map(([, s]) => s));
  if (!sym || joins.some(([n]) => sameType.has(`${id}|${n}`))) return sym;
  const notedAs = noX(common.note.replace(/<[^>]*>/g, "").replace(/^as /, ""));
  return usdaCommons.get(sym)?.has(squash(common.name)) || joins.some(([n]) => n === notedAs) ? sym : undefined;
}
/**
 * GRIN calls bok choy Brassica rapa subsp. chinensis. USDA has no such name, only "var. amplexicaulis", which GRIN counts as an old name for it. The two don't draw the line
 * between the varieties in the same place, so the everyday name answers with the species, which both agree on. A plant on a list keeps its symbol, and so does a farm crop
 * the app tells apart from the listed weed of its species (lib/crop-kinds.json). `sym`: the variety. Gives the species' symbol, or undefined when the variety stays.
 */
function wholeSpecies(sym, name) {
  if (sym.startsWith("GRIN-") || accepted.has(key(name)) || older.has(key(name))) return undefined; // USDA has GRIN's own name
  const mine = wordsOf(usdaName.get(sym)), theirs = wordsOf(name);
  if (mine.length < 3 || theirs.length < 3 || sameEnding(mine.at(-1), theirs.at(-1)) || onList.has(sym) || Object.hasOwn(CROP_KINDS, sym)) return undefined;
  return accepted.get(mine.slice(0, 2).join(" "));
}
/** "Californicum" and "californica" are one word. */
const stem = (w) => w.replace(/(?:us|um|is|a|e|i)$/, "");
const sameEnding = (a, b) => stem(a) === stem(b);

/** USDA's symbol for the GRIN plant an everyday name (`common`, GRIN's row) belongs to: the same accepted name, else the one plant USDA files that name or GRIN's old names under. */
function symbolOf(id, name, common) {
  const direct = accepted.get(key(name));
  if (direct) return direct;
  const under = older.get(key(name));
  if (under) return under.size === 1 ? [...under][0] : null;
  const viaOld = new Set((oldNames.get(id) ?? []).filter((n) => n.split(" ").length === name.split(" ").length).flatMap((n) => accepted.get(key(n)) ?? []));
  if (viaOld.size > 1) return null;
  if (viaOld.size) return [...viaOld][0];
  return (!nearListed(id, name) && otherNameOf(id, name, common)) || `GRIN-${id}`;
}

// "Red rose", "yellow onion", "perennial grass": a word that describes, then the name of a whole group of plants. Shops write these about any plant of the group, so they
// never answer from GRIN. The fixed names that do mean one plant are listed here by hand. (USDA's own names are read before this file and are not touched.)
const FIXED = ["autumn fern", "autumn olive", "autumn sage", "black cherry", "black currant", "black maple", "black mustard", "black oak", "black pepper", "black poplar", "black willow", "blue honeysuckle", "climbing fig", "climbing hydrangea", "common barberry", "common bean", "common fig", "common garlic", "common guava", "common jasmine", "common lantana", "common lavender", "common onion", "common pea", "common poppy", "common privet", "common reed", "common thyme", "creeping fig", "creeping thistle", "desert rose", "desert willow", "flowering kale", "garden pansy", "garden petunia", "garden phlox", "garden privet", "garden strawberry", "garden tulip", "giant coneflower", "green bean", "green pea", "hardy begonia", "hardy orchid", "hybrid hellebore", "lemon basil", "lemon geranium", "lemon verbena", "lucky bamboo", "orange jasmine", "ornamental kale", "perennial pea", "perennial phlox", "purple coneflower", "purple willow", "red cabbage", "red clover", "red maple", "red oak", "red pine", "red raspberry", "red yucca", "sacred bamboo", "sacred basil", "sacred fig", "sacred lotus", "silver maple", "striped maple", "summer phlox", "sweet cherry", "sweet fern", "sweet pea", "sweet violet", "tall verbena", "trailing lantana", "trailing lobelia", "tree lilac", "tropical sage", "true lavender", "umbrella magnolia", "velvet bean", "velvet grass", "water hyacinth", "water lettuce", "water mint", "water oak", "water poppy", "water spinach", "weeping fig", "weeping lantana", "weeping willow", "white cabbage", "white clover", "white mustard", "white oak", "white pine", "white poplar", "white willow", "wild columbine", "wild daffodil", "wild lupine", "winter creeper", "winter heath", "winter honeysuckle", "winter jasmine", "yellow poplar", "yellow water iris"];
// Names shops give to another plant than GRIN or USDA does, to a whole genus, or to things that are not plants. Checked by hand; they never answer.
const LOOSE = ["american boxwood", "armenian cucumber", "asparagus fern", "autumn cherry", "autumn gold", "bedding grass", "bittersweet", "blue bottle", "butter daisy", "butterfly fern", "butterfly orchid tree", "california lilac", "candy corn", "carosello cucumber", "chinese bamboo", "chinese strawberry guava", "coffee bean tree", "common milk thistle", "common yellow day-lily", "coral bells", "corn plant", "corn vine", "cow parsnip", "dragon's blood tree", "devil's apple", "dwarf cattail", "dwarf japanese knotweed", "egyptian wheat", "elephant ear", "elephant ears", "elephant's ear", "elephant's ears", "emerald fern", "feather grass", "flag", "flag iris", "grape vine", "horse tomato", "hybrid rugosa rose", "japanese lilac", "japanese plum", "jelly cucumber", "lace fern", "love apple", "miracle berry", "money tree", "mother-in-law", "orange", "pea shrub", "peanut butter fruit", "peanut butter tree", "persimmon", "persimmon tree", "peruvian tomato", "popcorn plant", "potato bush", "potato vine", "privet hedge", "purple-flower morning-glory", "ramp", "ramps", "rape", "rapeseed", "raspberry bush", "rhubarb chard", "rose bush", "rose bushes", "salmon raspberry", "serpent cucumber", "shamrock", "silver dollar", "silver dollar eucalyptus", "silver dollar plant", "silver dollar tree", "snake cucumber", "snake grass", "snake plant", "snow plant", "soapberry", "soapberry tree", "squash", "star cucumber", "string bean plant", "summer squash", "sweet broom", "timber bamboo", "tomato tree", "turk's turban", "water bamboo", "wild calla-lily", "wild peach", "white turmeric", "winter pea", "winter squash"];
// Everyday names that need no second word: every shop means this one plant by them, whatever variety stands next to it. Checked by hand (see meaningOf in
// lib/shopnames.ts). Left out on purpose: pear, kiwi, pea, cabbage, onion, raspberry, strawberry, quince, walnut and the like, which are sold as several species.
const SURE = ["calendula", "chickpea", "cilantro", "dill", "garlic", "melon", "neem", "olive", "parsley", "popcorn", "rutabaga", "shallot", "snapdragon", "sunflower", "zucchini", "alfalfa", "apple", "arugula", "avocado", "beet", "beetroot", "breadfruit", "broccoli", "cardoon", "castor bean", "catnip", "cauliflower", "celeriac", "celery", "chokecherry", "corn", "cowpea", "cucumber", "dumb cane", "edamame", "eggplant", "goldenseal", "horseradish", "jackfruit", "jimsonweed", "kiwano", "kohlrabi", "leek", "lemon balm", "lentil", "lettuce", "loquat", "lychee", "mango", "nectarine", "okra", "oleander", "orchardgrass", "papaya", "peach", "peanut", "pecan", "pineapple", "pomegranate", "potato", "safflower", "sapodilla", "soursop", "soybean", "spearmint", "spinach", "strawflower", "sunchoke", "switchgrass", "tomato", "turmeric", "watermelon", "windmill palm"];
const ask = new Set(LOOSE);
// Plants GRIN says are grown as food. A list that has one of them means the wild plant, so a plant on a list never counts as a crop here.
const food = new Set(rows("taxonomy_use.txt").filter((r) => r.economic_usage_code === "FOOD").map((r) => species.get(r.taxonomy_species_id)?.current_taxonomy_species_id));
const crops = new Set();
const unsure = []; // [name, species, the listed plants it is, by its Latin name today or by USDA PLANTS]
const plants = new Map(); // symbol → [symbol, accepted name, GRIN's names of varieties that answer with their species, names]
const varietyOnly = new Set(); // names GRIN gives only to a variety that is filed under its species here: "name|species". They don't count as the species' own names below.
let skipped = 0;
for (const r of rows("taxonomy_common_name.txt")) {
  if (r.language_description !== "English" || !/[a-z]/i.test(r.name)) continue;
  let sym, name, id, variety;
  if (r.taxonomy_species_id !== NONE) {
    const s = species.get(r.taxonomy_species_id);
    const now = species.get(s?.current_taxonomy_species_id) ?? s;
    if (!now || /\bspp?\.$/.test(now.name)) { skipped++; continue; }
    name = now.name.replace(/ x (?=[a-z])/g, " ×");
    id = now.taxonomy_species_id;
    sym = symbolOf(id, now.name, r);
    const whole = sym && wholeSpecies(sym, now.name);
    if (whole) { [sym, variety, name] = [whole, name, usdaName.get(whole)]; varietyOnly.add(`${r.name.trim().toLowerCase()}|${latin(name)}`); }
    if (sym && food.has(now.taxonomy_species_id) && !onList.has(sym) && !onARow.has(latin(name))) crops.add(sym);
  } else {
    const g = genera.get(r.taxonomy_genus_id);
    name = (genera.get(g?.current_taxonomy_genus_id) ?? g)?.genus_name;
    if (!name) { skipped++; continue; }
    sym = accepted.get(key(name)) ?? `GRIN-G${r.taxonomy_genus_id}`;
  }
  // One name for several USDA plants, or a plant that may be on a list under another name: no answer.
  if (!sym || (sym.startsWith("GRIN-") && name.includes(" ") && nearListed(id, name))) { unsure.push([r.name.trim().toLowerCase(), latin(name), [...listedLike(name), ...filedUnder(id, name)]]); continue; }
  if (!plants.has(sym)) plants.set(sym, [sym, name, [], []]);
  const [, , latinNames, names] = plants.get(sym);
  if (variety && !latinNames.includes(variety)) latinNames.push(variety);
  if (!names.some((n) => key(n) === key(r.name))) names.push(r.name.trim());
}
// A plant GRIN folded others into can now stand in two rows (otherNameOf). GRIN's row keeps GRIN's Latin name, and USDA's goes by USDA's, or that name would fit both.
const grinRows = new Set([...plants.values()].filter(([sym]) => sym.startsWith("GRIN-")).map(([, name]) => name));
for (const [sym, name, ...rest] of [...plants.values()]) if (!sym.startsWith("GRIN-") && grinRows.has(name)) plants.set(sym, [sym, usdaName.get(sym), ...rest]);
// A name of a subspecies USDA doesn't keep apart ("melon") still answers when GRIN gives it to the species too, and USDA has the species.
const speciesNames = new Set([...plants.values()].filter(([sym, name]) => !sym.startsWith("GRIN-") && name.split(" ").length === 2).flatMap(([, name, , names]) => names.map((n) => `${n.toLowerCase()}|${latin(name)}`)).filter((n) => !varietyOnly.has(n)));
for (const [name, kind] of unsure) if (!speciesNames.has(`${name}|${kind}`)) ask.add(name);
// "Red strawberry guava" is the listed strawberry guava, so it doesn't stop that answer. "Bradley bermuda grass" is another plant than the listed bermuda grass, and does.
const same = new Map();
for (const [name, , listed] of unsure) if (ask.has(name)) same.set(name, same.has(name) ? same.get(name).filter((s) => listed.includes(s)) : [...new Set(listed)]);
// By hand: GRIN's dwarf Japanese knotweed is Reynoutria compacta, which USDA files under the listed knotweed as Polygonum cuspidatum var. compactum.
same.set("dwarf japanese knotweed", [usda.find(([, name]) => name === "Polygonum cuspidatum")[0]]);
const plain = (n) => n.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim().split(" ");
for (const [, , , names] of plants.values()) for (const n of names) {
  const w = plain(n);
  if (w.length > 1 && w.slice(0, -1).every((x) => DESCRIBES.includes(x)) && GROUPS.includes(w.at(-1)) && !FIXED.includes(w.join(" "))) ask.add(n.toLowerCase());
}
// `single`: one-word names that mean one species although the data gives the word to a genus or to wild cousins too.
// First, a word from SURE that GRIN gives to one species and which is not in `crops`, being on a list or no food ("sunflower", "olive", "snapdragon"). Second, the name of a genus that has one
// species in GRIN and in USDA PLANTS, when either of them also gives it as the English name ("nandina", "ginkgo"). NOT_GENUS: words with another meaning, checked by hand.
const NOT_GENUS = ["angostura", "calla", "calypso", "cocos", "laser", "melissa", "nephthytis", "panda", "quassia"];
const two = (n) => n.replace(/×/g, " ").replace(/ x /g, " ").trim().split(/\s+/).slice(0, 2).join(" ");
const ofGenus = new Map();
const addKind = (n) => { const t = two(n), g = t.split(" ")[0].toLowerCase(); if (t.includes(" ") && !/ spp?\.?$/.test(t)) ofGenus.set(g, (ofGenus.get(g) ?? new Set()).add(t)); };
for (const r of species.values()) if (r.current_taxonomy_species_id === r.taxonomy_species_id) addKind(r.name);
const inGrin = new Set(ofGenus.keys()); // "Michelia" is an old genus to GRIN, and shops write it on several magnolias
for (const [, name] of usda) addKind(name);
const english = new Set([...rows("taxonomy_common_name.txt").filter((r) => r.language_description === "English").map((r) => r.name.toLowerCase()), ...live("bundle.json").taxa.flatMap((t) => t.common_names), ...live("names_other.json").flatMap((n) => n[3] ?? [])].map((n) => n.toLowerCase()));
const single = {};
const bySpecies = new Map([...plants.values()].map(([sym, name]) => [name, sym]));
for (const word of SURE) {
  const kinds = new Set([...plants.values()].filter(([, name, , names]) => name.includes(" ") && names.some((n) => n.toLowerCase() === word)).map(([, name]) => two(name)));
  const sym = kinds.size === 1 ? bySpecies.get([...kinds][0]) ?? accepted.get(key([...kinds][0])) : undefined;
  if (sym && !crops.has(sym)) single[word] = sym;
}
for (const [genus, kinds] of ofGenus) {
  const sym = kinds.size === 1 && inGrin.has(genus) && english.has(genus) && !NOT_GENUS.includes(genus) ? accepted.get(key([...kinds][0])) ?? bySpecies.get([...kinds][0]) : undefined;
  if (sym) single[genus] = sym;
}
const out = [...plants.values()].map((p) => [p[0], p[1], p[2], p[3].sort()]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
fs.writeFileSync("public-data/live/shop_names.json", `{"source": "USDA, Agricultural Research Service, GRIN Taxonomy, release of Nov 23, 2026",\n"ask": ${JSON.stringify([...ask].sort())},\n"same": ${JSON.stringify(Object.fromEntries([...same].filter(([, syms]) => syms.length).sort(([a], [b]) => (a < b ? -1 : 1))))},\n"sure": ${JSON.stringify(SURE)},\n"single": ${JSON.stringify(Object.fromEntries(Object.entries(single).sort(([a], [b]) => (a < b ? -1 : 1))))},\n"crops": ${JSON.stringify([...crops].sort())},\n"plants": [\n${out.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
const extra = out.filter(([s]) => s.startsWith("GRIN-")).length;
console.log(`${out.length} plants (${extra} not in USDA PLANTS), ${out.reduce((n, p) => n + p[3].length, 0)} names, ${ask.size} names that never answer, ${crops.size} food crops, ${skipped} rows skipped`);
