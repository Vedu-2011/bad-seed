/**
 * The last step of reading a shop title. It runs only when the readers in match.ts find nothing. It changes
 * an answer they give in one case: they read a variety, but the whole title is another plant's own name ("Canary date palm").
 * A title is read as "variety + everyday plant name + shop words" ("Black Krim Tomato Seeds") or "plant name seeds + variety"
 * ("Radish Seeds, Early Scarlet"). Every plant name in it has to mean the same one plant; anything else stays "Can't tell".
 */
import { normalizeKey } from "./clean";
import type { Taxon } from "./schema";
import { isShopWord, meansOtherBefore, NOT_PLANT_WORD, SEPARATOR, titlePieces } from "./title";

/** Names USDA PLANTS gives to one plant and shops use for others too (scripts/shared-shop-names.mjs). `shared`: each name with the plants it can be.
 * `loose`: a word that describes and a whole group ("climbing rose"). Neither ever answers alone.
 * `crosses`: a plant that is a parent of garden hybrids, with those hybrids. Shops sell the hybrids under the parent's name ("Armstrong Red Maple").
 * `family`: one plant's name that also ends many cousins' names ("live oak"), so it answers alone and never with a word in front.
 * `also`: a name that keeps its answer, its plant, and the plants on some list that share it, for the states that list those. */
export type Contested = { crosses?: [plant: string, hybrids: string[]][]; also?: [name: string, own: string, others: string[]][]; shared?: [name: string, symbols: string[]][]; loose?: string[]; family?: string[] };
/** `same`: names in `ask` that are a listed plant under another Latin spelling, with that plant. `single`: one-word names that mean one plant, whatever the data adds. */
export type ShopNames = Contested & { ask: string[]; same?: Record<string, string[]>; sure: string[]; single?: Record<string, string>; crops: string[]; plants: [string, string, string[], string[]][] };
/** What a name means: one plant (and whether it is a food crop's own name), or null when it is too loose to answer.
 * `elsewhere`: the whole name is a plant's own, but not one to answer with: a name in `ask`, or in the extension a plant it doesn't know.
 * `kin`: the plants the data gives that name to, so reading one of them is no mistake. */
export type Meaning = { symbol: string | null; crop?: boolean; elsewhere?: true; kin?: string[] };
/** The extension's small copy: the plants it can answer with, each with its names (a crop's own names after them), and names that only stop a wrong answer ("!" after one: see `elsewhere`).
 * `others`: plants it only names as a choice for a shared name. */
export type ShopTable = Contested & { others?: [symbol: string, accepted: string][]; plants: [symbol: string, accepted: string, names: string, ...cropNames: string[]][]; stop: string };
/** Names are looked up without spaces: "switch grass" and "switchgrass" are one name. */
export interface ShopIndex { look: (key: string) => Meaning | undefined }
interface ShopData { names: Map<string, Set<string>>; spelled: Map<string, string[]>; oneWord: Set<string>; ask: Set<string>; same: Map<string, string[]>; sure: Set<string>; single: Map<string, string>; endings: Map<string, Set<string>>; genera: Set<string>; crops: Set<string>; grin: Map<string, Set<string>>; nameOf: (sym: string) => string }

