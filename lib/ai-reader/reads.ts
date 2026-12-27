/** How the AI's answers travel in the address of the result page. Small enough for the browser: no plant data in here. */
export const MAX_AI_LINES = 50;

/** Line number → USDA symbol, or my own "x-" symbol for a plant USDA has none for. In the address the server's mark follows the symbol ("HEHE-mark"), because an address can be typed by anyone; see secret.ts. */
export type Reads = ReadonlyMap<number, string>;
export function parseReads(param: unknown): Reads {
  if (typeof param !== "string") return new Map();
  const pairs = param.split(".", MAX_AI_LINES).flatMap((p) => { const m = /^(\d{1,4})-((?:[A-Z0-9]{2,12}|x-[a-z0-9-]{2,60})-[\w-]{22})$/.exec(p); return m ? [[Number(m[1]), m[2]] as const] : []; });
  return new Map(pairs);
}
/** The two halves of a read. Both can hold a "-" ("x-alectra-vogelii"), so the mark is always the last 22 characters. */
export const READ_MARK_CHARS = 22;
export const symbolIn = (read: string): string => read.slice(0, -READ_MARK_CHARS - 1);
export const writeReads = (reads: Reads): string => [...reads].sort((a, b) => a[0] - b[0]).map(([l, s]) => `${l}-${s}`).join(".");
