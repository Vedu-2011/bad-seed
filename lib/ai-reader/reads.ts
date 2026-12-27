/** How the AI's answers travel in the address of the result page. Small enough for the browser: no plant data in here. */
export const MAX_AI_LINES = 50;

/** Line number → USDA symbol. In the address the server's mark follows the symbol ("HEHE-mark"), because an address can be typed by anyone; see secret.ts. */
export type Reads = ReadonlyMap<number, string>;
export function parseReads(param: unknown): Reads {
  if (typeof param !== "string") return new Map();
  const pairs = param.split(".", MAX_AI_LINES).flatMap((p) => { const m = /^(\d{1,4})-([A-Z0-9]{2,12}-[\w-]{22})$/.exec(p); return m ? [[Number(m[1]), m[2]] as const] : []; });
  return new Map(pairs);
}
export const writeReads = (reads: Reads): string => [...reads].sort((a, b) => a[0] - b[0]).map(([l, s]) => `${l}-${s}`).join(".");