const squash = (text: string) => normalizeKey(text).replace(/ /g, "");
type Plant = Pick<Taxon, "usda_symbol" | "accepted_name" | "common_names">;
function shopData(plants: Plant[], shop: ShopNames, nameOf: ShopData["nameOf"]): ShopData {
  const names: ShopData["names"] = new Map();
  const spelled: ShopData["spelled"] = new Map(); // the spelling with the most words
  const oneWord: ShopData["oneWord"] = new Set(); // names written as one word by someone ("bluebonnet", though also "blue bonnet")
  const endings: ShopData["endings"] = new Map();
  const grin: ShopData["grin"] = new Map(); // GRIN's own answer for a name, without what USDA PLANTS adds
  const put = (map: Map<string, Set<string>>, key: string, sym: string) => map.set(key, (map.get(key) ?? new Set()).add(sym));
  const name = (text: string, sym: string) => {
    const words = normalizeKey(text).split(" ").filter(Boolean);
    const key = words.join("");
    if (!key) return words;
    put(names, key, sym);
    if (words.length === 1) oneWord.add(key);
    if (words.length > (spelled.get(key)?.length ?? 0)) spelled.set(key, words);
    return words;
  };
  const add = (sym: string, commons: string[]) => { for (const c of commons) { const w = name(c, sym); for (let i = 1; i < w.length; i++) put(endings, w.slice(i).join(""), sym); } };
  for (const p of plants) add(p.usda_symbol, p.common_names);
  for (const [sym, accepted, varieties, commons] of shop.plants) { add(sym, commons); for (const c of commons) put(grin, squash(c), sym); for (const n of [accepted, ...varieties]) if (n.includes(" ")) name(n, sym); }
  // "Golden alexander" and "golden alexanders" are one name, whichever plant the data gives each to.
  for (const [key, syms] of names) { const one = key.endsWith("s") && (spelled.get(key)?.length ?? 0) > 1 && names.get(key.slice(0, -1)); if (one) for (const sym of [...syms, ...one]) { syms.add(sym); one.add(sym); } }
  const genera = new Set([...plants.map((p) => p.accepted_name), ...shop.plants.map((p) => p[1])].map((n) => normalizeKey(n).split(" ")[0]));
  return { names, spelled, oneWord, ask: new Set([...shop.ask, ...(shop.loose ?? [])].map(squash)), same: new Map(Object.entries(shop.same ?? {}).map(([n, syms]) => [squash(n), syms])), sure: new Set(shop.sure.map(squash)), single: new Map(Object.entries(shop.single ?? {}).filter(([word]) => !shop.shared?.some(([name]) => name === word))), endings, genera, crops: new Set(shop.crops), grin, nameOf };
}

export function buildShopIndex(plants: Plant[], shop: ShopNames, nameOf: (sym: string) => string): ShopIndex {
  const data = shopData(plants, shop, nameOf);
  const known = new Map<string, Meaning | undefined>();
  return { look: (key) => { if (!known.has(key)) known.set(key, meaningOf(key, data)); return known.get(key); } };
}

/** The table for the extension: names of the plants in `keep` and of food crops, plus every name that could turn one of those into another plant. */
export function shopTable(plants: Plant[], shop: ShopNames, nameOf: (sym: string) => string, keep: Set<string>): ShopTable {
  const data = shopData(plants, shop, nameOf);
  const crops = new Set(shop.crops);
  const yes = new Map<string, [plain: string[], crop: string[]]>();
  const kept = new Set<string>(); // spelled with spaces
  const starts = new Set<string>(); // "flag" of "flag iris"
  const rest: [string, string[]][] = [];
  const ofKept = (key: string) => [...(data.names.get(key) ?? [])].some((sym) => keep.has(sym));
  for (const key of new Set([...data.names.keys(), ...data.ask, ...data.endings.keys()])) {
    const m = meaningOf(key, data);
    if (!m) continue;
    const words = data.spelled.get(key) ?? [key];
    if (m.symbol && key === squash(nameOf(m.symbol))) continue; // a Latin name, which the other readers know
    if (!m.symbol || !(m.crop || keep.has(m.symbol) || crops.has(m.symbol))) { rest.push([key, words]); continue; }
    const lists = yes.get(m.symbol) ?? [[], []];
    lists[m.crop ? 1 : 0].push(key);
    yes.set(m.symbol, lists);
    kept.add(words.join(" "));
    words.slice(1).forEach((_, i) => starts.add(words.slice(0, i + 1).join(" ")));
  }
  // "Sweet potato vine" holds "potato"; "blue flag" takes the "flag" of "flag iris"; "rose" in front of "tomato" is a second plant.
  const holds = (w: string[]) => w.some((_, i) => w.slice(i).some((__, k) => (i > 0 || k + 1 < w.length) && kept.has(w.slice(i, i + k + 1).join(" "))));
  // A plant the extension doesn't know can only be stopped by its genus ("Celosia") or by "shrimp plant".
  const genera = [...data.genera].filter((g) => g.length > 2 && !kept.has(g));
  const stop = rest.filter(([key, words]) => words.length === 1 || ofKept(key) || (words.length === 2 && ENDS_LIKE_GOODS.test(words[1])) || holds(words) || words.slice(1).some((_, i) => starts.has(words.slice(i + 1).join(" ")))).map(([key]) => key);
  return { plants: [...yes].map(([sym, [names, crop]]) => [sym, nameOf(sym), names.join("|"), ...(crop.length ? [crop.join("|")] as [string] : [] as [])]), stop: [...new Set([...stop, ...genera])].join("|") };
}

