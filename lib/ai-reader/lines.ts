/** Which pasted lines the AI may be asked about, and how its answers travel in the address of the result page. */
import { listItems, quotedOf, type ListItem, type NameCheck } from "../clean";
import { matchName, type NameIndex } from "../match";
import type { Taxon } from "../schema";
import { oneLine, tidyTitle, tooLong } from "./ask";
import { holdsNameOf, namesListedOther, readsAsListed, type Listed } from "./name-words";
import { titleAgainst } from "./title-says";

export interface AiLine { line: number; title: string }
export const MAX_AI_LINES = 50;

/** My own reader found no plant for this item, or asks which of two readings was meant. */
const isUnread = (i: ListItem, index: NameIndex): boolean => i.readings !== undefined || !matchName(i.text, index).usda_symbol;

/** True when my own reader left some of the line without a plant, or asks which of two readings was meant. A line it read is never sent, and neither is one too long for the AI to see all of it. */
export function needsAi(line: string, index: NameIndex, check: NameCheck): boolean {
  if (!/\p{L}/u.test(line) || tooLong(line)) return false;
  const items = listItems(line, Number.POSITIVE_INFINITY, check);
  return items.some((i) => isUnread(i, index));
}

/**
 * One line with the plant the AI read for it. The AI only answers for the parts my own reader couldn't read: every part it did read keeps its
 * own answer. The address can be typed by anyone, so the line must also hold a name of that plant, no whole name of another plant on my lists, and nothing that speaks against it. Null means the read doesn't count.
 */
export function splitByRead<I extends ListItem>(line: string, items: I[], plant: Taxon, index: NameIndex, listed: Listed): { read: I[]; unread: I[] } | null {
  if (tooLong(line)) return null;
  const shown = oneLine(line), unread = items.filter((i) => isUnread(i, index)); // checked the way the AI saw it, without hidden marks
  const warns = namesListedOther(shown, plant, index, listed) || unread.some((i) => readsAsListed(oneLine(i.text), plant, index, listed));
  return unread.length && !warns && holdsNameOf(shown, plant, index) && !titleAgainst(shown, plant, index, listed) ? { read: items.filter((i) => !unread.includes(i)), unread } : null;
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

/** Line number → USDA symbol. The address can be typed by anyone, so checkList still decides which of these count. */
export type Reads = ReadonlyMap<number, string>;
export function parseReads(param: unknown): Reads {
  if (typeof param !== "string") return new Map();
  const pairs = param.split(".", MAX_AI_LINES).flatMap((p) => { const m = /^(\d{1,4})-([A-Z0-9]{2,12})$/.exec(p); return m ? [[Number(m[1]), m[2]] as const] : []; });
  return new Map(pairs);
}
export const writeReads = (reads: Reads): string => [...reads].sort((a, b) => a[0] - b[0]).map(([l, s]) => `${l}-${s}`).join(".");

/** The same reads after line `at` was swapped for other words: that line loses its read, and the ones below move if it became more lines. */
export const movedReads = (reads: Reads, at: number, extraLines: number): Reads =>
  new Map([...reads].flatMap(([l, s]) => (l === at ? [] : [[l > at ? l + extraLines : l, s] as const])));

const MAX_VARIETY = 60;
/** The plant's name with the variety the shop put in quotes, because some laws leave a variety out. Longer words in quotes are no variety's name, and they would be repeated in the report. */
export const withVariety = (name: string, title: string): string => { const variety = quotedOf(title); return variety && variety.length <= MAX_VARIETY ? `${name} ${variety}` : name; };
