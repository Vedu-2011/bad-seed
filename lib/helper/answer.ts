/** One question in, one checked answer out. The AI only picks the steps, the plant and the state. Code runs the steps, draws the cards and writes every word. */
import type Anthropic from "@anthropic-ai/sdk";
import { todayISO } from "@/lib/dates";
import { STATE_NAMES, stateName } from "@/lib/states";
import { listItems } from "@/lib/clean";
import { AiOff, callAI, MODELS, type Client, type Code, type Gate, type Model, type Params } from "./ai";
import { sentences } from "./check";
import type { Verdict } from "@/lib/schema";
import { chipOf, isFlagged, nameCheck, verdictOf, verdictsOf } from "./facts";
import { siteInfo } from "./info";
import { chatMessage, SYSTEM } from "./prompt";
import { isForeign, onlyAState, plantsIn, statesIn, whereTo } from "./read";
import { shorten } from "./shorten";
import { titleOnly } from "./title";
import { othersPlants, planOf } from "./plan";
import { asTyped } from "./said";
import { answerByRules, linesOut, listBefore, looseplants } from "./rules";
import { everyday, elsewhere } from "./everyday";
import { ownYard, stillThere } from "./where";
import { DEMO_PLANTS } from "@/lib/demo-shop";
import { notAnswered, setAside, surelyListed, kindsLine, newCtx, NO_STATE, overLines, plantBySymbol, plantOf, inOrder, runTool, safeName, TOOLS, TRAIT_LINE, WANTS_SWAP, sentenceFor, type Ctx } from "./tools";
import { LIMITS, type HelpReply, type HelpRequest, type ListItem, type Turn, type Undo } from "./types";

export interface Deps {
  client: Client | null;
  model: Model;
  gate: Gate;
  /** Asked once, right before the AI would be: why this visitor can't use it now (over a limit, no key, no counter), or null. This is what counts the question. */
  off: () => Promise<Code | null>;
  now?: () => number;
  /** Gets reason codes only, never anyone's words. */
  log?: (codes: string[]) => void;
}
const MAX_ROUNDS = 2;
const MAX_MS = 25_000;

const NOTICES: Record<Code, string> = {
  visitor_day: "You've used today's AI questions, so my rules are answering now.",
  too_fast: "That was quick, so my rules answered this one without the AI.",
  site_day: "The AI has hit today's spending limit, so my rules are answering now.",
  site_total: "The AI has hit its spending limit, so my rules are answering now.",
  store: "The AI is off right now, so my rules are answering.",
  no_key: "The AI is off right now, so my rules are answering.",
  ai_down: "The AI isn't answering, so my rules took this one.",
  ai_slow: "The AI was too slow, so my rules took this one.",
  ai_stop: "The AI got stuck, so my rules took this one.",
};

export interface Page { words: string; plant: string; /** Plants the page shows, when it shows more than one. */ plants: string[]; state: string; list: ListItem[]; /** Lines of the page's list past the ones I can take. */ over?: string[]; /** The page's list was too long to send, so I never saw the end of it. */ cut?: boolean }
const OTHER_PAGES: Record<string, string> = {
  "/": "The home page, with a box to paste a plant list.", "/method": "The page about how the site decides, its sources and its test scores.",
  "/privacy": "The privacy page.", "/extension": "The page about the Chrome extension.",
  "/audit": "The shop audit page. Questions about these shops, listings or counts are the shop_audit topic.",
};
/** The most I read of a page's list, to say what I left off. */
const PAGE_TEXT = 20_000, PAGE_LINES = 400;
/** What page the person is on, read from its address alone. A made-up address gives nothing. */
export function readPage(address: string): Page {
  const none: Page = { words: "", plant: "", plants: [], state: "", list: [] };
  let url: URL;
  try { url = new URL(address, "http://x"); } catch { return none; }
  const symbol = /^\/plant\/([A-Za-z0-9]{2,12})\/?$/.exec(url.pathname)?.[1]?.toUpperCase();
  const taxon = symbol ? plantBySymbol(symbol) : null;
  if (taxon) return { ...none, plant: taxon.accepted_name, words: `The page about ${taxon.common_names[0] ? `${taxon.common_names[0]} (${taxon.accepted_name})` : taxon.accepted_name}. "This plant" means that one.` };
  if (/^\/result\/?$/.test(url.pathname)) {
    const code = (url.searchParams.get("state") ?? "").toUpperCase();
    const state = Object.hasOwn(STATE_NAMES, code) ? code : "";
    const every = listItems((url.searchParams.get("list") ?? "").slice(0, PAGE_TEXT), PAGE_LINES, nameCheck()).map((i) => ({ name: i.text.slice(0, LIMITS.name) })).filter((i, at, all) => all.findIndex((o) => o.name.toLowerCase() === i.name.toLowerCase()) === at), list = every.slice(0, LIMITS.listLines);
    if (list.length || url.searchParams.get("cut") === "1") return { ...none, state, list, ...(url.searchParams.get("cut") === "1" ? { cut: true } : {}), over: every.slice(LIMITS.listLines).map((i) => i.name), words: "The result page for the list below. \"My list\" means that one." };
  }
  const path = url.pathname.replace(/(.)\/$/, "$1");
  if (path === "/demo-shop") {
    const plants = DEMO_PLANTS.map((p) => p.plant);
    return { ...none, plants, words: `The demo shop, a made-up shop for trying the extension. It shows ${plants.join(", ")}. "These" or "the plants here" means those.` };
  }
  const item = DEMO_PLANTS.find((p) => path === `/demo-shop/${p.slug}`);
  if (item) return { ...none, plant: item.plant, words: `A page in the made-up demo shop that shows ${item.plant}. "This plant" means that one.` };
  return Object.hasOwn(OTHER_PAGES, path) ? { ...none, words: OTHER_PAGES[path] } : none;
}

