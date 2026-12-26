/**
 * What the title itself says against the AI's plant. The AI may fill in what a title leaves open, but it may never go against a word that is
 * printed there, and it may never pick an unlisted plant when the title could just as well mean a listed one.
 */
import { type NameIndex } from "../match";
import type { Taxon } from "../schema";
import { forwards, nameWords, ORDINARY, plainLetters, sameLatin, single, usdaPlant, wordsOf, type Listed } from "./name-words";

/** Things sold for a plant, or made to look like one. "Vase-shaped" and "ground cover" are about real plants, so "vase" alone counts and "cover" doesn't. */
export const GOODS = new RegExp(`\\b(?:${`fertilizers? art artificial assortment blankets? books? bouquet candles? canvas cards? collection control crochet curtains? decals? decor decorations? doormats? dried
earrings? extract fabric fake faux feed figurines? food furniture garlands? gloves? herbicides? hood(?:y|ie|ies) jam jelly jewelry killers? kits? lotion lumber mix mugs? mulch necklaces? oil ornaments? paintings? pendants? perfume
pillows? planters? plastic posters? preserved prints? pruners? puzzles? remover rugs? scar(?:f|ves) shears shirts? signs? silk soap socks? soil spray stands? statues? stencils? stickers? storage sweaters? sweatshirts? syrup tea tools?
totes? toys? vases?(?![-\\s]*shaped) wallpaper weaving wreaths?`.split(/\s+/).join("|")}|variety pack|cutting boards?)\\b`, "i");
/** The title says it is about something else than the plant it names: "not English ivy", "English ivy alternative", "looks like English ivy". "Fern-like" says how a plant looks. */
export const OTHER_THING = /\b(?:alternatives?|replac(?:e|es|ing|ements?)|substitutes?|instead|look[- ]?a?likes?|unlike|resembl(?:es?|ing)|similar|mistaken|confused|companions?|pairs? (?:\w+ )?with|not|non|never|isn['’]?t|aren['’]?t)\b|(?<![-\p{L}])like\b|\brather than\b/iu;
/** Words for another kind of a listed plant, one a list may leave out or never meant. */
const OTHER_KIND = /^(?:native|american|sterile|seedless|noninvasive)$/;
const JOINS = /[&+,;/|]|\b(?:and|or|with|plus|vs|versus)\b/i;
/** Where one plant's words may stop and another's start. */
const PARTS = /[&+,;/|()[\]•·]|\s[-–—]+\s|\b(?:and|or|with|plus|vs|versus)\b/i;
/** Sizes and counts: "1 gal", "3 pack". */
const SIZE_WORD = /^(?:gal|gallons?|qt|quarts?|pint|pot|pots|inch|inches|in|ft|feet|cm|pack|packs|count|ct|plugs?|trees?|shrubs?|bush|bushes|vines?|seeds?|seedlings?|bulbs?|bare|roots?|x)$/;
/** Words a shop puts in front of any plant. */
const SHOP_WORDS = /^(?:live|fresh|organic|potted|plants?|large|small|big|young|rare|perennial|annual|evergreen|the|new)$/;
/** Latin words that are also sold as a variety's name ("Variegata"). They speak against a plant only when its genus has a species called that. */
const VARIETY_LATIN = /^(?:variegat|alb|nan|compact|aure|rose|rubr|superb|grandiflor|gracillim|zebrin|purpure|atropurpure|pendul|glauc|erect|fastigiat|plen|flore|major|minor|maxim|splenden|elegan|magnific|robust|prostrat)(?:a|us|um|is|e|s|i|ior|iu)?$/;
const LATIN_END = /(?:ensis|ense|oides|folia|folium|folius|ata|atum|atus|osa|osum|osus|ica|icum|icus|ana|anum|anus|ina|inum|inus|ii|ella|ellum|escens|ifera|iferum|ulata|ulatum)$/;

export type Against = "mixed_letters" | "goods" | "about_something_else" | "another_kind" | "other_species_word" | "other_genus" | "other_everyday_name" | "two_plants" | "could_be_listed" | "only_a_group_word";

