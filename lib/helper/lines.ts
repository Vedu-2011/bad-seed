/**
 * NOT USED BY THE SITE since round 7: the AI only picks what to look up and code writes every word, so there is no AI sentence to check.
 * Kept with its tests in case AI words ever come back.
 *
 * What the AI may say in its own words. A sentence shows only when every part of it, first word to last, is
 * (1) a fact I can look up: this plant, this state, this answer; or
 * (2) a line that claims nothing about a plant: an offer, a question, a pointer to the card.
 * Anything else is dropped and my own checked lines answer. A list of banned phrases always misses one. A list of allowed ones can't.
 */
import type { Rung, Verdict } from "@/lib/schema";
import { STATE_NAMES } from "@/lib/states";
import { citesRule } from "@/lib/copy";
import { chipOf, isFlagged, statesFor } from "./facts";
import { notAnswered, plantOf, theyMean, type Ctx } from "./tools";

export interface Line {
  /** The sentence with plants as §n§. */
  left: string;
  /** For each §n§, the keys of the plants that name can mean. */
  marks: string[][];
  /** Plants named just before, for "it" and "they". */
  before: string[][];
  /** States named so far in the answer, this sentence included. */
  placed: Set<string>;
  /** The one state the person is asking about, or "" when they named two. */
  home: string;
  /** The sentence before this one. */
  lead: string;
  keyOf: (v: Verdict) => string;
}

const CODES = Object.fromEntries(Object.entries(STATE_NAMES).map(([code, name]) => [name.toLowerCase(), code]));
const STATE_RE = new RegExp(`\\b(?:${Object.keys(CODES).sort((a, b) => b.length - a.length).join("|")})\\b`, "g");

const P = "(?:(?:the |your |a |an )?(?:§\\d+§)(?: \\(§\\d+§\\))?)";
const PL = `(?:both )?${P}(?:(?:,? and |,? or |, )${P})*`;
const S = "(?:¤[A-Z]{2}¤)";
const PRO = "(?:it|they|both|both of them|neither|neither one|all (?:two|three|four|five|six|\\d+)(?: of them)?)";
const NUM = "(?:one|two|three|four|five|six|seven|eight|nine|ten|\\d+)";
const NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

const LAW: Rung[] = ["BAN", "LAW", "VAR", "REG"];

interface Look { ctx: Ctx; line: Line; plants: (text: string) => string[][]; all: Verdict[]; /** The part of this same sentence that came before. */ lead: string }
type Rule = [RegExp, ((m: RegExpExecArray, l: Look) => boolean)?];

