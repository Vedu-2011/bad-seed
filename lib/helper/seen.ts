/** What the person said about where a plant was: for sale, or growing. A report only repeats what they told me, and I ask when it isn't clear. */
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
export const TOOK_BACK = /\b(?:mix(?:ed)?[- ]?up|mistaken?|turn(?:s|ed) out|scratch that|never ?mind|nvm|misread|was wrong|not true|correction|take (?:that|it) back|(?:was|is|it'?s) (?:a |an |the )?(?:different|wrong|other|another) plant|forget (?:that|it)|kidding|jk)\b/i;
const ASKS = /^\W*(?:(?:hey|hi|so|ok|okay|and|but|um|please)\W+)*(?:do|does|did|is|are|was|were|can|could|will|would|has|have|should)\b(?! (?:i|we) (?:report|tell|write))(?! you (?:please |help |write|report|tell|fill|make|draft))/i;
const WRITE = "help|write|report|tell|fill|file|make|draft|send|let";
/** "Can you write a report?" asks me for something. It isn't a question about the shop. */
export const forMe = (l: string) => l.replace(new RegExp(`\\b(?:do you know|can you (?:tell|show) me|any idea|(?:i )?wanna know|i want to know) how (?:to|(?:i|we) (?:can|could|should|would|do))(?= (?:${WRITE}))`, "gi"), " please")
  .replace(new RegExp(`\\b(?:can|could|will|would|should) (?:you|u|ya|i|we|anyone|anybody|someone|somebody)\\b(?: please| pls| plz| just)?(?= (?:${WRITE}))`, "gi"), " please").replace(/\bhow (?:do|can|should|would) (?:i|we) (?=(?:report|tell|write))/gi, " please ").replace(/\bcan'?t believe\b/gi, " ");
/** A question about the shop, once what they ask of me is out of the way. */
export const asksIt = (line: string, asks: boolean) => { const l = forMe(line); return ASKS.test(l.trim()) || /\b(?:you think|any chance|do you know|does anyone|who sells|is it true|i wonder)\b/i.test(l) || (asks && l === line); };

const SHOP = "(?:shops?|stores?|nursery|nurseries|garden cent(?:er|re)s?|home depot|depot|lowe'?s|walmart|costco|target|etsy|ebay|amazon|craigslist|marketplace|market|online)";
const SHOP_WORD = new RegExp(`\\b${SHOP}\\b`, "i");
/** At a shop, or a shop that has it. "A question for the nursery" is neither. */
const AT_SHOP = new RegExp(`\\b(?:at|in|on|from|by|inside|visited) (?:(?!and|or|to|for|about|want|wants)[a-z0-9']+ ){0,4}?${SHOP}\\b|^\\W*online\\b|\\bonline\\s*$|\\b(?:saw|seen|found|spotted|noticed)\\b.*\\bonline\\b|\\b${SHOP}\\b(?: [a-z0-9']+){0,6}? (?:has|have|had|got|gets|keeps|puts|with)\\b`, "i");
const SELL = /(?<!\bto )\b(?:sells?|carry|carries|stocks?|stocked)\b|\b(?:selling|seller|sold|carrying|stocking|listing)\b|\b(?:for|on) sale\b|\bin stock\b|\bon (?:the |a )?(?:shelf|shelves)\b|\bbought\b|\$ ?\d|\b\d+ (?:dollars|bucks)\b/i;
/** "The house next door is for sale" sells no plant. */
const OTHER_SALE = /\b(?:real estate|hous\w*|home(?! depot)|farm|cabin|place|property|lot|land|condo|apartment|barn|car|truck|boat)\b/i;
/** "Cornell Farm sells it" is a shop with Farm in its name, and a farm that sells plants is a seller too. */
const FARM_SHOP = /\b(?:[A-Z][\w']*\s+)+Farms?\b|\bfarms?\b(?= (?:stand|shop|store|market|(?:that |who |which )?(?:sells?|carr(?:y|ies)|stocks?|is selling|are selling|has it for sale)))/g;
const otherSale = (t: string) => OTHER_SALE.test(t.replace(FARM_SHOP, " "));
/** "I bought tomatoes at the garden shop" */
const OTHER_BUY = /\b(?:bought|buy|buying|got|ordered) (?!it\b|them\b|one\b|this\b|that\b)[a-z]/i;
const GREW = /\b(?:planted|grow(?:s|ing|n)?|grew|all over|all along|full of|cover(?:s|ed|ing)|climb(?:s|ed|ing)|creep(?:s|ing)|crept|spread(?:s|ing)?|tak(?:es|en|ing) over|took over|invad(?:es|ed|ing)|sprout(?:s|ed|ing)|wild)\b/i;
const PLACE = /\b(?:trails?|parks?|roadside|road|highway|woods|forest|creek|river|stream|lake|pond|beach|canyon|ditch|hill|field|yard|backyard|lawn|fence|street|sidewalk|alley|path|playground|(?<=\b(?:at|by|near|behind|outside) (?:the |my |our |a )?)school|garden(?! (?:cent|shop|store))|neighbou?r'?s?|next door|driveway|parking lot)\b/i;
/** "River Road Nursery", "the nursery by the river": the place words belong to the shop. */
const SHOP_NAME = new RegExp(`\\b(?:(?:park|road|creek|river|lake|pond|beach|canyon|hill|field|street|garden|forest|woods|trail) )*${SHOP}\\b(?: (?:by|near|on|off|beside|next to) (?:the |a |my |our )?(?:[a-z0-9']+ )?(?:park|road|street|creek|river|lake|pond|beach|highway|trail|school)\\b| (?:down|up|across) the (?:road|street)\\b)?`, "gi");
/** "I'm growing tomatoes in my yard" */
const OTHER_GROW = /\b(?:grow|growing|grew|plant|planted) (?!(?:in|on|at|by|all|along|over|up|near|next|behind|out|outside|wild|there|here|like|fast|through|under|around|everywhere|it|them|down|across|somewhere|into|from|every|and|beside|between|against|inside|really|right|out)\b)[a-z]/i;
/** "A fence with a for sale sign" is about the house. */
const SIGN = /\b(?:for sale|sold|real estate) signs?\b/gi;
const YARD_SALE = /\b(?:yard|garage|estate|moving) sales?\b/gi;
/** "The Costco parking lot": sold there, or growing there? I ask. */
const LOT = new RegExp(`\\b${SHOP}(?:'?s)? parking lot\\b`, "i");
const GUESS = /\b(?:probably|possibly|perhaps|could be|worried|bet|guess|suspect|wish|hope|any (?:shop|store|nursery|place|one|body)|anyone|anybody|(?:school|book|science|class) report(?! (?:it|this|that|them)\b)|report (?:on|about) how)\b/i;
const GLIMPSE = /\b(?:saw|seen|spotted|found|noticed)\b/i;
const UNSAID = /\b(?:heard|hear|rumou?r|apparently|supposedly|(?<!\b(?:sign|label|tag) )says|thinks|friend did|example|sample|just asking|pretend|pulled|removed|dug|got rid|killed|ripped|friend (?:saw|found|says?|said|told)|told me|read|video|article|documentary|youtube|tiktok|book|news|found (?:this|your|the) (?:site|app|page|chat))\b/i;
const IT = /\b(?:it|its|it's|them|they're|that|this|those|these|some|one)\b/i;
export const ASKED_SEEN = "Did you see it for sale, or growing somewhere?";

/** Words that can answer "for sale, or growing somewhere?" */
export const saysWhere = (m: string): boolean => [SHOP_WORD, SELL, GREW, PLACE].some((re) => re.test(m));

const symbolsIn = (t: string, state: string): string[] => verdictsOf(plantsIn(t, nameCheck()), state).flatMap((o) => [...(o.usda_symbol ? [o.usda_symbol] : []), ...(o.candidates ?? []).map((c) => c.symbol)]);
interface Part { text: string; named: boolean; others: boolean; turn: number }
/** The pieces of what they said that are about this plant, or could be. A piece about another plant is left out, and so are questions, doubts and things taken back. */
function partsAbout(said: string, v: Verdict): Part[] {
  const out: Part[] = [];
  let before: string[] = [];
  const turns = straight(said).split("\n").map((t) => symbolsIn(t, v.state).includes(v.usda_symbol!));
  for (const l of saidLines(said)) {
    const skip = TOOK_BACK.test(l.later) || asksIt(l.line, l.asks);
    for (const text of forMe(l.line).split(/[,;]|\bbut\b|\b(?:and|while|because|where|so)\b(?= (?:i|i'm|we|it|its|it's|they|she|he|there|theres|there's|saw|found|noticed|now|the|my|our|their)\b)/i)) {
      const here = symbolsIn(text, v.state);
      const named = here.includes(v.usda_symbol!);
      const other = here.length > 0 ? !named : before.length > 0 && !before.includes(v.usda_symbol!) && (IT.test(text) || !turns[l.turn]);
      if (here.length) before = here;
      if (!skip && !other && text.trim() && !DOUBT.test(text) && !UNSAID.test(text) && !GUESS.test(text)) out.push({ text: text.replace(SIGN, " ").replace(YARD_SALE, " "), named, others: named && plantsIn(text, nameCheck()).length > 1, turn: l.turn });
    }
  }
  return out;
}

interface Weight { sale: number; grew: number; saleSaid: boolean; grewSaid: boolean; glimpse: boolean; mixed: boolean; two: boolean; plain: boolean }
function weigh(parts: Part[], answering: boolean): Weight {
  const w: Weight = { sale: 0, grew: 0, saleSaid: false, grewSaid: false, glimpse: false, mixed: false, two: false, plain: false };
  for (const { text, named, others } of parts) {
    const own = named ? 2 : 0, shop = SHOP_WORD.test(text);
    const sells = SELL.test(text) && !otherSale(text) && (named || !OTHER_BUY.test(text));
    const grows = GREW.test(text) && (named || !OTHER_GROW.test(text));
    if (sells) { w.saleSaid = true; w.sale = Math.max(w.sale, 3 + own); }
    else if ((AT_SHOP.test(text) && (named || !OTHER_BUY.test(text))) || (answering && shop)) w.sale = Math.max(w.sale, 2 + own);
    if (grows) { w.grewSaid = true; w.grew = Math.max(w.grew, 3 + own); }
    // "The garden center by the park" and "River Road Nursery" are shops.
    else if (PLACE.test(text) && !shop && !sells && (named || !OTHER_GROW.test(text))) w.grew = Math.max(w.grew, 1 + own);
    // "At the park by the Home Depot", "$200 clearing it from my yard": a shop or a price, and a place it grows.
    if (named && (shop || sells) && (grows || PLACE.test(text.replace(SHOP_NAME, " ")))) { w.mixed = true; if (others) w.two = true; }
    if (named && !sells && !grows && LOT.test(text)) w.two = true;
    // "Growing in pots at Lowe's, for sale" is for sale.
    if (named && sells && /\bfor sale\b/i.test(text)) w.plain = true;
    if (GLIMPSE.test(text) && named) w.glimpse = true;
  }
  return w;
}
/** The words on my two buttons for this plant. Nothing else counts as a tap. */
export interface Buttons { for_sale: string; growing: string }
const ANSWERED = /^\W*(?:(?:yes|yeah|yep|it was|it'?s|its|i saw it|saw it|they were)\W+)*(for sale|growing)\W*$/i;
/** For sale, growing, or "" when they never said or the signs point both ways, so I ask. `hint` is the AI's reading: it can agree with mine, never win over it. */
export function whereSeen(said: string, v: Verdict, hint: string, answering = false, buttons: Buttons): "for_sale" | "growing" | "" {
  let lines = said.split("\n");
  // Their last tap or plain answer stands until they say something new about it: "growing", then "make it shorter".
  const quiet = (l: string) => !plantsIn(l, nameCheck()).length && !saysWhere(l) && !TOOK_BACK.test(l) && !DOUBT.test(l);
  for (let n = lines.length - 1; n >= 0; n--) {
    const l = normalizeKey(lines[n]);
    if (l === normalizeKey(buttons.for_sale)) return "for_sale";
    if (l === normalizeKey(buttons.growing)) return "growing";
    const answer = answering || n < lines.length - 1 ? ANSWERED.exec(lines[n])?.[1] : undefined;
    // An answer is about the plant named last before it.
    const named = answer ? lines.slice(0, n).map((x) => symbolsIn(x, v.state)).filter((s) => s.length).at(-1) : undefined;
    if (answer && (!named || named.includes(v.usda_symbol!))) return /sale/i.test(answer) ? "for_sale" : "growing";
    if (!quiet(lines[n])) break;
  }
  if (hint !== "for_sale" && hint !== "growing") hint = "";
  // "Make it shorter" says nothing about where it was, so the message before it is still the newest word on that.
  const asked = lines.length;
  while (!answering && lines.length > 1 && quiet(lines.at(-1)!)) lines = lines.slice(0, -1);
  const parts = partsAbout(lines.join("\n"), v);
  const read = (w: Weight, all: boolean): "for_sale" | "growing" | "" | "both" => {
    if (w.plain && !w.two) return "for_sale";
    if (w.two || (w.mixed && !hint && !answering) || (w.sale && w.grew)) return "both";
    if (w.sale) return "for_sale";
    return w.grew || (all && w.glimpse && hint === "growing") ? "growing" : "";
  };
  // The newest message says it best: "in a shop in Salem", right after I asked.
  const last = weigh(parts.filter((p) => p.turn === lines.length - 1), answering);
  const first = answering || (lines.length < asked && last.grew) || last.saleSaid || last.grewSaid || last.sale ? read(last, false) : "";
  const found = first || read(weigh(parts, false), true);
  return found === "both" || (hint && found !== hint) ? "" : found;
}

const NEIGHBOR = /^(?:neighbou?r|nabor|neibor|naybor)(?:s|'s|s')?$/i;
export const isNeighbor = (w: string): boolean => NEIGHBOR.test(w) || (/^n/i.test(w) && w.length > 5 && typos(normalizeKey(w).replace(/s$/, ""), "neighbor") <= 2);

const SHOPS = /^(?:shops?|stores?|nursery|nurseries|cent(?:er|re)|sellers?|depot|lowe'?s|walmart|costco)$/i;
export const GROUPS = /^(?:mom|mum|mother|dad|father|parents?|aunt|auntie|uncle|grandma|grandpa|grandparents|cousin|brother|sister|son|daughter|kids?|children|wife|husband|partner|nephew|niece|friends?|roommates?|housemates?|tenants?|renters?|coworkers?|landlord|landlady|gardener|landscaper|mayor|hoa|board|council|city|town|school|teacher|principal|coach|boss|club|church|class)$/i;
/** Nobody I have a word for, so it's written like a note to a neighbor: "the lady across the street". */
const SOMEBODY = /^(?:lady|guy|man|woman|people|folks|couple|owners?)$/i;
const IN_FRONT = "(?:(?:next[- ]door|across the street|local|garden|plant|nice|old|new|elderly|own|whole) )*";
const TO_WHOM = [
  new RegExp(`\\b(?:write|tell|text|email|send|give|draft|make|do|note|letter|message|line|something) (?:(?:a|an|the|my|our|me|this|that) )?(?:(?:nice|polite|short|friendly|quick|little|kind) )*(?:(?:note|letter|message|email|text|one|another|another one) )?(?:(?:to|for) )?(?:(?:my|our|the|a|that|their) )?${IN_FRONT}([a-z]+)`, "gi"),
  // "No, it's for the shop"
  new RegExp(`\\b(?:no|nope|actually|wait|sorry|oops|meant?|it'?s|this is|that'?s)\\b[, ]*(?:it'?s |this is |i meant? )?(?:for|to) (?:my|our|the|a) ${IN_FRONT}([a-z]+)`, "gi"),
  // "Same for the shop", "can I send it to my HOA too?"
  new RegExp(`\\b(?:one|another|same|it|this|that|version|copy)\\b[^.!?]{0,12}? (?:for|to|with) (?:my|our|the|a|his|her) ${IN_FRONT}([a-z]+)`, "gi"),
];
/** Who a letter is for, when they say it in these words. */
export function readerNamed(text: string): "nursery" | "neighbor" | "group" | "" {
  const m = text.replace(/[\u2018\u2019]/g, "'");
  for (const re of TO_WHOM) for (const hit of m.matchAll(re)) {
    const who = hit[1], after = m.slice(hit.index + hit[0].length);
    const known = GROUPS.test(who) || SOMEBODY.test(who) || isNeighbor(who);
    // "The city nursery", "my friend's shop" and "the guy at the nursery" are shops.
    if (SHOPS.test(who) || (known && /^(?:'?s)? (?:(?:at|from|in) (?:the|my|our|that) )?(?:garden |plant |flower )?(?:shop|store|nursery|garden cent)/i.test(after))) return "nursery";
    if (isNeighbor(who) || SOMEBODY.test(who)) return "neighbor";
    if (GROUPS.test(who)) return "group";
  }
  return "";
}
