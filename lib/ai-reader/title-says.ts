/**
 * What the title itself says against the AI's plant. The AI may fill in what a title leaves open, but it may never go against what is printed there:
 * another plant's Latin name, words like "not" and "alternative", or a name a law list prints. Everything here is a real contradiction. Words my code
 * can't explain are no reason to say "Can't tell": on the 200 dev titles those rules threw away 64 right names to stop 1 wrong one (scripts/benchmark/reader-2).
 */
import { normalizeKey } from "../clean";
import { type NameIndex } from "../match";
import type { Taxon } from "../schema";
import { holdsNameOf, nameWords, ORDINARY, plainLetters, sameLatin, single, wordsOf, type Listed } from "./name-words";

/** Things sold for a plant, or made to look like one. "Vase-shaped" and "ground cover" are about real plants, so "vase" alone counts and "cover" doesn't. */
export const GOODS = new RegExp(`\\b(?:${`fertilizers? aprons? art artificial assortment bandanas? banners? blankets? bookmarks? books? bouquet bowls? bracelets? brooch(?:es)? calendars? candles? canvas capsules? cards? charcoal chips coasters? collection control cookies? cookie cutters? costumes? crochet curtains? cutters? decals? decor decorations? doormats? dried
diffusers? earrings? embroidery essence extract fabric fake faux feed figurines? firewood food frames? furniture garlands? gloves? gummies herbicides? hood(?:y|ie|ies) jam jars? jelly jewelry jigsaws? journals? keychains? keyrings? killers? kits? labels? lapel lotion lumber magnets? masks? mats? mix mousepads? mugs? mulch napkins? necklaces? notebooks? oils? ornaments? ovens? paintings? pendants? patterns? pens? perfume pesto phone
pillows? planters? plaques? plastic plates? platters? posters? potpourri preserved prints? pruners? puzzles? quilts? remov(?:er|al) rugs? sachets? salve scar(?:f|ves) shears shirts? signs? silk soaps? socks? soil spray stands? stationery statues? stencils? stickers? storage sweaters? sweatshirts? syrup tapestr(?:y|ies) tattoos? tea tiles? tins? tinctures? tools?
totes? towels? toys? trellis(?:es)? tumblers? wallets? weed-?killers? wristbands? yarn vases?(?![-\\s]*shaped) wallpaper weaving wreaths?`.split(/\s+/).join("|")}|variety pack|cutting boards?)\\b`, "i");
/** The title says it is about something else than the plant it names: "not English ivy", "English ivy alternative", "looks like English ivy". "Fern-like" says how a plant looks. */
export const OTHER_THING = /\b(?:alternatives?|replac(?:e|es|ing|ements?)|substitutes?|instead|look[- ]?a?likes?|unlike|resembl(?:es?|ing)|similar|mistaken|confused|companions?|pairs? (?:\w+ )?with|not|non|never|isn['’]?t|aren['’]?t)\b|(?<![-\p{L}])like\b|\bthan\b/iu;
/** Words for another kind of a listed plant, one a list may leave out or never meant. */
const OTHER_KIND = /^(?:native|american|sterile|seedless|noninvasive)$/;
/** What stands between the things in a list. A dash or round brackets can also stand between two names of one plant. */
export const LIST_PARTS = /[&+,;/|[\]\t•·、・‧∙●▪■◦»«›‹>~*→✦★]|\b(?:and|or|with|plus|vs|versus)\b/gi;
/** Where a title can go on to a second plant: every mark above, and a dash, a dot or brackets too. */
const PART = new RegExp(`${LIST_PARTS.source}|[():]|\\s[-–—]\\s|\\.\\s`, "gi");
/** Sizes and counts: "1 gal", "3 pack". */
const SIZE_WORD = /^(?:gal|gallons?|qt|quarts?|pint|pot|pots|inch|inches|in|ft|feet|cm|pack|packs|count|ct|plugs?|trees?|shrubs?|bush|bushes|vines?|seeds?|seedlings?|bulbs?|bare|roots?|x)$/;
/** Words about the plant that is on sale, which make no plant of their own: "shade tree", "2 ft tall". */
const ABOUT = /^(?:tall|wide|high|height|width|zones?|usda|hardy|hardiness|shade|sun|full|part|partial|flowering|blooming|climbing|deciduous|ornamental|privacy|fast|growing|grower|fruit|fruiting|outdoor|indoor|garden|landscape|landscaping|ground|cover|groundcover|dwarf|mature|established|healthy|starter|nursery|grown|container|containers|pack|each|per|for|sale|free|shipping|ships?|shipped|now|your|yard|to|of|in|a|an|beautiful|showy|fragrant|deer|resistant|drought|tolerant|low|maintenance|easy|care|and|with|green|red|white|pink|purple|blue|yellow|orange|foliage|flowers?|blooms?|blossoms?|leaf|leaves|fall|spring|summer|winter|color|colour)$/;
/** Words a shop puts in front of any plant. */
const SHOP_WORDS = /^(?:live|fresh|organic|potted|plants?|large|small|big|young|rare|perennial|annual|evergreen|the|new)$/;
/** The words of a part that could name something: no sizes, no shop words, nothing about the plant on sale. */
export const naming = (part: string): string[] => plainLetters(part).split(/[^\p{L}]+/u).filter((w) => w && !SHOP_WORDS.test(w) && !SIZE_WORD.test(w) && !ABOUT.test(w));