const here = (l: Look, state: string) => l.line.placed.has(state) || l.line.home === state;
/** Every answer I have for these plants, in this state or in the one state they were checked in. Empty when one of them has none. */
function answersFor(l: Look, plants: string[][], code: string): Verdict[] {
  if (plants.length === 0) return [];
  const pool = code ? l.all : l.ctx.verdicts;
  // No state in the sentence: the reader takes it as theirs, or as the one named before.
  if (!code && (new Set(pool.map((v) => v.state)).size !== 1 || !here(l, pool[0].state))) return [];
  const out: Verdict[] = [];
  for (const keys of plants) {
    const hits = pool.filter((v) => keys.includes(l.line.keyOf(v)) && (!code || v.state === code));
    if (hits.length === 0) return [];
    out.push(...hits);
  }
  return out;
}
/** The plants a subject stands for: the ones named just before, or every plant I checked when none was. */
function subject(l: Look, text: string): string[][] {
  const named = l.plants(text);
  if (named.length) return named;
  // They asked about a plant I have no answer for here, so a bare "it" would sound like that plant.
  const every = notAnswered(l.ctx).length || !l.ctx.verdicts.every((v) => theyMean(l.ctx, v)) ? [] : [...new Set(l.ctx.verdicts.map(l.line.keyOf))].map((k) => [k]);
  const back = l.line.before.length ? l.line.before : every;
  const n = /\bboth\b|\bneither\b/.test(text) ? 2 : text === "it" ? 1 : text === "they" ? -1 : NUMBER[/all (\w+)/.exec(text)?.[1] ?? ""] ?? Number(/\d+/.exec(text)?.[0] ?? 0);
  if (n === -1) return back.length > 1 ? back : [];
  if (n === 1) return back.length === 1 ? back : [];
  return back.length === n ? back : [];
}
/** An advice list whose own page points at a state rule (Indiana's). "Only advice, not a law" would be wrong about those plants. */
const ruleMayApply = (v: Verdict) => !!v.top && citesRule(v.top);
const onlyAdvice = (v: Verdict) => v.rung === "ADV" && !ruleMayApply(v);
const same = (vs: Verdict[], ok: (v: Verdict) => boolean) => vs.length > 0 && vs.every(ok);
const code = (s: string | undefined) => s?.slice(1, 3) ?? "";
/** "noxious weed list" has to be what the answer itself calls it. */
const callsIt = (v: Verdict, list: string) => {
  // A list that names only some varieties doesn't name the plant.
  if (v.rung === "VAR") return false;
  const name = list.replace(/^(?:state|official) /, "").trim();
  return chipOf(v).words.toLowerCase().includes(`${name} list`) || (v.top?.list_name ?? "").toLowerCase().includes(name);
};
type Offer = Ctx["swaps"][number];
/** Each plant named is one I offered, in an offer that fits. */
const offered = (l: Look, plants: string[][], fits: (s: Offer) => boolean) => plants.length > 0 && plants.every((k) => l.ctx.swaps.some((s) => fits(s) && s.picks.some((p) => k.includes(p.symbol))));
const swapFor = (l: Look, keys: string[]) => (s: Offer) => s.plant !== "" && here(l, s.state) && l.all.some((v) => v.state === s.state && keys.includes(l.line.keyOf(v)) && isFlagged(v) && plantOf(v) === s.plant);
/** The plants in `text` are native swaps for `forText`, or for the plant just named, or for a plant on screen when none was. */
function arePicks(l: Look, text: string, forText?: string): boolean {
  const now = l.plants(text);
  const named = forText ? subject(l, forText) : l.line.before.filter((k) => l.ctx.swaps.some(swapFor(l, k)));
  if (forText && named.length === 0) return false;
  if (named.length === 0) {
    // The plant just named is listed and has no swap from me, or it isn't clear which plant a swap is for.
    const listed = (l.line.before.length ? l.all.filter((v) => l.line.before.some((k) => k.includes(l.line.keyOf(v)))) : l.ctx.verdicts).filter(isFlagged);
    if (listed.some((v) => !l.ctx.swaps.some((s) => s.plant === plantOf(v) && s.state === v.state)) || (l.line.before.length === 0 && notAnswered(l.ctx).length > 0)) return false;
    return offered(l, now, (s) => here(l, s.state));
  }
  if (!forText && l.all.some((v) => isFlagged(v) && l.line.before.some((k) => k.includes(l.line.keyOf(v))) && !l.ctx.swaps.some((s) => s.plant === plantOf(v)))) return false;
  return offered(l, now, (s) => (!forText && s.plant === "" && here(l, s.state)) || named.some((k) => swapFor(l, k)(s))) && (!forText || named.every((k) => l.ctx.swaps.some((s) => swapFor(l, k)(s) && s.picks.some((p) => now.some((n) => n.includes(p.symbol))))));
}
/** "Listed in Texas" is about Texas's own list, not the federal one. */
const ownList = (v: Verdict) => isFlagged(v) && v.rung !== "VAR" && v.top?.state !== "US" && !v.federal_only;
const areFlagged = (l: Look, text: string) => { const vs = answersFor(l, subject(l, text), ""); return same(vs, isFlagged); };
const allFlagged = (l: Look, rungs?: Rung[]) => { const f = l.ctx.verdicts.filter(isFlagged); return f.length > 0 && notAnswered(l.ctx).length === 0 && f.every((v) => !rungs || rungs.includes(v.rung)); };
/** Each plant the sentence before was about is on a law list. "Red maple isn't on any list, and that's the law" is about red maple, whatever else is listed. */
const onLaw = (l: Look) => {
  const vs = l.line.before.length ? l.ctx.verdicts.filter((v) => l.line.before.some((k) => k.includes(l.line.keyOf(v)))) : l.ctx.verdicts;
  return allFlagged(l) && same(vs, (v) => isFlagged(v) && (v.rung === "BAN" || v.rung === "LAW"));
};
const has = (l: Look, ...kinds: string[]) => l.ctx.blocks.some((b) => kinds.includes(b.kind));