const ABOUT_LIST = /\b(?:(?:my|the|this|that|whole|entire) (?:\w+ )?list|these|everything|all of (?:it|them)|(?:my|the) plants|(?:which|what)(?: ones?| plants?)? (?:are|is|of)|any (?:\w+ )?plants|(?:any|all|the) (?:\w+ )?(?:of (?:them|these)|ones?))\b/i;
const LONG_LINK = "The list on this page is too long for me to read to the end, so I only looked at the first part. Paste the rest here and I'll check it.";
const ENGLISH_LINE = "I can only write in English for now.";
/** The first lines that fit. The ones in `first` get their room before any other, and every line keeps its place. */
const firstWords = (says: string[], first: string[] = []): string => {
  const all = [...new Set(says)], take = new Set<string>();
  const fits = (s: string) => [...take, s].join(" ").split(/\s+/).length <= LIMITS.words;
  for (const s of all) if (first.includes(s) && fits(s)) take.add(s);
  for (const s of all) { if (take.has(s)) continue; if (!fits(s)) break; take.add(s); }
  return all.filter((s) => take.has(s)).map((s) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase())).join(" ") || (says[0] ?? "");
};
const MEMO = 420;
/** The name that finds this plant again. A common name two plants share needs its Latin one. */
const nameToAsk = (v: Verdict): string => (!v.usda_symbol && !safeName(v.input_text) ? "a line I couldn't read as a plant" : v.usda_symbol && verdictOf(plantOf(v), v.state).usda_symbol !== v.usda_symbol ? `${plantOf(v)} (${v.name})` : plantOf(v));
/** What the cards showed, in a line the next question can lean on. */
function memoOf(ctx: Ctx): string {
  const rows = [...new Map(ctx.verdicts.map((v) => [`${plantOf(v)}|${v.state}`, `${nameToAsk(v)}: ${chipOf(v).words}`])).values()];
  const parts = [
    ...(ctx.groups.length ? [`showed the states for ${ctx.groups.map((g) => plantOf(g.plant)).join(", ")}`] : []),
    ...(rows.length ? [`${ctx.verdicts[0] ? stateName(ctx.verdicts[0].state) : ""} ${rows.join("; ")}`] : []),
    ...(ctx.drafted ? ["wrote a draft"] : []),
  ];
  return parts.length ? ` [cards: ${parts.join(". ").slice(0, MEMO)}]` : "";
}

