/** Which pasted lines the AI may be asked about, and how its answers travel in the address of the result page. */
import { listItems, quotedOf, type ListItem, type NameCheck } from "../clean";
import { matchName, type NameIndex } from "../match";
import type { Taxon } from "../schema";
import { meansOtherBefore } from "../title";
import { MAX_AI_LINES, type Reads } from "./reads";
import { oneLine, tidyTitle, tooLong, unmarked } from "./ask";
import { holdsNameOf, namesListedOther, nameWords, plainLetters, readsAsListed, wordsOf, type Listed } from "./name-words";
import { LIST_PARTS, naming, OTHER_THING, titleAgainst } from "./title-says";

export { parseReads, writeReads, type Reads } from "./reads";

export interface AiLine { line: number; title: string }

/** My own reader found no plant for this item, or asks which of two readings was meant. */
const isUnread = (i: ListItem, index: NameIndex): boolean => i.readings !== undefined || !matchName(i.text, index).usda_symbol;

/** True when my own reader left some of the line without a plant, or asks which of two readings was meant. A line it read is never sent, and neither is one too long for the AI to see all of it. */
export function needsAi(line: string, index: NameIndex, check: NameCheck): boolean {
  if (!/\p{L}/u.test(oneLine(line)) || tooLong(line)) return false; // some marks count as letters but show nothing
  const items = listItems(line, Number.POSITIVE_INFINITY, check);
  return items.some((i) => isUnread(i, index));
}

/** The part has a word some plant goes by, so it may be a plant of its own: "holly", "zorbly fern". */
const hasPlantWord = (text: string, index: NameIndex): boolean => {
  const { genera } = nameWords(index);
  return wordsOf(text).some((w) => genera.has(w) || index.plantWords.has(w)) || (matchName(text, index).candidates?.length ?? 0) > 0 || plainLetters(text).split(/[^\p{L}]+/u).some((w) => index.species.has(w));
};

/**
 * One line with the plant the AI read for it. The AI only answers for the parts my own reader couldn't read: every part it did read keeps its own answer.
 * A line that is one thing, or that my reader could read nothing of, is what the AI answered about. On any other line a part has to hold a name of the AI's plant,
 * and a part with some plant's word in it keeps its own "Can't tell". The line must hold no whole name of another plant on my lists, and nothing that speaks
 * against the plant. Null means the read doesn't count.
 */
export function splitByRead<I extends ListItem>(line: string, items: I[], plant: Taxon, index: NameIndex, listed: Listed): { read: I[]; unread: I[] } | null {
  if (tooLong(line) || !plant.accepted_name.includes(" ")) return null; // a genus alone is no plant to check
  // The AI saw the line on one row. If a tab or a wide comma makes it another number of parts than the page shows, its answer may be about a part of its own.
  const parts = (t: string) => t.split(/[,，、;；\t]/).filter((p) => /\p{L}/u.test(p)).length;
  if (/\S\s*\t\s*\S/.test(line) || parts(line.normalize("NFKC")) !== parts(oneLine(line))) return null;
  const shown = unmarked(line), open = items.filter((i) => isUnread(i, index)); // without hidden or trademark marks, as in decide.ts
  if (namesListedOther(shown, plant, index, listed) || open.some((i) => readsAsListed(unmarked(i.text), plant, index, listed)) || titleAgainst(shown, plant, index, listed)) return null;
  // "Red maple, Crimson King maple": my reader gave the plant to one part, so that part is what the AI answered about.
  if (items.some((i) => !isUnread(i, index) && matchName(i.text, index).usda_symbol === plant.usda_symbol)) return null;
  const itsName = open.filter((i) => holdsNameOf(unmarked(i.text), plant, index));
  if (open.length < items.length) return itsName.length ? { read: items.filter((i) => !itsName.includes(i)), unread: itsName } : null;
  // "Crimson King, Zorbly fern": with the plant's name in one part, a part about some other plant stays open. With its name in none, the AI read the line as a whole.
  const unread = itsName.length ? open.filter((i) => itsName.includes(i) || !hasPlantWord(oneLine(i.text), index)) : open;
  return unread.length ? { read: items.filter((i) => !unread.includes(i)), unread } : null;
}

/** For the sealed test: does the whole pasted title come out as this one plant? */
export function pasteNames(title: string, plant: Taxon, index: NameIndex, listed: Listed, check: NameCheck): boolean {
  const split = splitByRead(title, listItems(title, Number.POSITIVE_INFINITY, check), plant, index, listed);
  return split !== null && split.read.every((i) => matchName(i.text, index).usda_symbol === plant.usda_symbol);
}

/** `most` is how many plants the page checks. A line below that gets no answer, so it isn't offered either. */
export function linesForAi(text: string, index: NameIndex, check: NameCheck, most: number): AiLine[] {
  let plants = 0;
  return text.split(/\r?\n/).flatMap((l, line) => {
    if (plants >= most) return [];
    plants += listItems(l, Number.POSITIVE_INFINITY, check).length;
    return plants <= most && needsAi(l, index, check) ? [{ line, title: tidyTitle(l) }] : [];
  }).slice(0, MAX_AI_LINES);
}

/** The same reads after line `at` was swapped for other words: that line loses its read, and the ones below move if it became more lines. */
export const movedReads = (reads: Reads, at: number, extraLines: number): Reads =>
  new Map([...reads].flatMap(([l, s]) => (l === at ? [] : [[l > at ? l + extraLines : l, s] as const])));

const MAX_VARIETY = 60, QUOTED = /['‘’"“”][^'‘’"“”]{1,40}['‘’"“”]/;
const QUOTED_ALL = new RegExp(QUOTED.source, "g");
const withoutInches = (part: string): string => part.replace(/\d+(?:\.\d+)?\s?["'”’″]/g, " ");
/** The words in quotes belong to something else: "taller than 'Fine Line'", "not 'Sunshine'". */
const quotesOther = (title: string): boolean => title.split(QUOTED).slice(0, -1).some((before) => meansOtherBefore(before) || OTHER_THING.test(before));
/** The part of the title the quoted words stand in, or stand alone in. In another plant's part they are that plant's variety: "Japanese barberry • Weigela 'Aurea'". */
function quotedByIt(title: string, plant: Taxon | undefined, index: NameIndex): boolean {
  const parts = title.replace(QUOTED_ALL, (q) => q.replace(/[^\p{L}'‘’"“”\s]/gu, " ")).split(LIST_PARTS), its = parts.filter((p) => QUOTED.test(withoutInches(p)));
  return parts.length < 2 || its.every((p) => { const rest = withoutInches(p).replace(QUOTED_ALL, " "); return !naming(rest).length || (plant !== undefined && holdsNameOf(rest, plant, index)); });
}
/** The plant's name with the variety the shop put in quotes, because some laws leave a variety out. Without it the plain name keeps its law. Longer words in quotes are no variety's name, and they would be repeated in the report. */
export function withVariety(name: string, title: string, plant: Taxon | undefined, index: NameIndex): string {
  const variety = quotedOf(title);
  return variety && variety.length <= MAX_VARIETY && !quotesOther(title) && quotedByIt(title, plant, index) ? `${name} ${variety}` : name;
}
