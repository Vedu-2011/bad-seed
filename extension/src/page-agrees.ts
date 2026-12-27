/** The page an AI answer lands on. The AI only read the title, so its plant counts only if nothing else the page says about the product speaks against it. */
import { oneLine, tooLong, unmarked } from "../../lib/ai-reader/ask";
import { forwards, holdsNameOf, namesListedOther, ORDINARY, single, wordsOf, type Listed } from "../../lib/ai-reader/name-words";
import { GOODS, naming, OTHER_THING, titleAgainst } from "../../lib/ai-reader/title-says";
import type { NameIndex } from "../../lib/match";
import type { Taxon } from "../../lib/schema";
import { namesThis, type ShopRead } from "./printed-name";

/** Names of a field that says what kind of thing is for sale. */
const KIND = "(?:(?:product|item) )?(?:type|category|material|format|item|kind)s?", KIND_LABEL = new RegExp(`^\\s*${KIND}\\s*[:–—-]\\s*`, "i"), KIND_ALONE = new RegExp(`^\\s*${KIND}\\s*:?\\s*$`, "i");
/** A line that says it is no plant. "Not artificial" says the opposite. */
const NO_PLANT = /(?:\bnot|n['’]t|\bno|\bnon)[\s-]+(?:an? )?(?:actual |real |true |living |live )*(?:plants?|trees?|shrubs?|vines?|flowers?|live|living|real)\b|\b(?:faux|artificial|fake|imitation|replicas?|lifelike|life-like)\b|\b(?:plastic|silk|fabric|paper) (?:leaves|flowers?|plants?|vines?|trees?|stems?)\b|^\W*silk (?!trees?\b)|\bmade (?:of|from|out of) (?:plastic|silk|fabric|paper|wood|metal|resin)\b/i;
const IS_REAL = /\bnot (?:an? )?(?:artificial|fake|faux|plastic|imitation|silk)\b/gi;
/** Words around a product's name in a share title. */
const SELLING = /\b(?:buy|online|shop|order|get|only|best|our|home|page)\b/giu;
/** Things made of or named after a plant. In a short line or a heading they say what is for sale. "Picture shows a grown tree" is about the photo. */
const THINGS = "cutting boards?|boards?|planks?|flooring|veneers?|lumber|plywood|firewood|guitars?|(?:framed|wall|canvas) pictures?|pictures? (?:frames?|of)|posters?|canvas|prints?|wall art|wallpaper|stickers?|decals?|necklaces?|earrings|enamel pins?|t-?shirts?|mugs?|figurines?|ornaments?|candles?|syrup|puzzles?|(?:throw )?pillows?|blankets?|(?:area )?rugs?|towels?|coasters?|curtains?|tapestry|soaps?|herbal teas?|tea bags?|table lamps?|garlands?|bookmarks?|keychains?|notebooks?|aprons?|essential oils?|perfumes?|home decor|fertilizer (?:spikes?|sticks?|pellets?)|tablecloths?|(?:garden|metal) stakes?|(?:silver|gold|metal) rings?|(?:turned|serving|salad|wood(?:en)?) bowls?|digital (?:download|file)s?|(?:dried|preserved|pressed) (?:leaf|leaves|flowers?|petals?)";
export const THING = new RegExp(`\\b(?:${THINGS})\\b`, "i"), SHORT = 70;
/** "This hand-poured candle", "Each cutting board": the thing itself is what is sold. */
const SOLD_THING = new RegExp(`^\\W*(?:this|these|each|our|your|the|a|an|one)\\s+(?:[\\w-]+\\s+){0,3}(?:${THINGS})\\b`, "i");
/** A button, and lines about what people do with the plant. */
const NOT_SOLD = /^\W*(?:(?:sold|comes?|ships?|shipped|wrapped|packed) (?:in|with)\b|print(?: this)?(?: page| label)?\W*$|(?:makes?|hang|free|add|its|the (?:wood|sap))\b)/i;
/** "Material:" says what a made thing is made of. A living plant has none, unless the shop writes just that. */
const MATERIAL = /^\s*materials?\s*(?:[:–—-]\s*|$)/i, ALIVE = /\b(?:live|living|plants?|trees?|shrubs?|vines?|seeds?|bulbs?|bare ?root|natural|n\/?a)\b/i;
/** A cell that says only "Plant" has the plant's name next to it. */
const PLANT_CELL = /^\s*(?:plant|tree|shrub|vine)\s*:?\s*$/i;
const COMMON_NAME = /^\s*(?:common|plant|english|local)(?: or [a-z]+)? names?\s*[:–—-]?\s*/i;
/** Another plant's name in a sentence like this is only a comparison or a neighbor. */
const COMPARES = /\b(?:unlike|than|like|with|near|beside|under|similar|ahead|before|after|other|others|instead|while|stays?|goes|smaller|bigger|larger|taller|shorter|faster|slower|earlier|later|both)\b/i;
/** A sentence that says what is in the pot. */
const CLAIMS = /\b(?:this|it|that|which|here|inside|(?:tree|plant|shrub|vine) in (?:this|the|your) \w+)\s+(?:is|are|was)\b|\b(?:you|you['’]ll|we|i|we['’]ll|i['’]ll)\s+(?:will\s+)?(?:receive|get|gets|ship|send|sell)\b|\b(?:sold|labell?ed|known|shipped|listed) as\b|\bships?\b|\b(?:correct|real|true) name\b|\bcalled\b/i;
const nameWords = (text: string): string[] => wordsOf(text).filter((w) => !ORDINARY.has(w));
/** A long text is read sentence by sentence, so words from two sentences don't make one name. */
const sentences = (line: string): string[] => line.split(/(?<=[.!?;•·|])\s+/u);
/** Longer than any paragraph a shop writes. What I can't check in full can't agree. */
const MAX_TEXT = 6_000;

const isThing = (value: string): boolean => GOODS.test(value) || THING.test(value) || /\bwood(?:en)?\b/i.test(value);
const saysNoPlant = (line: string): boolean => NO_PLANT.test(line.replace(IS_REAL, " "));

/** The everyday names of plants that aren't on any list, one per line. The extension leaves them out of its plant data, so they come on their own. */
export const everydayNames = (names: string[]): string[] => [...new Set(names.map((n) => wordsOf(forwards(n))).filter((w) => w.length > 1 && w.length < 6 && !w.every((x) => ORDINARY.has(x))).map((w) => w.join(" ")))];
/** True when the text holds a whole everyday name of another plant, outside this plant's own names and the title's. */
function namesAnother(text: string, own: ReadonlySet<string>, others: ReadonlySet<string>): boolean {
  if (!others.size) return false;
  return text.split(/[^\p{L}\p{M}\s'’-]+/u).map(wordsOf).some((words) => {
    const mine = new Set<number>(), hits: number[][] = [];
    for (let from = 0; from < words.length; from++) for (let n = 1; n < 6 && from + n <= words.length; n++) {
      const run = words.slice(from, from + n).join(" "), at = Array.from({ length: n }, (_, i) => from + i);
      if (own.has(run)) for (const i of at) mine.add(i);
      else if (n > 1 && others.has(run)) hits.push(at);
    }
    return hits.some((at) => !at.every((i) => mine.has(i)));
  });
}

/** Can this plant be the answer on this page? `listing`: the title the AI read. `others`: see `everydayNames`. */
export function pageAgrees({ name, printed = [], said = [], titles = [] }: ShopRead, listing: string, plant: Taxon, index: NameIndex, listed: Listed, others: ReadonlySet<string> = new Set()): boolean {
  // The page can give me a name that isn't in the title the AI read. If it holds a listed plant's name, or is too long to check, the warning stays.
  if (tooLong(name) || namesListedOther(unmarked(name), plant, index, listed)) return false;
  if (!printed.every((names) => names.some((p) => namesThis(p, plant, index)))) return false;
  if (said.some((line) => line.length > MAX_TEXT)) return false;
  const pieces = said.flatMap(sentences).filter((s) => !NOT_SOLD.test(s));
  if (said.some((line) => saysNoPlant(line) || (line.length < SHORT && THING.test(line) && !NOT_SOLD.test(line))) || pieces.some((s) => SOLD_THING.test(s))) return false;
  const valueAt = (i: number, label: RegExp): string => said[i].replace(label, "").trim() || (said[i + 1] ?? "");
  if (said.some((line, i) => (KIND_LABEL.test(line) && isThing(valueAt(i, KIND_LABEL))) || (KIND_ALONE.test(line) && isThing((said[i + 1] ?? "").replace(/^\s*:/, ""))))) return false;
  if (said.some((line, i) => MATERIAL.test(line) && !ALIVE.test(valueAt(i, MATERIAL)))) return false;
  // "Common Name: Katsura" has to share a naming word with the title or the plant's name, also when my data doesn't know that name.
  const own = new Set([listing, plant.accepted_name, ...plant.synonyms, ...plant.common_names].flatMap(wordsOf)), ownNames = new Set(plant.common_names.flatMap((n) => [wordsOf(n).join(" "), wordsOf(forwards(n)).join(" ")]));
  const called = said.flatMap((line, i) => (COMMON_NAME.test(line) ? [valueAt(i, COMMON_NAME)] : PLANT_CELL.test(line) ? [said[i + 1] ?? ""] : []));
  if (called.some((value) => nameWords(value).length > 0 && !nameWords(value).some((w) => own.has(w)))) return false;
  if (pieces.some((s) => namesListedOther(unmarked(s), plant, index, listed))) return false;
  // Another plant's name in a short line, or where the page says what you get. In a comparison it says nothing about this plant.
  if (pieces.some((s) => (s.length < SHORT || CLAIMS.test(s)) && !COMPARES.test(s) && namesAnother(unmarked(s), ownNames, others))) return false;
  // "The plant in this listing is Algerian ivy (Hedera algeriensis)": another species of the same genus, also when my data doesn't know it.
  const latinWords = new Set([plant.accepted_name, ...plant.synonyms].flatMap((n) => n.toLowerCase().split(/[^a-z-]+/)));
  if (pieces.some((s) => !COMPARES.test(s) && [...s.matchAll(/\(\s*([A-Z][a-z]{2,})\s+([a-z-]{4,})\b/g)].some(([, genus, kind]) => latinWords.has(genus.toLowerCase()) && !latinWords.has(kind)))) return false;
  // A guess has a word nobody can explain in its title already, so there the share title may have one too.
  const guess = titleAgainst(unmarked(listing), plant, index, listed) !== null;
  return titles.every((t) => {
    const line = unmarked(t.replace(SELLING, " "));
    if (!line || oneLine(t) === oneLine(listing)) return true;
    if (GOODS.test(line) || THING.test(line) || OTHER_THING.test(line) || namesListedOther(line, plant, index, listed) || namesAnother(line, ownNames, others)) return false;
    const against = titleAgainst(line, plant, index, listed, guess);
    // "Maple Trees" over a red maple says less than the title, and nothing against it. "Silver Maple" has a word of its own.
    return against === null || (against === "only_a_group_word" && holdsNameOf(line, plant, index) && naming(line).every((w) => w.length < 3 || own.has(single(w))));
  });
}
