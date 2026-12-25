/** Tells "here is my list" apart from "put B in for A", from the person's own words. The AI and the rules both go by this. */
import { nameCheck, verdictOf } from "./facts";
import { statesIn } from "./read";
import { isHeading, looseplants } from "./rules";

export interface Plan {
  /** Plants the person asked to trade. `to` is the plant they named to put in, or "" when they left the pick to me. */
  swaps: { from: string; to: string }[];
  /** They typed their plants again: this is their whole list now. Empty when they didn't. */
  list: string[];
  /** They asked for the bad ones to be swapped or fixed. */
  fix: boolean;
}
export const NO_PLAN: Plan = { swaps: [], list: [], fix: false };

const VERB = "(?:swap(?:p?ing|p?ed|s)?|switch(?:ing)?|trad(?:e|ing)|exchang(?:e|ing)|chang(?:e|ing)|repla?ce?(?:ing)?|repalce|substitut(?:e|ing)|sub)";
const FIXES = new RegExp(`\\b(?:${VERB}|fix|clean)\\b`, "i");
/** The part of a message that asks for a swap, up to the end of that sentence. */
const ASKING = new RegExp(`\\b(?:${VERB}|fix|clean)\\b[^.;:!?\\n]*`, "gi");
const BAD_ONES = /\b(?:bad|listed|banned|illegal|invasive|noxious|flagged) (?:ones?|plants?)\b|\bwhat(?:'s| is|ever is|ever's)? (?:bad|listed|banned)\b/i;
/** "Swap it for something native" names no plant to put in. */
const ANY_PLANT = /\b(?:natives?|something|anything|better|another|different|other|good|legal|alternatives?)\b/i;
const ASKS_IF = /\b(?:can|could|should|may|would) (?:i|we)\b|\bis it\b|\bwhat (?:can|could|should|would)\b/i;
const PLANTING = /\b(?:plant(?:ing)?|plan(?:ning)?|redo(?:ing)?|thinking|want|buy(?:ing)?|getting|growing|have|garden|yard|list|order(?:ing)?)\b/i;
const ADDING = /\b(?:add|adding|also|plus|too|as well|more|along with|put)\b/i;
/** Words that make it a question, a letter or another change to the list, and not a list. */
const NOT_A_LIST = /\?|\b(?:remove|drop|delete|take|keep|leave|without|except|report|note|write|tell|letter|email|message|neighbou?rs?'?s?|sells?|selling|sold|saw|know|check|same|difference|different|vs|versus|(?:what|how) about|what if|is|are|does|do|can|which|why)\b/i;

const plants = (text: string): string[] => looseplants(text, nameCheck());

function swapsIn(sentence: string): Plan["swaps"] {
  const pair = (from: string, to: string): Plan["swaps"] => {
    const old = plants(from), put = ANY_PLANT.test(to) ? [] : plants(to);
    return old.map((f, i) => ({ from: f, to: put[i] ?? put.at(-1) ?? "" }));
  };
  let m = /\bsub(?:stitut(?:e|ing))? (?:in )?(.+?) (?:for|in place of) (.+)/i.exec(sentence) ?? /\bput(?:ting)? (?:in )?(.+?) (?:in )?(?:for|in place of|instead of) (.+)/i.exec(sentence);
  if (m) return plants(m[1]).length ? pair(m[2], m[1]) : [];
  m = new RegExp(`\\b${VERB}(?: out)? (.+)`, "i").exec(sentence);
  if (m && !/\binstead of\b|\bin place of\b/i.test(m[1])) {
    const trade = /^(.+?) (?:out )?(?:for|with|to|into|by) (.+)$/i;
    // "Swap A for B, C for D" is two trades. "Swap A for B and C" is one.
    const parts = m[1].split(/\s*,\s*(?:and\s+)?|\s+and\s+/i);
    const each = parts.every((p) => trade.test(p)) ? parts : [m[1]];
    return each.flatMap((p) => { const t = trade.exec(p); return t ? pair(t[1], t[2]) : pair(p, ""); });
  }
  m = /\b(?:instead|in place) of (.+?),? (?:i'?ll |i will |i want (?:to )?|let'?s |just )?(?:put|use|plant|get|buy|grow|try|do)\b (.+)/i.exec(sentence);
  if (m) return pair(m[1], m[2]);
  m = /(.+?),? (?:instead of|in place of|rather than) (.+)/i.exec(sentence);
  return m && plants(m[1]).length ? pair(plants(m[2])[0] ?? "", plants(m[1]).at(-1)!) : [];
}

/** `had` is what is on their list now, their own plants and mine. */
export function planOf(message: string, had: string[]): Plan {
  const text = message.replace(/[\u2018\u2019]/g, "'");
  const sentences = text.split(/[.;!?\n]+/).filter((s) => s.trim());
  const swaps = ASKS_IF.test(text) ? [] : sentences.flatMap(swapsIn);
  const fix = FIXES.test(text) && (BAD_ONES.test(text) || !swaps.length);
  const plan = { swaps, list: [] as string[], fix };
  if (!had.length) return plan;

  const pasted = text.includes("\n");
  const kept = sentences.filter((s) => !(/\b(?:instead|in place|rather) (?:of|than)\b/i.test(s) && swapsIn(s).length));
  let rest = text.split("\n").filter((l) => !pasted || !isHeading(l)).join("\n").replace(ASKING, " ");
  if (kept.length < sentences.length) rest = kept.join(". ").replace(ASKING, " ");
  let named = plants(rest);
  // "Swap the bad ones im planting ivy, broom and lavender", all in one breath.
  if (named.length < 2 && BAD_ONES.test(text) && PLANTING.test(text) && !swaps.some((s) => s.to)) { named = plants(text); rest = text; }
  const words = named.reduce((t, n) => t.replace(n.toLowerCase(), " "), rest.toLowerCase());
  if (named.length < 2 || ADDING.test(words) || NOT_A_LIST.test(words)) return plan;
  const symbol = (n: string) => verdictOf(n, "CA").usda_symbol ?? n.toLowerCase();
  const old = new Set(had.map(symbol));
  const again = named.some((n) => old.has(symbol(n)));
  const planting = pasted || PLANTING.test(words) || (named.length > 2 && again) || BAD_ONES.test(text);
  if (!planting || !(again || named.length > 2 || statesIn(text, nameCheck()).length)) return plan;
  return { swaps: swaps.filter((s) => s.to), list: named, fix };
}