/** Cautions that say the same thing in other words. One of each is enough in a reply. */
const CAUTIONS: RegExp[] = [
  /^That only means I didn't find it/, /^(?:NatureServe has no|I can't sort (?:by|swaps)|Check the label for sun)/, /^(?:My lists can't tell you if you can keep|I don't know the rules for a plant that's already|I can't tell you if anyone has to remove)/,
  /^I can't (?:give legal advice|give out permits|make a legal ruling)/, /^Pick the kind on its card/, /^For (?:the official answer|help)/,
];
/** Never the same line, or the same caution, twice in one reply. */
export function once(text: string): string {
  const had = new Set<string>(), given = new Set<number>();
  return text.split("\n").map((line) => {
    const all = sentences(line), kept = all.filter((l) => {
      const key = l.toLowerCase(), family = CAUTIONS.findIndex((re) => re.test(straight(l)));
      if (had.has(key) || (family >= 0 && given.has(family))) return false;
      had.add(key);
      if (family >= 0) given.add(family);
      return true;
    });
    return kept.length === all.length ? line : kept.join(" ");
  }).join("\n");
}
const showList = (l: ListItem[]) => JSON.stringify(l.map((i) => [i.name, i.was ?? "", !!i.out]));
const SOMEONE = "(?:aunt(?:ie)?|uncle|friend|buddy|cousin|sister|brother|mom|mother|dad|father|grand\\w+|neighbou?r|boss|teacher|son|daughter|parents|wife|husband|coworker|roommate)s?";
const THEIRS = new RegExp(`(?<!\\b(?:for|with|and|at|to|near|by|of) )\\b((?:my|our|a|some) (?:\\w+ )?${SOMEONE})(?: who)?(?: lives?| is|'s| are)?(?: (?:over|down|up|back|out))? (?:in|from) ([a-z][a-z.]+(?: [a-z.]+)?)`, "gi");
/** "I'm not in Oregon" names no other state, so nothing moves. */
const NOT_IN = /(?:\b(?:i|we|she|he|they)(?:'m|\u2019m| am|'re|\u2019re| are|'s|\u2019s| is)? )?\b(?:not|no longer|do(?:n['\u2019]?t| not)(?= live| garden)) (?:live |living |located |garden )?in ([a-z][a-z.]+(?: [a-z.]+)?)(?: more| any ?more)?[,;.]? ?(?:but |and )?/gi;
/** "I'm not in Ohio, I'm in Indiana" is about where they live. "Is ivy listed in Washington and not in Idaho" asks about both. */
const notThere = (message: string): string => {
  const states = statesIn(message).length;
  if (states === 1) return message.replace(/\b(?:not|n't|no longer) (?:live |living |located )?in ([a-z][a-z.]+(?: [a-z.]+)?)/gi, (all: string, place: string) => (statesIn(`in ${place}`).length ? "not there" : all));
  if (states < 1) return message;
  return message.replace(NOT_IN, (all: string, place: string, at: number) => {
    const lead = message.slice(0, at).slice(-60);
    const home = /^(?:i|we|she|he|they)\b/i.test(all) || /^\W*(?:(?:no|oh|wait|sorry|actually|well|ok|hey|hi|it['\u2019]?s|it is)\W+)*$/i.test(message.slice(0, at)) || /^\W*in [a-z ]{3,20}, ?$/i.test(message.slice(0, at)) || (/\b(?:i|we|my|our)\b[^.!?]{0,40}\bin [a-z ]{3,20}, ?$/i.test(lead) && !/(?:^|[.!?]\s*)(?:is|are|can|could|should|would|do|does|what|which|how|why|where)\b[^.!?]*$/i.test(lead)) || /\b(?:yard|garden|house|home|place|property|farm|live|lives|living)\b[^.!?]{0,30}\bin [a-z ]{3,20}, ?$/i.test(lead) || /\bmoved,? ?$/i.test(lead)
      || /\b(?:my|our) (?:new )?(?:house|home|place|yard|garden|apartment|property|farm)(?: is|['\u2019]s)? $/i.test(lead) || /\b(?:i|we)(?:'m|\u2019m| am|'re|\u2019re| are)? (?:live |living |located |based |garden |gardening |now )?in [a-z ]{3,20},? ?(?:and |but )?$/i.test(lead);
    return home && !/\b(?:or|why) $/i.test(message.slice(0, at)) && statesIn(`in ${place}`).length ? "" : all;
  });
};
/** "My aunt in Oregon wants me to take out the pear" is not a move to Oregon. */
function notTheirState(message: string): string {
  if (!/\b(?:swap|replace|remove|delete|drop|take|add|put|fix|get rid)\b/i.test(message) || /\b(?:her|his|their|hers|theirs|she|he|they|there|with (?:me|us)|(?:i|we)(?:'m| am|'re| are)? (?:live|living|garden|gardening)|we(?:'re| are))\b/i.test(message)) return message;
  return message.replace(THEIRS, (all: string, who: string, place: string) => {
    const two = statesIn(`in ${place}`), one = statesIn(`in ${place.split(" ")[0]}`);
    if (two.length !== 1) return all;
    return one.length && place.includes(" ") && one[0] === two[0] ? `${who} ${place.split(" ").slice(1).join(" ")}` : who;
  });
}
/** What "undo" goes back to: the list before this answer, or the older one when nothing changed. */
function before(ctx: Ctx, from: Undo, older?: Undo): Undo | undefined {
  // Only looking at a page's list, or checking it for another state, changes nothing of theirs.
  if (older?.mine && showList(from.list) === showList(ctx.list)) return older;
  if (showList(from.list) === showList(ctx.list) && (from.listState === ctx.listState || !ctx.list.length)) return older;
  if (from.list.length || !ctx.list.length) return from.list.length ? from : older;
  // A new list came with my swaps already in it. Undoing those leaves the plants they typed.
  const typed = ctx.list.some((i) => i.was || i.out) ? ctx.list.map((i) => ({ name: i.was ?? i.name })) : [];
  return { list: typed.filter((i, n) => typed.findIndex((o) => o.name.toLowerCase() === i.name.toLowerCase()) === n), listState: ctx.listState };
}

function finish(ctx: Ctx, raw: string, mode: "ai" | "code", from: Undo, older?: Undo, notice?: string): HelpReply {
  const text = once(raw), undo = before(ctx, from, older);
  // Two tools can ask for the same card.
  const seen = new Set<string>();
  const blocks = ctx.blocks.filter((b) => { const k = JSON.stringify(b); return !seen.has(k) && !!seen.add(k); });
  return { text, blocks, state: ctx.state, list: ctx.list, listState: ctx.listState, memo: memoOf(ctx), mode, ...(undo ? { undo } : {}), ...(notice ? { notice } : {}) };
}

const straight = (s: string) => s.replace(/[\u2018\u2019]/g, "'");
/** "3 of them are listed" covers the ones it didn't name. */
const COUNTED = /\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|others?|rest)\b[^.]*\b(?:lists?|listed|banned)\b/i;
const EVERY = /\b(?:all|both|every|each)\b(?! (?:state|one|place)\b)[^.]*\b(?:lists?|listed|banned)\b/i;
const NOT_THERE = /(?:n['’]t|\b(?:not|none|neither|no))\b[^.]*\b(?:lists?|listed|find|found|came up)\b/i;
/** "I checked 3 plants for Oregon" doesn't tell anyone what I found. */
const tells = (l: string) => !/\?\s*$/.test(l) && !(/^(?:I(?:['’]ve| have)? (?:checked|looked|can|could)|(?:Each|Every|The|Its|Your) (?:plant['’]s )?cards?)\b/i.test(l) && !/\b(?:is|are|came up|isn['’]t|aren['’]t)\b/i.test(l));
const JUST_SWAPS = new RegExp(`${WANTS_SWAP.source}|\\b(?:swaps?|swap\\w*|alternatives?|replac\\w*|substitut\\w*|natives?|recommend\\w*|suggest\\w*|ideas?|other options?)\\b`, "i");
/** They also want to know about the plant itself. "What can I plant" alone doesn't ask that. */
const ASKS_IF = /(?<!\b(?:what|which)(?: [\w-]+){0,4} )\b(?:can|could|may|should) (?:i|we|you)\b|\b(?:listed|banned|illegal|legal|allowed|invasive|noxious|ok|okay|fine|safe|bad|sold)\b/i;
/** Listed plants from the last message, in the states named there, that this answer never says are listed. */
function owed(ctx: Ctx, text: string): Verdict[] {
  const lines = sentences(text), clears = lines.some((l) => /n['’]t on (?:any|a) list/i.test(l));
  // A changed list or a draft answers something else. So do swaps, when that's all they asked for and the words name the plant or a swap.
  const m = ctx.said.split("\n").at(-1) ?? "", low = text.toLowerCase();
  const swapped = ctx.blocks.some((b) => b.kind === "swaps" || b.kind === "natives") && JUST_SWAPS.test(m) && !ASKS_IF.test(m)
    && ctx.verdicts.flatMap((v) => [v.common_name, v.name]).concat(ctx.swaps.flatMap((s) => [s.plant, ...s.picks.flatMap((p) => [p.common, p.name])])).some((n) => n && low.includes(n.toLowerCase()));
  if (!clears && (ctx.did.length > 0 || ctx.blocks.some((b) => b.kind === "draft" || b.kind === "list") || swapped)) return [];
  const check = nameCheck(), aside = setAside(ctx);
  const named = statesIn(m, check), places = named.length ? named : ctx.state ? [ctx.state] : [];
  const pairs = places.slice(0, 3).flatMap((st) => verdictsOf(plantsIn(m, check), st)).filter((v) => v.usda_symbol && isFlagged(v) && !aside(v));
  const listed = lines.filter((l) => !NOT_THERE.test(l) && tells(l) && (!/\b(?:instead|in place) of\b/i.test(l) || /\b(?:lists?|listed|banned|variety|allowed)\b/i.test(l)));
  const it = pairs.length === 1 && listed.some((l) => /\b(?:it|this one|that one|this plant)\b.*(?:\blists?\b|\blisted\b|\bbanned\b|\bvariety\b|\ballowed\b)/i.test(l));
  const checked = (v: Verdict) => ctx.verdicts.some((o) => o.usda_symbol === v.usda_symbol && o.state === v.state);
  const counted = listed.some((l) => COUNTED.test(l) || EVERY.test(l));
  // "“American burning bush” can mean more than one plant" says nothing about burning bush.
  const typed = [...new Set([...ctx.verdicts.flatMap((v) => [v.input_text, v.common_name, v.name]), ...ctx.verdicts.flatMap((v) => (v.candidates ?? []).flatMap((c) => [c.name, c.words]))].filter((n): n is string => !!n).map((n) => n.toLowerCase()))].sort((a, b) => b.length - a.length);
  const alone = (l: string, v: Verdict) => typed.filter((t) => [v.common_name, v.name, v.input_text].some((n) => n && t !== n.toLowerCase() && t.includes(n.toLowerCase())) && ![v.common_name, v.name, v.input_text].some((n) => n?.toLowerCase() === t)).reduce((s, t) => s.split(t).join(" "), l.toLowerCase());
  const firm = listed.filter((l) => !/\bcan mean more than one plant\b|\bi can['’]t tell\b|\bi don['’]t know\b/i.test(l) || /\bIf it's a kind of\b/i.test(l));
  return pairs.filter((v) => !((it || counted) && checked(v)) && !firm.some((l) => [v.common_name, v.name, v.input_text].some((n) => n && alone(l, v).includes(n.toLowerCase())) && (places.length < 2 || l.includes(stateName(v.state)) || (counted && checked(v)))));
}
/** They named a listed plant and no step looked it up. Whatever else they asked, they hear that it's listed. */
const alsoAsked = (ctx: Ctx): string[] => inFull(ctx, notAnswered(ctx).filter(surelyListed), 2).filter((l) => !ctx.says.includes(l));
/** The first few plants in full. The rest by name in one line, so no listed plant goes missing. */
function inFull(ctx: Ctx, vs: Verdict[], most: number): string[] {
  const say = (v: Verdict) => (isFlagged(v) || !surelyListed(v) ? sentenceFor(v) : `${sentenceFor(v)} ${kindsLine(v)}`.trim());
  const more = vs.slice(most).filter(surelyListed), names = [...new Set(more.map(plantOf))];
  if (!names.length) return vs.slice(0, most).map(say);
  const rest = `${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]} ${names.length > 1 ? "are" : "is"} on a list for ${stateName(more[0].state)} too.`;
  ctx.owe.push(rest);
  return [...vs.slice(0, most).map(say), rest];
}
/** What the AI's steps found, in my own lines. Nothing the AI wrote is ever shown. */
function lines(ctx: Ctx): string {
  // "That one's outside my garden" doesn't belong next to an answer.
  const off = siteInfo("off_topic", "").say;
  if (ctx.says.some((l) => !off.includes(l))) ctx.says = ctx.says.filter((l) => !off.includes(l));
  const facts = ctx.verdicts.length > 0 || ctx.groups.length > 0;
  if (!facts && !ctx.listChanged) return firstWords([...new Set([...(ctx.first ?? []), ...alsoAsked(ctx), ...ctx.says])], ctx.owe);
  // Every listed plant they named, whatever else they asked for.
  if (ctx.says.includes(TRAIT_LINE) && ctx.did.length === 0) return firstWords([...new Set([...(ctx.first ?? []), ...inFull(ctx, notAnswered(ctx).filter(isFlagged), 3), ...ctx.says])], ctx.owe);
  // They named a plant and the answer is about another one. Theirs gets its own line.
  const busy = ctx.did.length > 0 || ctx.blocks.some((b) => ["draft", "list", "swaps", "natives"].includes(b.kind));
  const skipped = [...(ctx.verdicts.some((v) => v.rung === "NL") || (facts && !busy) ? notAnswered(ctx).filter((v) => !ctx.topics.includes("poison") || surelyListed(v)) : []), ...owed(ctx, ctx.says.join(" "))].filter((v, n, all) => all.findIndex((o) => plantOf(o) === plantOf(v) && o.state === v.state) === n);
  // Someone may be sick: who to call comes before any plant.
  const first = ctx.first ?? [];
  return firstWords([...new Set([...first, ...inFull(ctx, skipped, 3), ...ctx.says])], ctx.owe);
}
/** How many states one answer covers. */
const STATES = 3;
/** They named two or three states: every one gets its answer. More than that, and I say which ones I left off. */
function everyState(ctx: Ctx, message: string): void {
  const named = whereTo(message, statesIn(message, nameCheck())), names = [...new Set(ctx.verdicts.map((v) => v.input_text))];
  if (named.length < 2 || !names.length || ctx.listChanged || ctx.drafted || ctx.blocks.some((b) => ["draft", "list", "natives"].includes(b.kind))) return;
  const wasAI = ctx.ai, home = ctx.home || ctx.state;
  ctx.ai = false;
  for (const state of named.slice(0, STATES)) if (!ctx.verdicts.some((v) => v.state === state)) runTool(ctx, "check_plants", { names, state });
  ctx.ai = wasAI;
  // Looking at another state for one question doesn't move them there.
  ctx.state = home;
  if (named.length > STATES) { const line = `I check ${STATES} states at a time, so ask me again for ${named.slice(STATES).map(stateName).join(", ").replace(/, ([^,]+)$/, " and $1")}.`; ctx.says.push(line); ctx.owe.push(line); }
}
const PETS = "dogs?|doggos?|doggy|cats?|kitty|pets?|pupp(?:y|ies)|pups?|kittens?|lab|horses?|pony|goats?|chickens?|hens?|ducks?|cows?|cattle|calf|sheep|lambs?|pigs?|rabbit|bunny|bunnies|hamster|guinea pigs?|livestock|tortoise|turtle|parrot|lizard|ferret|gerbil|llamas?|alpacas?|donkeys?|mules?|foal|mare|steers?|heifers?|kid goats?";
const KIN = "kids?|child(?:ren)?|baby|babies|toddlers?|infant|sons?|daughters?|boys?|girls?|brothers?|sisters?|nephews?|nieces?|grand\\w+|wife|husband|partner|spouse|mom|mum|mother|dad|father|parents?|aunt|uncle|cousins?|friends?|buddy|neighbou?rs?|roommate|students?|classmate|teen(?:ager)?|little (?:ones?|guy)|(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -](?:year|yr|month)s?[ -]olds?|man|woman|guy|people|someone|somebody|anyone";
/** Who could get sick, with nothing about a plant in it. */
const YOUNG = "kids?|child(?:ren)?|baby|babies|toddlers?|infant|sons?|daughters?|boys?|girls?|nephews?|nieces?|grandkids?|grandchild(?:ren)?|grandson|granddaughter|students?|teen(?:ager)?s?|little (?:ones?|guy|girl|boy|man)|people|someone|anyone";
const BEINGS = `(?:${PETS}|${KIN}|he|she|they|i|we)`;
const THIRD = `(?:${PETS}|${KIN}|he|she|they)`;
const BODY = "(?:arms?|skin|hands?|face|eyes?|mouth|throat|legs?|tongue|lips?|fingers?|stomach|belly|tummy|gums|neck|foot|feet|ears?|nose|chest|knees?|wrists?|body)";
const WHOSE = "(?:my|his|her|their|our|your|the|its|\\w+'s)";
const re = (s: string) => new RegExp(s, "i");
/** Someone ate it, or is sick. It counts whatever plant they name, or none. */
const SICK = [
  /\b(?:ate|aet|eat|eats|eaten|eating|chew\w*|swallow\w*|lick\w*|nibbl\w*|devour\w*|snack(?:ed|ing|s) on|scarf(?:ed|ing) (?:it|them|down|up)|gulp\w*|guzzl\w*|slurp\w*|polish(?:ed|ing) (?:it |them )?off|munch\w*|taste[ds]?|tasting|edible|poison\w*|toxic\w*|vomit\w*|threw up|throwing up|rash(?:es)?|itch\w*|blister\w*|allerg\w*|ingest\w*|drool\w*|foaming|nause\w*|hives|seizures?|convuls\w*|wheez\w*|welts?|unconscious|unresponsive|passed out|faint(?:ed|ing)|collapsed|diarrho?ea|pukes?|puked|puking|barf\w*|letharg\w*|stagger\w*|twitch\w*|puffy|chok(?:ed|ing|es) on|inhal\w*|spit(?:ting)? (?:it |them )?(?:out|up)|spat|smoothies?|up (?:his|her|their|its|my) nose|overdos\w*|(?:er|emergency room|urgent care|911))\b/,
  /\b(?:safe|ok|okay|fine|dangerous|deadly|bad|harmful|harmless) (?:for|around|with|near|to have around) (?:[\w']+ ){0,3}?(?:YOUNG|PETS|humans)\b(?!'?s? (?:school|class|yard|garden|house|project))/,
  // "Is ivy ok for my mom in Ohio" asks about the law there.
  /\b(?:safe|dangerous|deadly|harmful|harmless) (?:for|around|with|near|to have around) (?:[\w']+ ){0,3}?(?:KINPETS|humans)\b/,
  /\b(?:safe|ok|okay|fine|dangerous|bad|harmful) (?:for \w+ )?to (?:touch|handle|hold|smell|breathe|be around|have around|burn)\b|\b(?:pet|kid|child|dog|cat|horse)s?[- ](?:safe|friendly|proof)\b/,
  /\b(?:can|could|may|should|do|will) (?:my |our |the |a )?(?:PETS) (?:have|graze|get|like)\b/,
  /\b(?:not|isn't|aren't|wasn't) (?:acting|looking|doing) (?:right|well|normal|good|like (?:him|her|it)self)\b|\bBEINGS (?:[\w']+ ){0,2}?acting (?:weird|strange|funny|off|odd)\b/,
  /\bin (?:his|her|their|its|the baby's|my) (?:mouth|ear|nose|eyes?)\b/,
  /\b(?:deadly|lethal|fatal)\b/,
  /\b(?:kill|harm|hurt|make)s? (?:my |a |an |the |your |our |his |her |their )?(?:KINPETS|you|me|us|him|humans)\b/,
  /\bBEINGS (?:[\w']+ ){0,2}?(?:die|died|dying|dead|dies)\b(?! (?:to|in|last|years?|and (?:left|i|we|now)|when|\d+)\b)|\bcan you die\b/,
  /\bBEINGS (?!(?:can|could|should|may) (?:take|have) a )(?:[\w']+ ){0,3}?(?:bit|bites?|biting|bitten|gnaw\w*|chomp\w*|consum\w*|gobbl\w*|wolfed|scarfed|finished off|suck(?:ed|ing|s)?|drank|drinks?|drinking|drunk|sipped)\b/,
  /\bBEINGS (?:[\w']+ ){0,2}?(?:had|took|has|tried|tasted|popped) (?:a |an |some |a few |one |two |of |the ){0,3}(?:little |small |big )?(?:it )?(?:berr(?:y|ies)|bites?|mouthful|taste|sip|tea|nibble)\b(?! (?:on|in|for|from|all|of (?:the|my) yard)\b)/,
  /\b(?:THIRD (?:[\w']+ ){0,2}?(?:had|took|has|tried|tasted)|(?:i|we) (?:tried|tasted)) (?:a |an |some |a few |one |two |of |the ){0,3}(?:little |small |big )?(?:it )?(?:seeds?|pods?|beans?|petals?|leaf|leaves)\b(?! (?:on|off|in|for|from|all|of (?:the|my) yard)\b)/,
  /\b(?:PETS|YOUNG|(?:year|yr|month)s?[ -]olds?|he|she|they|we|i)\b[^.!?]{0,30}\b(?:got|gets|getting|get) (?:in)?to\b(?! (?:be|see|know|plant|grow|buy|have|pick|keep|go|do|work|choose|the (?:store|shop|nursery|park|house)|a fight|an argument|gardening|trouble|plants|natives?|native)\b)/,
  /\bBEINGS (?:[\w']+ ){0,2}?(?:tried|tasted) (?:a |an |some |the )?it\b(?! (?:in|at|on|out|to|near)\b)/,
  /\bsipp?(?:ed|ing|s)? (?:[\w']+ ){0,3}?(?:tea|juice|it)\b|\bcook(?:ed|ing)? (?:with )?(?:the |some |a few )?it\b/,
  /\b(?:made|making|make|brew\w*) (?:[\w']+ ){0,3}?(?:(?<!(?:compost|manure|worm|casting|castings|fertilizer) )tea|salad|soup|juice|jam)\b(?! (?:gardens?|beds?|plots?|roses?|plants?|bowls? garden)\b)|\b(?:steeped|steeping|brewed|brewing|infused)\b(?! (?:(?:some|a|my|our) )?(?:compost|manure|worm|coffee|beer|kombucha|cider|ale)\b(?![^.!?]*\b(?:with|from|of|using|in|out)\b))/,
  /\b(?:in|into|on|with) (?:my|our|the|his|her|their|a|some) (?:[\w']+ ){0,2}?(?:salad|soup|(?<!(?:compost|manure|worm|fertilizer) )tea|(?<!(?:plant|organic|tomato|rose|slow release) )food|dinner|lunch|breakfast|drink|juice|stew|stir ?fry|sandwich|meal|feed|water (?:bowl|dish)|food bowl)\b(?! (?:forests?|gardens?|plots?|beds?|roses?|breaks?|hour|time|stand|stall|truck|court|bank|web|desert|plants?|crops?)\b)/,
  /\bBEINGS (?:[\w']+ ){0,2}?(?:sampled|sampling|got (?:at|hold of|ahold of|a hold of)|gets at|put away|downed|inhaled|finished|helped (?:him|her|it|them)sel(?:f|ves) to)\b(?! (?:the |my |our |a |an )?(?:\w+ )?(?:store|shop|nursery|market|sale|park|lowe'?s|home depot|project|work|yard|garden|job|hole|bed|class|homework))/,
  /\bBEINGS (?:[\w']+ ){0,2}?(?:had|has had|took|eaten?) (?:a |an |some |a few |one |two |three |several |of |the |a bunch of |a handful of ){1,3}(?:little |small |big )?(?:it )?(?:flowers?|blossoms?|berr(?:y|ies)|roots?|bulbs?|stems?|sprigs?)\b(?! (?:on|off|in|for|from|at|by|near|all|of (?:the|my) yard|bed|beds|garden|pots?)\b)/,
  /\b(?:i'?m|i am|i feel|i got|i get|feel(?:s|ing)?|makes? (?:me|you|him|her|them|us)|made (?:me|him|her|them|us)|(?:is|are|was|got|gets|getting) (?:really |very |so )?)\s?(?:really |very |so )?sick\b(?! (?:of|and tired)\b)|\bBEINGS (?:[\w']+ ){0,2}?sick\b(?! (?:of|and tired)\b)/,
  /\b(?:can'?t|cannot|hard (?:to|for (?:him|her|me|them) to)|trouble|hardly|not|isn't|stopped|difficulty) breath(?:e|ing)\b(?! life\b)|\bheart (?:is |was )?(?:racing|pounding|beating)\b|\bstop (?:coughing|shaking|throwing)\b/,
  /\b(?:comi[oó]|comieron|trag[oó]|mordi[oó]|mastic[oó]|chup[oó]|prob[oó]|venenos[ao]|t[oó]xic[ao]|envenen\w*|intoxic\w*|v[oó]mit\w*|enferm[oa])(?![a-zà-ÿ])/,
].map((r) => re(r.source.replace(/KINPETS/g, `${KIN}|${PETS}`).replace(/YOUNG/g, YOUNG).replace(/THIRD/g, THIRD).replace(/BEINGS/g, BEINGS).replace(/PETS/g, PETS)));
/** Touching a plant, or a sore body part. Only a sign when a plant is in the talk too: "my hands are red from digging" isn't one. */
const TOUCHED = [
  re(`\\b${WHOSE} (?:\\w+ )?${BODY}\\b(?! (?:path|bridge|print|rest|stool))[^.!?]{0,30}\\b(?:burn\\w*|red(?! brick)|swell\\w*|swollen|sting\\w*|stung|tingl\\w*|numb|peel\\w*|bleed\\w*|hurts?|hurting|aches?|sore|puffy|on fire|broke out|breaking out|bumps?|water(?:ing|y)|itchy)\\b`),
  re(`\\b(?:burn\\w*|sting\\w*|stung|irritat\\w*)\\b[^.!?]{0,15}\\b(?:(?:my|his|her|their|our|your) (?:\\w+ )?${BODY}|me|him|us|them|my (?:${KIN}|${PETS}))\\b`),
  re(`\\b${BEINGS} (?:\\w+ )?(?:got |was |were |been )?(?:stung|burned|burnt) (?:by|from|on|bad)`),
  re(`\\b${BEINGS}\\b[^.!?]{0,20}\\b(?:shaking|trembling|limp|limping|scratching|coughing|swollen|swelling|bumps|dizz\\w*|bleeding|broke out|broken out|breaking out)\\b`),
  /\b(?:i'?m|i am|feel(?:s|ing)?|got|getting) (?:\w+ )?(?:dizz\w*|swollen|covered in (?:bumps|spots)|numb|itchy)\b/i,
  /\bfeel(?:s|ing)? (?:\w+ )?(?:weird|funny|ill|bad|awful|strange|unwell)\b(?! (?:for|about|that|because|if|to)\b)/i,
  re(`\\b(?:sap|juice|pollen|oil|leaves|it)\\b(?! (?:is )?(?:ok|okay|legal|illegal|allowed|banned|listed|fine|invasive)\\b)[^.!?]{0,15}\\b(?:on|in) (?:me|him|us|them|(?:my|his|her|their|our) (?:\\w+ )?(?:${BODY}|${KIN}|${PETS}))\\b(?!'s| (?:list|yard|garden))`),
  /\bgot (?:some |it |all )?(?:over |on ){1,2}(?:me|him|her|us|them)\b/i,
  re(`\\b${BEINGS} (?:\\w+ ){0,2}?(?:touch(?:ed|ing|es)?(?! (?:up|base|on)\\b)|brush(?:ed|es)? (?:up )?against|rubbed(?! (?:off|out)\\b)(?! (?:\\w+ ){1,3}(?:off|out)\\b)|handled|walked (?:through|into)(?! (?:the |a |my |our |an? \\w+ )?(?:local )?(?:store|shop|nursery|garden|house|yard|lowe|home|depot|park|plant sale))|fell (?:in|into|on))\\b`),
  re(`\\b${THIRD}\\b[^.!?]{0,30}\\b(?:play\\w* (?:with|in)(?! the idea)|(?:got|get|getting|gets) (?:a )?hold of|rolled in|rolling in|stay(?:s|ing)? away from|keep\\w* away from|grabb\\w*(?![^.!?]*\\b(?:rack|shelf|store|shop|nursery|sale|cart|aisle)\\b))\\b`),
  re(`\\b(?:a |bad )?burns? from\\b`),
  re(`\\bkeep (?:my |the |our )?(?:${KIN}|${PETS}) away\\b`),
];
/** Everyday talk that only sounds like it: "ivy is eating my fence", "she drinks coffee", "a bit". */
const NOT_SICK = /\b(?:my|the|our|this|that) it (?:is|are|looks?|got|seems?) (?:\w+ )?sick\b|\b(?:something|what|whats|what's|who) (?:is |'s |keeps )?eating\b|\b(?:i|we) walked through (?:the |some |a )?(?:\w+ )?it\b(?![^]*\b(?:legs?|arms?|skin|now|and)\b)|\beating (?:up |into |away at )?(?:my|our|the|his|her|their) (?:whole |entire |back |front )?(?:fence|house|wall|yard|garden|tree|trees|shed|lawn|porch|roof|bed|beds|gutters?)\b|\b(?:drank|drinks?|drinking|sipped) (?:(?!it )\w+ )?(?:coffee|water|beer|wine|soda|lemonade)\b(?! (?:from|with|that|out of|in))|\b(?:a|little|tiny|quite a) bit\b|\bburn(?:ing)? (?:it|them|the (?:pile|brush|weeds|debris|leaves))\b|\b(?:have|has|got|get|with|my) (?:\w+ )?allergies\b|\bpain in the (?:neck|butt)\b|\bat hand\b|\bcatnip\b/gi;
/** Deer eating the hostas is a garden question. */
const WILD = /\b(?:deer|bugs?|insects?|birds?|bees?|butterfl(?:y|ies)|caterpillars?|squirrels?|rabbits|voles?|slugs?|snails?|beetles?|worms?)\b/i;
const OURS = /\b(?:i|we|kid|kids|child(?:ren)?|baby|toddler|son|daughter|dog|cat|pet|puppy|kitten|horse|goats?|chickens?|people|someone|he|she)\b/i;
/** Next words that change the subject. */
const STILL = /^(?![^]*\b(?:add|remove|delete|drop|swap|replace|write|note|letter|report|list|thanks|thank|undo|clear|make it|which states|instead)\b)/i;
/** This message says someone may have eaten or touched something. */
function sounds(message: string, talk: string): boolean {
  if (/\bcatnip\b/i.test(message) && !plantsIn(message.replace(/catnip/gi, " "), nameCheck()).length) return false;
  // "Made tea from oleander" is a drink, though tea is a plant too.
  const named = looseplants(message, nameCheck()).filter((n) => !/^(?:teas?|(?:compost|manure) teas?|coffee|compost)$/i.test(n) || /\btea (?:roses?|gardens?|plants?|trees?|olives?|camellias?|shrubs?|bush(?:es)?)\b/i.test(message));
  // "ate ivy": only the plant's own words come out, never what somebody did with it.
  const plain = named.reduce((t, n) => t.split(n.toLowerCase().replace(/^(?:(?:ate|eat|eats|eaten|bit|bite|bites|lick|licks|chew|chews|swallow|swallows|touch|consume|taste|poison|toxic|dangerous|deadly) )+(?!ivy$|oak$|sumac$|hemlock$)/, "")).join(" it "), straight(message).toLowerCase()).replace(/\bpoison (?:ivy|oak|sumac|hemlock)\b/g, " it ").replace(/\s+/g, " ").replace(NOT_SICK, " ").replace(/\s+/g, " ");
  if (WILD.test(plain) && !OURS.test(plain)) return false;
  return SICK.some((r) => r.test(plain)) || ((named.length > 0 || plantsIn(talk, nameCheck()).length > 0 || /\b(?:plants?|weeds?|weeding|leaf|leaves|berr(?:y|ies)|vines?|hogweed|hemlock|poison)\b/i.test(message)) && TOUCHED.some((r) => r.test(plain)));
}
/** Someone may have eaten or touched it. Poison Control comes first, whatever else the answer holds, and it always fits. */
function poisonFirst(ctx: Ctx, message: string): void {
  const turns = ctx.said.split("\n"), was = turns.length > 1 ? turns[turns.length - 2] : "";
  // "My dog ate" and then "english ivy", or "what should I do" right after: it's still about the dog.
  if (!sounds(message, ctx.said) && !(was && was !== message && STILL.test(message) && message.split(/\s+/).length <= 25 && sounds(was, ctx.said))) return;
  const help = siteInfo("poison", ctx.state).say;
  ctx.first = help;
  if (!ctx.topics.includes("poison")) runTool(ctx, "site_info", { topic: "poison" });
  ctx.says = [...help, ...ctx.says.filter((l) => !help.includes(l))];
  ctx.owe = [...new Set([...help, ...ctx.owe])];
}

export async function answer(req: HelpRequest, deps: Deps): Promise<HelpReply> {
  const now = deps.now ?? Date.now;
  const started = now();
  const log = deps.log ?? (() => {});
  const check = nameCheck();
  const past: Turn[] = req.turns.slice(0, -1).slice(-(LIMITS.turns - 1)).map((t) => (t.role === "you" ? { ...t, text: shorten(titleOnly(t.text, check)) } : t));
  let message = titleOnly(req.turns.at(-1)?.text.trim() ?? "", check);
  if (message.includes("\n")) message = shorten(message);
  const page = readPage(req.page);
  const lastSaid = past.findLast((t) => t.role === "you" && (/\b(?:list|everything|all my)\b/i.test(t.text) || plantsIn(t.text, check).length > 0))?.text ?? "";
  message = asTyped(message, req.list.length > 0 || page.list.length > 0, page.plant !== "" || (!lastSaid.includes("\n") && !/\b(?:list|everything|all my)\b/i.test(lastSaid) && plantsIn(lastSaid, check).length === 1));

  // "oregon", after I asked which state: put it with the question I couldn't answer yet.
  const asked = [...past].reverse().find((t) => t.role === "me")?.text ?? "";
  // "In L.A." is the city. "In LA" is Louisiana.
  message = message.replace(/\b(in|near|around) l\.\s?a\.?(?![\p{L}\p{N}])/giu, "$1 California");
  message = notThere(message);
  if (req.list.length || req.state) message = ownYard(message);
  // "Can she plant it" after "my mom lives in Oregon" is about Oregon, and they still live where they did.
  const there = stillThere(message, past, req.state);
  if (there) message = `${message} (in ${there})`;
  const only = onlyAState(message, check, asked.includes(NO_STATE));
  const before = [...past].reverse().find((t) => t.role === "you")?.text ?? "";
  const joined = !!only && !!before && asked.includes(NO_STATE);
  if (joined) message = `${before}${before.includes("\n") ? "\n" : " "}(in ${stateName(only)})`;

  if (req.list.length) message = notTheirState(message);
  const spoken = [...past.filter((t) => t.role === "you").map((t) => t.text), message];
  const here = only ? [only] : statesIn(message, check);
  const list = req.list.length ? req.list : page.list, earlier = req.list.length ? [] : listBefore(spoken.slice(0, -1));
  const plan = planOf(message, list.length ? list.flatMap((i) => [i.name, i.was ?? i.name]) : earlier, list.length ? list.map((i) => i.was ?? i.name) : earlier);
  const start = () => newCtx({
    plan,
    state: here.length === 1 ? here[0] : req.state || page.state,
    allowed: [...(req.state ? [req.state] : []), ...(page.state ? [page.state] : []), ...spoken.flatMap((t) => statesIn(t, check))],
    said: spoken.join("\n"), heard: past.filter((t) => t.role === "me").map((t) => t.text).join("\n"), last: message, askedSeen: past.at(-1)?.role === "me" && /for sale, or growing somewhere\?|how you saw it/.test(past.at(-1)!.text), earlier, page: page.words,
    list, listState: req.list.length ? req.listState : page.state,
  });
  const from: Undo = { list, listState: (req.list.length ? req.listState : page.state) ?? "" };
  const undone = /^I undid the last change/.test(past.at(-1)?.text ?? "");
  // Somebody else's yard, or a trip: the answer is for that state, and they still live where they did.
  const stay = req.state && (there || othersPlants(message) || elsewhere(message)) ? req.state : "";
  /** The page's list is longer than I can take, and this answer is about all of it. */
  const rest = (ctx: Ctx) => {
    const all = Math.min(LIMITS.listLines, page.list.length), some = ctx.verdicts.length;
    if (req.list.length || !(page.over?.length || page.cut)) return;
    if (!ctx.listChanged && !ABOUT_LIST.test(message) && !(all ? some >= (all > 5 ? all - 5 : all) : !some && /\b(?:check|page|which|it|this|bad|banned)\b/i.test(message))) return;
    ctx.says.push(...overLines(ctx, page.over ?? [], ctx.state, "check"));
    if (page.cut) { ctx.says.push(LONG_LINK); ctx.owe = [...new Set([...ctx.owe, LONG_LINK])]; }
  };
  const done = (ctx: Ctx, text: string, mode: "ai" | "code", notice?: string) => { if (stay && !ctx.listChanged) ctx.state = stay; return finish(ctx, text, mode, from, undone && req.undo ? { ...req.undo, undid: true } : req.undo, notice); };
  const byRules = (code?: Code) => {
    const ctx = start();
    answerByRules(ctx, message, past, page);
    if (isForeign(message) && !ctx.topics.includes("other_language")) ctx.says.unshift(ENGLISH_LINE);
    if (!ctx.says.length) runTool(ctx, "site_info", { topic: "off_topic" });
    rest(ctx);
    everyState(ctx, message);
    poisonFirst(ctx, message);
    if (ctx.topics.includes("poison")) ctx.says = ctx.says.filter((l) => !siteInfo("off_topic", "").say.includes(l));
    return done(ctx, firstWords(ctx.says, ctx.owe), "code", code && NOTICES[code]);
  };
  const plain = (text: string) => ({ ...done(start(), text, "code"), memo: "" });

  if (!message) return plain("Type a plant and your state, and I'll check it.");
  // The state I put behind their question doesn't count against them.
  if (message.length > LIMITS.message + (joined || there ? 40 : 0)) {
    if (!message.includes("\n")) return plain(`That's a lot for me to read at once. Keep it under ${LIMITS.message} characters, or paste your plants one on each line.`);
    return byRules();
  }
  // Undo, "keep the ivy", "actually I'm in Ohio": one right answer each, so no AI question is spent on them.
  if (!only) {
    const ctx = start();
    if (linesOut(ctx, message, past) || everyday(ctx, message, past, page, req.undo)) { rest(ctx); poisonFirst(ctx, message); return done(ctx, firstWords(ctx.says, ctx.owe), "code"); }
  }
  const off = (await deps.off()) ?? (deps.client ? null : "no_key");
  if (off || !deps.client) { log([off ?? "no_key"]); return byRules(off ?? "no_key"); }

  try {
    const ctx = start();
    const m = MODELS[deps.model];
    const base: Params = {
      model: deps.model, max_tokens: m.maxTokens, output_config: { effort: "low" }, tools: TOOLS,
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: chatMessage({ today: todayISO(new Date(started)), state: ctx.state, page: ctx.page, list: ctx.list, listState: ctx.listState, turns: past, message }) }],
    };
    ctx.ai = true;
    // One question to the AI picks the steps. It gets a second try only when none of its steps could run.
    for (let round = 1; round <= MAX_ROUNDS && !ctx.says.length; round++) {
      const res = await callAI(deps.client, deps.gate, deps.model, { ...base, tool_choice: { type: round === 1 && m.forceTool ? "any" : "auto" } }, () => MAX_MS - (now() - started));
      if (res.stop_reason === "end_turn") break;
      const all = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use"), calls = all.slice(0, 6);
      if (res.stop_reason !== "tool_use" || calls.length === 0) throw new AiOff("ai_stop");
      const ran = new Map(inOrder(ctx, calls).map((c) => [c, runTool(ctx, c.name, c.input)]));
      // The step it picked isn't one they asked for, and asking again won't change that.
      if ([...ran.values()].some((r) => !r.ok && (r.data as { final?: boolean } | null)?.final)) break;
      const results = all.map((c): Anthropic.ToolResultBlockParam => {
        const r = ran.get(c) ?? { ok: false, data: { error: "too many steps at once" } };
        return { type: "tool_result", tool_use_id: c.id, content: JSON.stringify(r.data), ...(r.ok ? {} : { is_error: true }) };
      });
      base.messages = [...base.messages, { role: "assistant", content: res.content }, { role: "user", content: results }];
    }
    if (ctx.says.length === 0) { log(["no_tool"]); return byRules(); }
    rest(ctx);
    everyState(ctx, message);
    if (isForeign(message) && !ctx.topics.includes("other_language")) ctx.says.unshift(ENGLISH_LINE);
    poisonFirst(ctx, message);
    return done(ctx, lines(ctx), "ai");
  } catch (e) {
    const code = e instanceof AiOff ? e.code : "ai_down";
    log([code]);
    return byRules(code);
  }
}
