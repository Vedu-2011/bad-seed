/** One question in, one checked answer out. The AI picks the steps and writes a line or two; code runs the steps, draws the cards and reads the line. */
import type Anthropic from "@anthropic-ai/sdk";
import { todayISO } from "@/lib/dates";
import { STATE_NAMES, stateName } from "@/lib/states";
import { listItems, normalizeKey } from "@/lib/clean";
import { AiOff, callAI, MODELS, type Client, type Code, type Gate, type Model, type Params } from "./ai";
import { checkReply, sentences, type Reason } from "./check";
import type { Verdict } from "@/lib/schema";
import { chipOf, isFlagged, nameCheck, verdictOf, verdictsOf } from "./facts";
import { siteInfo } from "./info";
import { chatMessage, SYSTEM } from "./prompt";
import { isForeign, onlyAState, plantsIn, statesIn } from "./read";
import { shorten } from "./shorten";
import { titleOnly } from "./title";
import { planOf } from "./plan";
import { answerByRules, listBefore } from "./rules";
import { everyday } from "./everyday";
import { DEMO_PLANTS } from "@/lib/demo-shop";
import { BUY_LINE, LOOKS_LINE, mustSay, notAnswered, NATIVES_LINE, setAside, newCtx, NO_STATE, NOT_FOUND_LINE, plantBySymbol, plantOf, inOrder, runTool, safeName, TOOLS, TRAIT_LINE, WANTS_SWAP, WHY_LINE, sentenceFor, type Ctx } from "./tools";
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
const MAX_ROUNDS = 3;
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

export interface Page { words: string; plant: string; /** Plants the page shows, when it shows more than one. */ plants: string[]; state: string; list: ListItem[] }
const OTHER_PAGES: Record<string, string> = {
  "/": "The home page, with a box to paste a plant list.", "/method": "The page about how the site decides, its sources and its test scores.",
  "/privacy": "The privacy page.", "/extension": "The page about the Chrome extension.",
  "/audit": "The shop audit page. Questions about these shops, listings or counts are the shop_audit topic.",
};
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
    const list = listItems((url.searchParams.get("list") ?? "").slice(0, LIMITS.listText), LIMITS.listLines, nameCheck()).map((i) => ({ name: i.text.slice(0, LIMITS.name) }));
    if (list.length) return { ...none, state, list, words: "The result page for the list below. \"My list\" means that one." };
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
/** The words already own up to a plant I couldn't place. */
const UNSURE_SAID = /can't (?:tell|say|confirm)|couldn't find|don't (?:know|have)|which (?:kind|one)|more than one|several|full name|need/i;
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

