/** Small fixes to the way a message is typed, before anything reads it. A few spellings, and short ways to ask about the list. */
import { kindWords } from "./check";
import { nameCheck } from "./facts";
import { onlyAState, plantsIn } from "./read";

const straight = (t: string) => t.replace(/[\u2018\u2019]/g, "'");
/** "Kudzoo" and "cudzu" are kudzu. The name is too short for the usual typo check. */
const KUDZU = /(?<![\p{L}])(?!kudzu)[kc](?:u|oo)(?:dz|ds|ts|tz|dsz|ddz|zd)(?:u+|oo?|zu)(?![\p{L}])|(?<![\p{L}])(?:kuduz|kuzdu|kudz|kudzuu)(?![\p{L}])/giu;
/** "The rest", "which should I pull", "how many are on it": each asks for the whole list. */
const WHOLE_LIST = /^(?:and |so |ok |but )?(?:(?:what|how) about (?:the )?(?:rest|others|other ones|other plants)(?: of (?:them|it|my list|the list))?|(?:which|what)(?: ones?| plants?)?(?: (?:of|on) (?:them|these|my list|the list))? (?:should|do|must|would) (?:i|we) (?:have to |need to )?(?:pull|remove|take out|get rid of|worry about|avoid|change|replace|not plant)(?: out| first)?|how many(?: plants| things)? (?:are (?:there )?|do i have |have i got )(?:on|in) (?:my|the) list|how many are (?:bad|listed|banned)|my list (?:is|looks|seems) (?:wrong|off|weird))\W*$/i;

export function asTyped(message: string, hasList: boolean): string {
  if (message.length > 2000) return message;
  let m = message.replace(KUDZU, "kudzu").replace(/\btrees of heaven\b/gi, "tree of heaven").replace(/\bcats?ears?\b/gi, "cat's ear");
  if (m.includes("\n")) return m;
  if (hasList && WHOLE_LIST.test(straight(m))) return "is my list ok?";
  if (hasList && /^\W*(?:please )?(?:clear|reset|wipe)(?: please)?\W*$/i.test(m)) return "clear my list";
  // "What's the difference between ivy and salal" is about two plants. "Between banned and invasive" is about the words.
  const two = /^\W*(?:so |ok )?(?:what(?:'?s| is) the |is there an? |any )?differen(?:ce|t) (?:between|in) (.{2,60}?) (?:and|vs\.?|or) (.{2,60}?)\W*$/i.exec(straight(m));
  if (two && [two[1], two[2]].every(isPlant)) m = `is ${two[1]} the same as ${two[2]}?`;
  // "I don't have salal any more" takes it off. "Change my list to Ohio" is a new state for the same plants.
  const gone = hasList ? /^\W*(?:i|we) (?:(?:don'?t|do not) have (.{2,60}?) any ?more|no longer have (.{2,60}?))\W*$/i.exec(straight(m)) : null;
  if (gone) return `take ${gone[1] ?? gone[2]} off my list`;
  const moved = hasList ? /^\W*(?:please |can you )*(?:change|switch|set|move) (?:my|the) (?:list|state) to (.{2,30}?)\W*$/i.exec(straight(m)) : null;
  if (moved && onlyAState(moved[1], nameCheck())) return moved[1];
  // "Replace my list with lavender, sage and thyme" says what the list is now.
  const now = hasList ? /^\W*(?:please |can you |ok )*(?:replace|change|swap|switch|update|set|make) (?:my|the) (?:whole |entire |old )?list (?:with|to|for|out for|into|as)(?: just| only)? (.+)$/i.exec(straight(m)) : null;
  if (now && !/\?|\bnative/i.test(now[1]) && now[1].split(/,|\band\b/).filter((p) => p.trim()).every(isPlant)) m = `my list is just ${now[1]}`;
  return m;
}
const isPlant = (t: string): boolean => plantsIn(t, nameCheck()).length === 1 || t.toLowerCase().split(/\s+/).some((w) => kindWords().has(w));
