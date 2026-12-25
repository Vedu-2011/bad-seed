/** Which pasted lines the AI may be asked about, and how its answers travel in the address of the result page. */
import { listItems, quotedOf, type NameCheck } from "../clean";
import { matchName, type NameIndex } from "../match";
import { MAX_TITLE_CHARS } from "./ask";

export interface AiLine { line: number; title: string }
export const MAX_AI_LINES = 50;

/** True when my own reader left some of the line without a plant, or asks which of two readings was meant. A line it read is never sent. */
export function needsAi(line: string, index: NameIndex, check: NameCheck): boolean {
  if (!/\p{L}/u.test(line)) return false;
  const items = listItems(line, Number.POSITIVE_INFINITY, check);
  return items.length > 0 && items.some((i) => i.readings !== undefined || !matchName(i.text, index).usda_symbol);
}

export const linesForAi = (text: string, index: NameIndex, check: NameCheck): AiLine[] =>
  text.split(/\r?\n/).flatMap((l, line) => (needsAi(l, index, check) ? [{ line, title: l.trim().slice(0, MAX_TITLE_CHARS) }] : [])).slice(0, MAX_AI_LINES);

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

/** The plant's name with the variety the shop put in quotes, because some laws leave a variety out. */
export const withVariety = (name: string, title: string): string => `${name} ${quotedOf(title)}`.trim();
