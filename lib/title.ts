/** Reads the shop words around a plant name ("Potted …", "… / tag: … / local pickup"). Pure words and spelling, no plant data. */
import { normalizeKey } from "./clean";

/** Selling phrases that end a name. They go before single words are looked at, because "stock" and "root" alone can be part of a name. */
const PHRASE = /\b(?:in stock|local pickup|free shipping|bare[ -]?roots?|(?:botanical|scientific|latin|common|plant) name|(?:(?:usda|hardiness|growing) )*zones? ?\d+[ab]?(?: ?[-–] ?\d+[ab]?)?)\b/gi;
const SEPARATOR = /[/•·—–|;:()[\]{}+*&]|(?:^|\s)-+(?=\s|$)/;
/** Words that say how a plant is sold, never which plant it is. Left out on purpose: "native", "hardy", "dwarf", "no", "or", "with". */
const SELLING = new Set(("pot pots potted gal gallon gallons qt quart quarts pt in inch inches cm mm ft foot feet pack packs pk container containers trade size "
  + "starter starters plug plugs liner liners rooted cell cells tray trays trellis single unit units listing plant plants live tag tags reads label labeled botanical "
  + "retail nursery seedling seedlings cutting cuttings one each ea sale").split(" "));
/** Words for the kind of plant. After a name they add nothing ("Norway maple tree"); before one they may ("tree peony"). */
const TYPE = new Set("tree trees shrub shrubs vine vines hedge seed seeds bulb bulbs".split(" "));

const partsOf = (word: string) => normalizeKey(word).split(" ").filter(Boolean);
export const isShopWord = (word: string): boolean => partsOf(word).every((p) => SELLING.has(p) || /^\d+$/.test(p));
const isTypeWord = (word: string): boolean => partsOf(word).every((p) => TYPE.has(p));

/** The title cut at its separators, as words in the shopper's spelling. Pieces with only shop words are left out. */
export function titlePieces(text: string): string[][] {
  return text.replace(PHRASE, " | ").split(SEPARATOR).map((p) => p.split(/\s+/).filter((w) => normalizeKey(w)))
    .filter((words) => !words.every((w) => isShopWord(w) || isTypeWord(w)));
}

/** The words without the shop words at either end. Stops as soon as the rest is a known name, so "mimosa tree" keeps its "tree". */
export function trimShopWords(words: string[], isName: (text: string) => boolean = () => false): string[] {
  let [from, to] = [0, words.length];
  const known = () => isName(words.slice(from, to).join(" "));
  while (from < to && !known() && isShopWord(words[from])) from++;
  while (to > from && !known() && (isShopWord(words[to - 1]) || isTypeWord(words[to - 1]))) to--;
  return words.slice(from, to);
}

const MIN_TYPO_LETTERS = 5;
/**
 * True when one letter was dropped, added or swapped with its neighbor ("saalicaria"), and the first letter is the same. A changed letter
 * doesn't count: inside a genus that is often another plant (Cirsium hallii and hillii). In USDA's whole list only 7 pairs of plants in one
 * genus are this close by a dropped or added letter, and 45 by a changed one.
 */
export function isSlip(typed: string, right: string): boolean {
  if (typed[0] !== right[0] || Math.min(typed.length, right.length) < MIN_TYPO_LETTERS) return false;
  let i = 0;
  while (i < typed.length && typed[i] === right[i]) i++;
  if (typed.length === right.length + 1) return typed.slice(i + 1) === right.slice(i);
  if (typed.length + 1 === right.length) return typed.slice(i) === right.slice(i + 1);
  return typed.length === right.length && i + 1 < typed.length && typed[i] === right[i + 1] && typed[i + 1] === right[i] && typed.slice(i + 2) === right.slice(i + 2);
}

/** Marks that part two plants in a title. A dash doesn't always: "Crimson Pygmy - Japanese Barberry" is one. */
export const SPLITS_PLANTS = /[/|;+&•·]/;
const OTHER_THING = /\b(?:alternatives?|replacements?|substitutes?|instead|look[ -]?a?likes?|fake|faux|artificial)\b/i;
/** Words in front of a common name that say the title is about something else ("alternative to …", "Norway maple or …", "stand for …"). */
export const meansOtherBefore = (words: string): boolean =>
  OTHER_THING.test(words) || /\b(?:not|non|spp?)\b/i.test(words) || /\b(?:and|or|no|to|than|for|with|from|like|vs|versus)\.?$/i.test(words.trim());
/**
 * The same after a Latin name: a stand-in, a second plant ("and Ilex verticillata"), or a cross with another species ("x scandens").
 * Quoted cultivars are already out of the words, so "'Compactus' and 'NCEA1' 2 pack" is only "and 2 pack" here, and that is one plant.
 */
export function meansOtherAfter(words: string): boolean {
  const joined = /^(?:and|or|vs|versus)\b\.?(.*)$/i.exec(words.trim());
  return OTHER_THING.test(words) || /^[x×]\s+[a-z]/.test(words.trim())
    || (!!joined && trimShopWords(joined[1].split(/\s+/).filter(Boolean)).some((w) => /^[a-z]{3,}$/i.test(w)));
}

/** Every typo isSlip would read as this word: one letter dropped, swapped or (any letter) added, after the first. */
export function slipsOf(word: string): Set<string> {
  const out = new Set<string>();
  for (let i = 1; i <= word.length; i++) {
    if (i < word.length) out.add(word.slice(0, i) + word.slice(i + 1));
    if (i + 1 < word.length) out.add(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2));
    for (const c of "abcdefghijklmnopqrstuvwxyz") out.add(word.slice(0, i) + c + word.slice(i));
  }
  out.delete(word);
  return new Set([...out].filter((typed) => isSlip(typed, word)));
}
