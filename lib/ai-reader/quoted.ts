/** How a stranger's words are shown and quoted, so they can't pass for something Bad Seed says. */
import { tidyTitle } from "./ask";

const SHOWN_CHARS = 120, MAX_ADDRESS = 300;
/** One short line. */
export const shortened = (words: string): string => { const tidy = tidyTitle(words); return tidy.length > SHOWN_CHARS ? `${tidyTitle(tidy.slice(0, SHOWN_CHARS))}…` : tidy; };
/** One short line in quotes, with every quote mark inside turned into a plain one, so the words can't close mine. */
export const quoted = (words: string): string => `“${shortened(words).replace(/["„‚‟❛❜❝❞❮❯〝〞〟\p{Pi}\p{Pf}]/gu, "'")}”`;
/** The typed words as they are, on one line and without hidden marks. A made-up link could use a line break to write lines of its own into the answer. */
export const plainLine = (words: string): string => words.replace(/[\p{Cf}\p{Cs}]/gu, "").replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ").trim();
/** A very long page address could hide a letter of its own in the report. It loses the part after "?" first. */
export const shortAddress = (url: string): string => (url.length > MAX_ADDRESS ? url.split(/[?#]/)[0].slice(0, MAX_ADDRESS) : url);