const latinWords = (name: string): string[] => plainLetters(name).replace(/[×✕]/g, " ").split(/[^\p{L}-]+/u).filter((w) => w.length > 2);

/** `listedBy`: a genus or a naming word ("maple") that a plant on my lists goes by. */
interface Latin { epithets: Set<string>; listedBy: Set<string> }
const kept = new WeakMap<NameIndex, Map<Listed, Latin>>();
function latinOf(index: NameIndex, listed: Listed): Latin {
  const mine = kept.get(index) ?? new Map<Listed, Latin>();
  kept.set(index, mine);
  const old = mine.get(listed);
  if (old) return old;
  const listedBy = new Set<string>();
  for (const symbol of listed) {
    const t = index.bySymbol.get(symbol);
    if (!t) continue;
    const naming = t.common_names.map((n) => wordsOf(forwards(n)).at(-1)).filter((w): w is string => w !== undefined && !ORDINARY.has(w));
    for (const w of new Set([...[t.accepted_name, ...t.synonyms].map((n) => single(latinWords(n)[0])), ...naming])) listedBy.add(w);
  }
  const made = { epithets: new Set([...index.species.values()].flatMap((s) => [...s])), listedBy };
  mine.set(listed, made);
  return made;
}

/** A part of the title that is only another plant's one-word name: the second half of "Eastern redbud 1 gal, holly 1 gal". */
function namesOtherAlone(title: string, isKin: (t: Taxon) => boolean, ownGenera: ReadonlySet<string>, index: NameIndex): boolean {
  const { genera } = nameWords(index), parts = title.split(PARTS).map((p) => plainLetters(p).split(/[^\p{L}]+/u).filter((w) => w && !SHOP_WORDS.test(w) && !SIZE_WORD.test(w)));
  return parts.filter((p) => p.length).length > 1 && parts.some((p) => {
    if (p.length !== 1) return false;
    const w = p[0], hits = [w, single(w), w.replace(/s$/, "")].flatMap((k) => index.byKey.get(k) ?? []), group = genera.get(single(w));
    if (ownGenera.has(w) || (group && [...ownGenera].some((g) => group.has(g)))) return false;
    return group !== undefined || index.species.has(w) || (hits.length > 0 && !hits.some((h) => isKin(h.taxon)));
  });
}

