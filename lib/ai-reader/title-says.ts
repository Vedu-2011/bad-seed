/**
 * What the title itself says against the AI's plant. The AI may fill in what a title leaves open, but it may never go against a word that is
 * printed there, and it may never pick an unlisted plant when the title could just as well mean a listed one.
 */
import { type NameIndex } from "../match";
import type { Taxon } from "../schema";
import { COMMON_WORD_GENERA, forwards, nameWords, oneSlip, ORDINARY, plainLetters, single, usdaPlant, wordsOf, type Listed } from "./name-words";

/** Things sold for a plant, or made to look like one. */
export const GOODS = /\b(?:fertilizers?|art|artificial|assortment|books?|bouquet|candles?|cards?|collection|control|dried|extract|fabric|fake|faux|feed|food|garlands?|gloves?|herbicides?|killers?|kits?|mix|mugs?|mulch|oil|plastic|posters?|preserved|prints?|pruners?|remover|shears|shirts?|silk|soap|soil|spray|stencils?|stickers?|syrup|tea|tools?|variety pack|wallpaper|wreaths?)\b/i;
const JOINS = /[&+]|\b(?:and|or|with|plus|vs|versus)\b/i;
/** Latin words that are also sold as a variety's name ("Variegata"). They speak against a plant only when its genus has a species called that. */
const VARIETY_LATIN = /^(?:variegat|alb|nan|compact|aure|rose|rubr|superb|grandiflor|gracillim|zebrin|purpure|atropurpure|pendul|glauc|erect|fastigiat|plen|flore|major|minor|maxim|splenden|elegan|magnific|robust|prostrat)(?:a|us|um|is|e|s|i|ior|iu)?$/;
const LATIN_END = /(?:ensis|ense|oides|folia|folium|folius|ata|atum|atus|osa|osum|osus|ica|icum|icus|ana|anum|anus|ina|inum|inus|ii|ella|ellum|escens|ifera|iferum|ulata|ulatum)$/;

export type Against = "mixed_letters" | "goods" | "other_species_word" | "other_genus" | "other_everyday_name" | "two_plants" | "could_be_listed" | "only_a_group_word";

const stem = (w: string): string => w.replace(/(?:us|um|is|ae|ii|[aeiu])$/, "");
const sameLatin = (a: string, b: string): boolean => a === b || oneSlip(a, b) || (stem(a).length > 3 && stem(a) === stem(b));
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

/** The first thing in the title that speaks against this plant, or null. */
export function titleAgainst(title: string, plant: Taxon, index: NameIndex, listed: Listed): Against | null {
  if (title.normalize("NFKD").split(/[^\p{L}\p{M}]+/u).some((w) => /\p{Script=Latin}/u.test(w) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(w))) return "mixed_letters";
  if (GOODS.test(title)) return "goods";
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
  let ownName = false, otherName = false;
  for (let from = 0; from < words.length; from++) for (let n = 1; n <= 4 && from + n <= words.length; n++) {
    const run = words.slice(from, from + n), hits = [run.join(" "), [...run.slice(0, -1), single(run[n - 1])].join(" "), run.join(" ").replace(/s$/, "")].flatMap((k) => index.byKey.get(k) ?? []);
    if (!hits.length) continue;
    if (hits.some((h) => kin(h.taxon))) { if (n > 1 || (hits.every((h) => kin(h.taxon)) && !index.species.has(words[from]))) ownName = true; } else if (n > 1) otherName = true;
  }
  if (otherName && !ownName && !latinInTitle) return "other_everyday_name";
  if (JOINS.test(title) && wordsOf(title).some((w) => { const g = genera.get(w); return g && !ORDINARY.has(w) && g.size <= COMMON_WORD_GENERA && ![...ownGenera].some((o) => g.has(o)); })) return "two_plants";

  // Only a genus or a group word ("maple"). The title doesn't say which plant it is, so the AI may not choose one my lists carry, and may not
  // choose another one either when a listed plant is in that genus or goes by that word: that would make up a warning, or hide one.
  if (!hasSpecies && !ownName) {
    if (listed.has(plant.usda_symbol)) return "only_a_group_word";
    if ([genus, ...typed, ...wordsOf(title)].some((w) => listedBy.has(single(w)))) return "could_be_listed";
  }
  return null;
}
