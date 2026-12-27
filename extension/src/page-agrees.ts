/** The page an AI answer lands on. The AI only read the title, so its plant counts only if nothing else the page says about the product speaks against it. */
import { oneLine, tooLong, unmarked } from "../../lib/ai-reader/ask";
import { holdsNameOf, namesListedOther, ORDINARY, wordsOf, type Listed } from "../../lib/ai-reader/name-words";
import { GOODS, OTHER_THING, titleAgainst } from "../../lib/ai-reader/title-says";
import type { NameIndex } from "../../lib/match";
import type { Taxon } from "../../lib/schema";
import { namesThis, type ShopRead } from "./printed-name";

/** "Type: Cutting Board", and a line that says it is no plant. */
const KIND_LABEL = /^\s*(?:(?:product|item) )?(?:type|category|material|format|item|kind)\s*[:–—-]\s*/i, NO_PLANT = /\b(?:not (?:a )?(?:live|living|real)|faux|artificial|fake)\b|\bplastic (?:leaves|flowers?|plants?|vines?|trees?)\b/i;
/** Words around a product's name in a share title. */
const SELLING = /\b(?:buy|online|shop|order|get|only|best|our|home|page)\b/giu;
/** Things made of or named after a plant. In a short line or a heading they say what is for sale. */
export const THING = /\b(?:cutting boards?|boards?|planks?|flooring|veneers?|lumber|plywood|guitars?|pictures?|posters?|canvas|prints?|wall art|stickers?|decals?|necklaces?|earrings|t-?shirts?|mugs?|figurines?|ornaments?|candles?|syrup|puzzles?)\b/i, SHORT = 70;
const COMMON_NAME = /^\s*(?:common|plant|english|local)(?: or [a-z]+)? names?\s*[:–—-]?\s*/i;
const nameWords = (text: string): string[] => wordsOf(text).filter((w) => !ORDINARY.has(w));
/** A long text is read sentence by sentence, so words from two sentences don't make one name. */
const sentences = (line: string): string[] => line.split(/(?<=[.!?;•·|])\s+/u);

/** Can this plant be the answer on this page? `listing`: the title the AI read. */
export function pageAgrees({ name, printed = [], said = [], titles = [] }: ShopRead, listing: string, plant: Taxon, index: NameIndex, listed: Listed): boolean {
  // The page can give me a name that isn't in the title the AI read. If it holds a listed plant's name, or is too long to check, the warning stays.
  if (tooLong(name) || namesListedOther(unmarked(name), plant, index, listed)) return false;
  if (!printed.every((names) => names.some((p) => namesThis(p, plant, index)))) return false;
  if (said.some((line) => NO_PLANT.test(line) || (line.length < SHORT && THING.test(line)) || (KIND_LABEL.test(line) && (GOODS.test(line.replace(KIND_LABEL, "")) || /\bwood\b/i.test(line))))) return false;
  // "Common Name: Katsura" has to share a naming word with the title or the plant's name, also when my data doesn't know that name.
  const own = new Set([listing, plant.accepted_name, ...plant.synonyms, ...plant.common_names].flatMap(nameWords));
  const called = said.flatMap((line, i) => (COMMON_NAME.test(line) ? [line.replace(COMMON_NAME, "") || (said[i + 1] ?? "")] : []));
  if (called.some((value) => nameWords(value).length > 0 && !nameWords(value).some((w) => own.has(w)))) return false;
  if (said.flatMap(sentences).some((s) => namesListedOther(unmarked(s), plant, index, listed))) return false;
  // A guess has a word nobody can explain in its title already, so there the share title may have one too.
  const guess = titleAgainst(unmarked(listing), plant, index, listed) !== null;
  return titles.every((t) => {
    const line = unmarked(t.replace(SELLING, " "));
    if (!line || oneLine(t) === oneLine(listing)) return true;
    if (GOODS.test(line) || OTHER_THING.test(line) || namesListedOther(line, plant, index, listed)) return false;
    const against = titleAgainst(line, plant, index, listed, guess);
    // "Maple Trees" over a red maple says less than the title, and nothing against it.
    return against === null || (against === "only_a_group_word" && holdsNameOf(line, plant, index) && nameWords(line).every((w) => own.has(w)));
  });
}