export function shopIndexFromTable(table: ShopTable): ShopIndex {
  const known = new Map<string, Meaning>(table.stop.split("|").map((key) => (key.endsWith("!") ? [key.slice(0, -1), { symbol: null, elsewhere: true }] : [key, { symbol: null }])));
  for (const [symbol, , names, crop] of table.plants) {
    if (names) for (const key of names.split("|")) known.set(key, { symbol });
    if (crop) for (const key of crop.split("|")) known.set(key, { symbol, crop: true });
  }
  return { look: (key) => known.get(key) };
}

/** Shop words the other readers don't know, because alone they could be part of a name or of another product. */
const MORE_SELLING = new Set(("raw coated uncoated treated untreated organic heirloom f1 f2 bmr nongmo gmo non certified premium bulk pelleted primed conventional standard column espalier "
  + "corm corms tuber tubers rhizome rhizomes root roots bare bareroot potted grafted dwarf semi semidwarf annual evergreen fresh variety cultivar lb lbs pound pounds oz ounce ounces acre bag packet packets "
  + "seed seeds bulb bulbs tree trees shrub shrubs vine vines plant plants plugs form multi stem live large small medium for of the a an and by").split(" "));
/** The title sells something that isn't the plant, or more than one kind of plant. */
const OTHER_GOODS = /\b(?:fertilizers?|feeders?|feed|food|kits?|treatments?|care|sprays?|soils?|mulch|bark|books?|signs?|hats?|traps?|repellents?|mycorrhizal|cages?|stakes?|trellis(?:es)?|gloves?|shirts?|labels|markers?|oils?|extract|soap|candles?|tea bags?|powder|dried|wreaths?|bouquets?|prints?|posters?|stickers?|ornaments?|pruners?|tools?|protection|control|insurance|gift|guide|mix|mixes|mixed|mixture|blends?|collections?|assortments?|assorted|combo|sampler|bundle|duo|trio|varieties|companion|inoculant|killer|resistant to|flavou?red|scented|colou?red|shaped|print|wood|lumber|chips|firewood|weathervane|statue|nectar|jars?|sprouting|sprouter|attractant|toasted|roasted|ceramic|crochet(?:ed)?|knitted|wooden|(?<!heavy )metal|felt|preserved|holders?|silk(?! (?:tree|floss|tassel|vine|oak))|hulled|shelled|edible|snacks?|beads?|necklace|bracelet|plush|plushies?|(?:seed|plant|tree) (?:starter|pot|stand)s?|earrings?|meal|protectors?|plates?|planters?|seeders?|rollers?|ramps?|birdhouses?|plastic|artificial|faux|fake|lifelike|realistic|trays?|(?<!ground )covers?(?! crop)|supports?|(?:peanut|apple|almond) butter|(?:lettuce|tomato|beet|okra|corn|cowpea|soybean|eggplant) tree|peach vine|watermelon berry|cauliflower mushroom|(?:butterfly|bee|bird|bat|green) ?houses?)\b/i;
/** "Tomato Seeds, Tree" is a tree tomato, another plant. */
const KIND_AFTER_SEEDS = /\bseeds?\s*[,|–—-]\s*(?:tree|vine|bush)\s*$/i;
/** True for a title that sells something else than the plant it names. */
export const isOtherThing = (title: string): boolean => OTHER_GOODS.test(title) || KIND_AFTER_SEEDS.test(title);
/** "Catnip Bulk 1 lb" is dried goods: a title with a weight and no word for something to plant doesn't say it sells the plant. */
const BY_WEIGHT = /\bbulk\b|\b(?:lbs?|pounds?|oz|ounces?|kg|grams?)\b/i;
const TO_PLANT = /\b(?:seeds?|seedlings?|bulbs?|corms?|tubers?|rhizomes?|roots?|bareroot|plants?|plugs?|starts?|starters?|trees?|shrubs?|vines?|cuttings?|divisions?|sprigs?|sets?|slips?|crowns?|live|potted|rooted|raw|coated|hulled|inoculated|cover crop)\b/i;
const soldByWeight = (title: string): boolean => BY_WEIGHT.test(title) && !TO_PLANT.test(title);
/** Marks a title as the plant itself: after one of these the rest is a variety. */
const SOLD_AS = /^(?:seeds?|bulbs?|corms?|tubers?|plants?|trees?|shrubs?|vines?|plugs?)$/i;
/** What a variety can follow without another word: "Okra Seeds, Red Burgundy". */
const SOLD_IN_PACKS = /^(?:seeds|bulbs|corms|tubers|plugs)$/i;
/** Words that mark another kind of plant in front of a name, never just a variety. */
const OTHER_KIND = /^(?:brazilian|egyptian|okinawa|longevity|malabar|ceylon|chaya|pregnant|exploding|persian|native|wild|false|mock|american|western|eastern|northern|southern|north|south|african|asian|asiatic|chinese|japanese|korean|indian|european|english|french|spanish|mexican|australian|siberian|russian|canadian|california|texas|florida|mountain|swamp|prairie|desert|beach|sea|water|marsh|bog|rock|tropical|ornamental|flowering|creeping|climbing|trailing|weeping|perennial|perpetual|evergreen|aztec|vietnamese|thai|ethiopian|belgian|bush|tree|ground|vine|sweet|hot|bitter|sour|hardy|cape|common|giant|dwarf|sand|river|coastal|coast|island|hybrid)$/i;
/**
 * One-word crop names are also half of other plants' names, and no list has every name like that. So an unknown word may stand next to a crop's name
 * only when no listed plant shares that name. "Kangkong spinach", "pokak eggplant", "woolly safflower" and "gooseberry cucumber" are plants on lists, so spinach,
 * eggplant, safflower, cucumber, lettuce, okra, celery, potato and leek answer only when no other word is left. tests/shop-titles.test.ts checks this against the lists.
 * These may have a word in front ("Cherokee Purple Tomato") or after …
 */