/** Latin words that are also sold as a variety's name ("Variegata"). They speak against a plant only when its genus has a species called that. */
const VARIETY_LATIN = /^(?:variegat|alb|nan|compact|aure|rose|rubr|superb|grandiflor|gracillim|zebrin|purpure|atropurpure|pendul|glauc|erect|fastigiat|plen|flore|major|minor|maxim|splenden|elegan|magnific|robust|prostrat)(?:a|us|um|is|e|s|i|ior|iu)?$/;
const LATIN_END = /(?:ensis|ense|oides|folia|folium|folius|ata|atum|atus|osa|osum|osus|ica|icum|icus|ana|anum|anus|ina|inum|inus|ii|ella|ellum|escens|ifera|iferum|ulata|ulatum)$/;
/** Everyday names that a list prints beside its plant and that my names data doesn't have. The AI may not say which plant they mean. */
const LIST_PRINTS = /\b(?:thorny acacias?|gum arabic trees?|swamp morning[\s-]?glor(?:y|ies)|exotic bur[\s-]?reeds?|three[\s-]cornered jacks?|devil thorns?|giant sensitive[\s-]?plants?|(?:apricot|one[\s-]?leaf|two[\s-]?leaf|red|yellow) cape[\s-]?tulips?|(?:marine|slender) naiads?|(?:little )?floating hearts?|water clovers?|kapok trees?|mile[\s-]a[\s-]minute weeds?|wand loosestrifes?|black swallow[\s-]?worts?|asiatic dewflowers?|wart[\s-]?removing herbs?)\b/u;
/** Letters that aren't ours. They may look like ours ("Bսrning" with an Armenian u), or name a plant I can't read. */
const STRUCK = /\p{L}[\u0334-\u0338\u20d2\u20d3\u20e5\u20e6\u20ea\u20eb]/u; // a line through a letter says the word doesn't count
const oddLetters = (title: string): boolean => STRUCK.test(title.normalize("NFKD")) || title.normalize("NFKD").split(/[^\p{L}\p{M}]+/u).some((w) => !/^[a-zæœøßłðþ\p{M}]*$/iu.test(w));

export type Against = "mixed_letters" | "about_something_else" | "could_be_listed" | "another_kind" | "other_species_word" | "other_genus" | "other_group" | "second_plant" | "goods";

const latinWords = (name: string): string[] => plainLetters(name).replace(/[×✕]/g, " ").split(/[^\p{L}-]+/u).filter((w) => w.length > 2);
const epithetsKept = new WeakMap<NameIndex, Set<string>>();
/** Every species word in the USDA list. */
function epithetsOf(index: NameIndex): Set<string> {
  const all = epithetsKept.get(index) ?? new Set([...index.species.values()].flatMap((s) => [...s]));
  epithetsKept.set(index, all);
  return all;
}

/** The plants a printed Latin name means. When it is some plant's current name, it no longer means the plants that once had it. A kind's name counts in full: "Festuca rubra arctica". */
function latinMeans(title: string, index: NameIndex): Taxon[][] {
  const typed = plainLetters(title).replace(/[×✕]/g, " x ").split(/[^\p{L}-]+/u).filter(Boolean);
  const named = (name: string): Taxon[] => {
    const key = normalizeKey(name), hits = index.sciKeys.has(key) ? (index.byKey.get(key) ?? []).filter((h) => h.kind !== "common") : [], now = hits.filter((h) => h.kind === "accepted");
    return (now.length ? now : hits).map((h) => h.taxon);
  };
  return typed.flatMap((genus, i) => {
    if (!index.species.has(genus)) return [];
    const crossed = typed[i + 1] === "x", at = i + (crossed ? 2 : 1), species = typed[at];
    if (!species) return [];
    const heads = [`${genus} ${species}`, `${genus} ×${species}`, `${genus} x ${species}`], isRank = /^(?:var|ssp|subsp|f)$/.test(typed[at + 1] ?? ""), kind = typed[at + (isRank ? 2 : 1)];
    const longer = kind ? heads.flatMap((h) => [`${h} ${kind}`, `${h} var. ${kind}`, `${h} subsp. ${kind}`, `${h} ssp. ${kind}`, `${h} f. ${kind}`]).flatMap(named) : [];
    const found = longer.length ? longer : heads.flatMap(named);
    return found.length ? [[...new Set(found)]] : [];
  });
}