/** The first thing in the title that speaks against this plant, or null. */
export function titleAgainst(title: string, plant: Taxon, index: NameIndex, listed: Listed): Against | null {
  if (title.normalize("NFKD").split(/[^\p{L}\p{M}]+/u).some((w) => /\p{Script=Latin}/u.test(w) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(w))) return "mixed_letters";
  if (GOODS.test(title)) return "goods";
  if (OTHER_THING.test(title)) return "about_something_else";
  const ownWords = new Set([plant.accepted_name, ...plant.synonyms, ...plant.common_names].flatMap(wordsOf));
  if (listed.has(plant.usda_symbol) && wordsOf(title).some((w) => OTHER_KIND.test(w) && !ownWords.has(w))) return "another_kind";
  const { known, genera } = nameWords(index), { epithets, listedBy } = latinOf(index, listed), typed = latinWords(title), everyday = (w: string) => known.has(single(w)) || ORDINARY.has(single(w));
  const names = [plant.accepted_name, ...plant.synonyms].map(latinWords), genus = names[0][0], ownGenera = new Set(names.map((n) => n[0])), own = names.flatMap((n) => n.slice(1));
  const isOwn = (w: string) => own.some((o) => sameLatin(w, o)), hasSpecies = typed.some((w, i) => names.some((n) => n[1] !== undefined && sameLatin(w, n[1]) && (!index.species.has(w) || typed[i - 1] === n[0])));
  const inGenus = (w: string) => [...(index.species.get(genus) ?? [])].some((s) => sameLatin(w, s));

  // `hasSpecies`: a word that is a genus too ("Leucanthemum") is a species word only right after its own genus.
  // "Acer griseum": the word after a genus is a species word, so the plant must have it too.
  for (const [i, w] of typed.entries()) {
    const next = typed[i + 1];
    if (!index.species.has(w) || !next || everyday(next) || isOwn(next)) continue;
    if (VARIETY_LATIN.test(next) ? inGenus(next) : epithets.has(next) || LATIN_END.test(next)) return "other_species_word";
  }
  if (!hasSpecies && typed.some((w) => !everyday(w) && !isOwn(w) && !ownGenera.has(w) && !VARIETY_LATIN.test(w) && inGenus(w))) return "other_species_word";
  if (typed.some((w) => index.species.has(w) && !everyday(w) && !ownGenera.has(w) && !isOwn(w))) return "other_genus";

  // "Boston ivy" is a whole name of its own, so it isn't English ivy.
  const words = plainLetters(title).split(/[^\p{L}-]+/u).filter(Boolean), latinInTitle = typed.some((w, i) => typed[i + 1] !== undefined && usdaPlant(`${w} ${typed[i + 1]}`, index)?.usda_symbol === plant.usda_symbol);
  const kin = (t: Taxon) => t.usda_symbol === plant.usda_symbol || t.accepted_name.startsWith(`${plant.accepted_name} `) || plant.accepted_name.startsWith(`${t.accepted_name} `);
  let ownName = false;
  const ownAt = new Set<number>(), others: number[][] = [];
  for (let from = 0; from < words.length; from++) for (let n = 1; n <= 4 && from + n <= words.length; n++) {
    const run = words.slice(from, from + n), at = run.map((_, i) => from + i), hits = [run.join(" "), [...run.slice(0, -1), single(run[n - 1])].join(" "), run.join(" ").replace(/s$/, "")].flatMap((k) => index.byKey.get(k) ?? []);
    if (!hits.length) continue;
    if (!hits.some((h) => kin(h.taxon))) { if (n > 1) others.push(at); continue; }
    // "Willow" is the whole group's name, and "water cabbage" may be another plant than cabbage.
    const alone = () => hits.every((h) => kin(h.taxon) && h.taxon.accepted_name.includes(" ")) && !index.species.has(words[from]) && !(from > 0 && known.has(single(words[from - 1])) && !SHOP_WORDS.test(words[from - 1]));
    if (n > 1 || alone()) ownName = true;
    for (const i of at) ownAt.add(i);
  }
  // Written backwards in the data ("knapweed, spotted"), or typed as two words ("butter cup").
  const run = wordsOf(title), has = (name: string[]) => name.length > 1 && ` ${run.join(" ")} `.includes(` ${name.join(" ")} `);
  ownName ||= plant.common_names.some((c) => has(wordsOf(c)) || has(wordsOf(forwards(c))) || (!/[\s,-]/.test(c) && run.some((w, i) => run[i + 1] !== undefined && w + run[i + 1] === single(plainLetters(c)))));
  if (others.length && !ownName && !latinInTitle) return "other_everyday_name";
  if (JOINS.test(title) && others.some((at) => !at.some((i) => ownAt.has(i)))) return "two_plants";
  if (namesOtherAlone(title, kin, ownGenera, index)) return "two_plants";
  if (JOINS.test(title) && wordsOf(title).some((w) => { const g = genera.get(w); return g && !ORDINARY.has(w) && ![...ownGenera].some((o) => g.has(o)); })) return "two_plants";

  // Neither a species word nor a whole name of the plant. A naming word alone ("maple", "elder") is in too many plants' names, and one of them may be
  // a listed plant my data doesn't have that name for. Its genus is enough only when no listed plant is in it, and the plant isn't listed itself.
  if (!hasSpecies && !ownName) {
    if (listed.has(plant.usda_symbol) || !typed.some((w) => ownGenera.has(w))) return "only_a_group_word";
    if ([genus, ...typed, ...wordsOf(title)].some((w) => listedBy.has(single(w)))) return "could_be_listed";
  }
  return null;
}