export const FRONT_OK = /^(?:alfalfa|avocado|beet|calendula|cauliflower|chickpea|cilantro|cryptomeria|dill|ginkgo|kerria|kohlrabi|lychee|nandina|nectarine|orchardgrass|peach|platycodon|pomegranate|popcorn|rutabaga|shallot|soybean|stokesia|switchgrass|tomato|watermelon|zucchini)(?:es|s)?$/;
/** … and these only after ("Edamame Lassen Seed"). */
export const BACK_OK = /^(?:broccoli|corn|cowpea|edamame)s?$/;
/**
 * These share the name with a listed weed ("wild snapdragon", "blueweed sunflower"), so a variety in front counts only on a seed packet ("Autumn Beauty Sunflower Seeds"),
 * where nobody sells the weed, and never next to a word from the weeds' own names. Perennial sunflowers sold as plants stay open too.
 */
export const PACKET_ONLY = /^(?:snapdragon|sunflower)s?$/;
const WEED_WORDS = /\b(?:dalmatian?|toad ?flax|linear ?leaf|lesser|corn|small|field|narrow ?leaf|lavender|roving|spur(?:red)?|baby|summer|violet|twining|vining|blue ?weed|blue|swamp|marsh|bog|woodland|saw ?tooth|maximill?ian|willow ?leaf|thin ?leaf|hairy|downy|ashy|silver ?leaf|cucumber ?leaf|dune|serpentine|pale|stiff|showy|few ?leaf|ox ?eye|tithonia|jerusalem)\b/i;
/** Words that make it another plant wherever they stand: the ones above, less those that varieties are often called ("Tomato Giant Italian"). */
const OFTEN_VARIETY = /^(?:american|giant|dwarf|sweet|bush|hot|hybrid|common|english|french|spanish|california|texas|florida|island|mountain|north|south|northern|southern|eastern|western|perpetual)$/i;
const OTHER_CROP = new RegExp("\\b(?:kang ?kong|ong ?choy|rau muong|hollow|floating|floater|floaters|pond|nile|aquatic|aquarium|pok+ak|pea eggplant|makh?ue?a|sundakkai|takokak|terung|turkey ?berry|susumber|gully bean|soda|sticky|litchi|porcupine|cannibals?|"
  + "devils?|sodoms?|everglades|currant|kangaroo|thorny|husk|horned|burr?|star|cucamelon|mouse ?melon|gherkin|achocha|sour|squirting|citron|tsamma|egusi|opium|miners?|lambs?|prickly|osage|broom|guinea|kaff?ir|"
  + "chicken|scarlet eggplant|gboma|garden egg|luffa|loofah|silk|ridged?|ground ?nut|bambara|tulsi|basil|poison|java|flamingo|distaff|wooll?y|tindora|ivy gourd|"
  + "tamarillo|naranjilla|lulo|tomatillo|pepino|galapagos|kutjera|hairy|dragon'?s? ?eye|longan|rambutan|pulasan|kei|quandong|jilo|hmong|caigua|metki|rabe|raab|mouse|cempedak|amazon|orinoco|akudjura|outback|tucker|spoon|everglade|morelle|balbis|fire and ice|vila vila|toma verde|aunt molly'?s|fiji|borodina|tzimbalo|poha|wolf peach|"
  + "sessantina|cime di rapa|teosinte|tromb(?:oncino|etta)|rampicante|jerusalem|hegari|shattercane|zombi|savi'?s|sandita|hedge|siamese|winter|tuberous|snail|calvary|spotted|"
  + "david'?s?|menzies|otaheite|santol|nut|passion|vine|little brother|aussie|guarana|chinini|aguacatillo|midgen|socotran?)\\b", "i");
