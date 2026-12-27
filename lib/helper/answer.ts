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
import { answerByRules, listBefore } from "./rules";
import { everyday, visits } from "./everyday";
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

export interface Page { words: string; plant: string; /** Plants the page shows, when it shows more than one. */ plants: string[]; state: string; list: ListItem[]; /** Lines of the page's list past the ones I can take. */ over?: string[] }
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
    const every = listItems((url.searchParams.get("list") ?? "").slice(0, PAGE_TEXT), PAGE_LINES, nameCheck()).map((i) => ({ name: i.text.slice(0, LIMITS.name) })), list = every.slice(0, LIMITS.listLines);
    if (list.length) return { ...none, state, list, over: every.slice(LIMITS.listLines).map((i) => i.name), words: "The result page for the list below. \"My list\" means that one." };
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

const ENGLISH_LINE = "I can only write in English for now.";
/** The first lines that fit. The ones in `first` get their room before any other, and every line keeps its place. */
const firstWords = (says: string[], first: string[] = []): string => {
  const all = [...new Set(says)], take = new Set<string>();
  const fits = (s: string) => [...take, s].join(" ").split(/\s+/).length <= LIMITS.words;
  for (const s of all) if (first.includes(s) && fits(s)) take.add(s);
  for (const s of all) { if (take.has(s)) continue; if (!fits(s)) break; take.add(s); }
  return all.filter((s) => take.has(s)).join(" ") || (says[0] ?? "");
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
const notThere = (message: string): string => statesIn(message).length !== 1 ? message : message.replace(/\b(?:not|n't|no longer) (?:live |living |located )?in ([a-z][a-z.]+(?: [a-z.]+)?)/gi, (all: string, place: string) => (statesIn(`in ${place}`).length ? "not there" : all));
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
  return pairs.filter((v) => !((it || counted) && checked(v)) && !firm.some((l) => [v.common_name, v.name, v.input_text].some((n) => n && alone(l, v).includes(n.toLowerCase())) && (places.length < 2 || l.includes(stateName(v.state)) || (counted && checked(v))))).slice(0, 3);
}
/** They named a listed plant and no step looked it up. Whatever else they asked, they hear that it's listed. */
const alsoAsked = (ctx: Ctx): string[] => notAnswered(ctx).filter(surelyListed).slice(0, 2).map((v) => (isFlagged(v) ? sentenceFor(v) : `${sentenceFor(v)} ${kindsLine(v)}`.trim())).filter((l) => !ctx.says.includes(l));
/** What the AI's steps found, in my own lines. Nothing the AI wrote is ever shown. */
function lines(ctx: Ctx): string {
  // "That one's outside my garden" doesn't belong next to an answer.
  const off = siteInfo("off_topic", "").say;
  if (ctx.says.some((l) => !off.includes(l))) ctx.says = ctx.says.filter((l) => !off.includes(l));
  const facts = ctx.verdicts.length > 0 || ctx.groups.length > 0;
  if (!facts && !ctx.listChanged) return firstWords([...alsoAsked(ctx), ...ctx.says], ctx.owe);
  // Every listed plant they named, whatever else they asked for.
  if (ctx.says.includes(TRAIT_LINE) && ctx.did.length === 0) return firstWords([...notAnswered(ctx).filter(isFlagged).slice(0, 3).map(sentenceFor), ...ctx.says], ctx.owe);
  // They named a plant and the answer is about another one. Theirs gets its own line.
  const busy = ctx.did.length > 0 || ctx.blocks.some((b) => ["draft", "list", "swaps", "natives"].includes(b.kind));
  const skipped = [...(ctx.verdicts.some((v) => v.rung === "NL") || (facts && !busy) ? notAnswered(ctx).filter((v) => !ctx.topics.includes("poison") || surelyListed(v)).slice(0, 2) : []), ...owed(ctx, ctx.says.join(" "))];
  // Someone may be sick: who to call comes before any plant.
  const first = ctx.first ?? [];
  return firstWords([...new Set([...first, ...skipped.map(sentenceFor), ...ctx.says])], ctx.owe);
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
const SICK = /\b(?:dogs?|cats?|pets?|pupp(?:y|ies)|kittens?|kids?|child(?:ren)?|baby|babies|toddlers?|sons?|daughters?|horses?|goats?|chickens?|he|she|they)\b[^.!?]{0,30}\b(?:got|gets|getting|get) (?:in)?to\b|\bin (?:his|her|their|its) mouth\b|\b(?:ate|eat|eats|eaten|eating|chew\w*|swallow\w*|lick\w*|nibbl\w*|munch\w*|taste[ds]?|tasting|edible|poison\w*|toxic\w*|sick|vomit\w*|threw up|throwing up|rash(?:es)?|itch\w*|blister\w*|allerg\w*)\b|\b(?:safe|ok|okay|fine|dangerous|bad|harmful|harmless) (?:for|around|with|near|to have around) (?:[\w']+ ){0,3}?(?:dogs?|cats?|pets?|pupp(?:y|ies)|kittens?|kids?|child(?:ren)?|baby|babies|toddlers?|sons?|daughters?|horses?|goats?|chickens?|livestock|cows?|sheep|rabbit|bunny|people|humans)\b/i;
const BEINGS = "(?:dogs?|cats?|pets?|pupp(?:y|ies)|kittens?|kids?|child(?:ren)?|baby|babies|toddlers?|sons?|daughters?|brother|sister|nephew|niece|grand(?:son|daughter|kids?)|horses?|goats?|chickens?|rabbit|bunny|he|she|they|i|we)";
/** More ways to say it: what they drank, how it feels, what the dog did with it. "Can I burn the ivy" and "my back hurts" aren't this. */
const SICK_TOO = [
  new RegExp(`\\b${BEINGS} (?:\\w+ )?(?:drank|drinks?|drinking|drunk|sipped)\\b`, "i"),
  /\b(?:ingest\w*|drool\w*|foaming|nause\w*|hives|seizures?|convuls\w*|wheez\w*|welts?|unconscious|passed out|collapsed|dizz\w*|(?:can'?t|cannot|hard to|trouble) breath\w*|swollen|swelling|diarrhea|overdos\w*|poison control|emergency room)\b/i,
  /\bfeel(?:s|ing)? (?:\w+ )?(?:weird|sick|funny|ill|bad|dizzy|awful|nauseous|numb|strange|unwell)\b/i,
  /\b(?:my|his|her|their|our|the|\w+'s) (?:\w+ )?(?:arms?|skin|hands?|face|eyes?|mouth|throat|legs?|tongue|lips?|fingers?|stomach|belly|tummy|gums|neck|foot|feet)\b[^.!?]{0,30}\b(?:burn\w*|red|swell\w*|sting\w*|stung|itch\w*|tingl\w*|numb|peel\w*|bleeding)\b/i,
  /\b(?:burn\w*|sting\w*|stung|irritat\w*|itch\w*)\b[^.!?]{0,15}\b(?:my|his|her|their|our|your) (?:\w+ )?(?:arms?|skin|hands?|face|eyes?|mouth|throat|legs?|tongue|lips?|fingers?)\b/i,
  /\b(?:eyes?|mouth|throat|tongue|stomach|belly|tummy|skin) (?:\w+ )?(?:hurts?|aches?|is sore)\b/i,
  new RegExp(`\\b${BEINGS}\\b[^.!?]{0,25}\\b(?:had|took|put)\\b[^.!?]{0,25}\\b(?:berr(?:y|ies)|bites?|mouthful|taste|tea)\\b`, "i"),
  new RegExp(`\\b(?!(?:i|we|they)\\b)${BEINGS}\\b[^.!?]{0,25}\\b(?:had|took|put)\\b[^.!?]{0,25}\\b(?:sap|seeds?|pods?|beans?|petals?|leaf|leaves)\\b`, "i"),
  new RegExp(`\\b(?!(?:i|we|they)\\b)${BEINGS}\\b[^.!?]{0,30}\\b(?:touch\\w*|grabb\\w*|play\\w* with|got (?:a )?hold of|rolled in|rolling in|handled|rubbed|brushed against|stay(?:s|ing)? away from|away from)\\b`, "i"),
  /\b(?:i|we|someone) (?:\w+ )?(?:touch(?:ed)?|brushed against|rubbed)\b/i,
  /\b(?:sap|juice|pollen|oil)\b[^.!?]{0,15}\b(?:on|in) (?:my|his|her|their|our)\b/i,
];
/** Deer eating the hostas is a garden question. */
const WILD = /\b(?:deer|bugs?|insects?|birds?|bees?|butterfl(?:y|ies)|caterpillars?|squirrels?|rabbits|voles?|slugs?|snails?|beetles?|worms?)\b/i;
const OURS = /\b(?:i|we|me|my|kid|kids|child(?:ren)?|baby|toddler|son|daughter|dog|cat|pet|puppy|kitten|horse|goats?|chickens?|people|someone|he|she)\b/i;
/** Someone may have eaten or touched it. Poison Control comes first, whatever else the answer holds, and it always fits. */
function poisonFirst(ctx: Ctx, message: string): void {
  const plain = plantsIn(message, nameCheck()).reduce((t, n) => t.split(n.toLowerCase()).join(" "), straight(message).toLowerCase()).replace(/\bpoison (?:ivy|oak|sumac|hemlock)\b/g, " ");
  if (!(SICK.test(plain) || SICK_TOO.some((re) => re.test(plain))) || (WILD.test(plain) && !OURS.test(plain))) return;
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

  // "oregon", after I asked which state: put it with the question I couldn't answer yet.
  const asked = [...past].reverse().find((t) => t.role === "me")?.text ?? "";
  if (req.list.length) message = notThere(message);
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
  // Right after an undo, the older list is the one they just undid. A second "put it back" must not bring that in again.
  const undone = /^I undid the last change/.test(past.at(-1)?.text ?? "");
  // Somebody else's yard, or a trip: the answer is for that state, and they still live where they did.
  const stay = req.state && (othersPlants(message) || visits(message)) ? req.state : "";
  /** The page's list is longer than I can take, and this answer is about all of it. */
  const rest = (ctx: Ctx) => { if (!req.list.length && page.over?.length && (ctx.listChanged || ctx.verdicts.length >= Math.min(LIMITS.listLines, page.list.length) - 5)) ctx.says.push(...overLines(ctx, page.over, ctx.state, "check")); };
  const done = (ctx: Ctx, text: string, mode: "ai" | "code", notice?: string) => { if (stay && !ctx.listChanged) ctx.state = stay; return finish(ctx, text, mode, from, undone && showList(ctx.list) === showList(list) ? undefined : req.undo, notice); };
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
  if (message.length > LIMITS.message + (joined ? 40 : 0)) {
    if (!message.includes("\n")) return plain(`That's a lot for me to read at once. Keep it under ${LIMITS.message} characters, or paste your plants one on each line.`);
    return byRules();
  }
  // Undo, "keep the ivy", "actually I'm in Ohio": one right answer each, so no AI question is spent on them.
  if (!only) {
    const ctx = start();
    if (everyday(ctx, message, past, page, req.undo)) { rest(ctx); poisonFirst(ctx, message); return done(ctx, firstWords(ctx.says, ctx.owe), "code"); }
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
