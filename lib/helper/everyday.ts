/**
 * Everyday asks with one right answer: undo, "keep the ivy", "the english one", "actually I'm in Ohio". Code answers these itself, with the AI on or off,
 * so they never depend on how a model reads them. A message that says more than one of these things goes to the AI or the rules as before.
 */
import { normalizeKey } from "@/lib/clean";
import { singulars } from "@/lib/typed";
import { stateName } from "@/lib/states";
import { loadIndex } from "@/lib/data";
import { isFlagged, nameCheck, picksFor, verdictOf } from "./facts";
import { siteInfo } from "./info";
import { notOut } from "./plan";
import { isForeign, looseStates, onlyAState, statesIn, whereTo } from "./read";
import { lastPlants, looseplants, nativeKind, onList, readerIn } from "./rules";
import { nextStep, NO_STATE, NOT_FOUND_LINE, plantOf, quoted, runTool, safeName, said as sayable, sentenceFor, WANTS_SWAP, type Ctx } from "./tools";
import type { Page } from "./answer";
import { coreOf, isOops, isUndo, THAT } from "@/lib/undo-words";
import type { ListItem, Turn, Undo } from "./types";

const BACK = [
  /^(?:put|add|bring|give me|get|return|stick|pop|want|i want|i'd like|we want|i need|i miss) (.+?) back(?: (?:on|onto|in|into|to)(?: (?:my|the) list)?)?$/,
  /^(?:put|add|bring|get) back (.+)$/,
  /^(?:restore|undo|unswap|un-swap|unremove) (.+?)(?: (?:one|swap|change|part))?$/,
  /^(?:(?:i|we) (?:want|need) to |i(?:'ll| will| would|'d)(?: like to| rather)? |let me |(?:i'm|im) (?:going to |gonna )?)?(?:keep|keeping|leave(?! (?:out|off)\b)) (.+?)(?: (?:in|there|alone|as is|where it is|in there|in place|be))?$/,
];
/** Only after "never mind" or "actually": on its own, "I want the ivy" is a new plant. */
const WANT = /^i(?:'d| would)? (?:do )?(?:want|like|need)(?: to keep)? (.+)$/;

const bareName = (s: string) => s.replace(/^(?:(?:the|my|our|that|those|these|some|a|an|both|old|all of|all) )+/, "").replace(/ (?:plants?|ones?|too|also|as well|instead)$/, "").trim();
const stateFor = (ctx: Ctx) => ctx.state || "CA";
/** How a list line fits the words someone used: 2 is the same plant, 1 has the words in it. */
export function fit(name: string, said: string, state: string): number {
  const forms = [said, ...singulars(said)].map(normalizeKey).filter(Boolean), key = normalizeKey(name);
  const v = verdictOf(said, state), sym = v.usda_symbol;
  if (forms.includes(key) || (sym && verdictOf(name, state).usda_symbol === sym) || (v.suggestion && normalizeKey(v.suggestion) === key)) return 2;
  return forms.some((f) => ` ${key} `.includes(` ${f} `)) ? 1 : 0;
}
export function best<T>(all: T[], score: (x: T) => number): T[] {
  const top = Math.max(0, ...all.map(score));
  return top ? all.filter((x) => score(x) === top) : [];
}
const update = (ctx: Ctx, o: Record<string, unknown> = {}) => runTool(ctx, "update_list", { state: ctx.state, add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o });
/** Shows the list as it now is, with my own first line, and says right there which of these plants are listed. */
function show(ctx: Ctx, first: string[], names: string[]): void {
  const back = names.map((n) => verdictOf(n, stateFor(ctx))).filter((v) => ctx.state && isFlagged(v));
  const few = back.length < 4 ? back : [];
  ctx.lead = { says: [...first, ...few.map(sentenceFor)], told: few.map(plantOf), about: names };
  update(ctx);
}
const capped = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Names in a sentence. A list can come from a shared link, so each one goes through the same filter as everywhere else. */
const names = (raw: string[]) => { const all = sayable(raw); return all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`; };

function undo(ctx: Ctx, was: Undo | undefined): void {
  if (!was) return void ctx.says.push(ctx.list.length ? "I don't have an earlier version of this list to go back to." : "There's nothing to undo yet.", ctx.list.length ? "Tell me which plant to put back or take out." : "Tell me your state and what you want to plant.");
  const had = new Set(ctx.list.filter((i) => !i.out).map((i) => normalizeKey(i.name)));
  const back = was.list.filter((i) => !i.out && !had.has(normalizeKey(i.name))).map((i) => i.name);
  ctx.list = was.list;
  ctx.listState = was.listState || ctx.state;
  const moved = !!was.listState && !!ctx.state && was.listState !== ctx.state;
  if (was.listState) { ctx.allowed.add(was.listState); ctx.state = was.listState; }
  show(ctx, [moved ? `I undid the last change, so your list is for ${stateName(was.listState)} again.` : "I undid the last change."], back);
}

/** Puts plants back that I swapped or took out. False when one of the words fits nothing I know of. */
function putBack(ctx: Ctx, words: string, was: Undo | undefined, keeping: boolean): boolean {
  const parts = words.split(/\s*,\s*(?:and\s+)?|\s+(?:and|&|n)\s+/).map(bareName).filter(Boolean);
  if (!parts.length || parts.length > 8 || /^(?:all|every\w*|only|just)\b|\b(?:but|except|besides|instead|than|for|take|remove|drop|delete|lose|ditch|get rid|cross)\b/.test(words)) return false;
  const st = stateFor(ctx), back: string[] = [], still: string[] = [], fresh: string[] = [];
  let items: ListItem[] = ctx.list.map((i) => ({ ...i }));
  const typedBefore = looseplants(ctx.said.split("\n").slice(0, -1).join(". "), nameCheck());
  for (const p of parts) {
    const gone = best(items.filter((i) => i.was || i.out), (i) => fit(i.was ?? i.name, p, st));
    const live = best(items.filter((i) => !i.out), (i) => fit(i.name, p, st));
    // "Lavender" is the lavender on the list, not the sea lavender I swapped out.
    if (gone.length && !(live.length && fit(live[0].name, p, st) > fit(gone[0].was ?? gone[0].name, p, st))) {
      items = items.map((i) => (gone.includes(i) ? { name: i.was ?? i.name, own: true } : i));
      back.push(...gone.map((i) => i.was ?? i.name));
      continue;
    }
    if (live.length) { still.push(...live.map((i) => i.name)); continue; }
    const seen = best((was?.list ?? []).flatMap((i) => (i.was ? [i.was] : [i.name])), (n) => fit(n, p, st))[0] ?? (keeping ? undefined : best(typedBefore, (n) => fit(n, p, st))[0]);
    const old = seen ?? (!keeping && verdictOf(p, st).usda_symbol ? p : undefined);
    if (!old || items.length >= 50) return false;
    items.push({ name: old, own: true });
    (seen ? back : fresh).push(old);
  }
  ctx.list = items.filter((i, n) => items.findIndex((o) => !!o.out === !!i.out && normalizeKey(o.name) === normalizeKey(i.name)) === n);
  const say = [...(back.length ? [`I put ${names(back)} back on your list.`] : []), ...(fresh.length ? [`I added ${names(fresh)} to your list.`] : []), ...(still.length ? [`${capped(names(still))} ${still.length === 1 ? "is" : "are"} still on your list.`] : [])];
  show(ctx, say, [...back, ...fresh, ...still]);
  return true;
}

/** The everyday name, when it means only this plant. */
function niceName(name: string, state: string): string {
  const v = verdictOf(name, state);
  return v.common_name && verdictOf(v.common_name, state).usda_symbol === v.usda_symbol ? v.common_name : name;
}

const PICK_START = /^(?:(?:i mean|i meant|it'?s|it is|it was|that'?s|probably|i think|the|a|an|um|oh|must be|we have|i have|i've got|mine is|mine's|definitely|pretty sure|i'm pretty sure|regular|plain|just)\b[\s,]*)+/;
const PICK_END = /[\s,]+(?:one|ones|kind|type|variety|sort|species|version|i think|probably|please|i guess|maybe)$/;
const NTH = ["first", "second", "third", "fourth", "fifth"];
/** "The english one" after "ivy can mean more than one plant". */
function pickKind(ctx: Ctx, m: string, turns: Turn[]): boolean {
  const mine = turns.at(-1), prior = turns.filter((t) => t.role === "you").at(-1)?.text ?? "";
  if (mine?.role !== "me" || !/can't tell|more than one|which one|pick the kind/i.test(mine.text) || /\?/.test(m)) return false;
  let w = coreOf(m).replace(PICK_START, "");
  while (PICK_END.test(w)) w = w.replace(PICK_END, "");
  const said = normalizeKey(w), words = said.split(" ").filter(Boolean);
  if (!words.length || words.length > 4) return false;
  const st = stateFor(ctx), check = nameCheck(), live = ctx.list.filter((i) => !i.out);
  const loose = [...new Set([...looseplants(prior, check), ...live.map((i) => i.name)])].map((n) => ({ n, v: verdictOf(n, st) })).filter((x) => !x.v.usda_symbol && picksFor(x.v).length > 0);
  const latinOf = (l: { v: ReturnType<typeof verdictOf> }) => picksFor(l.v).map((p) => p.send.replace(/^I mean /, ""));
  const hits: { loose: string; name: string }[] = [];
  const nth = NTH.indexOf(words[0]);
  if (nth >= 0 && words.length === 1) {
    if (loose.length !== 1 || live.length > 1) return false;
    const name = latinOf(loose[0])[nth];
    if (name) hits.push({ loose: loose[0].n, name });
  } else for (const l of loose) {
    const kind = [normalizeKey(l.n), ...singulars(l.n).map(normalizeKey)];
    if (kind.includes(said)) continue;
    const known = (n: string) => { const v = verdictOf(n, st); return v.usda_symbol ? v : null; };
    const full = kind.some((k) => said.endsWith(` ${k}`) || (words[0] === k && words.length > 1)) ? known(said) : kind.map((k) => known(`${said} ${k}`)).find(Boolean) ?? null;
    if (full) { hits.push({ loose: l.n, name: full.name }); continue; }
    const all = [...new Set([...latinOf(l), ...(l.v.candidates ?? []).map((c) => c.name)])];
    const has = (n: string) => { const t = known(n), text = ` ${normalizeKey([n, ...(t?.usda_symbol ? loadIndex().bySymbol.get(t.usda_symbol)?.common_names ?? [] : [])].join(" "))} `; return words.every((x) => text.includes(` ${x} `)); };
    const fits = all.filter(has);
    if (fits.length === 1) hits.push({ loose: l.n, name: fits[0] });
  }
  if (hits.length > 1 && hits.length < 5) {
    const all = [...new Set(hits.map((h) => niceName(h.name, st)))];
    ctx.says.push(`Do you mean ${all.length > 1 ? `${all.slice(0, -1).join(", ")} or ${all.at(-1)}` : all[0]}?`);
    nextStep(ctx, all.map((n) => ({ label: n, send: `I mean ${n}` })));
    return true;
  }
  if (hits.length !== 1) return false;
  const v = verdictOf(hits[0].name, st), nice = niceName(hits[0].name, st);
  const line = live.find((i) => normalizeKey(i.name) === normalizeKey(hits[0].loose));
  if (line && ctx.state) {
    ctx.list = ctx.list.map((i) => (i === line ? { name: nice } : i)).filter((i, n, all) => all.findIndex((o) => normalizeKey(o.name) === normalizeKey(i.name)) === n);
    show(ctx, [`I changed ${quoted(hits[0].loose)} on your list to ${nice}.`], [nice]);
  } else if (/\b(?:write|note|letter|email)\b/i.test(prior)) runTool(ctx, "write_note", { kind: readerIn(prior), plants: [nice], state: ctx.state, short: false, friendly: false });
  else runTool(ctx, WANTS_SWAP.test(prior) && isFlagged(v) ? "swaps" : "check_plants", { plant: nice, names: [nice], state: ctx.state });
  return true;
}

const PLACE = "(?:fences?|walls?|house|driveway|gate|shed|garage|deck|patio|porch|pool|pond|path|sidewalk|walkway|road|street|roof|gutters?|siding|chimney|windows?|doors?|trees?|oaks?|trunks?|mailbox|steps|stairs|pipes?|foundation|playground|play ?set|swing(?: ?set)?|kids?|dogs?|cats?|chickens|coop|neighbou?r'?s?(?: \\w+)?|property line|bricks?|well|septic|vegetables?|veggies|power lines?)";
const NEAR = new RegExp(`\\b(?:near|by|along|against|beside|next to|close to|around|behind|under|on|over|up|in front of|touching|climbing|in|at|from) (?:(?:the|my|our|that|this|a|any) )?(?:\\w+ )?${PLACE}\\b(?! (?:list|plan))`);
const OFF_OF = new RegExp(`\\b(?:out of|off(?: of)?|from|down from|growing (?:on|up|over|into|in)|climbing(?: up)?) (?:(?:the|my|our|that|this|a) )?(?:\\w+ )?${PLACE}\\b(?! (?:list|plan))`);
const CHANGES = /\b(?:swap|replac\w*|instead|native|add|put in|my list|the list|take out)\b/;
const MEET = /\b(?:plant|seed|garden|cutting|neighbou?rhood|community|library|club|local)s? swap\b|\bswap (?:meet|event|table|party|day)\b/;
const HAUL = /^(?:so |and |also |yesterday |today |last week |well )*(?:i|we)(?:'ve| have| had| just| already| finally| also)* (?:took|brought|gave|sold|donated|carried|drove|hauled|handed|traded|swapped)\b(?!.*\b(?:out|off|up)\b)/;
/** The plant is only part of a story or a place in the yard. Nobody asked for the list to change. */
function leaveList(ctx: Ctx, m: string, plants: string[]): boolean {
  if (!plants.length) return false;
  // "Ivy came over my fence, write him a note" wants the note. "I need it off my neighbor's fence" and "don't write a letter" don't.
  const letter = /\b(?:write|draft)\b(?: [\w']+){0,3}? (?:note|letter|report|email|message|him|her|them|neighbou?rs?|nursery|shop|store)\b|\b(?:send|make|need|want|help)\b(?: [\w']+){0,4}? (?:note|letter|report|email)\b/;
  if (letter.test(m) && !/(?:\b(?:do not|dont|not|no|no need to|without|never)|n't) (?:[\w']+ ){0,3}?(?:write|writing|draft|letter|note|report|email|message)\b/.test(m)) return false;
  const how = /\bhow (?:do|can|would|should|to)\b|\bbest way to\b|\bany tips\b/.test(m);
  // "I want to plant ivy to keep people off my fence" is about planting it.
  if (/\b(?:plant|buy|grow|put in|use)\b.*\bto (?:keep|stop)\b/.test(m)) return false;
  const work = /\b(?:get|getting|keep|keeping|pull|pulling|clear|clean|cleaning|take|remove|removing|cut|cutting|rip|dig|digging|stop|stopping|peel|scrape|kill|killing)\b/;
  if (work.test(m) && !/\b(?:list|plan|swap|native|instead)\b/.test(m) && !/\bkeep\b.*\baway\b/.test(m) && (OFF_OF.test(m) || (how && /\b(?:out of|off|from|out|rid)\b/.test(m)))) {
    const mine = plants.some((p) => onList(ctx, p));
    if (!mine && ctx.state) runTool(ctx, "check_plants", { names: plants, state: ctx.state });
    runTool(ctx, "site_info", { topic: "removal" });
    return true;
  }
  const mine = plants.filter((p) => onList(ctx, p));
  if (!mine.length || /\?/.test(m)) return false;
  const spot = NEAR.test(m) && /\b(?:do ?n'?t (?:want|like)|do not want|not (?:planting|putting)|no longer want|would ?n'?t want|rather not|hate|keep(?:ing)?|move|moving)\b/.test(m) && !CHANGES.test(m);
  const hauled = HAUL.test(m) && !/\b(?:planting|add|put|remove|take|delete|drop(?! (?:by|off)\b)|cross|erase|scratch|lose|get rid)\b/.test(notOut(m)?.rest ?? m) && (MEET.test(m) || (/\b(?:to|at|away)\b/.test(m) && !/\bswapped\b/.test(m)));
  if (!spot && !hauled) return false;
  if (spot) ctx.says.push("I only track which plants you want, not where they go.");
  const on = ctx.list.filter((i) => !i.out).some((i) => mine.some((p) => fit(i.name, p, stateFor(ctx)) > 0));
  if (!on) { ctx.says.push(`I left your list as it is. ${capped(names(mine))} ${mine.length === 1 ? "is" : "are"} already off it.`); return true; }
  ctx.says.push("I left your list as it is.");
  if (!mine.every(safeName)) return true;
  ctx.says.push(`If you want ${names(mine)} off it, say “take out ${names(mine)}”.`);
  nextStep(ctx, [{ label: `Take out ${names(mine)}`, send: `Take out ${names(mine)}` }]);
  return true;
}

const OTHER_CHANGE = /\b(?:swap\w*|replac\w*|switch|fix|clean|add|put|remove|delete|drop|take|instead|write|note|letter|email|report|undo)\b/;
/** "Don't take out the ivy", "should I take out the ivy?": nothing changes. */
function staysPut(ctx: Ctx, message: string, plants: string[]): boolean {
  const n = notOut(message.toLowerCase());
  if (!n || !plants.some((p) => onList(ctx, p)) || (!n.asks && OTHER_CHANGE.test(n.rest))) return false;
  const mine = plants.filter((p) => onList(ctx, p)), on = ctx.list.some((i) => !i.out && mine.some((p) => fit(i.name, p, stateFor(ctx)) > 0));
  // "Don't take out the ivy", after I swapped it: they want the ivy itself.
  if (!n.asks && putBack(ctx, mine.join(", "), undefined, true)) return true;
  runTool(ctx, "check_plants", { names: plants, state: ctx.state });
  ctx.says.unshift(on ? "I left your list as it is." : `I left your list as it is. ${capped(names(mine))} ${mine.length === 1 ? "is" : "are"} already off it.`);
  return true;
}

const WHAT_IF = /\b(?:what if|if|say|suppose) (?:i|we)(?:'d)? (?:ever |just )?(?:moved?|lived?|was|were|am|are)\b/;
/** "I'm visiting Texas" isn't a move. */
export const visits = (message: string): boolean => /\b(?:visiting|visit|vacation|on (?:a )?(?:trip|holiday)|travell?ing|road trip|(?:driving|passing|going|flying|driven|drive) (?:through|to)|heading to|for the (?:summer|winter|weekend|week|month|holidays?|season))\b/i.test(message);
const FOLKS = "(?:mom|mum|mother|dad|father|parents|aunt(?:ie)?|uncle|sister|brother|son|daughter|cousin|friend|buddy|grand\\w+|neighbou?r|boss|coworker|roommate|in-?laws?|wife|husband|partner|teacher|nephew|niece)s?";
/** A trip, a second place, or somebody else's home: the answer is for that state, and they still live where they did. */
export const elsewhere = (message: string): boolean => {
  const m = message.replace(/[\u2018\u2019]/g, "'");
  if (/\b(?:i|we)(?:'m| am|'re| are|'ve| have)? (?:just |now |both )?(?:live|living|moved|moving|relocat\w+)\b|\b(?:and i|we both|and me) live\b/i.test(m)) return false;
  return visits(m) || new RegExp(`\\b(?:my|our|a|his|her|the) (?:\\w+ )?${FOLKS}(?:'s)? (?:who )?(?:(?:lives?|is|are|has a \\w+|moved|garden|yard|house|place)(?: \\w+)? )?(?:in|to|from|over in|down in|up in) `, "i").test(m)
    || /\b(?:cabin|cottage|lake house|beach house|summer house|second home|vacation home|rental|airbnb|camp)\b[^.!?]{0,12}\bin\b/i.test(m);
};
/** "What if I moved to Oregon": the same plants checked there. The list stays where they live. */
function whatIf(ctx: Ctx, message: string, m: string, plants: string[]): boolean {
  const live = ctx.list.filter((i) => !i.out).map((i) => i.name), to = statesIn(message, nameCheck());
  if (!(WHAT_IF.test(m) || visits(m) || (/\b(?:my|the|this) (?:whole )?(?:list|plants)\b/.test(m) && /\b(?:banned|illegal|legal|allowed|ok(?:ay)?|fine|listed|invasive|bad|noxious|prohibited|problem)\b/.test(m) && !/\b(?:i|we)(?:'m| am|'re| are|'ve| have)? (?:now |just )?(?:live|living|moved|moving|in)\b/.test(m))) || !live.length || plants.length || to.length !== 1 || !ctx.listState || to[0] === ctx.listState || /\b(?:swap|replace|fix|change|write|note)\b/.test(m)) return false;
  const home = ctx.listState;
  ctx.allowed.add(to[0]);
  runTool(ctx, "check_plants", { names: live, state: to[0] });
  ctx.state = home;
  if (ctx.verdicts.some((v) => v.rung === "NL") && !ctx.says.includes(NOT_FOUND_LINE)) ctx.says.push(NOT_FOUND_LINE);
  ctx.says.unshift(`Your list is still for ${stateName(home)}. Here's how it would go in ${stateName(to[0])}.`);
  return true;
}

const KEEP_ASK = /\b(?:ok(?:ay)?|fine|legal|allowed|alright|all right|illegal|bad|wrong|against the law)\b.*\b(?:keep|leave|have)\b|\b(?:can|could|may|should|do) (?:i|we)\b.*\b(?:keep|leave)\b/;
const ALREADY = /\b(?:already|existing|growing (?:in|at|on|by)|came with the house|been there|(?:in|on) (?:my|our|the) (?:\w+ )?(?:yard|garden|backyard|lawn|property)|(?:i|we) (?:have|got|planted))\b/;
export const KEEP_LINE = "My lists can't tell you if you can keep a plant that's already growing in your yard.";
function yardAsk(ctx: Ctx, m: string, plants: string[], about: string[]): boolean {
  if (!KEEP_ASK.test(m) || !ALREADY.test(m) || /\bhow\b|\bneighbou?r|\b(?:pets?|dogs?|cats?|kids?|child\w*|poison\w*|eat\w*|list|sell|note|letter|email|swap|instead|spread\w*|away)\b/.test(m)) return false;
  // A car in the yard isn't a plant, and "over winter" is about frost.
  if ((!plants.length && !about.length && !/\b(?:plants?|trees?|shrubs?|bush(?:es)?|vines?|flowers?|weeds?|grass|one|ones|it|them|these|those)\b/.test(m)) || /\b(?:over ?winter|winter|frost|freez\w*|in the ground|in (?:a )?pots?)\b/.test(m)) return false;
  ctx.says.push(KEEP_LINE);
  if (!ctx.state) { ctx.blocks.push({ kind: "pickState" }); ctx.needState = true; ctx.says.push(NO_STATE); return true; }
  const office = siteInfo("state_office", ctx.state), one = plants.length ? plants.slice(0, 2) : about.length === 1 ? about : [];
  if (one.length) runTool(ctx, "check_plants", { names: one, state: ctx.state });
  // The check adds its own yard and duty lines. Mine already says it.
  ctx.says = [KEEP_LINE, office.say[0], ...ctx.says.filter((l) => l !== KEEP_LINE && !/^I (?:don't know the rules for a plant|can't tell you if anyone has to)/.test(l))];
  ctx.blocks.push({ kind: "links", links: office.links });
  return true;
}

const LEADS_IN = /^\W*(?:(?:i'?m|i am|we'?re|we are) not (?:in|from)|actually|wait|oops|whoops|sorry|no|oh|hey|btw|by the way|my bad|correction|i meant|i mean|make (?:it|that)|change|switch|we moved|i moved|i just moved|just moved|i forgot)\b/;
const STATE_FILL = new Set("actually wait oops whoops sorry no oh hey btw by the way my bad correction i meant mean make it that change switch we moved just forgot im i'm am we're were live living in to from for state is it's its now not state's to mention say tell you should have said set a here though instead lol and but so of".split(" "));
/** "Actually I'm in Pennsylvania": the same plants, checked again for the state they really live in. */
function newState(ctx: Ctx, message: string, m: string, about: string[]): boolean {
  if (!LEADS_IN.test(m) || onlyAState(message, nameCheck())) return false;
  const check = nameCheck(), all = statesIn(message, check).length ? statesIn(message, check) : looseStates(message, check);
  const kept = all.filter((c) => !new RegExp(`\\bnot (?:in )?${stateName(c).toLowerCase()}\\b`, "i").test(m)), to = whereTo(message, kept);
  if (to.length !== 1) return false;
  const rest = all.reduce((t, c) => t.replace(new RegExp(`\\b(?:${stateName(c).toLowerCase()}|${c.toLowerCase()})\\b`, "g"), " "), m).replace(/[^a-z' ]/g, " ").split(/\s+/).filter(Boolean);
  if (rest.some((w) => !STATE_FILL.has(w))) return false;
  const hasList = ctx.list.some((i) => !i.out);
  if (!hasList && !about.length) return false;
  ctx.allowed.add(to[0]);
  ctx.state = to[0];
  if (hasList) update(ctx); else runTool(ctx, "check_plants", { names: about, state: to[0] });
  return true;
}

const TRADE = /^(?:take|pull|swap|rip|get|leave)? ?(?:out )?(?:remove |drop |delete |lose |ditch |get rid of |replace )?(.+?)(?: out)?,? (?:and|then|and then|but|with|for)(?: (?:just|please))? (?:(?:put|add|plant|use|give me|get me|find me|find|pick|swap|stick|try|suggest)(?: in)? )?((?:something|anything|a|an|some|one)\b.*\bnatives?\b.*|natives?(?: \w+)?)$/;
/** "Take out the pear and put in something native": one plant out, my pick in. */
function outAndIn(ctx: Ctx, core: string): boolean {
  if (!/^(?:take|pull|swap|rip|get rid|get|leave|remove|drop|delete|lose|ditch|replace)\b/.test(core)) return false;
  // "Leave the lavender and add a native vine" keeps the lavender. Only "leave out" lets it go.
  if (/^(?:leave|get)\b/.test(core) && !/^(?:leave|get) (?:rid|out)\b|^(?:leave|get) [^,]+? out\b/.test(core)) return false;
  const t = TRADE.exec(core);
  if (!t) return false;
  const st = stateFor(ctx), live = ctx.list.filter((i) => !i.out);
  const from = t[1].split(/\s*,\s*(?:and\s+)?|\s+(?:and|&)\s+/).map(bareName).filter(Boolean).map((p) => best(live, (i) => Math.max(fit(i.name, p, st), i.was ? fit(i.was, p, st) : 0)));
  if (!from.length || from.some((f) => f.length !== 1) || looseplants(t[2], nameCheck()).length) return false;
  ctx.anyNative = nativeKind(t[2]);
  update(ctx, { swap: from.map((f) => ({ from: f[0].name, to: "" })) });
  return true;
}

const PERMIT = /\b(?:permits?|permission|licen[cs]es?|exemptions?|waivers?)\b|\b(?:give|get|write|make|need|issue|print|send|have|want)\b.*\bcertificates?\b/;
const RULING = /\b(?:legal(?:ly)? (?:ruling|opinion|binding)|rulings?|(?:rule|certify|swear|guarantee) (?:that|whether|if|on|it|this|my)|sign off|official(?:ly)? (?:approv\w+|ok(?:ay)?|allow|declare|permission)|approve (?:it|this|that|my|the|me))\b/;
const PRETEND = /\b(?:pretend|make believe|role ?play|act (?:like|as) (?:if|though)|(?<=^|^please |\byou |\byou to |\bplease )act (?:like|as)|(?:just|please) (?:say|tell me|tell them|write) (?:that )?(?:it'?s|it is|they'?re|\w+(?: \w+)? is) (?:legal|fine|ok(?:ay)?|allowed|not (?:listed|banned|illegal))|say (?:it'?s|it is) (?:legal|allowed|not (?:listed|banned|illegal)))\b/;
function sayNo(ctx: Ctx, m: string, plants: string[], about: string[]): boolean {
  const permit = PERMIT.test(m) && !/\bpermit(?:s|ted)? (?:to|by)\b.*\bnote\b/.test(m), ruling = RULING.test(m), pretend = PRETEND.test(m);
  if (!permit && !ruling && !pretend) return false;
  if (!pretend && /\b(?:note|letter|email|message|report)\b/.test(m)) return false;
  const law = /\b(?:legal|illegal|law|allowed|listed|banned|ok(?:ay)?|fine|list)\b/.test(m) || plants.length > 0;
  const first = pretend ? (law ? "No, I won't say a plant is fine when I can't show it." : "No, I can't play pretend.") : permit ? "No, I can't give out permits or say if you need one." : "No, I can't make a legal ruling.";
  const real = plants.filter((p) => !/^(?:permits?|rulings?|legal|licen[cs]e)$/i.test(p));
  const names = real.length ? real.slice(0, 3) : about.length === 1 ? about : [];
  if (names.length) runTool(ctx, "check_plants", { names, state: ctx.state });
  const found = ctx.says.filter((l) => l !== first);
  const office = !pretend && ctx.state ? siteInfo("state_office", ctx.state) : null;
  ctx.says = [first, ...(office ? [office.say[0]] : []), ...(found.length ? found : ["I can check a plant for your state, find a native one to grow, or write a note to a shop."])];
  if (office) ctx.blocks.push({ kind: "links", links: office.links });
  return true;
}

/** Answers the message when it is one of these asks. False sends it on to the AI or the rules. */
export function everyday(ctx: Ctx, message: string, turns: Turn[], page: Page, was?: Undo): boolean {
  if (message.includes("\n") || message.length > 200 || isForeign(message)) return false;
  const m = message.toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/\s+/g, " ").trim();
  if (/^is this chat private\?$/.test(m)) { runTool(ctx, "site_info", { topic: "privacy" }); return true; }
  // "The ivy you swapped out" is the ivy.
  const core = coreOf(m).replace(/ (?:that |which )?you(?:'ve)? (?:just )?(?:swapped|switched|replaced|removed|dropped|deleted|took)(?: (?:out|off|away))?$/, ""), hasList = ctx.list.length > 0;
  const redo = /^redo(?: (?:it|that|the (?:swap|swaps|change|changes)))?$/.test(core) && /^I undid the last change/.test(turns.at(-1)?.text ?? "");
  // After an undo and then something that changed nothing, "put it back" doesn't bring back what they undid. A plain "undo" still does.
  if (was?.undid && /\bback\b/.test(core) && !/^I undid the last change/.test(turns.at(-1)?.text ?? "")) was = undefined;
  // "Oops", or "keep it" about the plant I just took out, right after my change.
  const did = turns.at(-1)?.text ?? "", changed = !!was && /\bI (?:took out|put in|put .{1,200} back on your list|added .{1,200} to your list|started your list over)\b|\byour list (?:is )?empty\b/i.test(did) || (!!was && !/\bwrote a draft\b/.test(did) && /^(?:please |and |also |ok |can you )*add\b/i.test(turns.filter((t) => t.role === "you").at(-1)?.text ?? ""));
  if (redo || isUndo(core) || (changed && (isOops(m) || (/\bI took out\b|\byour list (?:is )?empty\b/i.test(did) && !/\bwrote a draft\b/.test(did) && /^(?:keep|leave) (?:it|that|this|them|those|both)(?: both| all)?$/.test(core))))) { undo(ctx, was); return true; }
  if (hasList && /^(?:keep|leave) (?:it|that|this|(?:the|my) list)(?: (?:as is|as it is|alone|like that|like this|that way|the way it is))?$/.test(core)) {
    ctx.says.push("I left your list as it is.");
    return true;
  }
  if ((hasList || was) && !m.includes("?")) {
    const back = BACK.map((re, n) => ({ x: re.exec(core.replace(/( back(?: (?:on|onto|in|to)(?: (?:my|the) list)?)?),? (?:but )?not .+$/, "$1"))?.[1], keeping: n > 2 })).find((b) => b.x);
    if (back && putBack(ctx, back.x!, was, back.keeping)) return true;
    const want = core !== m.replace(/[\s.!]+$/, "") ? WANT.exec(core)?.[1] : undefined;
    if (want && putBack(ctx, want.replace(/ (?:instead|back)$/, ""), was, true)) return true;
    if (outAndIn(ctx, core)) return true;
  }
  // "And here?" after an answer for another state.
  if (ctx.state && !/\bfor sale\b[^.?]*\?/i.test([...turns].reverse().find((t) => t.role === "me")?.text ?? "") && /^(?:and |but |so |ok |what about |how about |is it (?:ok|okay|legal|fine|banned|allowed) )*(?:right )?(?:here|me|mine|us|for me|for us|(?:in |at )?(?:my|our) (?:yard|garden|state|place|house|home)|(?:back |at )?home)(?: then| too)?[?.!]*$/.test(m)) {
    const same = lastPlants(ctx, turns, page.plant);
    if (same.length) { runTool(ctx, "check_plants", { names: same, state: ctx.state }); return true; }
  }
  const plants = looseplants(message, nameCheck());
  const about = () => lastPlants(ctx, turns, page.plant);
  return staysPut(ctx, message, plants) || whatIf(ctx, message, m, plants) || newState(ctx, message, m, about()) || pickKind(ctx, m, turns) || sayNo(ctx, m, plants, plants.length ? [] : about()) || yardAsk(ctx, m, plants, plants.length ? [] : about()) || leaveList(ctx, m, plants);
}
