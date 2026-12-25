/** What the person said about where a plant was: for sale, growing, or in a neighbor's yard. A letter only repeats what they told me. */
import { normalizeKey } from "@/lib/clean";
import type { Verdict } from "@/lib/schema";
import { nameCheck, verdictsOf } from "./facts";
import { plantsIn, typos } from "./read";

const straight = (s: string) => s.replace(/[\u2018\u2019]/g, "'");
/** What the person said, one sentence at a time, with what came right after it and everything after that. */
export const saidLines = (said: string): { line: string; next: string; later: string; asks: boolean; turn: number }[] => straight(said).split("\n").flatMap((turn, t, turns) => {
  const ls = turn.split(/(?<=[.!?])\s+/).filter((l) => l.trim());
  return ls.map((l, n) => ({ line: l.replace(/[.!?]+$/, ""), asks: /\?\s*$/.test(l) || ASKS.test(l), turn: t, next: ls[n + 1] ?? "", later: [...ls.slice(n + 1), ...turns.slice(t + 1)].join(" ") }));
});
export const DOUBT = /\b(?:not|never|no|nobody|none|without|doubt|hardly|barely|scarcely|unlikely|if|unless|whether|maybe|might|wonder|used to|years ago|any ?more|stopped|quit|almost|joking|kidding|lie|lied|lying|pretend|fake|false|made up|wrong)\b|n't\b|\b(?:dont|doesnt|didnt|isnt|wasnt|arent|cant|wont)\b/i;
export const TOOK_BACK = /\b(?:mix(?:ed)?[- ]?up|mistaken?|turn(?:s|ed) out|scratch that|never ?mind|nvm|misread|was wrong|not true|correction|take (?:that|it) back|forget (?:that|it)|kidding|jk)\b/i;
const ASKS = /^\W*(?:(?:hey|hi|so|ok|okay|and|but|um|please)\W+)*(?:do|does|did|is|are|was|were|can|could|will|would|has|have|should)\b(?! (?:i|we) (?:report|tell|write))(?! you (?:please |help |write|report|tell|fill|make|draft))/i;
const WRITE = "help|write|report|tell|fill|file|make|draft|send|let";
/** "Can you write a report?" asks me for something. It isn't a question about the shop. */
export const forMe = (l: string) => l.replace(new RegExp(`\\b(?:do you know|can you (?:tell|show) me|any idea|(?:i )?wanna know|i want to know) how (?:to|(?:i|we) (?:can|could|should|would|do))(?= (?:${WRITE}))`, "gi"), " please")
  .replace(new RegExp(`\\b(?:can|could|will|would|should) (?:you|u|ya|i|we)\\b(?: please| pls| plz| just)?(?= (?:${WRITE}))`, "gi"), " please").replace(/\bhow (?:do|can|should|would) (?:i|we) (?=(?:report|tell|write))/gi, " please ").replace(/\bcan'?t believe\b/gi, " ");
/** A question about the shop, once what they ask of me is out of the way. */
export const asksIt = (line: string, asks: boolean) => { const l = forMe(line); return ASKS.test(l.trim()) || /\b(?:you think|any chance|do you know|does anyone|who sells|is it true|i wonder)\b/i.test(l) || (asks && l === line); };

const SHOP = "(?:shops?|stores?|nursery|nurseries|garden cent(?:er|re)s?|home depot|depot|lowe'?s|walmart|costco|target|etsy|ebay|amazon|craigslist|marketplace|market|online)";
const SHOP_WORD = new RegExp(`\\b${SHOP}\\b`, "i");
/** At a shop, or a shop that has it. "A question for the nursery" is neither. */
const AT_SHOP = new RegExp(`\\b(?:at|in|on|from|by|inside|visited) (?:(?!and|or|to|for|about|want|wants)[a-z0-9']+ ){0,4}?${SHOP}\\b|^\\W*online\\b|\\bonline\\s*$|\\b(?:saw|seen|found|spotted|noticed)\\b.*\\bonline\\b|\\b${SHOP}\\b(?: [a-z0-9']+){0,6}? (?:has|have|had|got|gets|keeps|puts|with)\\b`, "i");
const SELL = /(?<!\bto )\b(?:sells?|carry|carries|stocks?|stocked)\b|\b(?:selling|seller|sold|carrying|stocking|listing)\b|\b(?:for|on) sale\b|\bin stock\b|\bon (?:the |a )?(?:shelf|shelves)\b|\bbought\b|\$ ?\d|\b\d+ (?:dollars|bucks)\b/i;
/** "The house next door is for sale" sells no plant. */
const OTHER_SALE = /\b(?:hous\w*|home(?! depot)|farm|cabin|place|property|lot|land|condo|apartment|barn|car|truck|boat)\b/i;
/** "I bought tomatoes at the garden shop" */
const OTHER_BUY = /\b(?:bought|buy|buying|got|ordered) (?!it\b|them\b|one\b|this\b|that\b)[a-z]/i;
const GREW = /\b(?:grow(?:s|ing|n)?|grew|all over|all along|full of|cover(?:s|ed|ing)|climb(?:s|ed|ing)|creep(?:s|ing)|crept|spread(?:s|ing)?|tak(?:es|en|ing) over|took over|invad(?:es|ed|ing)|sprout(?:s|ed|ing)|wild)\b/i;
const PLACE = /\b(?:trails?|parks?|roadside|road|highway|woods|forest|creek|river|stream|lake|pond|beach|canyon|ditch|hill|field|yard|backyard|lawn|fence|street|sidewalk|alley|path|playground|school|garden(?! (?:cent|shop|store))|neighbou?r'?s?|next door)\b/i;
const GLIMPSE = /\b(?:saw|seen|spotted|found|noticed)\b/i;
const UNSAID = /\b(?:example|sample|just asking|pretend|pulled|removed|dug|got rid|killed|ripped|friend (?:saw|found|says?|said|told)|told me|read|video|article|documentary|youtube|tiktok|book|news|found (?:this|your|the) (?:site|app|page|chat))\b/i;
const IT = /\b(?:it|its|it's|them|they're|that|this|those|these|some|one)\b/i;
export const ASKED_SEEN = "Did you see it for sale, or growing somewhere?";

/** Words that can answer "for sale, or growing somewhere?" */
export const saysWhere = (m: string): boolean => [SHOP_WORD, SELL, GREW, PLACE].some((re) => re.test(m));

const symbolsIn = (t: string, state: string): string[] => verdictsOf(plantsIn(t, nameCheck()), state).flatMap((o) => [...(o.usda_symbol ? [o.usda_symbol] : []), ...(o.candidates ?? []).map((c) => c.symbol)]);
interface Part { text: string; named: boolean; turn: number }
/** The pieces of what they said that are about this plant, or could be. A piece about another plant is left out, and so are questions, doubts and things taken back. */
function partsAbout(said: string, v: Verdict): Part[] {
  const out: Part[] = [];
  let before: string[] = [];
  for (const l of saidLines(said)) {
    const skip = TOOK_BACK.test(l.later) || asksIt(l.line, l.asks);
    for (const text of forMe(l.line).split(/[,;]|\bbut\b|\b(?:and|while|because|where|so)\b(?= (?:i|i'm|we|it|its|it's|they|she|he|there|theres|there's|saw|found|noticed|now|the|my|our|their)\b)/i)) {
      const here = symbolsIn(text, v.state);
      const named = here.includes(v.usda_symbol!);
      const other = here.length > 0 ? !named : before.length > 0 && !before.includes(v.usda_symbol!) && IT.test(text);
      if (here.length) before = here;
      if (!skip && !other && text.trim() && !DOUBT.test(text) && !UNSAID.test(text)) out.push({ text, named, turn: l.turn });
    }
  }
  return out;
}

interface Weight { sale: number; grew: number; saleSaid: boolean; grewSaid: boolean; glimpse: boolean }
function weigh(parts: Part[], answering: boolean): Weight {
  const w: Weight = { sale: 0, grew: 0, saleSaid: false, grewSaid: false, glimpse: false };
  for (const { text, named } of parts) {
    const own = named ? 2 : 0, shop = SHOP_WORD.test(text);
    const sells = SELL.test(text) && !OTHER_SALE.test(text) && (named || !OTHER_BUY.test(text));
    const grows = GREW.test(text);
    if (sells) { w.saleSaid = true; w.sale = Math.max(w.sale, 3 + own); }
    else if ((AT_SHOP.test(text) && (named || !OTHER_BUY.test(text))) || (answering && shop)) w.sale = Math.max(w.sale, 2 + own);
    if (grows) { w.grewSaid = true; w.grew = Math.max(w.grew, 3 + own); }
    // "The garden center by the park" and "River Road Nursery" are shops.
    else if (PLACE.test(text) && !shop && !sells) w.grew = Math.max(w.grew, 1 + own);
    if (GLIMPSE.test(text) && named) w.glimpse = true;
  }
  return w;
}
/** For sale, growing, or "" when they never said. `hint` is the AI's reading, used only when they said both. */
export function whereSeen(said: string, v: Verdict, hint: string, answering = false): "for_sale" | "growing" | "" {
  const parts = partsAbout(said, v), last = said.split("\n").length - 1;
  const pick = (w: Weight) => {
    if (!w.sale && !w.grew) return "";
    if (w.sale && w.grew && ((w.saleSaid && w.grewSaid) || w.sale === w.grew)) return hint === "growing" ? "growing" : "for_sale";
    return w.sale > w.grew ? "for_sale" : "growing";
  };
  // The newest message says it best: "in a shop in Salem", right after I asked.
  const now = weigh(parts.filter((p) => p.turn === last), answering);
  if (answering || now.saleSaid || now.grewSaid || now.sale) { const p = pick(now); if (p) return p; }
  const all = weigh(parts, false);
  return pick(all) || (all.glimpse ? "growing" : "");
}

const WHO = "(?:neighbou?rs?'?s?|next door|across the (?:street|road)|down the (?:street|road|block)|behind (?:me|us)|upstairs|downstairs|(?:lady|guy|man|woman|people|family|folks|couple|house|yard)(?: next door| behind| across| beside| next to)|mrs|mr|ms|they|she|he|who)";
const HAS_IT = new RegExp(`\\b${WHO}\\b.*\\b(?:has|have|had|got|planted|(?:is |are )?growing|grows|'s)\\b|\\b(?:growing|planted|is|are) (?:[a-z]+ ){0,3}(?:next door|across the|behind (?:me|us)|in (?:her|his|their|the neighbou?r'?s?))`, "i");
const PLANS = /\b(?:want(?:s|ed)?|wanna|plan(?:s|ning)?|going|gonna|thinking|about|asked|asks|asking|like|love|should|hoping|hopes?) (?:to|of|if|me|about)\b/i;
const MINE = /\b(?:my|our) (?:(?:own|front|back|side) )?(?:yard|backyard|garden|lawn|house|place|side)\b/i;
/** They said the neighbor has it. Wanting to write to a neighbor isn't enough: the plant may be in their own yard. */
export function neighborHasIt(said: string, v: Verdict): boolean {
  const last = [v.common_name ?? "", v.name, v.input_text].flatMap((n) => normalizeKey(n).split(/[ -]/)).filter((w) => w.length > 2);
  const theirs = new RegExp(`\\b(?:her|his|their|neighbou?rs?'?s?) (?:(?!about|a|an|the|that|asking|note|to|why)[a-z]+ ){0,2}(?:${last.join("|") || "-"})\\b|\\bin (?:her|his|their|(?:my |the |our )?neighbou?rs?'?s?) (?:front |back |side )?(?:yard|backyard|garden|lawn)\\b`, "i");
  return partsAbout(said, v).map((p) => p.text.replace(/[a-z]{6,}/gi, (w) => (isNeighbor(w) ? "neighbor" : w))).some((text) => !MINE.test(text) && (theirs.test(text) || (HAS_IT.test(text) && !PLANS.test(text))));
}

const NEIGHBOR = /^(?:neighbou?r|nabor|neibor|naybor)(?:s|'s|s')?$/i;
export const isNeighbor = (w: string): boolean => NEIGHBOR.test(w) || (/^n/i.test(w) && w.length > 5 && typos(normalizeKey(w).replace(/s$/, ""), "neighbor") <= 2);