/** A size, a count or a price of its own: "1 gal", "2 x", "$4.99". */
const OWN_SIZE = /\$\s?\d|\d\s*(?:x\b|-?\s*(?:gal|gallons?|qt|quarts?|pack|packs|count|ct|plugs?|seeds?|bulbs?|inch|in|ft|cm)\b)/i;
/**
 * "Chinese chestnut - Crimson Pygmy barberry": a part of its own with another group's word in it and no name of this plant. The other plant may be the banned one.
 * "Eastern redbud 1 gal, dog strangling vine 1 gal": two parts that each have a name and a size are two things, whatever the second one is.
 */
function hasSecondPlant(title: string, plant: Taxon, isOther: (word: string) => boolean, index: NameIndex): boolean {
  const parts = title.split(PART).filter((p) => /\p{L}/u.test(p));
  if (parts.filter((p) => OWN_SIZE.test(p) && naming(p).length).length > 1) return true;
  return parts.length > 1 && parts.some((p) => wordsOf(p).some(isOther) && !holdsNameOf(p, plant, index));
}

/** The first thing in the title that speaks against this plant, or null. */
export function titleAgainst(title: string, plant: Taxon, index: NameIndex, listed: Listed): Against | null {
  if (oddLetters(title)) return "mixed_letters";
  if (OTHER_THING.test(title)) return "about_something_else";
  if (LIST_PRINTS.test(plainLetters(title))) return "could_be_listed";
  const ownWords = new Set([plant.accepted_name, ...plant.synonyms, ...plant.common_names].flatMap(wordsOf));
  if (listed.has(plant.usda_symbol) && wordsOf(title).some((w) => OTHER_KIND.test(w) && !ownWords.has(w))) return "another_kind";
  // "Kudzu Killer Spray". The AI says so too, but it isn't left to the AI alone. A plant's own name may hold such a word: "paper mulberry", "tea".
  if ([...plainLetters(title).matchAll(new RegExp(GOODS.source, "gi"))].some((m) => !wordsOf(m[0]).every((w) => ownWords.has(w)))) return "goods";
  const { known, genera } = nameWords(index), epithets = epithetsOf(index), typed = latinWords(title), everyday = (w: string) => known.has(single(w)) || ORDINARY.has(single(w));
  const names = [plant.accepted_name, ...plant.synonyms].map(latinWords), genus = names[0][0], ownGenera = new Set(names.map((n) => n[0])), own = names.flatMap((n) => n.slice(1));
  const isOwn = (w: string) => own.some((o) => sameLatin(w, o)), hasSpecies = typed.some((w, i) => names.some((n) => n[1] !== undefined && sameLatin(w, n[1]) && (!index.species.has(w) || typed[i - 1] === n[0])));
  const inGenus = (w: string) => [...(index.species.get(genus) ?? [])].some((s) => sameLatin(w, s));

  // "Salvinia natans" is that plant's name today, and another one's old name. An old name two plants had doesn't say which one it is.
  const isKin = (t: Taxon) => t.usda_symbol === plant.usda_symbol || t.accepted_name.startsWith(`${plant.accepted_name} `) || plant.accepted_name.startsWith(`${t.accepted_name} `);
  if (latinMeans(title, index).some((plants) => !plants.some(isKin) || !plants.every(isKin))) return "other_species_word";

  // `hasSpecies`: a word that is a genus too ("Leucanthemum") is a species word only right after its own genus.
  // "Acer griseum": the word after a genus is a species word, so the plant must have it too.
  for (const [i, w] of typed.entries()) {
    const next = typed[i + 1];
    if (!index.species.has(w) || !next || everyday(next) || isOwn(next)) continue;
    if (VARIETY_LATIN.test(next) ? inGenus(next) : epithets.has(next) || LATIN_END.test(next)) return "other_species_word";
  }
  if (!hasSpecies && typed.some((w) => !everyday(w) && !isOwn(w) && !ownGenera.has(w) && !VARIETY_LATIN.test(w) && inGenus(w))) return "other_species_word";
  if (typed.some((w) => index.species.has(w) && !everyday(w) && !ownGenera.has(w) && !isOwn(w))) return "other_genus";
  // "Compact Barberry" is no Weigela: another group's word, and no name of this plant.
  const isOther = (w: string) => genera.has(w) && !genera.get(w)!.has(genus) && !ownWords.has(w) && !ORDINARY.has(w);
  if (wordsOf(title).some(isOther) && !holdsNameOf(title, plant, index)) return "other_group";
  return hasSecondPlant(title, plant, isOther, index) ? "second_plant" : null;
}
