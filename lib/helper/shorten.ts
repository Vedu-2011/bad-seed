/** Real lists are many short lines. One line of thousands of letters is no list, and reading it word by word would hold up everyone else. */
import { LIMITS } from "./types";

const LINE = 300;
/** The same message with every line short: a long line is split at its commas, and what is still too long is cut. A single line is cut at the most I read. */
export function shorten(text: string): string {
  if (text.length <= LIMITS.message) return text;
  if (!text.includes("\n")) return text.slice(0, LIMITS.message);
  return text.split("\n").flatMap((l) => (l.length > LINE ? l.split(/[,;]/) : [l])).map((l) => l.slice(0, LINE)).join("\n");
}
