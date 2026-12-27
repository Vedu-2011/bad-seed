/** Tells "here is my list" apart from "put B in for A", from the person's own words. The AI and the rules both go by this. */
import { nameCheck, verdictOf } from "./facts";
import { statesIn } from "./read";
import { isHeading, looseplants, pulledIn } from "./rules";

export interface Plan {
  /** Plants the person asked to trade. `to` is the plant they named to put in, or "" when they left the pick to me. */
  swaps: { from: string; to: string }[];
  /** They typed their plants again: this is their whole list now. Empty when they didn't. */
  list: string[];
  /** They asked for the bad ones to be swapped or fixed. */
  fix: boolean;
  /** Plants they said to leave alone: "don't swap the ivy", "all but the ivy". */
  keep: string[];
  /** More plants to put in, past the ones that take another plant's place. */
  more: string[];
}
export const NO_PLAN: Plan = { swaps: [], list: [], fix: false, keep: [], more: [] };

export const VERB = "(?:(?<!\\b(?:plant|seed|garden) )swap(?:p?ing|p?ed|s)?|switch(?:ing)?|trad(?:e|ing)|exchang(?:e|ing)|chang(?:e|ing)|repla?ce?(?:ing)?|repalce|substitut(?:e|ing)|sub)";
const FIXES = new RegExp(`\\b(?:${VERB}|fix|clean)\\b`, "i");
/** The part of a message that asks for a swap, up to the end of that sentence. */
const ASKING = new RegExp(`\\b(?:${VERB}|fix|clean)\\b[^.;:!?\\n]*`, "gi");
const BAD_ONES = /\b(?:bad|listed|banned|illegal|invasive|noxious|flagged) (?:ones?|plants?)\b|\bwhat(?:'s| is|ever is|ever's)? (?:bad|listed|banned)\b/i;
/** "Swap it for something native" names no plant to put in. */
const ANY_PLANT = /\b(?:natives?|something|anything|better|another|different|other|good|legal|alternatives?)\b/i;
/** "Should I swap A for B" wants an answer, not a change. "Can I swap A for B" is a polite way to ask for it. */
const ASKS_IF = new RegExp(`\\b(?:should|would) (?:i|we)\\b|\\bis it\\b|\\bwhat (?:can|could|should|would)\\b|\\b(?:can|could|may) (?:i|we)\\b(?! (?:please |just )?${VERB}\\b)`, "i");
/** The rest of a clause, up to the next thing they ask for. */
const CLAUSE = `([^.;:!?\\n]*?)(?=,?\\s*(?:\\b(?:and|but|then|just|please)\\s+)*\\b(?:${VERB}|fix|put|add|plant|use|i|i'd|i'll)\\b|\\s+but\\b|[.;:!?\\n]|$)`;
/** "Don't swap the ivy", "all but the ivy", "keep the ivy". "Why not swap it" asks for a swap. */
const LEAVE = new RegExp(`(?<!\\bwhy )\\b(?:do ?n'?t|do not|never|not) (?:want (?:you )?to )?(?:${VERB}|fix|touch|change)\\b${CLAUSE}`, "gi");
const EXCEPT = new RegExp(`(?:,?\\s*\\b(?:(?:all|everything|everyone|every one|each|(?<=\\b(?:${VERB}|fix|clean|remove|delete) )anything) but(?! (?:given|gone|dead|done|lost|ready|impossible|certain|finished|decided|killed|destroyed|covered|ruined|taken|take|remove|drop|delete|lose|ditch|get rid|pull|cross)\\b)|except(?: for)?|but not|other than|apart from|besides)\\b|,\\s*not\\b)${CLAUSE}`, "gi");
export const OUT_VERB = "(?:remov(?:e|ing)|delet(?:e|ing)|drop(?:ping)?|los(?:e|ing)|ditch(?:ing)?|toss(?:ing)?|get(?:ting)? rid of|(?:tak|leav)(?:e|ing) (?:out|off)|(?:pull|cross|cut)(?:ing|ting)? (?:out|off))";
const OUT_AROUND = "(?:tak(?:e|ing)|pull(?:ing)?|leav(?:e|ing)|cross(?:ing)?|get(?:ting)?) ([^.;:!?\\n]{2,60}?) (?:out|off)";
/** "Don't take out the ivy", "I'm not getting rid of the ivy". "You won't remove the ivy" is a complaint, and "why not remove it" asks for it. */
const NOT_OUT = new RegExp(`(?:(?<!\\b(?:why|you|if) )\\b(?:do ?n'?t|do not|never|(?<!\\b(?:could|can) )not|(?<=\\b(?:i|we) )(?:wo|would|should|must) ?n'?t|no (?:need|reason) to)|(?<=\\byou )(?:do ?n'?t|do not)(?= (?:have|need) to\\b))(?: (?:ever|really|even|actually|just|have to|need to|want(?: (?:you|me|us|them))? to|like to|going to|gonna|plan(?:ning)? (?:to|on)|be|able to))* (?:${OUT_VERB}\\b${CLAUSE}|${OUT_AROUND}\\b)`, "gi");
/** "Should I take out the ivy", "if I drop the ivy, what then" only ask. "Can you take out the ivy" is a polite way to say do it. */
const IF_OUT = new RegExp(`\\b(?:(?:should|must|shall|do|would) (?:i|we)|if (?:i|we)|(?:i|we) (?:do ?n'?t|do not) think (?:i|we) should|is it \\w+ to)(?: (?:just|really|have to|need to|had to|ought to))* (?:(?:keep|leave) [^.;:!?\\n]*? (?:and|or|but) )?(?:${OUT_VERB}|${OUT_AROUND})\\b`, "i");
/** "I can't take out the ivy" is about the garden, not the list. "I can't take it out, can you" asks me to. */
const CANT_OUT = new RegExp(`\\b(?:i|we) (?:(?:ca|could) ?n'?t|can ?not|could not) (?:\\w+ )?(?:${OUT_VERB}|${OUT_AROUND}|get [^.;:!?\\n]{2,60}? out)\\b(?!.*\\b(?:please|you|for me|do it|help|add|put|fix|${VERB})\\b)`, "i");
/** Two other ways to say "don't take out the ivy". */
const plainNot = (text: string): string => text
  .replace(new RegExp(`\\bi (?:did ?n'?t|did not|never) (?:ask|tell|want|say|said|asked|told|wanted)(?: you)?(?: to)? (?=${OUT_VERB}\\b)`, "gi"), "don't ")
  .replace(new RegExp(`\\b(${OUT_VERB} [^.;:!?,\\n]{2,60}?)[,.;]*\\s+(?:(?:oh|no|wait|actually|hold on|sorry|never ?mind)[,.]*\\s+)+(?:just )?(?:keep|leave) (?:it|them|(?:that|those)(?= ones?\\b| though\\b| please\\b|\\s*(?:[.,;!?]|$)))\\b(?! (?:out|off))`, "gi"), "don't $1")
  .replace(/\b(?:do ?n'?t|do not) want ([^.;:!?,\n]{2,60}?) (?:taken (?:out|off)|removed|deleted|dropped)\b/gi, "don't remove $1")
  .replace(new RegExp(`(^|[.,;!?]\\s*)not ((?:the|my) [^.;:!?,\\n]{2,60}?)(?=,\\s*(?:(?:just|please)\\s+)?${OUT_VERB}\\b)`, "gi"), "$1don't remove $2");
/** "Don't remove the ivy, remove the broom": the broom is not spared. */
const NEXT_OUT = new RegExp(`[,\\s]+(?:(?:and|but|just|then|please)\\s+)*${OUT_VERB}\\b`, "i");
/** They said not to take a plant out, or only asked about it. `rest` is what else they said. */
export function notOut(message: string): { asks: boolean; rest: string } | null {
  const text = plainNot(message.replace(/[\u2018\u2019]/g, "'"));
  const rest = text.replace(NOT_OUT, (_: string, a?: string, b?: string) => { const names = a ?? b ?? "", next = names.search(NEXT_OUT); return next < 0 ? " " : names.slice(next); });
  if (IF_OUT.test(text) || CANT_OUT.test(text)) return { asks: true, rest: "" };
  return rest === text ? null : { asks: false, rest };
}
/** "Keep everything but the ivy" lets the ivy go. */
const KEEP_ALL = /\bkeep(?:ing)?(?: (?:all|everything|them all|every one)(?: of (?:it|them))?)?\s*$/i;
/** A "no" before the verb, in the same part of the sentence. */
const NO_TO = /\b(?:do ?n'?t|do not|not|never|no longer|none of|nothing|no (?:need|reason|point|way|use)|(?:wo|would|should|could|ca|does|did) ?n'?t|can ?not|why|rather not|stop|which|(?:should|can|could|do|would) (?:i|we))\b/i;
/** The words before `at`, back to the start of that part of the sentence. */
const before = (text: string, at: number): string => text.slice(0, at).split(/[.;:!?,\n]|\b(?:but|and|so|then)\b/i).at(-1) ?? "";
/** "Keep the ivy". Not "keep in mind", and not "keep the ivy away from me". */
const KEEP = new RegExp(`\\bkeep\\b(?! (?:in mind|track|up|an eye|me|you|us|going|getting|seeing|finding|spreading|coming|trying|asking|thinking|saying|telling|showing|adding|doing|making|working|checking|looking)\\b)(?!(?:(?!\\b(?:and|but|then) (?:drop|remove|delete|take|lose|ditch|get rid)\\b)[^.;:!?\\n])*\\b(?:away|from|out of|off)\\b)${CLAUSE}`, "gi");
const WANTS_TO = /\b(?:want(?:s|ed)?|likes?|loves?|going|needs?|plans?|planning|prefers?|hop(?:es?|ing)|decided|have|has|had|got|gonna|wanna|try|tries|trying|ask(?:s|ed)?|told|tells|begged|insists|promised)(?: (?:you|me|us|him|her|them))?\s*(?:to )?$/i;
const LEAVE_IN = /\bleave ([^.;:!?,\n]{2,80}?) (?:alone|be|as is|as it is|where it is|in|there|in place|on (?:my|the) list)\b/gi;
/** "But leave the barberry". Not "leave out the barberry", and not "leave the barberry swapped". */
const LEAVE_THE = new RegExp(`\\bleave (?=(?:the|my|our|that|those) )(?!(?:(?!\\b(?:and|but|then)\\b)[^.;:!?,\\n])*\\b(?:out|off|swap\\w*|replac\\w*|natives?|new|list|to|at|with|behind|outside|for (?!now|later|me|the time))\\b)${CLAUSE}`, "gi");
const STAYS = /([^.;:!?,\n]{2,80}?) (?:stays?|can stay|should stay|has to stay|have to stay|needs? to stay|must stay|(?:is|are) staying)\b(?=\s*(?:$|[.,;:!?\n)]|(?:and|but|put|where|here|please|though|too|as|in|on|swap|fix|because|since|no matter)\b))/gi;
/** Takes the "keep the ivy" parts out of a message and hands over the plant words in each. */
export function takeKeeps(text: string, found: (names: string) => void): string {
  const got = (names: string) => {
    // "Keep the maple and drop the lavender" keeps one of them.
    const then = names.search(/(?:,\s*(?:(?:and|but|then|just)\s+)*|(?:\s+(?:and|but|then))+\s+)(?:drop|remove|delete|take|lose|ditch|get rid)\b(?! (?:of )?(?:the )?(?:rest|others?|everything|all))/i);
    found(then > 0 ? names.slice(0, then) : names);
    return then > 0 ? names.slice(then) : " ";
  };
  return text.replace(KEEP, (all: string, names: string, at: number) => {
    const front = before(text, at), but = names.search(/\bexcept\b/i);
    if (but >= 0) names = names.slice(0, but);
    if (NO_TO.test(front) || (/\bto\s*$/i.test(front) && !WANTS_TO.test(front))) return all;
    return got(names);
  }).replace(LEAVE_IN, (all: string, names: string, at: number, now: string) => (NO_TO.test(before(now, at)) || /\b(?:out|off)\b/i.test(names) ? all : got(names)))
    .replace(LEAVE_THE, (all: string, names: string, at: number, now: string) => (NO_TO.test(before(now, at)) ? all : got(names)))
    .replace(STAYS, (all: string, names: string) => {
      const last = names.split(/\bbut\b|\bso\b/i).at(-1)!, own = FIXES.test(last) ? last.split(/\band\b/i).at(-1)! : last;
      if (NO_TO.test(own) || FIXES.test(own) || /\bif\b/i.test(own)) return all;
      found(own);
      return `${names.slice(0, names.length - own.length)} `;
    });
}
const PLANTING = /\b(?:plant(?:ing)?|plan(?:ning)?|redo(?:ing)?|thinking|want|buy(?:ing)?|getting|growing|have|garden|yard|list|order(?:ing)?)\b/i;
const ADDING = /\b(?:add|adding|also|plus|too|as well|more|along with|put)\b/i;
/** Words that make it a question, a letter or another change to the list, and not a list. */
const NOT_A_LIST = /\?|\b(?:remove|drop|delete|take|keep|leave|without|except|do ?n'?t|not|no|never|nor|rid|gone|pulled|took|taken|dug|ripped|tore|yanked|chopped|killed|lost|tossed|threw|gave|got\b.*\bout|hate|dislike|dead|dying|died|sick|leaves|instead|report|note|write|tell|letter|email|message|neighbou?rs?'?s?|sells?|selling|sold|saw|know|check|same|difference|different|vs|versus|(?:what|how) about|what if|is|are|does|do|can|which|why)\b/i;

/** Somebody else's plants: the neighbor's, the shop's, their mom's, or ones they saw somewhere. Those aren't their own list, unless they say "we" or "I" are planting them. */
const OTHERS_PLANTS = /\b(?:neighbou?rs?|shops?|stores?|nursery|nurseries|garden cent(?:er|re)|depot|lowe'?s|walmart|costco|mom|mum|mother|dad|father|parents|aunt|uncle|sister|brother|grandm\w+|grandp\w+|cousins?|friends?|buddy|landlord|landlady|school|teacher|boss|hoa|city|town|park|church|library|he|she|they|someone|somebody|people|guy|lady)\b(?:'s|')?(?: (?:\w+ ){0,3}?)?(?:is|are|has|have|had|wants?|wanted|got|gets?|pulled|removed|took|dug|cut|killed|ripped|planted|chopped|lost|sells?|selling|planting|planted|plants|grows?|growing|likes?|loves?|puts?|bought|buys?|ordered|carries|stocks?)\b|\b(?:i|we) (?:just )?(?:saw|see|noticed|spotted|found|passed|drove|walked)\b|\b(?:his|her|their|the neighbou?r'?s?'?|(?:mom|mum|dad|aunt|uncle|sister|brother|friend|grandma|grandpa|cousin)'?s) (?:\w+ )?(?:yard|garden|house|place|patio|porch|balcony)\b/i;
const OUR_OWN = /\b(?:and i|and me|we|we'?re|for me|with (?:me|us)|wants? me to|(?:bought|got|gave|brought|sent) (?:me|us)|our (?:own )?(?:school |class |front |back |community )?(?:garden|yard|beds?|plants|list|plan|project)|(?<!\b(?:is|he's|she's|they're|they are|was|were|be) )planning|(?:bought|got|ordered|picked up|took) (?:it|them|both|some|two|three|a few|\d+)|switch|swap|use|include|pull it|my (?:own )?(?:yard|garden|list|plants)|(?:to|on|onto) (?:the|my) list|i'?m|i am|i(?:'d| would)? (?:want|like|plan)|i'?ll)\b/i;
/** "My plants are next to the ivy": about their plants, and not a list of them. */
export const notTheList = (text: string): boolean => !text.includes("\n") && MY_LIST_IS.test(text) && !listTheyGave(text);
/** "We saw kudzu on a hike" says what they saw, whoever "we" are. */
const ONLY_SAW = /\b(?:i|we)(?:'ve| have)? (?:just |also )?(?:saw|see|seen|noticed|spotted|found|passed|drove|walked|hiked)\b/i;
const FOR_US = /\b(?:want|wants|wanted|add|adding|plant(?:ing)?|buy(?:ing)?|bought|got|get|getting|order(?:ing|ed)?|picked up|put|use|include|like|love|plan(?:ning)?|thinking)\b|\b(?:my|our) (?:own )?(?:list|plan|plants)\b/i;
/** "I'm not planting kudzu or nandina": nothing to put on the list. */
export const notPlanting = (text: string): boolean => !text.includes("\n") && /\b(?:(?:i'?m|i am|we'?re|we are) (?:not|never)|(?:i|we) (?:won'?t|will not|don'?t|do not|didn'?t|did not|never|would(?:n'?t| not)|can'?t)(?: be| ever| want to| wanna| plan to| going to)*) (?:going to |gonna |even |ever )*(?:plant(?:ing)?|buy(?:ing)?|grow(?:ing)?|get(?:ting)?|order(?:ing)?|add(?:ing)?|put(?:ting)?|want(?:ing)?|have|having|us(?:e|ing))\b(?![^.;!?]*\b(?:but|just|only|instead)\b)/i.test(text.replace(/[\u2018\u2019]/g, "'")) && !/\?|\bwhy\b/.test(text);
export const othersPlants = (text: string): boolean => { const t = text.replace(/[\u2018\u2019]/g, "'"); return !t.includes("\n") && OTHERS_PLANTS.test(t) && ((ONLY_SAW.test(t) && !FOR_US.test(t)) || !OUR_OWN.test(t.replace(/\bi'?m (?:visiting|at|helping)\b/gi, " "))); };
/** "My list is lavender, salal and kudzu": as clear as it gets. "My list is missing salal" isn't. */
const MY_LIST_IS = /(?<!\b(?:to|on|onto|in|into|from|off|for|out of|with) )\bmy (?:new |whole |own |full |final |actual |real |plant |garden |shopping )*(?:list|plants|picks)(?: (?:now |actually )?(?:is|are)(?: now| just| actually)?\b:?|:)/i;
const LIST_SMALL = /\b(?:and|or|also|plus|some|an?|the|few|couple|maybe|just|only|please|now|native|natives|plants?|\d+)\b/gi;
/** Words a plant's name doesn't hold. "My plants are next to the ivy and the nandina" isn't a list. */
const NOT_A_NAME = /\b(?:is|are|was|were|be|been|do|does|did|has|have|had|can|will|would|should|to|by|with|near|next|from|at|for|under|over|behind|beside|around|between|than|like|but|not|no|if|so|because|then|swap|replace|remove|add|take|drop|my|your|his|her|their|our|i|we|you|he|she|they|it|them|that|this|these|those|what|which|who|how|why|when|where|mostly|especially|\w+ing|\w+(?<!we)ed|\w+ly)\b/i;
/** A question about their whole list, in the ways people ask it. */
export const ABOUT_ALL = /\bis (?:my|the|this) (?:whole )?list (?:ok|okay|good|fine|alright|all right|clean)\b|\b(?:which|what|any|are|do any) (?:of )?(?:my|these|the|those|them)?(?: plants)?(?: (?:are|is|have|on here|on it|on (?:my|the) list))* ?(?:bad|a problem|problems?|illegal|banned|listed|legal|ok|okay|good|fine|allowed|wrong|safe)\W*$|\bwhat(?:'?s| is) (?:wrong|bad|listed|banned|illegal|the problem) (?:with|on|in|here)\b|\bhow(?:'?s| is| does) (?:my|the|this|it|everything) (?:whole )?(?:list |garden )?(?:look\w*|doing)\b|^\W*(?:please )?(?:re-?)?check (?:everything|it all|all of (?:it|them)|them all|my (?:list|plants)|the (?:whole )?list|again|it again|them again|them)\W*$|^\W*re-?check\W*$|\bdoes (?:my|the|this) list pass\b|\b(?:all|everything|it all) (?:ok|okay|good|fine|clear|legal)\W*$|\bwhich (?:ones? )?(?:should|do) i (?:worry|get rid|lose|take out|remove|need to)\b|\bshould i (?:worry|be worried)\b|\bam i (?:good|ok|okay|in the clear)\W*$|\bred flags?\b|\banything (?:illegal|bad|banned|listed|on (?:here|it|my list) (?:illegal|bad|banned|on a list))\b|\bis anything (?:here |on (?:here|it) )?on a list\b|\bis my (?:garden|yard) (?:ok|okay|good|fine|legal)\b|\bdo i have any (?:bad|banned|illegal|listed|invasive)\b|\bwhat (?:is |on |here )*(?:on here )?is a problem\b|\b(?:any|anything)\b.*\b(?:problems?|issues?|wrong|bad|listed|banned)\b.*\b(?:my|the|this) list\b|^\W*(?:(?:am i|is it|are we|are they|so|ok|all) )*(?:good to go|all good)\W*$|\bis (?:everything|anything|all of it|it all) (?:(?:here|there|on (?:my|the|this) list|on it) )?(?:ok|okay|fine|good|alright|listed|banned|bad)\b|\bis (?:any of )?(?:this|it|that) (?:all )?(?:ok|okay|fine|legal|allowed)\W*$|\bare (?:my|the|these|those|all my|all the) plants (?:all )?(?:ok|okay|fine|legal|good|allowed|banned|listed|illegal)\b|\bcheck my (?:garden|yard|plants)\b|\banything (?:i should|to) (?:worry|be worried|know|fix|take out)\b/i;
const ALL_OF_IT = "(?:it all|that all|everything|all (?:of )?(?:it|them|this|that|these|those)|them all|these all|(?:every|each|all) (?:(?:of )?(?:the|my|these|those) )?(?:last )?(?:plants?|lines?|names?|items?|ones?)|all|(?:the )?whole (?:thing|lot)|(?:(?:my|the|this|that|whole|entire|old|plant|garden|current|existing) )+list|list)";
const EMPTIES = new RegExp(`\\b(?:(?:clear|empty|wipe|reset|erase|scrap|delete|remove|get rid of|throw|drop|toss|lose|ditch|nuke|trash|forget|dump|scratch|cancel|restart|clean out|clear out)(?: (?:out|off|away|up))? ${ALL_OF_IT}|take (?:(?:off|out) )?(?:it all|everything|all(?: of (?:it|them))?|them all|all (?:the|my) plants|every plant)|(?:clear|empty|wipe) (?:it|this|that)|start (?:(?:me|it|this|things|the list|my list|this list) )?(?:all )?(?:over|fresh|again|from scratch|from zero|anew)|(?:new|blank|fresh|empty) list)\\b([^.;:!?,\\n]*)`, "gi");
const EMPTY_TAIL = new Set("off out away up down from of on in my our the this that list lists garden yard please pls plz now it here there so we i you can could want wanna to start starting begin over again fresh afresh new clean blank empty scratch with a an one then thanks thank ok okay completely totally entirely today for me let's lets plants all just be gone".split(" "));
/** What they keep, right behind "everything": "but the salal", "that isn't salal", "and keep the maple". */
const SPARES = /\b(?:but|except|excluding|besides|minus|other than|apart from|aside from|(?:that|which|who)(?:'s| is| are|'re)? (?:not|n't)|(?:that|which) (?:isn|aren|ain)'?t|keep|save|spare|leave)\b(?! (?:first|now)\b)/i;
/** Each sentence with its own end mark. */
export const sentencesOf = (text: string): string[] => text.match(/[^.;!?\n]+[.;!?\n]*/g) ?? [];
const KINDLY = /\b(?:can|could|will|would) (?:you|u|ya)\b|\b(?:how about|let'?s|you should|i(?:'d| would) like|i want|i need)\b|\b(?:can|could|may) (?:i|we)\b(?=[^,]{0,20}$)/i;
const WONDERS = /\b(?:why|how|what|whats|what's|when|whether|if|does|did|do|should|shall|will|would|is|are|was|were|has|have|after|before|once|can|could|may)\b/i;
const THEY_SAY = /\b(?:\w+(?<!\bi)(?<!\bwe)(?<!\byou)) (?:just |also |always |really |now |keeps? )?(?:says?|said|saying|wants?|wanted|told|tells|telling|asks|asked|asking|makes?|made|making|needs|needed|requires?|required|orders?|ordered|expects?|demands?|demanded|insists?)\b/i;
const YARD = /\b(?:yards?|gardens?|beds?|lawn|property|fence|ground|soil)\b/i;
/** Whether the words at `at` are the person's own order to me, for their list. A question, a remark, somebody else's demand and work out in the yard are not. */
export function ordered(sentence: string, at: number): boolean {
  if (YARD.test(sentence.replace(/\b(?:garden|yard) (?:list|plan)\b/gi, "list")) && !/\blist\b/i.test(sentence)) return false;
  const before = sentence.slice(0, at), own = before.split(/[,:]/).at(-1)!;
  if (THEY_SAY.test(before.replace(/\b(?:i|we|you) \w+/gi, " "))) return false;
  const start = /^(?:start|new|blank|fresh|empty)\b/i.test(sentence.slice(at));
  // "Can you clear it?" asks me to. "Can I clear it?" and "clear it?" only wonder.
  const kind = KINDLY.exec(own), asks = !!kind && (start || !/ (?:i|we)$/i.test(kind[0]));
  const left = asks ? own.replace(KINDLY, " ") : own;
  return !WONDERS.test(left) && (asks || !/\?/.test(sentence));
}
/** "Get rid of the last line", "delete all my trees": about the list, not the yard. */
export const LAST_LINE = new RegExp(`^\\W*(?:please |can you |ok |now )*${OUT_VERB} (?:the |my )?last (?:line|one|plant|thing|name|item)\\b(?: (?:on|from|off|in|of) (?:my|the|this) list)?(?: please)?\\W*$`);
export const ALL_MY_KIND = new RegExp(`^\\W*(?:please |can you |ok |now )*${OUT_VERB} (?:all|every one of) (?:of )?(?:my|the) (?:trees?|shrubs?|bushes|vines?|flowers?|grass(?:es)?)\\b(?: (?:on|from|off|in) (?:my|the|this) list)?(?: please)?\\W*$`);
/** They want the whole list gone. "Delete everything invasive" and "remove all the maples" are only some of it, so whatever follows "everything" may only be list words. */
export function wipesAll(text: string): boolean {
  const t = text.replace(/[\u2018\u2019]/g, "'").replace(/\bwhy (?:don'?t|not) (?:we|you|i)\b/gi, "let's").replace(/\b(?:don'?t|do not|never|without|rather than|instead of|not)\b[^.;:!?,\n]*/gi, " \u00a7 ");
  return sentencesOf(t).some((s) => [...s.matchAll(EMPTIES)].some((h) => {
    const [tail] = h[1].split(/\b(?:and|then|because|cause|cuz|since)\b/i), verb = h[0].toLowerCase(), behind = s.slice(h.index + h[0].length);
    if (!ordered(s, h.index) || SPARES.test(s.slice(h.index))) return false;
    // "Forget all that" can be anything we said. "Forget the list, what is kudzu?" only changes the subject.
    if (/^(?:forget|cancel|scratch)\b/.test(verb) && (!/\blist\b|\beverything\b/.test(verb) || /^\W*(?:just )?(?:what|which|is|are|can|how|why|do|does|tell|who|where)\b/i.test(behind))) return false;
    // "I'll lose everything" is a worry.
    if (/^(?:lose|drop)\b/.test(verb) && /\b(?:i|we|i'll|we'll|i'd|it|it'll|you)\b[^,]*$/i.test(s.slice(0, h.index).replace(/\b(?:can|could|will|would) (?:you|i|we)\b|\bi (?:want|need) (?:you )?to\b|\bi'd like (?:you )?to\b/gi, " "))) return false;
    // "Start over with salal and camellia" is an empty list and then those two.
    if (/^\s*(?:with|using|from) /i.test(tail) && plants(h[1]).length) return true;
    return (tail.toLowerCase().match(/[a-z']+|[^\sa-z']+/g) ?? []).every((w) => EMPTY_TAIL.has(w));
  }));
}
/** Talks about emptying the list and doesn't ask for it: "how do I clear my list?", "my landlord says to remove everything", "forget all that". */
export const talksOfWiping = (text: string): boolean => !wipesAll(text) && sentencesOf(text.replace(/[\u2018\u2019]/g, "'")).some((s) =>
  [...s.matchAll(EMPTIES)].some((h) => !ordered(s, h.index) || /\b(?:don'?t|do not|never|not)\b[^,]*$/i.test(s.slice(0, h.index)) || /^(?:forget|cancel|scratch|lose|drop)\b/i.test(h[0])));
/** "Why did you remove the last one", "don't drop it", "should I delete those": nothing comes out. */
export const WHY_OUT = new RegExp(`\\b(?:why|how|when|if|whether|do|does|did|should|shall|don'?t|do not|never|not|without)\\b[^.;!?]*\\b(?:${OUT_VERB}|take|clear|empty)\\b`, "i");
/** The plants after "my list is", when plants are all that follows. A question about them can come behind. */
function listTheyGave(text: string): string | null {
  const hit = MY_LIST_IS.exec(text);
  if (!hit || text.includes("\n")) return null;
  const said = text.slice(hit.index + hit[0].length), behind = /[.!?;]|,? (?:is|are|can|do|does|which|what) (?:it|they|any|all|these|those|this|that|that's|some|i|we|one|ones|of|the|bad|listed|banned|allowed|ok|okay)\b/i.exec(said);
  // "And my mom's roses" are not theirs to list.
  const list = (behind ? said.slice(0, behind.index) : said).replace(/,?\s*(?:\band\b|&|\+|,)\s*(?:my |the |our )?(?:mom|mum|dad|mother|father|sister|brother|aunt|uncle|friend|neighbou?r|grandm\w+|grandp\w+|wife|husband)'?s [^,]*$/i, "").trim(), after = behind ? said.slice(behind.index) : "";
  // What comes behind may only ask about them. "But swap the kudzu" is a change to make.
  if (/\b(?:swap|replace|remove|delete|take|drop|add|write|note|report|fix|change)\b/i.test(after) || plants(after).length) return null;
  const parts = list.split(/,|&|\+|\/|\band\b/i).map((p) => p.trim()).filter(Boolean);
  if (!parts.length || !plants(parts[0]).length) return null;
  const ok = parts.every((p) => {
    const names = plants(p), left = names.reduce((t, n) => t.replace(n.toLowerCase(), " "), p.toLowerCase()).replace(LIST_SMALL, " ").replace(/[^a-z'\s-]/g, " ").trim();
    return !left || (!NOT_A_NAME.test(left) && left.split(/\s+/).length <= 3);
  });
  return ok ? list : null;
}

/** The plants in a text, in the order they were typed. */
const plants = (text: string): string[] => {
  const low = text.toLowerCase(), at = (n: string) => { const i = low.indexOf(n.toLowerCase()); return i < 0 ? low.length : i; };
  return looseplants(text, nameCheck()).map((n, i) => ({ n, i, at: at(n) })).sort((a, b) => a.at - b.at || a.i - b.i).map((x) => x.n);
};

type Trade = Pick<Plan, "swaps" | "more">;
function swapsIn(sentence: string, isMine: (n: string) => boolean): Trade {
  const none: Trade = { swaps: [], more: [] };
  const pair = (from: string, to: string, put = plants(to)): Trade => {
    const old = plants(from), like = /\b(?:like|such as)\b(.*)/i.exec(to);
    if (like && ANY_PLANT.test(to)) put = plants(like[1]); else if (ANY_PLANT.test(to)) put = [];
    // One plant for two is one plant for each: the second old one just comes out.
    return { swaps: old.map((f, i) => ({ from: f, to: put[i] ?? put.at(-1) ?? "" })), more: old.length ? put.slice(old.length) : [] };
  };
  let m = /\bsub(?:stitut(?:e|ing))? (?:in )?(.+?) (?:for|in place of) (.+)/i.exec(sentence) ?? /\bput(?:ting)? (?:in )?(.+?) (?:in )?(?:for|in place of|instead of) (.+)/i.exec(sentence);
  if (m) return plants(m[1]).length ? pair(m[2], m[1]) : none;
  m = new RegExp(`\\b${VERB}(?: out)? (.+)`, "i").exec(sentence);
  if (m && !/\binstead of\b|\bin place of\b/i.test(m[1])) {
    const trade = /^(.+?) (?:out )?(?:for|with|to|into|by) (.+)$/i;
    // "Swap A for B, C for D" is two trades. "Swap A for B and C" is one.
    const parts = m[1].split(/\s*,\s*(?:and\s+)?|\s+and\s+/i);
    const each = parts.every((p) => trade.test(p)) ? parts : [m[1]];
    const all = each.map((p) => { const t = trade.exec(p); return t ? pair(t[1], t[2]) : pair(p, ""); });
    return { swaps: all.flatMap((t) => t.swaps), more: all.flatMap((t) => t.more) };
  }
  m = /\b(?:instead|in place) of (.+?),? (?:i'?ll |i will |i want to |let'?s |just )?(?:put|use|plant|get|buy|grow|try|do|i(?:'d| would)? (?:want|like|prefer|love)|i'?ll have)\b (.+)/i.exec(sentence);
  if (m) return pair(m[1], m[2]);
  m = /(.+?),? (?:instead of|in place of|rather than) (.+)/i.exec(sentence);
  if (!m || !plants(m[1]).length) return none;
  // "Ivy, broom and lavender with salal instead of ivy" puts in salal: the ones already on the list aren't new.
  const named = plants(m[1]), fresh = named.filter((n) => !isMine(n));
  return pair(m[2], m[1], fresh.length ? fresh : named.slice(-1));
}

/** `had` is what is on their list now, their own plants and mine. `mine` is only the plants they typed. */
export function planOf(message: string, had: string[], mine: string[] = had): Plan {
  const text = plainNot(message.replace(/[\u2018\u2019]/g, "'"));
  const symbol = (n: string) => verdictOf(n, "CA").usda_symbol ?? n.toLowerCase();
  const old = new Set(had.map(symbol)), isMine = (n: string) => old.has(symbol(n));
  const keep: string[] = [];
  const spare = (_: string, a?: string, b?: string) => {
    const names = typeof b === "string" && a === undefined ? b : a ?? "", next = names.search(NEXT_OUT);
    keep.push(...plants((next < 0 ? names : names.slice(0, next)).split(/\b(?:for|with|into)\b/i)[0]));
    return next < 0 ? " " : ` ${names.slice(next)}`;
  };
  const asks = takeKeeps(text.replace(NOT_OUT, spare).replace(LEAVE, spare).replace(EXCEPT, (all: string, names: string, at: number, now: string) => (KEEP_ALL.test(now.slice(0, at)) ? all : spare(all, names))), (names) => void spare("", names));
  const sentences = asks.split(/[.;!?\n]+/).filter((s) => s.trim());
  const trades = ASKS_IF.test(asks) ? [] : sentences.map((s) => swapsIn(s, isMine));
  const swaps = trades.flatMap((t) => t.swaps).filter((s) => !s.to || symbol(s.from) !== symbol(s.to)), more = trades.flatMap((t) => t.more);
  const fix = FIXES.test(asks) && (BAD_ONES.test(asks) || !swaps.length);
  const plan: Plan = { swaps, list: [], fix, keep, more };
  if (!had.length) return plan;

  const pasted = text.includes("\n");
  const kept = sentences.filter((s) => !(/\b(?:instead|in place|rather) (?:of|than)\b/i.test(s) && swapsIn(s, isMine).swaps.length));
  // "I saw kudzu and nandina in the park" isn't a list of theirs.
  if (othersPlants(text)) return plan;
  // "My list is kudzu and salal" is a list. "My plants are next to the ivy and the nandina" isn't.
  const given = listTheyGave(text);
  // One plant is a whole list only when they say so: "my list is just English ivy".
  if (given) { const all = plants(given); if (all.length > 1 || (all.length === 1 && /\b(?:just|only)\b/i.test(text))) return { ...plan, swaps: swaps.filter((s) => s.to), list: all }; }
  if (!pasted && MY_LIST_IS.test(text)) return plan;
  let rest = text.split("\n").filter((l) => !pasted || !isHeading(l)).join("\n").replace(ASKING, " ");
  if (kept.length < sentences.length) rest = kept.join(". ").replace(ASKING, " ");
  rest = pulledIn(rest).rest;
  let named = plants(rest);
  // "Swap the bad ones im planting ivy, broom and lavender", all in one breath.
  if (named.length < 2 && BAD_ONES.test(text) && PLANTING.test(text) && !swaps.some((s) => s.to)) { named = plants(text); rest = text; }
  const words = named.reduce((t, n) => t.replace(n.toLowerCase(), " "), rest.toLowerCase());
  if (named.length < 2 || ADDING.test(words) || NOT_A_LIST.test(words)) return plan;
  // Letting go of their old list loses plants, so it has to be clear: they named a state or asked for the bad ones to go,
  // or they typed most of the old plants again.
  const back = named.filter(isMine).length, inState = statesIn(text, nameCheck()).length > 0;
  if (!(inState || (back > 0 && fix) || (back > 1 && back * 2 > mine.length && named.length >= mine.length))) return plan;
  if (!(pasted || PLANTING.test(words) || (named.length > 2 && back > 0) || BAD_ONES.test(text))) return plan;
  return { ...plan, swaps: swaps.filter((s) => s.to), list: named };
}