/** Apples sell under the variety's name first. These are well-known ones, so "Honeycrisp Apple Tree" can answer and "Osage Apple Tree" can't. */
const APPLES = new RegExp("^(?:honeycrisp|(?:royal )?gala|(?:red )?fuji|granny smith|(?:red )?mcintosh|(?:red|golden|yellow) delicious|jonagold|jonathan|(?:stayman )?winesap|arkansas black|gravenstein|pink lady|empire|cortland|liberty|"
  + "enterprise|anna|dorsett golden|ein shemer|braeburn|mutsu|rome(?: beauty)?|macoun|zestar|haralson|honeygold|freedom|williams pride|cox'?s orange pippin|ashmead'?s kernel|northern spy|wealthy|wolf river|fireside|sweet sixteen|"
  + "state fair|snowsweet|idared|gold ?rush|pristine|baldwin|roxbury russet|yellow transparent|lodi|scarlet sentinel|northpole|akane|cripps pink|ambrosia|cameo|jazz|envy|fameuse|spartan)$", "i");
const plainWords = (text: string) => text.replace(/[™®*"“”‘]/g, "").replace(/[’']s\b/g, "s").replace(/[’']/g, "").trim();
/** May these words be a variety of the crop with this one-word name? */
function isVarietyOf(crop: string, front: string[], after: string[], packet: boolean): boolean {
  const all = [...front, ...after].map(plainWords);
  if (!all.length) return true;
  if (/^apples?$/.test(crop)) return all.every((v) => APPLES.test(v));
  if (PACKET_ONLY.test(crop) ? !packet || all.some((v) => WEED_WORDS.test(v)) : !FRONT_OK.test(crop) && (front.length > 0 || !BACK_OK.test(crop))) return false;
  if (all.some((v) => OTHER_CROP.test(v))) return false;
  // "Prairie Fire" and "Cheyenne Sky" are switchgrasses. "Torpedo Switchgrass" is not one: readShopTitle checks for other grasses.
  if (/^switchgrass(?:es)?$/.test(crop)) return true;
  return all.every((v) => v.split(/[\s-]+/).every((w) => !OTHER_KIND.test(w) || OFTEN_VARIETY.test(w)));
}
const MAX_VARIETY = 4;
const GOODS_END = /^(?:plant|tree|vine|bush|shrub|flower|weed|hedge|seed|bulb)s?$/;
const ENDS_LIKE_GOODS = /^(?:plant|tree|vine|bush|shrub|flower|weed)s?$/;
/** Fruit names that are also colours and flavours: "Celosia Twisted Strawberry" is not a strawberry. */
const FLAVOR = /^(?:apple|apricot|avocado|banana|blackberry|blueberry|cherry|chestnut|chocolate|cinnamon|coffee|cranberry|coconut|currant|ginger|grape|grapefruit|honey|lemon|lime|mango|melon|mint|nectarine|olive|papaya|peach|pear|pineapple|plum|pomegranate|pumpkin|raspberry|saffron|strawberry|tangerine|vanilla|watermelon)s?$/;
export const COLOR = /^(?:red|white|pink|blue|purple|yellow|gold|golden|orange|black|silver|green|scarlet|crimson|lavender|violet)$/;
/** A one-word name is loose when this many plants of other kinds have names that end in it ("cherry", "orange"). */
const MAX_ENDINGS = 6;
/** Any name is loose when this many plants of the same genus have names that end in it ("live oak", "fountain grass"). */
const MAX_COUSINS = 4;
/** A word is a kind of plant when names of this many plants of one genus end in it. */
const MIN_KIND = 10;
/** "Little Giant Arborvitae" is not a giant arborvitae: with a word in front, these may belong to the variety. */
const MAY_BE_VARIETY = /^(?:giant|dwarf|little|tall|early|late|king|queen|royal|snow|star|sun)$/;

export interface ShopRead { symbol: string; variety: string }
/** The plant some words mean, if they are a name: as typed first, then without a plural ending. */
function meaning(text: string, index: ShopIndex): Meaning | undefined {
  const key = squash(text);
  for (const form of /s$/.test(key) ? [key, key.replace(/s$/, ""), key.replace(/es$/, ""), key.replace(/ies$/, "y")] : [key]) {
    const found = form.length > 2 ? index.look(form) : undefined;
    if (found) return found;
  }
  return undefined;
}

/** What the whole text means when all of it is one everyday name of two or more words ("Canary date palm"). */
export const wholeName = (words: string[], index: ShopIndex): Meaning | undefined => (words.length > 1 ? meaning(words.join(" "), index) : undefined);

const SHRUB = /^shrubs?$/i;
/**
 * "Dwarf arrowhead vine" without its "vine" is dwarf arrowhead, but "arrowhead vine" is a plant of its own. Gives the plants that the end
 * of a name can be together with the shop word after it, when none is of the genus that was read: "grape vine" says nothing against "concord
 * grape vine". An empty list is another plant this index can't name. A shrub and a bush are the same thing here ("lily of the valley shrub").
 */
export function withNextWord(words: string[], next: string | undefined, index: ShopIndex, isRead: (symbol: string) => boolean): string[] | null {
  if (words.length < 2 || !next || !GOODS_END.test(next.toLowerCase())) return null;
  for (let at = 0; at < words.length; at++) {
    for (const last of SHRUB.test(next) ? [next, "bush"] : [next]) {
      const m = meaning([...words.slice(at), last].join(" "), index);
      if (!m?.symbol && !m?.elsewhere) continue;
      const plants = m.symbol ? [m.symbol] : m.kin ?? [];
      // "Potato vine" is another nightshade than the potato, though both are Solanum. "Grape vine" is the grape itself.
      const plain = meaning(words.slice(at).join(" "), index);
      if (plain?.crop && plain.symbol && !plants.includes(plain.symbol)) return plants;
      return plants.some(isRead) ? null : plants;
    }
  }
  return null;
}

const sameGenus = (symbols: Set<string> | undefined, nameOf: (sym: string) => string) => {
  const count = new Map<string, number>();
  for (const sym of symbols ?? []) { const genus = nameOf(sym).split(" ")[0]; count.set(genus, (count.get(genus) ?? 0) + 1); }
  return Math.max(0, ...count.values());
};

/** The plant a name means, if it means one. A species and its own varieties count as the species, as in match.ts. */
function meaningOf(key: string, index: ShopData): Meaning | undefined {
  const single = index.single.get(key);
  if (single && !index.ask.has(key)) return { symbol: single, crop: true };
  if (index.ask.has(key)) return { symbol: null, elsewhere: true, kin: [...(index.names.get(key) ?? []), ...(index.same.get(key) ?? [])] };
  // "Amaranth" alone may be nobody's full name, but names like "red amaranth" say it is a kind of plant.
  if (!index.names.has(key)) return !NOT_PLANT_WORD.test(key) && sameGenus(index.endings.get(key), index.nameOf) >= MIN_KIND ? { symbol: null } : undefined;
  const { nameOf } = index;
  const words = index.spelled.get(key)!;
  const all = [...index.names.get(key)!];
  const isGenus = (sym: string) => !nameOf(sym).includes(" ");
  const speciesOf = (sym: string) => nameOf(sym).replace("×", "").split(" ").slice(0, 2).join(" ");
  const others = (word: string) => [...new Set([...(index.endings.get(word) ?? [])].filter((sym) => !isGenus(sym)).map(speciesOf))].filter((n) => n !== mine);
  // One word answers only from the list checked by hand: "pear", "pea" and "jack" are one plant in the data and several in the shops.
  // From that list, a word GRIN gives to one food crop ("tomato", "okra") means the crop, even when the genus or a wild cousin in USDA PLANTS has the name too.
  if (words.length === 1 && !index.sure.has(key)) return { symbol: null };
  const own = words.length === 1 ? [...(index.grin.get(key) ?? [])].filter((sym) => !isGenus(sym)) : [];
  const crop = own.some((sym) => index.crops.has(sym)) && new Set(own.map(speciesOf)).size === 1;
  const kinds = all.filter((sym) => !isGenus(sym) && (!crop || speciesOf(sym) === speciesOf(own[0])));
  const base = kinds.find((sym) => kinds.every((o) => o === sym || nameOf(o).startsWith(`${nameOf(sym)} `)));
  // A whole name that doesn't answer still says which plants it can be, so "yellow nut-grass" is never a "yellow" variety of nut-grass.
  const open: Meaning = words.length > 1 ? { symbol: null, elsewhere: true, kin: all } : { symbol: null };
  if (!base) return open;
  const mine = speciesOf(base);
  const cousins = others(key).filter((n) => n.split(" ")[0] === mine.split(" ")[0]);
  if (crop) return { symbol: base, crop };
  if (all.some(isGenus)) return open;
  // A genus name in English ("vernonia", "zoysiagrass") is any plant of that genus, whichever one a list gives it to.
  if (words.length === 1 && index.genera.has(key) || index.genera.has(key.replace(/grass$/, ""))) return open;
  // A wild or garden plant needs a full name of its own. One word ("bluebonnet", "frogbit"), one word and "plant" ("banana plant"), or an
  // ending other plants share ("flag iris", "fan palm") is a kind of plant, even when the data gives it to only one. `sure` is the short list checked by hand.
  if (!index.crops.has(base) && !index.sure.has(key)) {
    const own = words.filter((w, i) => i === 0 || !GOODS_END.test(w));
    if (own.length < 2 || index.oneWord.has(own.join("")) || others(key).length || others(own.join("")).length) return open;
  }
  if (cousins.length > MAX_COUSINS || (words.length === 1 && others(key).length > MAX_ENDINGS)) return open;
  // "Red bottlebrush", "white mandevilla": a colour and a kind of plant, which any red or white one can be called.
  if (COLOR.test(words[0]) && words.length > 1) {
    const kind = words.slice(1).join("");
    if (index.genera.has(kind) || others(kind).length || [...(index.names.get(kind) ?? [])].some((sym) => isGenus(sym) || speciesOf(sym) !== mine)) return open;
  }
  return { symbol: base };
}

const filler = (w: string) => isShopWord(w) || normalizeKey(w).split(" ").every((p) => MORE_SELLING.has(p));

/** A short Latin name: "Bittersweet Vine (C. scandens)". */
const SHORT_LATIN = /\b([A-Z])\. ?(?:[x×] ?)?([a-z][a-z-]{3,})/g;
/** False when the title's own short Latin name is another plant than this one. */
export const fitsShortLatin = (title: string, accepted: string): boolean => {
  const [genus, ...rest] = accepted.replace("×", "").split(" ");
  return [...title.matchAll(SHORT_LATIN)].every(([, initial, second]) => genus.startsWith(initial) && rest.includes(second));
};

export function readShopTitle(input: string, quoted: string, index: ShopIndex, isLatinWord: (word: string) => boolean, sameGenusAs: (a: string, b: string) => boolean): ShopRead | null {
  if (isOtherThing(input) || soldByWeight(input) || /\bor\b/i.test(input) || meansOtherBefore(input) || SEPARATOR.test(input) && /[&+]|\band\b/i.test(input)) return null;
  const found = new Set<string>();
  const variety: string[] = quoted ? [quoted] : [];
  const [fronts, afters]: string[][] = [[], [...variety]];
  let [soldAs, oneWord, own, longer] = [false, "", "", false];
  for (const piece of titlePieces(input)) {
    const words = piece.map((w) => w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ""));
    const mark = words.findIndex((w) => SOLD_AS.test(w));
    // Every plant name in the piece, longest first, so "sweet potato vine" is never a potato.
    const names: { at: number; end: number; symbol: string | null; crop?: boolean }[] = [];
    for (let at = 0; at < words.length; at++) {
      for (let end = Math.min(words.length, at + 5); end > at; end--) {
        const m = meaning(words.slice(at, end).join(" "), index);
        if (m) { names.push({ at, end, ...m }); at = end - 1; break; }
      }
    }
    const rest = (list: string[]) => list.filter((w) => !filler(w));
    if (!names.length) {
      // After "… Seeds" the next piece is the variety; before that it could be a second plant.
      const left = rest(words);
      if (!left.length) continue;
      if (!soldAs || left.length > MAX_VARIETY || left.some(isLatinWord)) return null;
      variety.push(left.join(" "));
      afters.push(left.join(" "));
      continue;
    }
    if (names.length > 1 || !names[0].symbol) return null;
    const [n] = names;
    // "Amaranth Seeds, Juana's Orange": the plant is named before the word seeds, so a name after it belongs to the variety.
    if (mark >= 0 && mark < n.at && words.slice(0, mark).some((w) => !filler(w))) return null;
    if (withNextWord(words.slice(n.at, n.end), words[n.end], index, (sym) => sameGenusAs(sym, n.symbol!))) return null;
    const front = words.slice(0, n.at).filter((w) => !filler(w));
    const back = words.slice(n.end);
    const tail = rest(back);
    if (front.length && n.end - n.at === 1 && FLAVOR.test(normalizeKey(words[n.at])) && !SOLD_AS.test(back[0] ?? "")) return null;
    if (front.length > MAX_VARIETY || tail.length > MAX_VARIETY || front.concat(tail).some(isLatinWord)) return null;
    // The word right before the name, shop word or not: "perennial peanut" and "tree tomato" are other plants than a peanut and a tomato.
    if (n.at > 0 && (OTHER_KIND.test(words[n.at - 1]) || MAY_BE_VARIETY.test(normalizeKey(words[n.at])) && n.end - n.at > 1 && !isShopWord(words[n.at - 1]))) return null;
    // Words after the name are a variety when it says "seeds" or "bulbs" right after the name ("Okra Seeds, Red Burgundy"), or for a crop when that comes
    // at the very end ("Tomato Big Red F1 Seed"). In "Tomato Plant Clips" and "Cotton Seed Meal" they are what is really sold.
    const sold = words.findIndex((w, i) => i >= n.end && SOLD_AS.test(w));
    const soldFirst = sold >= 0 && SOLD_IN_PACKS.test(words[sold]) && back.slice(0, sold - n.end).every(filler);
    const soldLast = sold >= 0 && !!n.crop && !front.length && words.slice(sold).every(filler);
    if (tail.length && (OTHER_KIND.test(tail[0]) || tail.some((w) => /^(?:russian|siberian|african)$/i.test(w)))) return null;
    if (tail.length && !soldFirst && !soldLast) return null;
    soldAs ||= mark >= 0;
    found.add(n.symbol!);
    own = words.slice(n.at, n.end).join(" ");
    // "Egg plant" is the one-word crop name too. "Cherry tomato" is a longer name that ends in one.
    if (n.end - n.at === 1 || n.crop || FRONT_OK.test(squash(own))) oneWord = squash(own);
    else longer = !!meaning(words[n.end - 1], index)?.crop;
    fronts.push(...[front.join(" ")].filter(Boolean));
    afters.push(...[tail.join(" ")].filter(Boolean));
    variety.push(...[front.join(" "), tail.join(" ")].filter(Boolean));
  }
  if (oneWord && !isVarietyOf(oneWord, fronts, afters, /\bseeds?\b/i.test(input)) || longer && [...fronts, ...afters].some((v) => OTHER_CROP.test(plainWords(v)))) return null;
  // "Spinach Seeds, New Zealand" is New Zealand spinach, another plant: words that make another plant's name with this one are never a variety.
  const symbol = [...found][0];
  const makesOther = (text: string) => { const m = meaning(text, index); return !!m && m.symbol !== symbol; };
  if (own && afters.some((v) => { const w = plainWords(v).split(/[\s-]+/); return w.some((_, i) => w.slice(i).some((__, k) => makesOther(`${w.slice(i, i + k + 1).join(" ")} ${own}`))); })) return null;
  // "Torpedo Switchgrass" is torpedo grass.
  if (/.grass(?:es)?$/.test(oneWord) && [...fronts, ...afters].some((v) => { const w = plainWords(v).split(/[\s-]+/); return w.some((_, i) => makesOther(`${w.slice(i).join(" ")} grass`)); })) return null;
  return found.size === 1 ? { symbol, variety: variety.join(" / ") } : null;
}
