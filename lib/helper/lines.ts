/**
 * What the AI may say in its own words. A sentence shows only when every part of it, first word to last, is
 * (1) a fact I can look up: this plant, this state, this answer; or
 * (2) a line that claims nothing about a plant: an offer, a question, a pointer to the card.
 * Anything else is dropped and my own checked lines answer. A list of banned phrases always misses one. A list of allowed ones can't.
 */
import type { Rung, Verdict } from "@/lib/schema";
import { STATE_NAMES } from "@/lib/states";
import { chipOf, isFlagged } from "./facts";
import type { Ctx } from "./tools";

export interface Line {
  /** The sentence with plants as §n§. */
  left: string;
  /** For each §n§, the keys of the plants that name can mean. */
  marks: string[][];
  /** Plants named just before, for "it" and "they". */
  before: string[][];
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

interface Look { ctx: Ctx; line: Line; plants: (text: string) => string[][]; all: Verdict[] }
type Rule = [RegExp, ((m: RegExpExecArray, l: Look) => boolean)?];

/** Every answer I have for these plants, in this state or in the one state they were checked in. Empty when one of them has none. */
function answersFor(l: Look, plants: string[][], code: string): Verdict[] {
  if (plants.length === 0) return [];
  const pool = code ? l.all : l.ctx.verdicts;
  if (!code && new Set(pool.map((v) => v.state)).size !== 1) return [];
  const out: Verdict[] = [];
  for (const keys of plants) {
    const hits = pool.filter((v) => keys.includes(l.line.keyOf(v)) && (!code || v.state === code));
    if (hits.length === 0) return [];
    out.push(...hits);
  }
  return out;
}
/** The plants a subject stands for. "Both" and "all three" only work when that is every plant I checked. */
function subject(l: Look, text: string): string[][] {
  const named = l.plants(text);
  if (named.length) return named;
  const every = [...new Set(l.ctx.verdicts.map(l.line.keyOf))].map((k) => [k]);
  const back = l.line.before.length ? l.line.before : every;
  const n = /\bboth\b|\bneither\b/.test(text) ? 2 : text === "it" ? 1 : text === "they" ? -1 : NUMBER[/all (\w+)/.exec(text)?.[1] ?? ""] ?? Number(/\d+/.exec(text)?.[0] ?? 0);
  if (n === -1) return back.length > 1 ? back : [];
  if (n === 1) return back.length === 1 ? back : [];
  return every.length === n ? every : [];
}
const same = (vs: Verdict[], ok: (v: Verdict) => boolean) => vs.length > 0 && vs.every(ok);
const code = (s: string | undefined) => s?.slice(1, 3) ?? "";
/** "noxious weed list" has to be what the answer itself calls it. */
const callsIt = (v: Verdict, list: string) => {
  const name = list.replace(/^(?:state|official) /, "").trim();
  return chipOf(v).words.toLowerCase().includes(`${name} list`) || (v.top?.list_name ?? "").toLowerCase().includes(name);
};
const picks = (l: Look) => l.ctx.swaps.flatMap((s) => s.picks.map((p) => p.symbol));
const arePicks = (l: Look, text: string) => { const ps = l.plants(text); const ok = picks(l); return ps.length > 0 && ps.every((k) => k.some((x) => ok.includes(x))); };
const areFlagged = (l: Look, text: string) => { const vs = answersFor(l, subject(l, text), ""); return same(vs, isFlagged); };
const allFlagged = (l: Look, rungs?: Rung[]) => { const f = l.ctx.verdicts.filter(isFlagged); return f.length > 0 && f.every((v) => !rungs || rungs.includes(v.rung)); };
const has = (l: Look, ...kinds: string[]) => l.ctx.blocks.some((b) => kinds.includes(b.kind));

const LIST = "((?:state |official )?(?:noxious weed|invasive(?: plants?| species)?|prohibited(?: plants?| species| noxious weed)?|noxious)(?: watch)?)";
const TAIL_LAW = "(,? (?:which|and that|and that list) is (?:a |the )?law(?: list(?:ing)?)?)?";
const TAIL_ADV = "((?:,? which is advice, not (?:a )?law)|(?: \\(advice, not a law\\))|(?:,? which is an? advice list(?:, not a law)?))?";

/** Facts. Each one is looked up. */
const FACTS: Rule[] = [
  [new RegExp(`^(?:in (${S}), )?(${PL}|${PRO}) (?:is|are) (?:both |all |also )*on (?:(${S})'s|the) ${LIST} list(?: (?:in|for) (${S}))?${TAIL_LAW}${TAIL_ADV}$`), (m, l) => {
    const at = code(m[1] ?? m[3] ?? m[5]);
    if (/^neither/.test(m[2])) return false;
    return same(answersFor(l, subject(l, m[2]), at), (v) => isFlagged(v) && callsIt(v, m[4]) && (!m[6] || LAW.includes(v.rung)) && (!m[7] || v.rung === "ADV"));
  }],
  [new RegExp(`^(?:in (${S}), )?(${PL}|${PRO}) (?:is|are) (?:both |all |also )*banned from sale(?: in (${S})| there)?$`), (m, l) => !/^neither/.test(m[2]) && same(answersFor(l, subject(l, m[2]), code(m[1] ?? m[3])), (v) => v.rung === "BAN")],
  [new RegExp(`^(?:in (${S}), )?(${PL}|${PRO}) (?:isn't|aren't|is not|are not) on (?:any|a) (?:(${S}) )?lists?(?: i check| i have)?(?: (?:in|for) (${S}))?(?: either)?$`), (m, l) => !/^(?:both|neither|all)/.test(m[2]) && same(answersFor(l, subject(l, m[2]), code(m[1] ?? m[3] ?? m[4])), (v) => v.rung === "NL")],
  [new RegExp(`^(${PRO}) (?:is|are) on (?:a|any) (?:(${S}) )?lists?(?: i check| i have)?(?: (?:in|for) (${S}))?$`), (m, l) => same(answersFor(l, subject(l, m[1]), code(m[2] ?? m[3])), (v) => (/^neither/.test(m[1]) ? v.rung === "NL" : isFlagged(v)))],
  [new RegExp(`^(${PL}|${PRO}) (?:is|are) (?:both |all |also )*listed in (${S})$`), (m, l) => !/^neither/.test(m[1]) && same(answersFor(l, subject(l, m[1]), code(m[2])), isFlagged)],
  [new RegExp(`^(${S}) (?:lists|has listed|also lists) (${PL})$`), (m, l) => same(answersFor(l, l.plants(m[2]), code(m[1])), isFlagged)],
  [new RegExp(`^i (?:didn't|did not) find (${PL}|${PRO}) on (?:any|a) (?:(${S}) )?lists?(?: i check| i have)?(?: (?:in|for) (${S}))?$`), (m, l) => !/^(?:both|neither|all)/.test(m[1]) && same(answersFor(l, subject(l, m[1]), code(m[2] ?? m[3])), (v) => v.rung === "NL")],
  [new RegExp(`^i (?:can't|cannot) tell (?:on |about |yet for |for |yet on )(${PL}|it)(?: yet)?(?: in (${S}))?$`), (m, l) => same(answersFor(l, subject(l, m[1]), code(m[2])), (v) => v.rung === "CT" || v.rung === "VAR")],
  [new RegExp(`^(${PL}|it) depends? on the variety(?: in (${S}))?$`), (m, l) => same(answersFor(l, subject(l, m[1]), code(m[2])), (v) => v.rung === "VAR")],
  [new RegExp(`^(${PL}) (?:is|are) (?:both |all )?native to (${S})$`), (m, l) => arePicks(l, m[1]) && l.ctx.verdicts.concat(l.all).every((v) => v.state === code(m[2])) && placeOf(l, code(m[2]))],
  [new RegExp(`^(${P}) is (${P})$`), (m, l) => { const [a, b] = [l.plants(m[1])[0], l.plants(m[2])[0]]; return !!a && !!b && a.some((k) => b.includes(k)); }],
  [new RegExp(`^(${P}) (?:is checked as|counts as|gets the same answer as|is the same plant as) (${P})$`), (m, l) => { const [x, y] = [l.plants(m[1])[0], l.plants(m[2])[0]]; return !!x && !!y && x.some((k) => y.includes(k)) && answersFor(l, [x], "").length > 0; }],
  [/^(?:that|it)(?:'s| is| list is| list gives|'s only| is only) (?:only |just )?advice, not (?:a )?law$|^that list is an advice list$/, (_, l) => allFlagged(l, ["ADV"])],
  [new RegExp(`^(${S})'s ${LIST} list is (?:only )?advice, not a law$`), (m, l) => { const f = l.ctx.verdicts.filter((v) => isFlagged(v) && v.state === code(m[1])); return f.length > 0 && f.every((v) => v.rung === "ADV" && callsIt(v, m[2])); }],
  [/^that(?:'s| is| list is) (?:a |the )?law(?: list)?$/, (_, l) => allFlagged(l, ["BAN", "LAW"])],
  [new RegExp(`^i checked (${NUM}|both|all ${NUM}) plants? (?:for|in|against) (${S})(?:'s lists)?$`), (m, l) => { const n = new Set(l.ctx.verdicts.map(l.line.keyOf)).size; return count(m[1]) === n && l.ctx.verdicts.every((v) => v.state === code(m[2])); }],
  [new RegExp(`^i checked (${PL}|it|them)(?: for you)?(?: (?:for|in|against) (${S})(?:'s lists)?)?$`), (m, l) => l.ctx.verdicts.length > 0 && (!l.plants(m[1]).length || answersFor(l, l.plants(m[1]), code(m[2])).length > 0) && (!m[2] || l.ctx.verdicts.every((v) => v.state === code(m[2])))],
  // Swaps: the plant offered is one of mine, the plant replaced is a listed one.
  [new RegExp(`^(?:for (${PL}),? )?(?:you could |you can |i'd )?(?:try|pick|use|consider|look at|go with) (?:native )?(${PL})(?: instead)?(?: (?:of|for) (${PL}|it))?$`), (m, l) => arePicks(l, m[2]) && [m[1], m[3]].every((t) => !t || areFlagged(l, t))],
  [new RegExp(`^(?:instead of|in place of) (${PL}|it), (?:you could |you can |i'd )?(?:try|pick|use|consider|look at|go with) (?:native )?(${PL})$`), (m, l) => areFlagged(l, m[1]) && arePicks(l, m[2])],
  [new RegExp(`^(${PL}) (?:could|can|would) (?:take (?:its|their) place|work instead|replace (${PL}|it))$`), (m, l) => arePicks(l, m[1]) && (m[2] ? areFlagged(l, m[2]) : allFlagged(l))],
  [new RegExp(`^(?:here are |some |the )?(?:${NUM} )?native (?:swaps?|options?|plants?|picks?)(?: i can suggest)?(?: for (?:(${PL})|(${S})))?(?: are| is| include|:) (${PL})$`), (m, l) => arePicks(l, m[3]) && (!m[1] || areFlagged(l, m[1])) && (!m[2] || placeOf(l, code(m[2])))],
  [new RegExp(`^(?:these|they|all|both|all ${NUM})(?: are)?(?: all| both)? native to (${S})$`), (m, l) => l.ctx.blocks.some((b) => (b.kind === "natives" || b.kind === "swaps") && b.state === code(m[1])) && l.line.before.length > 0 && l.line.before.every((k) => k.some((x) => picks(l).includes(x)))],
  [/^(?:please )?don't (?:get|buy|plant) it$/, (_, l) => areFlagged(l, "it")],
  [new RegExp(`^i(?:'d| would) (?:skip|avoid|leave out|drop|pass on|steer clear of) (${PL}|it|them|both)$`), (m, l) => areFlagged(l, m[1] === "them" ? "they" : m[1])],
  [new RegExp(`^(?:please )?(?:skip|leave|avoid) (${PL}|it|them)(?: behind| out)?$`), (m, l) => areFlagged(l, m[1] === "them" ? "they" : m[1])],
  [new RegExp(`^i swapped (${P}|it) (?:for|with) (${P})(?: (?:on|in) your (?:${S} )?list)?$`), (m, l) => { const a = subject(l, m[1])[0]; const b = l.plants(m[2])[0]; return !!a && !!b && l.ctx.pairs.some((p) => named(l, p.was, a) && named(l, p.now, b)); }],
];
/** The state the swaps on screen are for. */
const placeOf = (l: Look, at: string) => l.ctx.blocks.some((b) => (b.kind === "swaps" || b.kind === "natives" || b.kind === "list") && b.state === at) || (l.ctx.verdicts.length > 0 && l.ctx.verdicts.every((v) => v.state === at));
const named = (l: Look, name: string, keys: string[]) => l.ctx.verdicts.concat(l.all).some((v) => keys.includes(l.line.keyOf(v)) && [v.common_name, v.name, v.input_text].some((n) => n?.toLowerCase() === name.toLowerCase()))
  || l.ctx.swaps.some((s) => s.picks.some((p) => keys.includes(p.symbol) && [p.common, p.name].some((n) => n.toLowerCase() === name.toLowerCase())));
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
  [new RegExp(`^${IF}?i can ${DOS}${SO}$`)], [new RegExp(`^${IF}i(?:'ll| will) ${DOS}$`)],
  [new RegExp(`^(?:do you )?(?:want|would you like|need) (?:me to ${DOS}|(?:a |some )?(?:native )?${KIND}(?: for (?:${PL}|it|them|both|that|the listed ones?|the (?:${NUM} )?listed plants?))?)(?: instead)?\\?$`)],
  [new RegExp(`^(?:should|shall|can) i ${DOS}\\?$`)],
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
  [new RegExp(`^(?:"[^"]+"|${P}) (?:can mean|could be|could mean|fits|is a shared name for|matches) (?:several|more than one|a few|many) plants?$`), (_, l) => unsure(l)],
  [new RegExp(`^i (?:can't|cannot) (?:tell|give one answer|give you one answer)(?: yet)?$|^i can't tell which (?:one|plant|kind) (?:you mean|you have|it is|that is)$|^i can't tell which plant "[^"]+" is$`), (_, l) => unsure(l)],
  [/^here(?:'s| is) (?:your|a|the) (?:friendly |short |polite )*(?:note|report|letter|draft|line|message)(?: (?:to|for) (?:your|the) (?:neighbor|shop|nursery|state|seller|store|state office))?$/, (_, l) => has(l, "draft")],
  [new RegExp(`^i(?:'ve)? (?:wrote|written|drafted) (?:a|you a|your|the) (?:friendly |short |polite )*(?:note|report|letter|draft|line|message)(?: (?:to|for) (?:your|the) (?:neighbor|shop|nursery|state|seller|store|state office))?(?: about (${PL}|it))?(?:(?: that)? you can edit(?: and send(?: yourself| it yourself)?)?)?$`), (m, l) => has(l, "draft") && (!m[1] || subject(l, m[1]).length > 0)],
  [/^you can (?:edit|change) it before you (?:send|read|use) it$|^(?:please )?(?:check it|edit it|read it over|change what you like)(?: as you like)?(?:, then| and|, and) send it yourself$|^i can't send it(?: for you| myself)?$|^it's ready for you to edit$/, (_, l) => has(l, "draft")],
  [/^i can't send (?:it|notes|reports|anything)(?: for you)?$/],
  [/^i (?:can't|cannot|won't) help (?:you )?(?:with )?(?:get|getting|buy|buying|find|finding|ship|shipping|order|ordering) (?:one|it|them|a banned plant|a listed plant)(?: shipped| delivered)?$/],
  [/^i don't (?:know|have) the rules for a plant that's already growing(?: in (?:a|your) yard)?$/],
  [/^your local extension office (?:can help(?: with that)?|knows your area|can tell you more|can suggest some|can help you with that|does, and it knows your area)$/],
  [/^check the label for sun and size before you (?:buy|plant)$/, (_, l) => has(l, "swaps", "natives", "list")],
  [/^that (?:only |just )?means (?:only |just )?(?:that )?i didn't find (?:it|them)(?: on (?:a|any) lists? i check)?(?:, not that (?:it's|it is|they're|they are) (?:cleared|safe|approved))?$|^not finding it on a list doesn't mean it's (?:cleared|safe)$/, (_, l) => l.ctx.verdicts.some((v) => v.rung === "NL")],
  [new RegExp(`^(?:what|which) plants? (?:are you thinking (?:of|about)|do you (?:mean|have|want to check|want me to check)|should i check|are you asking about|would you like (?:me )?to check)\\?$|^what (?:would you like to check|do you want to plant|are you planting|is on your list|'s on your list)\\?$`)],
  [new RegExp(`^(?:please )?(?:tell me|give me|send me|type|name) (?:a|the|your|one) plants?(?:'s name)?(?: and (?:a|your|the) state)?${CHECK}$|^(?:please )?paste your (?:plant )?list(?: here)?${CHECK}$`)],
  [/^i can check any plant against your state's lists(?: and find native swaps)?$|^i only (?:do|know|help with|talk about) plants$|^i(?:'m| am) here for plants$/],
  [/^(?:you're welcome|happy to help|glad to help|glad (?:that|it) helped|sorry about that|hi|hi there|hello|hey|hey there|thanks for asking|have a good one|any time|anytime)$/],
];
const cards = (l: Look) => has(l, "verdicts", "states", "swaps", "natives", "list");
const unsure = (l: Look) => l.ctx.verdicts.some((v) => v.rung === "CT" || v.rung === "VAR");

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
  const fits = (part: string, before: string[][], depth: number): boolean => {
    const l: Look = { ctx, line: { ...line, before }, plants, all };
    for (const [re, ok] of [...FACTS, ...PLAIN]) {
      const m = re.exec(part);
      if (m && (!ok || ok(m, l))) return true;
    }
    if (depth === 0) return false;
    for (const j of part.matchAll(JOIN)) {
      const a = part.slice(0, j.index); const b = part.slice(j.index + j[0].length);
      const named = plants(a);
      if (a && b && fits(a, before, 0) && fits(b, named.length ? named : before, depth - 1)) return true;
    }
    return false;
  };
  return fits(text, line.before, 2);
}
