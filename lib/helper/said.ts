/** Small fixes to the way a message is typed, before anything reads it. A few spellings, and short ways to ask about the list. */
import { kindWords } from "./check";
import { nameCheck } from "./facts";
import { onlyAState, plantsIn, statesIn } from "./read";

const straight = (t: string) => t.replace(/[\u2018\u2019]/g, "'");
/** "Kudzoo" and "cudzu" are kudzu. The name is too short for the usual typo check. */
const KUDZU = /(?<![\p{L}])(?!kudzu)[kc](?:u|oo)(?:dz|ds|ts|tz|dsz|ddz|zd)(?:u+|oo?|zu)(?![\p{L}])|(?<![\p{L}])(?:kuduz|kuzdu|kudz|kudzuu)(?![\p{L}])/giu;
/** "The rest", "which should I pull", "how many are on it": each asks for the whole list. */
const WHOLE_LIST = /^(?:and |so |ok |but )?(?:(?:what|how) about (?:the )?(?:rest|others|other ones|other plants)(?: of (?:them|it|my list|the list))?|(?:which|what)(?: ones?| plants?)?(?: (?:of|on) (?:them|these|my list|the list))? (?:should|do|must|would) (?:i|we) (?:have to |need to )?(?:pull|remove|take out|get rid of|worry about|avoid|change|replace|not plant)(?: out| first)?|how many(?: plants| things)? (?:are (?:there )?|do i have |have i got )(?:on|in) (?:my|the) list|how many are (?:bad|listed|banned)|my list (?:is|looks|seems) (?:wrong|off|weird))\W*$/i;

/** "Good to plant?", "can I go shopping now?", "so what needs to go": the whole list again. */
const READY = /^\W*(?:(?:so|and|ok|okay|but|then|well|now|alright) )*(?:(?:am i |are we |is everything |all )?(?:good|ok|okay|safe|ready|clear|fine|set) to (?:plant|go|buy|shop|order)(?: (?:it all|them all|everything|all of (?:it|them)))?|(?:can|should|could) (?:i|we) (?:go )?(?:shop(?:ping)?|buy (?:it all|them all|everything|these|them)|plant (?:it all|them all|everything|these|all of (?:it|them))|order(?: (?:it all|them|these|everything))?|go (?:to the (?:store|shop|nursery)))|what(?:'?s| is| are)? (?:needs?|has|have|got|should|must)(?: to)? (?:go|come out|be (?:removed|pulled|replaced|taken out))|what(?:'?s| is) (?:the )?(?:bad|wrong|the problem)(?: (?:one|ones|here|on it|with it|with them))?)(?: (?:now|then|yet|today|first))?\W*$/i;
/** A question about this chat and who reads it, not about a pasted list or the extension. */
const CHAT_PRIVATE = /^\W*(?:(?:so|and|ok|okay|wait|hey|hi|but) )*(?:(?:is|are) (?:an? |the )?(?:ai|bot|robot|computer|person|human|someone|somebody|anyone|anybody|people|you|u|claude)(?: \w+)? (?:reading|seeing|saving|storing|keeping|recording|logging|watching|tracking)\b[^?]*\b(?:messages?|chats?|this|questions?|type|write|say|said|conversation|words)\b(?! page| plant| list)|(?:do|does|will|can|could|did) (?:you|u|anyone|anybody|someone|somebody|people|an? ai|the ai|ai|this chat|it|humans?|claude) (?:else )?(?:save|see|store|keep|read|record|log|remember|look at|share|track|sell)\b[^?]*\b(?:messages?|chats?|questions?|i (?:type|write|say|said|typed|wrote|ask|tell)|conversation|my words)\b(?! page| plant| list)[^?]*|(?:is|are) (?:this|it|my messages?|this chat|the chat|what i (?:type|write|say)|our chat|my chat|these messages) (?:\w+ )?(?:private|saved|stored|recorded|logged|anonymous|confidential|kept)|who (?:can |else )?(?:sees?|reads?|gets?) (?:this|my messages?|what i (?:type|write|say)|this chat|my chat|these messages)|where (?:do|does) (?:my messages?|this chat|what i (?:type|write)) go)(?: (?:here|to you|now|anywhere))?\W*$/i;
/** "Can you look at my chat and tell me which were bad" wants more than the privacy line. */
const MORE_ASKED = /\b(?:and|then|also) (?:please )?(?:tell me|show me|add|remove|take|check|write|swap|list|fix|make|find|help me|put)\b(?! (?:it|them|that|this)\b)/i;
/** "Is it ok to plant?" is about the list, unless they just named one plant or are on its page. */
const ONE_READY = /^\W*(?:(?:so|and|ok|okay|but|then|well|now|alright) )*is (?:it|that|this) (?:all )?(?:good|ok|okay|safe|ready|clear|fine|set) to (?:plant|go|buy|shop|order)(?: (?:now|then|yet|today))?\W*$/i;

export function asTyped(message: string, hasList: boolean, one = false): string {
  if (message.length > 2000) return message;
  let m = message.replace(KUDZU, "kudzu").replace(/\btrees of heaven\b/gi, "tree of heaven").replace(/\bcats?ears?\b/gi, "cat's ear");
  if (m.includes("\n")) return m;
  if (hasList && (WHOLE_LIST.test(straight(m)) || READY.test(straight(m)) || (!one && ONE_READY.test(straight(m))))) return "is my list ok?";
  if (CHAT_PRIVATE.test(straight(m)) && !statesIn(m).length && !plantsIn(m, nameCheck()).length && !MORE_ASKED.test(m)) return "is this chat private?";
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