/** The AI said it in its own words, so my line would only repeat it. */
const SAID_ALREADY: [string, RegExp][] = [
  [NOT_FOUND_LINE, /only means|doesn['’]t mean/i],
  [NATIVES_LINE, /\bcan(?:['’]t|not)\b[^.]*\b(?:looks?|size|sun|colou?r|speed|shade|height)\b/i],
  [LOOKS_LINE, /\bcan(?:['’]t|not)\b[^.]*\b(?:looks?|size|sun|colou?r|speed|shade|height)\b/i],
  [BUY_LINE, /\bstill (?:be )?(?:sell|sold|buy|bought)\b/i],
  [WHY_LINE, /\b(?:data|cards?|lists?|sources?)\b[^.]*\b(?:doesn['’]t|don['’]t|not)\b[^.]*\b(?:why|reasons?)\b|\bdon['’]t (?:have|know) (?:the reason|why)\b/i],
];
const straight = (s: string) => s.replace(/[\u2018\u2019]/g, "'");
/** "It" or "that" at the start leans on the line before. */
const LEANS = /^(?:it|its|it's|they|they're|them|both|neither|that|that's|this|these|those)\b/i;
/** "3 of them are listed" covers the ones it didn't name. */
const COUNTED = /\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|others?|rest)\b[^.]*\b(?:lists?|listed|banned)\b/i;
const EVERY = /\b(?:all|both|every|each)\b(?! (?:state|one|place)\b)[^.]*\b(?:lists?|listed|banned)\b/i;
/** "I checked both plants against Oregon's lists" and "Want swaps for kudzu?" don't tell anyone what I found. */
const tells = (l: string) => !/\?\s*$/.test(l) && !(/^(?:I(?:['’]ve| have)? (?:checked|looked|can|could)|(?:Each|Every|The|Its|Your) (?:plant['’]s )?cards?)\b/i.test(l) && !/\b(?:is|are|came up|isn['’]t|aren['’]t)\b/i.test(l));
const NOT_THERE = /(?:n['’]t|\b(?:not|none|neither|no))\b[^.]*\b(?:lists?|listed|find|found|came up)\b/i;
const JUST_SWAPS = new RegExp(`${WANTS_SWAP.source}|\\b(?:swaps?|swap\\w*|alternatives?|replac\\w*|substitut\\w*|natives?|recommend\\w*|suggest\\w*|ideas?|other options?)\\b`, "i");
/** They also want to know about the plant itself. "What can I plant" alone doesn't ask that. */
const ASKS_IF = /(?<!\b(?:what|which)(?: [\w-]+){0,4} )\b(?:can|could|may|should) (?:i|we|you)\b|\b(?:listed|banned|illegal|legal|allowed|invasive|noxious|ok|okay|fine|safe|bad|sold)\b/i;
/** Listed plants from the last message, in the states named there, that this answer never says are listed. */
function owed(ctx: Ctx, text: string): Verdict[] {
  const lines = sentences(text), clears = lines.some((l) => /n['’]t on (?:any|a) list/i.test(l));
  // A changed list or a draft answers something else. So do swaps, when that's all they asked for and the words name the plant or a swap.
  const m = ctx.said.split("\n").at(-1) ?? "", low = text.toLowerCase();
  const swapped = ctx.blocks.some((b) => b.kind === "swaps" || b.kind === "natives") && (ctx.blocks.some((b) => b.kind === "verdicts") || (JUST_SWAPS.test(m) && !ASKS_IF.test(m)))
    && ctx.verdicts.flatMap((v) => [v.common_name, v.name]).concat(ctx.swaps.flatMap((s) => [s.plant, ...s.picks.flatMap((p) => [p.common, p.name])])).some((n) => n && low.includes(n.toLowerCase()));
  if (!clears && (ctx.did.length > 0 || ctx.blocks.some((b) => b.kind === "draft" || b.kind === "list") || swapped)) return [];
  const check = nameCheck(), aside = setAside(ctx);
  const named = statesIn(m, check), places = named.length ? named : ctx.state ? [ctx.state] : [];
  const pairs = places.slice(0, 3).flatMap((st) => verdictsOf(plantsIn(m, check), st)).filter((v) => v.usda_symbol && isFlagged(v) && !aside(v));
  const listed = lines.filter((l) => !NOT_THERE.test(l) && tells(l) && (!/\binstead of\b/i.test(l) || /\b(?:lists?|listed|banned|variety|allowed)\b/i.test(l)));
  const it = pairs.length === 1 && listed.some((l) => /\b(?:it|this one|that one|this plant)\b.*(?:\blists?\b|\blisted\b|\bbanned\b|\bvariety\b|\ballowed\b)/i.test(l));
  const checked = (v: Verdict) => ctx.verdicts.some((o) => o.usda_symbol === v.usda_symbol && o.state === v.state);
  const counted = listed.some((l) => COUNTED.test(l) || EVERY.test(l));
  return pairs.filter((v) => !((it || counted) && checked(v)) && !listed.some((l) => [v.common_name, v.name, v.input_text].some((n) => n && l.toLowerCase().includes(n.toLowerCase())) && (places.length < 2 || l.includes(stateName(v.state)) || (counted && checked(v))))).slice(0, 3);
}
/** "It" in a follow-up is the plant from before. When another plant or another state was checked, only my own lines name which. */
function strayed(ctx: Ctx, text: string): boolean {
  if (ctx.verdicts.length === 0 || ctx.did.length > 0 || ctx.drafted) return false;
  const states = [...new Set(ctx.verdicts.map((v) => v.state))];
  if (states.length === 1 && ctx.state && states[0] !== ctx.state && !text.includes(stateName(states[0]))) return true;
  const turns = ctx.said.split("\n"), check = nameCheck();
  if (isForeign(ctx.said) || plantsIn(turns.at(-1) ?? "", check).length > 0 || !sentences(text).some((l) => LEANS.test(straight(l)))) return false;
  const known = verdictsOf([...turns.flatMap((t) => plantsIn(t, check)), ...plantsIn(ctx.page, check), ...ctx.earlier, ...ctx.list.flatMap((i) => [i.name, i.was ?? i.name])], states[0]).flatMap((v) => [v.usda_symbol, ...(v.candidates ?? []).map((c) => c.symbol)]);
  return known.length > 0 && ctx.verdicts.every((v) => !v.usda_symbol || !known.includes(v.usda_symbol));
}
/** Asked if a plant is OK along with something else, and only the something else was looked up. */
const ASKS_OK = /\b(?:can|could|should|is|are|am)\b.*\b(?:plant|buy|sell|ban\w*|legal|illegal|listed|allowed|invasive|ok|okay)\b/i;
const alsoAsked = (ctx: Ctx): string[] => (ASKS_OK.test(ctx.said.split("\n").at(-1) ?? "") ? notAnswered(ctx).filter(isFlagged).slice(0, 2).map(sentenceFor).filter((l) => !ctx.says.includes(l)) : []);
/** The code's own plain answer when the AI's words didn't hold up, or the checked words plus the lines that must never be left out. */
function wordsFor(ctx: Ctx, raw: string): { text: string; codes: Reason[] } {
  // "That one's outside my garden" doesn't belong next to an answer.
  const off = siteInfo("off_topic", "").say;
  if (ctx.says.some((l) => !off.includes(l))) ctx.says = ctx.says.filter((l) => !off.includes(l));
  const r = checkReply(raw, ctx, SYSTEM);
  const bad = r.dropped.filter((d) => d !== "long");
  const facts = ctx.verdicts.length > 0 || ctx.groups.length > 0;
  // They named a plant and the answer is about another one that isn't listed. Theirs gets its own line.
  const busy = ctx.did.length > 0 || ctx.blocks.some((b) => ["draft", "list", "swaps", "natives"].includes(b.kind));
  const skipped = [...(ctx.verdicts.some((v) => v.rung === "NL") || (facts && !busy) ? notAnswered(ctx).slice(0, 2) : []), ...owed(ctx, r.text)];
  // Every listed plant they named, whatever else they asked for.
  const sorting = notAnswered(ctx).filter(isFlagged).slice(0, 3);
  let unasked = [...new Set(skipped.map(sentenceFor))];
  // They asked for sun or size, and I have neither. My own words say so before any name, so no plant reads as if it fits.
  if (ctx.says.includes(TRAIT_LINE) && ctx.did.length === 0) return { text: firstWords([...sorting.map(sentenceFor), ...ctx.says], ctx.owe), codes: [] };
  if (!r.text || (bad.length > 0 && (r.claims === 0 || !facts))) return { text: firstWords([...unasked, ...ctx.says], ctx.owe), codes: r.dropped };
  if (strayed(ctx, r.text)) return { text: firstWords([...unasked, ...ctx.says], ctx.owe), codes: r.dropped };
  // Swaps were asked for, and none of them is left in the words.
  if (bad.length > 0 && ctx.blocks.some((b) => b.kind === "swaps" || b.kind === "natives") && !ctx.swaps.some((s) => s.picks.some((p) => r.text.toLowerCase().includes(p.common.toLowerCase())))) return { text: firstWords([...unasked, ...ctx.says], ctx.owe), codes: r.dropped };
  const said = sentences(r.text);
  const have = new Set(said.map((s) => s.toLowerCase()));
  const must = [...new Set(ctx.says)].filter((l) => (l === ENGLISH_LINE || ctx.owe.includes(l) || mustSay(l)) && !sentences(l).every((s) => have.has(s.toLowerCase())) && !(l === LOOKS_LINE && ctx.says.includes(NATIVES_LINE)) && !SAID_ALREADY.some(([line, re]) => l === line && re.test(r.text)));
  // Listed plants the AI's words walked past.
  const flagged = ctx.verdicts.filter(isFlagged);
  const inLine = (v: Verdict, l: string) => [v.common_name, v.name, v.input_text].some((n) => n && l.toLowerCase().includes(n.toLowerCase()));
  const results = said.filter(tells), told = results.join(" ");
  const named = (v: Verdict) => results.some((l) => inLine(v, l));
  const walked = flagged.length > 0 && ctx.verdicts.length > 1 && !EVERY.test(told) && !results.some((l) => COUNTED.test(l) && !NOT_THERE.test(l)) && flagged.some((v) => !named(v));
  const passed = walked || flagged.length > 0 && ctx.verdicts.length > 1 && !EVERY.test(told) && (bad.length > 0 ? flagged.some((v) => !named(v)) : !flagged.some(named) && !/\b(?:on|banned|listed)\b/i.test(said.filter((l) => !NOT_THERE.test(l)).join(" ").replace(/\b(?:No|Every|Listed ones)\b[^.]*I know[^.]*\./g, "")));
  // What I know about a loose name, and that I only have the federal list, are part of the answer too.
  const more = ctx.says.filter((l) => !have.has(l.toLowerCase()) && ((bad.length > 0 && /^(?:No|Every|Listed ones) .*I know/.test(l)) || (bad.length > 0 && !UNSURE_SAID.test(r.text) && /^I can't tell\b|\bso I can't tell\.$/.test(l)) || (/the only one I have for/.test(l) && !/federal/i.test(r.text))));
  // "That only means I didn't find it" goes right after a line that says so, or brings its own.
  const at = must.indexOf(NOT_FOUND_LINE), about = ctx.says[ctx.says.indexOf(NOT_FOUND_LINE) - 1], after = said.findLastIndex((l) => NOT_THERE.test(l));
  if (at >= 0 && after >= 0) { must.splice(at, 1); said.splice(after + 1, 0, NOT_FOUND_LINE); }
  else if (at >= 0 && about) must.splice(at, 0, about);
  // Two states were checked, and a plant listed in one was only named for the other, or not at all.
  const states = new Set(ctx.verdicts.map((v) => v.state));
  const missed = states.size < 2 || EVERY.test(r.text) ? [] : flagged.filter((v) => !said.some((l) => inLine(v, l) && l.includes(stateName(v.state)))).slice(0, 3).map(sentenceFor);
  // They asked me to change their list, so say what changed before anything else.
  const did = ctx.did.length && !/\bI(?:['’]ve| have)? (?:just |also )?(?:took|taken|removed|put|swapped|replaced|dropped)\b/i.test(r.text) ? ctx.did : [];
  // Its first "it" was about the AI's own line before, not about what I changed.
  if (did.length) while (said.length && LEANS.test(straight(said[0]))) said.shift();
  const sums = ctx.says.filter((l) => /^(?:\d+ (?:is|are) listed|Still listed): /.test(l));
  // The swap that went in is on a list itself, and the words don't say so.
  const stillOn = ctx.did.length > 0 && sums.length > 0 && !passed && flagged.some((v) => !said.some((l) => inLine(v, l) && /\b(?:lists?|listed|banned)\b/i.test(l))) && ctx.list.some((i) => !i.out && flagged.some((v) => v.input_text === i.name)) ? sums.filter((l) => l.startsWith("Still listed")) : [];
  // "Isn't on any list" never stands alone.
  if (ctx.verdicts.length === 0 && said.some((l) => /n['’]t on (?:any|a) list/i.test(l)) && !/\bonly means\b|\bcleared\b/i.test(r.text)) said.splice(said.findLastIndex((l) => NOT_THERE.test(l)) + 1, 0, NOT_FOUND_LINE);
  // The lines that must show get their room first.
  const summed = [...missed, ...(passed ? sums : [])].join(" ").toLowerCase();
  unasked = [...new Set(skipped.filter((v) => !(passed && !missed.length && sums.length > 0) || !summed.includes((v.common_name || v.name).toLowerCase())).map(sentenceFor))];
  const extra = [...new Set([...missed, ...(passed && !missed.length ? (sums.length ? sums : flagged.filter((v) => !named(v)).slice(0, 3).map(sentenceFor)) : []), ...stillOn, ...unasked, ...more, ...must])];
  const room = LIMITS.words - [...did, ...extra].join(" ").split(/\s+/).length;
  const own: string[] = [];
  for (const s of said) { if (extra.includes(s)) continue; if ([...own, s].join(" ").split(/\s+/).length > room) break; own.push(s); }
  return { text: firstWords([...did, ...own, ...extra], ctx.owe), codes: r.dropped };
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
  const done = (ctx: Ctx, text: string, mode: "ai" | "code", notice?: string) => finish(ctx, text, mode, from, undone && showList(ctx.list) === showList(list) ? undefined : req.undo, notice);
  const byRules = (code?: Code) => {
    const ctx = start();
    answerByRules(ctx, message, past, page);
    if (isForeign(message) && !ctx.topics.includes("other_language")) ctx.says.unshift(ENGLISH_LINE);
    if (!ctx.says.length) runTool(ctx, "site_info", { topic: "off_topic" });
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
    if (everyday(ctx, message, past, page, req.undo)) return done(ctx, firstWords(ctx.says, ctx.owe), "code");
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
    let raw = "";
    for (let round = 1; round <= MAX_ROUNDS; round++) {
      const last = round === MAX_ROUNDS;
      const res = await callAI(deps.client, deps.gate, deps.model, { ...base, tool_choice: last ? { type: "none" } : { type: round === 1 && m.forceTool ? "any" : "auto" } }, () => MAX_MS - (now() - started));
      if (res.stop_reason === "end_turn") { raw = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n"); break; }
      if (res.stop_reason !== "tool_use" || last) throw new AiOff("ai_stop");
      const calls = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use").slice(0, 6);
      if (calls.length === 0) throw new AiOff("ai_stop");
      const ran = new Map(inOrder(ctx, calls).map((c) => [c, runTool(ctx, c.name, c.input)]));
      const results = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use").map((c): Anthropic.ToolResultBlockParam => {
        const r = ran.get(c) ?? { ok: false, data: { error: "too many steps at once" } };
        return { type: "tool_result", tool_use_id: c.id, content: JSON.stringify(r.data), ...(r.ok ? {} : { is_error: true }) };
      });
      // Nothing left for the AI to write: my own fixed lines are the answer. This also means it can't be used to chat about anything else.
      if (ctx.says.length > 0 && ctx.verdicts.length === 0 && ctx.groups.length === 0 && !ctx.listChanged) return done(ctx, firstWords([...alsoAsked(ctx), ...ctx.says]), "ai");
      base.messages = [...base.messages, { role: "assistant", content: res.content }, { role: "user", content: results }];
    }
    // No tool was used, so there is nothing to check the words against.
    if (ctx.says.length === 0) { log(["no_tool"]); return byRules(); }
    if (isForeign(message) && !ctx.topics.includes("other_language")) ctx.says.unshift(ENGLISH_LINE);
    const { text, codes } = wordsFor(ctx, raw);
    if (codes.length) log(codes);
    return done(ctx, text, "ai");
  } catch (e) {
    const code = e instanceof AiOff ? e.code : "ai_down";
    log([code]);
    return byRules(code);
  }
}
