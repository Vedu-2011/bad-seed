/** How a stranger's words are shown and quoted, so they can't pass for something Bad Seed says. */
import { tidyTitle } from "./ask";

const SHOWN_CHARS = 120, MAX_ADDRESS = 300;
/** One short line. */
export const shortened = (words: string): string => { const tidy = tidyTitle(words); return tidy.length > SHOWN_CHARS ? `${tidyTitle(tidy.slice(0, SHOWN_CHARS))}…` : tidy; };
/** Letters, numbers and the marks a shop's title really uses. Anything else could be one of the many signs that look like a closing quote. */
const NOT_PLAIN = /[^\p{Lu}\p{Ll}\p{Lt}\p{Lo}\p{M}\p{N}\s!#$%&'()*+,./:;<=>?@[\\\]_{|}~×–—°®©™£€¢…•·-]|\p{Script=Canadian_Aboriginal}/gu;
/** One short line in quotes. No quote mark inside stays, so the words can't close mine. A 3" pot becomes a 3 in. pot. */
export const quoted = (words: string): string => `“${shortened(words).replace(/(\d) ?["″”](?=[\s,)x×]|$)/g, "$1 in.").replace(/["‘’“”„‟‚‛]/g, "'").replace(NOT_PLAIN, " ").replace(/(^|[^\p{L}\p{M}])\p{M}+/gu, "$1").replace(/'[\s']*'/g, "'").replace(/\s+/g, " ").trim()}”`;
/** The typed words as they are, on one line and without hidden marks. A made-up link could use a line break to write lines of its own into the answer. */
export const plainLine = (words: string): string => words.replace(/[\p{Cf}\p{Cs}]/gu, "").replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ").trim();
/** A very long page address could hide a letter of its own in the report. It loses the part after "?" first. */
export const shortAddress = (url: string): string => (url.length > MAX_ADDRESS ? url.split(/[?#]/)[0].slice(0, MAX_ADDRESS) : url);