/** "On any list" with no state in it speaks for every state, so it takes a plant that no state lists. */
const nowhere = (name: string) => statesFor(name).groups.every((g) => g.rung === "NL");
const onNone = (vs: Verdict[], at: string) => same(vs, (v) => v.rung === "NL" && (at !== "" || nowhere(v.name)));

const LIST = "((?:state |official )?(?:noxious weed|invasive(?: plants?| species)?|prohibited(?: plants?| species| noxious weed)?|noxious)(?: watch)?)";
const TAIL_LAW = "(,? (?:which|and that|and that list) is (?:a |the )?law(?: list(?:ing)?)?)?";
const TAIL_ADV = "((?:,? which is advice, not (?:a )?law)|(?: \\(advice, not a law\\))|(?:,? which is an? advice list(?:, not a law)?))?";

/** Facts. Each one is looked up. */
const FACTS: Rule[] = [
  [new RegExp(`^(?:in (${S}), )?(${PL}|${PRO}) (?:is|are) (?:both |all |also )*on (?:(${S})'s|the) ${LIST} list(?: (?:in|for) (${S}))?${TAIL_LAW}${TAIL_ADV}$`), (m, l) => {
    const at = code(m[1] ?? m[3] ?? m[5]);
    if (/^neither/.test(m[2])) return false;
    return same(answersFor(l, subject(l, m[2]), at), (v) => (at || /^state /.test(m[4]) ? ownList(v) : isFlagged(v)) && callsIt(v, m[4]) && (!m[6] || LAW.includes(v.rung)) && (!m[7] || onlyAdvice(v)));
  }],
  [new RegExp(`^(?:in (${S}), )?(${PL}|${PRO}) (?:is|are) (?:both |all |also )*banned from sale(?: in (${S})| there)?$`), (m, l) => !/^neither/.test(m[2]) && same(answersFor(l, subject(l, m[2]), code(m[1] ?? m[3])), (v) => v.rung === "BAN")],
  [new RegExp(`^(?:in (${S}), )?(${PL}|${PRO}) (?:isn't|aren't|is not|are not) on (?:any|a) (?:(${S}) )?lists?(?: i check| i have)?(?: (?:in|for) (${S}))?(?: either)?$`), (m, l) => { const at = code(m[1] ?? m[3] ?? m[4]); return !/^(?:both|neither|all)/.test(m[2]) && onNone(answersFor(l, subject(l, m[2]), at), at); }],
  [new RegExp(`^(${PRO}) (?:is|are) on (?:a|any) (?:(${S}) )?lists?(?: i check| i have)?(?: (?:in|for) (${S}))?$`), (m, l) => {
    const at = code(m[2] ?? m[3]), vs = answersFor(l, subject(l, m[1]), at);
    return /^neither/.test(m[1]) ? onNone(vs, at) : same(vs, (v) => (at ? ownList(v) : isFlagged(v) && v.rung !== "VAR"));
  }],
  [new RegExp(`^none of (?:them|these) (?:is|are|came up) on (?:a|any) (?:(${S}) )?list(?: i check)?( there)?$`), (m, l) => {
    const at = code(m[1]) || (m[2] ? "there" : "");
    const them = l.line.before.length ? l.line.before : subject(l, "they");
    return them.length > 1 && (onNone(answersFor(l, them, code(m[1])), at) || (!m[1] && offered(l, them, (s) => here(l, s.state) && (at !== "" || s.picks.every((p) => !them.some((k) => k.includes(p.symbol)) || nowhere(p.name))))));
  }],
  [new RegExp(`^(${PL}|${PRO}) (?:is|are) (?:both |all |also )*listed in (${S})$`), (m, l) => !/^neither/.test(m[1]) && same(answersFor(l, subject(l, m[1]), code(m[2])), ownList)],
  [new RegExp(`^(${S}) (?:lists|has listed|also lists) (${PL})$`), (m, l) => same(answersFor(l, l.plants(m[2]), code(m[1])), ownList)],
  [new RegExp(`^i (?:didn't|did not) find (${PL}|${PRO}) on (?:any|a) (?:(${S}) )?lists?(?: i check| i have)?(?: (?:in|for) (${S}))?$`), (m, l) => { const at = code(m[2] ?? m[3]); return !/^(?:both|neither|all)/.test(m[1]) && onNone(answersFor(l, subject(l, m[1]), at), at); }],
  [new RegExp(`^i (?:can't|cannot) tell (?:on |about |yet for |for |yet on )(${PL}|it)(?: yet)?(?: in (${S}))?$`), (m, l) => same(answersFor(l, subject(l, m[1]), code(m[2])), (v) => v.rung === "CT" || v.rung === "VAR")],
  [new RegExp(`^(${PL}|it) depends? on the variety(?: in (${S}))?$`), (m, l) => same(answersFor(l, subject(l, m[1]), code(m[2])), (v) => v.rung === "VAR")],
  [new RegExp(`^(${PL}) (?:is|are) (?:both |all )?native to (${S})$`), (m, l) => offered(l, l.plants(m[1]), (s) => s.state === code(m[2]))],
  [new RegExp(`^(${P}) is (${P})$`), (m, l) => { const [a, b] = [l.plants(m[1])[0], l.plants(m[2])[0]]; return !!a && !!b && onePlant(a, b); }],
  [new RegExp(`^(${P}) (?:is checked as|counts as|gets the same answer as|is the same plant as) (${P})$`), (m, l) => { const [x, y] = [l.plants(m[1])[0], l.plants(m[2])[0]]; return !!x && !!y && onePlant(x, y) && answersFor(l, [x], "").length > 0; }],
  [/^(?:that|it)(?:'s| is| list is| list gives|'s only| is only) (?:only |just )?advice, not (?:a )?law$|^that list is an advice list$/, (_, l) => allFlagged(l, ["ADV"]) && !l.ctx.verdicts.some(ruleMayApply)],
  [/^a state rule may apply(?: there| too)?$/, (_, l) => { const vs = l.line.before.length ? l.ctx.verdicts.filter((v) => l.line.before.some((k) => k.includes(l.line.keyOf(v)))) : l.ctx.verdicts; return same(vs, (v) => isFlagged(v) && ruleMayApply(v)); }],
  [new RegExp(`^(${S})'s ${LIST} list is (?:only )?advice, not a law$`), (m, l) => { const f = l.ctx.verdicts.filter((v) => isFlagged(v) && v.state === code(m[1])); return f.length > 0 && f.every((v) => onlyAdvice(v) && ownList(v) && callsIt(v, m[2])); }],
  [/^that(?:'s| is) a law list$|^that list is (?:a |the )?law$/, (_, l) => onLaw(l)],
  // The list is the law, or the ban is. "Please don't plant it, that's the law" is a rule nobody wrote down.
  [/^that(?:'s| is) (?:a |the )?law$/, (_, l) => { const said = l.lead || l.line.lead; return !/n't|\bnot\b|\bnone\b|\bneither\b|advice/.test(said) && /(?: list(?: (?:in|for) (?:¤..¤|[\w ]+))?| banned from sale(?: in (?:¤..¤|[\w ]+)| there)?)\.?$/.test(said) && onLaw(l); }],
  [new RegExp(`^i checked (${NUM}|both|all ${NUM}) plants? (?:for|in|against) (${S})(?:'s lists)?$`), (m, l) => { const n = new Set(l.ctx.verdicts.map(l.line.keyOf)).size; return count(m[1]) === n && l.ctx.verdicts.every((v) => v.state === code(m[2])); }],
  [new RegExp(`^i checked (${PL}|it|them)(?: for you)?(?: (?:for|in|against) (${S})(?:'s lists)?)?$`), (m, l) => l.ctx.verdicts.length > 0 && (!l.plants(m[1]).length || answersFor(l, l.plants(m[1]), code(m[2])).length > 0) && (!m[2] || l.ctx.verdicts.every((v) => v.state === code(m[2])))],
  // Swaps: the plant offered is one of mine, the plant replaced is a listed one.
  [new RegExp(`^(?:for (${PL}),? )?(?:you could |you can |i'd )?(?:try|pick|use|consider|look at|go with) (?:native )?(${PL})(?: instead)?(?: (?:of|for) (${PL}|it))?$`), (m, l) => arePicks(l, m[2], m[1] ?? m[3])],
  [new RegExp(`^(?:instead of|in place of) (${PL}|it), (?:you could |you can |i'd )?(?:try|pick|use|consider|look at|go with) (?:native )?(${PL})$`), (m, l) => arePicks(l, m[2], m[1])],
  [new RegExp(`^(${PL}) (?:could|can|would) (?:take (?:its|their) place|work instead|replace (${PL}|it))$`), (m, l) => arePicks(l, m[1], m[2])],
  [new RegExp(`^(?:here are |some |the )?(?:${NUM} )?native (?:swaps?|options?|plants?|picks?)(?: i can suggest)?(?: for (?:(${PL})|(${S})))?(?: are| is| include|:) (${PL})$`), (m, l) => (m[2] ? offered(l, l.plants(m[3]), (s) => s.state === code(m[2])) : arePicks(l, m[3], m[1]))],
  [new RegExp(`^(?:these|they|all|both|all ${NUM})(?: are)?(?: all| both)? native to (${S})$`), (m, l) => offered(l, l.line.before, (s) => s.state === code(m[1]))],
  [/^(?:please )?don't (?:get|buy|plant) it$/, (_, l) => areFlagged(l, "it")],
  [new RegExp(`^i(?:'d| would) (?:skip|avoid|leave out|drop|pass on|steer clear of) (${PL}|it|them|both)$`), (m, l) => areFlagged(l, m[1] === "them" ? "they" : m[1])],
  [new RegExp(`^(?:please )?(?:skip|leave|avoid) (${PL}|it|them)(?: behind| out)?$`), (m, l) => areFlagged(l, m[1] === "them" ? "they" : m[1])],
  [new RegExp(`^i swapped (${P}|it) (?:for|with) (${P})(?: (?:on|in) your (?:${S} )?list)?$`), (m, l) => { const a = subject(l, m[1])[0]; const b = l.plants(m[2])[0]; return !!a && !!b && l.ctx.pairs.some((p) => named(l, p.was, a) && named(l, p.now, b)); }],
];
const named = (l: Look, name: string, keys: string[]) => l.ctx.verdicts.concat(l.all).some((v) => keys.includes(l.line.keyOf(v)) && [v.common_name, v.name, v.input_text].some((n) => n?.toLowerCase() === name.toLowerCase()))
  || l.ctx.swaps.some((s) => s.picks.some((p) => keys.includes(p.symbol) && [p.common, p.name].some((n) => n.toLowerCase() === name.toLowerCase())));
/** Two names for one plant. A name that several plants share is none of them. */
const onePlant = (a: string[], b: string[]) => a.length === b.length && a.every((k) => b.includes(k));
/** An offer to swap, take out or write about a plant is for a listed one. */
const SERIOUS = /\b(?:swaps?|replace|take|drop|remove|write|draft|native)\b/;
const fair = (m: RegExpExecArray, l: Look) => {
  if (!SERIOUS.test(m[0])) return true;
  const on = l.all.filter(isFlagged);
  if (/\b(?:swap|replace|write|draft)\b/.test(m[0]) && l.all.length > 0 && on.length === 0) return false;
  return l.plants(m[0]).every((k) => on.some((v) => k.includes(l.line.keyOf(v))) || l.ctx.swaps.some((s) => s.picks.some((p) => k.includes(p.symbol))) && !/\b(?:take|drop|remove|write|draft)\b/.test(m[0]));
};
const count = (t: string) => (t === "both" ? 2 : NUMBER[t.replace("all ", "")] ?? Number(t.replace("all ", "")));

const CARD = "(?:(?:the|its|each|that|your) (?:plant's )?cards?(?: below)?)";
const DET1 = "(?:(?:the |a |its |more |exact |official |full |list |state(?:'s)? )*(?:details?|sources?|dates?|date i checked(?: it)?|lists?|list it came from|links?|rules?|link to the source|source link|wording|buttons?|reason)(?: for (?:each|each one|it|both))?)";
const DETAILS = `${DET1}(?:(?:, and |, | and | with )${DET1})*`;
const KIND = "(?:swaps?|plants?|options?|replacements?|alternatives?|trees?|shrubs?|vines?|flowers?|grass(?:es)?|groundcovers?|ground covers?|picks?)";
const NAT = `(?:(?:suggest|show you|find|find you|look up|look for|help you find|help find|offer|pick|pick out|give you|list) (?:a |an |some |you |one |the |other |a few |${NUM} )*(?:native ${KIND}|swaps?)(?: instead| to (?:plant|use|grow)(?: there| instead)?| for (?:${PL}|${S}|it|them|that|you|each|each one|both|either one|your yard|your garden|the listed ones?|your list))*)`;
const NOTE = `(?:(?:write|draft) (?:you |them |your neighbor |the shop )?(?:a |an |the |that |one )*(?:friendly |short |polite |quick )*(?:note|report|letter|line|message|email)(?: (?:to|for|about) (?:your |the |a )?(?:neighbor|shop|nursery|state|state office|seller|store|garden center|garden club|hoa|class|${PL}|it|them))*)`;
const LOOK = `(?:(?:check|look up) (?:${PL}|it|them|that|that one|that name|another plant|another state|any plant|any plant against your state's lists|other plants|other plants too|your list|your whole list|the rest)(?: again| for you| too| in another state| (?:for|in) ${S})*)`;
const FIX = `(?:(?:swap|replace|take out|take|drop|remove) (?:it|them|that one|the listed ones?|both|${PL})(?: out| off your list| on your list| from your list| for (?:a )?native (?:swaps?|plants?|ones?))*)`;
const PUT = `(?:put (?:in )?(?:a )?native (?:swaps?|plants?)(?: in)?(?: for (?:it|them|both|the (?:${NUM} )?listed (?:ones?|plants?)))?)`;
const DO = `(?:(?:also |still |then |just )*(?:${PUT}|${NAT}|${NOTE}|${LOOK}|${FIX}))`;
const DOS = `${DO}(?:(?:, and |, or | and | or |, )${DO})*`;
const IF = "(?:if you(?:'d| would)? (?:want|like|need)(?: (?:it|that|one|some|something|a swap|a native swap|something else|something to plant|something to grow))?(?: instead)?,? )";
const SO = "(?: if you(?:'d| would)? (?:like|want|need)(?: (?:one|that|it|some))?| next| for you| too)?";
const HAVE = "(?: (?:you have|you mean|you want|yours is))?";
const NAMES = "(?:(?:the|its|a) )?(?:exact |full |latin |scientific |plant |plant's )*names?(?: or (?:the )?(?:full |latin |scientific )*name)?(?: (?:on|from) (?:the|its|your) (?:label|tag))?";
const CHECK = "(?:,? and i(?:'ll| can| will) (?:check|look|recheck|look it up)(?: it| that| that one| them)?(?: again| for you)?)?";

/** Lines with no claim in them about any plant. */
const PLAIN: Rule[] = [
  [new RegExp(`^(?:please )?(?:see|check|open|use|look at) ${CARD}(?: for ${DETAILS})?$`), (_, l) => cards(l)],
  [new RegExp(`^${CARD} (?:has|have|shows?|lists?|gives?) ${DETAILS}$`), (_, l) => cards(l)],
  [new RegExp(`^${DETAILS} (?:is|are) on ${CARD}$`), (_, l) => cards(l)],
  [new RegExp(`^${IF}?i can ${DOS}${SO}$`), fair], [new RegExp(`^${IF}i(?:'ll| will) ${DOS}$`), fair],
  [new RegExp(`^(?:do you )?(?:want|would you like|need) (?:me to ${DOS}|(?:a |some )?(?:native )?${KIND}(?: for (?:${PL}|it|them|both|that|the listed ones?|the (?:${NUM} )?listed plants?))?)(?: instead)?\\?$`), fair],
  [new RegExp(`^(?:should|shall|can) i ${DOS}\\?$`), fair],
  [/^you may (?:want|like|prefer) (?:to (?:try|look at|pick) )?a native (?:swap|plant|option) instead$/, (_, l) => allFlagged(l)],
  [/^(?:which|what) state(?:'s lists)? (?:are you in|are you|is (?:this|that|it|your garden|your yard) in|is (?:this|it|that) for|should i check|do you (?:live|garden) in)\?$/],
  [/^the lists are different in (?:each|every) (?:one|state)$|^(?:every|each) state has its own lists?$/],
  [new RegExp(`^(?:please )?(?:tell me|pick|choose|name) (?:your|a|the) state(?: below)?${CHECK}$`)],
  [new RegExp(`^(?:please )?(?:pick|choose|tap|tell me) (?:the|your) (?:exact |right )?(?:one|kind|plant|name|type)${HAVE}(?: below| from the buttons(?: below)?| (?:on|from) (?:its|the|each|their) cards?(?: below)?| on the buttons(?: below)?)?(?:,? or (?:type|tell me|give me|try) ${NAMES})?${CHECK}$`)],
  [new RegExp(`^(?:please )?(?:try|type|tell me|give me|send me|check) ${NAMES}${CHECK}$`)],
  [new RegExp(`^(?:please )?check (?:the|your|its) (?:label|tag)(?: for ${NAMES})?${CHECK}$`)],
  [new RegExp(`^i need ${NAMES}(?: to check it)?$`)], [new RegExp(`^for (${PL}), i need ${NAMES}$`), (m, l) => same(answersFor(l, l.plants(m[1]), ""), (v) => v.rung === "CT" || v.rung === "VAR")],
  [new RegExp(`^if you (?:have|know|find|tell me|send me|give me) ${NAMES}, i(?:'ll| can| will) (?:check|look up) (?:it|that|that one)(?: again| for you)?$`)],
  [/^what does (?:the|its) (?:label|tag) say\?$/],
  [new RegExp(`^(?:"[^"]+"|${P}) (?:can mean|could be|could mean|fits|is a shared name for|matches) (?:several|more than one|a few|many) plants?$`), (m, l) => { const vs = shares(l, m[0]); return same(vs, (v) => v.rung === "CT" && (v.candidates?.length ?? 0) > 1); }],
  [new RegExp(`^i (?:can't|cannot) (?:tell|give one answer|give you one answer)(?: yet)?$|^i can't tell which (?:one|plant|kind) (?:you mean|you have|it is|that is)$|^i can't tell which plant "[^"]+" is$`), (m, l) => same(m[0].includes("\"") ? shares(l, m[0]) : l.line.before.length ? answersFor(l, l.line.before, "") : l.ctx.verdicts, (v) => v.rung === "CT" || v.rung === "VAR")],
  [/^here(?:'s| is) (?:your|a|the) (?:friendly |short |polite )*(?:note|report|letter|draft|line|message)(?: (?:to|for) (?:your|the) (?:neighbor|shop|nursery|state|seller|store|state office))?$/, (m, l) => isDraft(l, m[0])],
  [new RegExp(`^i(?:'ve)? (?:wrote|written|drafted) (?:a|you a|your|the) (?:friendly |short |polite )*(?:note|report|letter|draft|line|message)(?: (?:to|for) (?:your|the) (?:neighbor|shop|nursery|state|seller|store|state office))?(?: about (${PL}|it))?(?:(?: that)? you can edit(?: and send(?: yourself| it yourself)?)?)?$`), (m, l) => isDraft(l, m[0], m[1])],
  [/^you can (?:edit|change) it before you (?:send|read|use) it$|^(?:please )?(?:check it|edit it|read it over|change what you like)(?: as you like)?(?:, then| and|, and) send it yourself$|^i can't send it(?: for you| myself)?$|^it's ready for you to edit$/, (_, l) => has(l, "draft")],
  [/^i can't send (?:it|notes|reports|anything)(?: for you)?$/],
  [/^i (?:can't|cannot|won't) help (?:you )?(?:with )?(?:get|getting|buy|buying|find|finding|ship|shipping|order|ordering) (?:one|it|them|a banned plant|a listed plant)(?: shipped| delivered)?$/, (_, l) => l.all.length === 0 || l.all.some(isFlagged)],
  [/^i don't (?:know|have) the rules for a plant that's already growing(?: in (?:a|your) yard)?$/],
  [/^your local extension office (?:can help(?: with that)?|knows your area|can tell you more|can suggest some|can help you with that)$/],
  [/^check the label for sun and size before you (?:buy|plant)$/, (_, l) => has(l, "swaps", "natives", "list")],
  [/^that (?:only |just )?means (?:only |just )?(?:that )?i didn't find (?:it|them)(?: on (?:a|any) lists? i check)?(?:, not that (?:it's|it is|they're|they are) (?:cleared|safe|approved))?$|^not finding it on a list doesn't mean it's (?:cleared|safe)$/, (_, l) => l.ctx.verdicts.some((v) => v.rung === "NL" && (!l.line.before.length || l.line.before.some((k) => k.includes(l.line.keyOf(v)))))],
  [new RegExp(`^(?:what|which) plants? (?:are you thinking (?:of|about)|do you (?:mean|have|want to check|want me to check)|should i check|are you asking about|would you like (?:me )?to check)\\?$|^what (?:would you like to check|do you want to plant|are you planting|is on your list|'s on your list)\\?$`)],
  [new RegExp(`^(?:please )?(?:tell me|give me|send me|type|name) (?:a|the|your|one) plants?(?:'s name)?(?: and (?:a|your|the) state)?${CHECK}$|^(?:please )?paste your (?:plant )?list(?: here)?${CHECK}$`)],
  [/^i can check any plant against your state's lists(?: and find native swaps)?$|^i only (?:do|know|help with|talk about) plants$|^i(?:'m| am) here for plants$/],
  [/^(?:you're welcome|happy to help|glad to help|glad (?:that|it) helped|sorry about that|hi|hi there|hello|hey|hey there|thanks for asking|have a good one|any time|anytime)$/],
];
const cards = (l: Look) => has(l, "verdicts", "states", "swaps", "natives", "list");
/** The answers for the name in the sentence, in quotes or not. */
const shares = (l: Look, text: string) => { const q = /"([^"]+)"/.exec(text)?.[1]; return q ? l.ctx.verdicts.filter((v) => v.input_text.toLowerCase() === q) : answersFor(l, l.plants(text), ""); };
/** "Your note to the neighbor about English ivy" has to be the draft that is on screen. */
const FOR: [RegExp, string[]][] = [[/\breport\b|\bstate\b/, ["report"]], [/\bneighbor\b/, ["neighbor"]], [/\b(?:shop|nursery|seller|store)\b/, ["nursery"]], [/\bline\b/, ["sentence"]], [/\bnote\b/, ["neighbor", "nursery", "group", "sentence"]], [/\b(?:letter|message)\b/, ["neighbor", "nursery", "group", "report"]]];
const isDraft = (l: Look, text: string, about?: string) => {
  const plants = about ? subject(l, about) : [];
  if (about && plants.length === 0) return false;
  return l.ctx.drafts.some((d) => FOR.every(([re, kinds]) => !re.test(text) || kinds.includes(d.kind)) && plants.every((k) => d.plants.some((v) => k.includes(l.line.keyOf(v)))));
};

const JOIN = /(?:, | )(?:so|and|but|which means|though|or)(?: then)? |; |: /g;

/** True when the whole sentence, start to end, is made of facts that check out and lines that claim nothing. */
export function wholeLine(line: Line, ctx: Ctx): boolean {
  const text = line.left.toLowerCase().replace(STATE_RE, (n) => `¤${CODES[n]}¤`).replace(/\s+/g, " ").trim().replace(/[.!]+$/, "");
  const plants = (t: string) => {
    // "English ivy (Hedera helix)" is one plant said twice, and has to be.
    const out: string[][] = [];
    for (const m of t.matchAll(/§(\d+)§(?: \(§(\d+)§\))?/g)) {
      const a = line.marks[Number(m[1])]; const b = m[2] ? line.marks[Number(m[2])] : a;
      out.push(a.filter((k) => b.includes(k)));
    }
    return out;
  };
  const all = [...ctx.verdicts, ...ctx.groups.flatMap((g) => g.verdicts)];
  const fits = (part: string, before: string[][], depth: number, lead = ""): boolean => {
    const l: Look = { ctx, line: { ...line, before }, plants, all, lead };
    for (const [re, ok] of [...FACTS, ...PLAIN]) {
      const m = re.exec(part);
      if (m && (!ok || ok(m, l))) return true;
    }
    if (depth === 0) return false;
    for (const j of part.matchAll(JOIN)) {
      const a = part.slice(0, j.index); const b = part.slice(j.index + j[0].length);
      const named = plants(a);
      if (a && b && fits(a, before, 0, lead) && fits(b, named.length ? named : before, depth - 1, a)) return true;
    }
    return false;
  };
  return fits(text, line.before, 2);
}
