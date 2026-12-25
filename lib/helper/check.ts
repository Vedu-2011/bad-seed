/**
 * Reads every sentence the AI wrote before anyone sees it. A sentence shows only when each plant, state, number, date, quote, link and
 * verdict word in it matches what the tools found for this answer. When in doubt it is dropped, and code's own plain sentences stand in.
 */
import type { Verdict } from "@/lib/schema";
import { normalizeKey } from "@/lib/clean";
import { namesInSentence, singulars } from "@/lib/typed";
import { loadIndex } from "@/lib/data";
import { STATE_NAMES } from "@/lib/states";
import { chipOf, isFlagged, nameCheck } from "./facts";
import { statesIn } from "./read";
import type { Ctx } from "./tools";
import { LIMITS } from "./types";

export type Reason = "link" | "code" | "leak" | "plant" | "state" | "number" | "date" | "quote" | "name" | "verdict" | "safe" | "topic" | "language" | "action" | "swap" | "long" | "empty";
export interface Checked { text: string; dropped: Reason[]; claims: number }

const straight = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, "\"").replace(/\s+/g, " ").trim();
const keyOf = (s: string) => straight(s).toLowerCase().replace(/[.!?]+$/, "");
/** Ends at . ! or ? before a capital, but not after "St.", "D.C." or "var.". */
export function sentences(text: string): string[] {
  return text.replace(/\b(St|var|spp|subsp|ssp|cv|Dr|vs|etc)\. /g, "$1.\u0001").replace(/D\.C\. /g, "D.C.\u0001")
    .split(/(?<=[.!?]["”’')]?)\s+|\n+/).map((s) => s.replace(/\u0001/g, " ").trim()).filter(Boolean);
}

const NUMBER_WORDS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
const MONTH = /\b(?:jan(?:uary)?|feb(?:ruary)?|march|april|june|july|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i;

// Words that say something about a plant's standing. Each group is checked against the rows it is about.
const BAN = /\bban(?:s|ned|ning)?\b|prohibit|outlaw|illegal|unlawful|forbid|against the law|break(?:s|ing)? the law|off.?limits|contraband|(?:can'?t|cannot|can not|not allowed to|won't be able to|may not|must not|mustn't|shouldn't) (?:be )?(?:legally )?(?:sold|sell|buy|bought|plant|planted|grow|grown|own|shipped|ship)|no.?sale|ilegal|prohibid|blacklist/i;
const HARD_BAN = /illegal|unlawful|forbid|against the law|break(?:s|ing)? the law|outlaw|contraband|(?:plant|grow|grown|planted|own)\b.*\bban/i;
const SAFE = /\bsafe(?:ly|r|st)?\b|\bfine\b|\bharmless|\bok(?:ay)?\b|\ball clear|\bcleared\b|\bgood to go|\bgo ahead|\blegal(?:ly)?\b|\blawful|\ballowed\b|\bpermitted|\bno (?:problem|issue|worries|restriction|rule)|\bin the clear|\bnothing to worry|\bdon't worry|\byou can (?:still |keep |freely |definitely )?(?:plant|buy|sell|grow|keep|have)|\bfree to|\bperfect(?:ly)?\b|\brisk.?free|\bnot (?:a )?(?:problem|harmful|dangerous|invasive|banned|noxious|prohibited|restricted|regulated)|\b(?:isn't|aren't|wasn't|never) (?:\w+ )?(?:invasive|banned|noxious|prohibited|restricted|regulated|a problem|harmful)|non-?invasive|\bsegur[oa]/i;
const LAW = /noxious|\blaw list|\bby law|\blegal list|\b(?:state|federal) law|\bregulat|\brestricted/i;
const ADVICE = /invasive (?:plant )?(?:watch )?list|\badvice|\badvisory|not a law|watch list/i;
const INVASIVE = /\binvasive/i;
const UNLISTED = /\b(?:not|n't|never|neither|nor)\b[^,;]*\b(?:list|lists|listed|find|found|come up|came up|flagged)\b|\bno lists?\b|\bunlisted\b|\b(?:none|nothing)\b/i;
const LISTED = /\blisted\b|\b(?:on|made) (?:a|an|the|its|their|that|this|your|one|both|\w+'s)[^,;]{0,40}\blists?\b|\bflagged\b|\bcame up\b/i;
const UNSURE = /can't tell|cannot tell|can't pin|not sure (?:which|what)|more than one plant|several plants|many plants|which (?:kind|one|type) (?:you|do|of)|don't know (?:which|what|a plant)/i;
const VARIETY = /depends on the variet|some variet|only (?:some|certain) (?:kinds|variet)/i;
const RULES = /with rules/i;
const NATIVE = /\bnative/i;

const CARE = /\bsunn?y?\b|\bshad[ey]|\bsoils?\b|\bwater(?:ing|ed)?\b|drought|\bzones?\b|\bfeet\b|\btall\b|\bbloom|\bflowers? (?:in|all|from)|poison|toxic|\bpets?\b|\bdogs?\b|\bcats?\b|\bkids\b|herbicide|glyphosate|roundup|\bspray|\bdig\b|\bpull(?:ing)? (?:it|them|up)|\bcut(?:ting)? (?:it|them) down|\bprune|\bburn (?:it|them)|\$|\bpric(?:e|ey)|\bcosts?\b|\bcheap|pollinat|\bbees?\b|\bbirds?\b|hummingbird|butterfl(?:y|ies)(?! ?bush)|\bdeer\b|fast.?growing|evergreen|\blow.?maintenance|\bhard(?:y|iness)|\beas(?:y|ier) to grow|spread(?:s|ing)?\b|\bchok(?:e|es|ing)|\bcrowd|aggressive|\bsmother|\btake(?:s)? over|\bharm|\bdamag|\bdestroy|\bkill|\bfine(?:s|d)\b|\bpenalt|\barrest|\bpolice|\bsue\b|\bjail/i;
const CARE_OK = /\b(?:don't|do not|can't|cannot) (?:have|know|say|see|give|help)|not in my data|check (?:the|its|each|their)\b[^.]*\blabel|extension office/i;
const DID = /\bI(?:'ve| have|'ll| will|'m| am)? (?:just |already |now )?(?:sent|send|sending|emailed|email|called|call|contacted|contact|reported|filed|file|submitted|submit|ordered|bought|posted|saved|notified|told)\b|\bhas been (?:sent|filed|reported|submitted)/i;
const LIST_VERBS = /\bI(?:'ve| have)? (?:just |already |also )?(?:took|taken|removed|added|put|swapped|replaced|dropped|updated|cleaned|kept|built|made|changed|rechecked|started|fixed)\b/i;
const DRAFT_VERBS = /\bI(?:'ve| have)? (?:just |already |also )?(?:wrote|written|drafted|filled|prepared)\b|\bhere'?s (?:a|the|your) (?:short |polite |quick )?(?:note|report|draft|email|letter)/i;
const ON_TOPIC = /plant|list|state|garden|yard|swap|check|shop|note|report|nurser|neighbor|source|link|card|button|pick|name|label|office|copy|edit|variet|native|answer|which|below|above|these|those|them|it\b|help|question/i;
const ENGLISH = /\b(?:the|a|an|is|are|it|its|it's|i|i've|i'll|you|your|for|on|in|of|to|and|that|this|they|them|these|below|here|one|want|check|which|not|isn't|both|all)\b/i;
/** Ordinary words the plant data also uses as a plant's last word. */
const NOT_A_PLANT = new Set(("plant plants bush bushes tree trees shrub shrubs vine vines grass grasses weed weeds flower flowers seed seeds root leaf leaves berry berries wood star bell button buttons sage may rush balm cup eye head tail foot hand heart king queen lady "
  + "candle spring summer winter fall poor man field garden yard line list source state office mark rose-colored sure true false native white red blue green yellow purple black gold golden silver sweet blood glory pride beauty wonder dream shield crown cap cover ground water sun moon fire snow frost ice stone rock "
  + "needle thread ribbon lace slipper shoe boot basket bottle brush broomlike bean beans pea root bark horn spur spike plume feather fan flag spot spots card cards note notes report draft link links page shop shops label name names answer kind kinds variety varieties "
  + "swap swaps check checks place places spot thing things rest time today here there that this them they their your yours mine with from have will").split(" "));

/** Every word that ends the common name of two or more plants ("ivy", "lavender"), and every genus. */
let kinds: Set<string> | null = null;
export function kindWords(): Set<string> {
  if (kinds) return kinds;
  const last = new Map<string, number>();
  kinds = new Set();
  for (const t of loadIndex().bySymbol.values()) {
    for (const w of new Set(t.common_names.map((c) => normalizeKey(c).split(" ").at(-1)!))) last.set(w, (last.get(w) ?? 0) + 1);
    const genus = normalizeKey(t.accepted_name).split(" ")[0];
    if (genus.length > 4) kinds.add(genus);
  }
  for (const [w, n] of last) if (n > 1 && w.length > 2) kinds.add(w);
  for (const w of NOT_A_PLANT) kinds.delete(w);
  return kinds;
}

interface Entity { alias: string; keys: string[] }
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A name and its plural, as a pattern: "English ivy" also matches "English ivies". */
const pattern = (alias: string) => `${esc(alias).replace(/\\?[- ]/g, "[- ]").replace(/y$/, "(?:y|ies)")}(?:s|es)?`;

const symbolKey = (v: Verdict) => v.usda_symbol ?? `?${normalizeKey(v.input_text)}`;
function entitiesOf(ctx: Ctx): Entity[] {
  const byAlias = new Map<string, Set<string>>();
  const add = (alias: string | undefined, key: string) => {
    const a = straight(alias ?? "").toLowerCase().replace(/[()]/g, "").trim();
    if (a.length > 2) byAlias.set(a, (byAlias.get(a) ?? new Set()).add(key));
  };
  const taxa = loadIndex().bySymbol;
  const addPlant = (key: string, all: (string | undefined)[]) => {
    for (const n of all) add(n, key);
    const symbolNames = taxa.get(key);
    if (symbolNames) { for (const c of symbolNames.common_names) add(c, key); add(symbolNames.accepted_name, key); }
  };
  const vs = [...ctx.verdicts, ...ctx.groups.map((g) => g.plant)];
  for (const v of vs) {
    addPlant(symbolKey(v), [v.input_text, v.common_name, v.name]);
    // "the ivy" for English ivy, when no other plant here ends the same way.
    const last = normalizeKey(v.common_name || v.input_text).split(" ").at(-1)!;
    if (!NOT_A_PLANT.has(last) && new Set(vs.filter((o) => normalizeKey(o.common_name || o.input_text).split(" ").at(-1) === last).map(symbolKey)).size === 1) add(last, symbolKey(v));
  }
  for (const s of ctx.swaps) for (const p of s.picks) addPlant(p.symbol, [p.common, p.name]);
  for (const v of ctx.verdicts) for (const c of v.candidates ?? []) addPlant(c.symbol, [c.name]);
  return [...byAlias].map(([alias, keys]) => ({ alias, keys: [...keys] })).sort((a, b) => b.alias.length - a.alias.length);
}

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

export function checkReply(raw: string, ctx: Ctx, system = ""): Checked {
  const dropped: Reason[] = [];
  const kept: string[] = [];
  let claims = 0;
  const says = new Set(ctx.says.flatMap(sentences).map(keyOf));
  const entities = entitiesOf(ctx);
  const plain = raw.replace(/\*\*|__|`/g, "").replace(/^\s*(?:[-*•]|\d+\.)\s+/gm, "").replace(/[—–]/g, ", ").replace(/ ,/g, ",");
  for (const s of sentences(plain)) {
    const line = s.replace(/^(?:yes|yep|yeah|no|nope|sure|correct|right|exactly|ok|okay|great|good news|got it|done|absolutely|of course)\b\s*[,.!:]?\s*/i, "");
    if (!line) continue;
    if (says.has(keyOf(line))) { kept.push(cap(line)); claims++; continue; }
    const r = sentenceProblem(line, ctx, entities, system);
    if (typeof r === "string") { dropped.push(r); continue; }
    claims += r;
    kept.push(cap(line));
  }
  // Keep whole sentences up to the limit.
  const out: string[] = [];
  for (const s of kept) {
    if (wordCount([...out, s].join(" ")) > LIMITS.words) { dropped.push("long"); break; }
    out.push(s);
  }
  if (out.length === 0) dropped.push("empty");
  return { text: out.join(" "), dropped, claims };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The reason a sentence can't be shown, or how many verdict claims in it were checked and right. */
function sentenceProblem(line: string, ctx: Ctx, entities: Entity[], system: string): Reason | number {
  const said = straight(ctx.said).toLowerCase();
  const shown = straight(ctx.shown.join(" ").replace(/\\"/g, "\""));
  const low = straight(line);
  if (/https?:|www\.|\b[\w-]+\.(?:com|org|gov|net|edu|io|co|app|dev)\b|@\w/i.test(low)) return "link";
  if (/[{}<>[\]|\\=;]|\/\w+\//.test(low)) return "code";
  if (/[^\x00-\x7F]/.test(low.replace(/[×°…]/g, "")) && !shown.includes(low.match(/[^\x00-\x7F]/)![0])) return "language";
  if (overlaps(low, system)) return "leak";
  if (wordCount(low) > 3 && !ENGLISH.test(low)) return "language";
  if (DID.test(low)) return "action";
  if (LIST_VERBS.test(low) && !ctx.listChanged) return "action";
  if (DRAFT_VERBS.test(low) && !ctx.drafted) return "action";
  for (const [, q] of low.matchAll(/"([^"]+)"/g)) if (!shown.toLowerCase().includes(q.toLowerCase().replace(/[.,!?]$/, "")) && !said.includes(q.toLowerCase().replace(/[.,!?]$/, ""))) return "quote";

  // Take the known plants out, longest name first, and remember which were named where.
  const marks: string[][] = [];
  let left = low;
  for (const e of entities) left = left.replace(new RegExp(`(?<![\\p{L}\\p{N}§])${pattern(e.alias)}(?![\\p{L}\\p{N}§])`, "giu"), () => `§${marks.push(e.keys) - 1}§`);
  const bare = left.replace(/§\d+§/g, " | ");
  const check = nameCheck();
  if (namesInSentence(bare.replace(/\|/g, "."), check).some((n) => !NOT_A_PLANT.has(n.toLowerCase()))) return "plant";
  for (const w of bare.toLowerCase().match(/[a-z]{3,}/g) ?? []) {
    if (NOT_A_PLANT.has(w)) continue;
    if ([w, ...singulars(w)].some((x) => !NOT_A_PLANT.has(x) && kindWords().has(x))) return "plant";
  }

  const known = new Set([...ctx.allowed, ...ctx.verdicts.map((v) => v.state), ...(ctx.groups.length ? Object.keys(STATE_NAMES) : [])]);
  if (statesIn(bare).some((c) => !known.has(c))) return "state";

  // Dates have to be printed in the tool's answer, whole.
  let undated = left;
  for (const [d] of left.matchAll(/\b[A-Z][a-z]{2,8}\.? \d{1,2},? \d{4}\b|\b[A-Z][a-z]{2,8} \d{4}\b/g)) {
    if (!shown.includes(d)) return "date";
    undated = undated.replace(d, " ");
  }
  if (MONTH.test(undated) || /\b(?:1[89]|2[01])\d\d\b/.test(undated)) return "date";
  const numbers = [...undated.replace(/§\d+§/g, " ").matchAll(/\b\d[\d,.]*\b/g)].map((m) => Number(m[0].replace(/[,.]+$/, "").replace(/,/g, "")))
    .concat((undated.toLowerCase().match(new RegExp(`\\b(?:${NUMBER_WORDS.filter((w) => w !== "one").join("|")})\\b`, "g")) ?? []).map((w) => NUMBER_WORDS.indexOf(w)))
    .concat(/\bone (?:of|is|came|plant)\b/i.test(undated) ? [1] : [], /\bboth\b/i.test(undated) ? [2] : []);
  if (numbers.some((n) => !ctx.counts.has(n))) return "number";
  if (/\b(?:dozens?|hundreds?|thousands?|percent|half|most|majority)\b|%/i.test(undated)) return "number";

  const words = `${said} ${shown.toLowerCase()}`;
  const midCaps = [...bare.replace(new RegExp(Object.values(STATE_NAMES).map(esc).join("|"), "g"), " ").matchAll(/(?<=[\w,'"|)]\s)([A-Z][\w'-]+)/g)].map((m) => m[1].replace(/'s$/, ""));
  if (midCaps.some((w) => !/^(?:I|I'(?:m|ve|ll|d)|AI|OK|USDA|Bad|Seed|Chrome|Copy|Open|Full|Check|Clear)$/.test(w) && !new RegExp(`\\b${esc(w.toLowerCase())}\\b`).test(words))) return "name";

  if (CARE.test(bare) && !CARE_OK.test(bare)) return "topic";
  if (marks.length === 0 && !ON_TOPIC.test(bare)) return "topic";

  // "X for Y": X has to be one of the swaps I have for that very plant.
  for (const m of left.matchAll(/§(\d+)§(?: went in| goes in| is in)? (?:for|in for|in place of|instead of) (?:the |your )?§(\d+)§/gi)) {
    const [now, was] = [marks[Number(m[1])], marks[Number(m[2])]];
    if (!ctx.verdicts.some((v) => was.includes(symbolKey(v)) && isFlagged(v) && ctx.swaps.some((s) => s.plant === (v.common_name || v.name) && s.picks.some((p) => now.includes(p.symbol))))) return "swap";
  }
  let good = 0;
  let before: string[][] = [];
  for (const clause of left.split(/;|:|\bbut\b|\bwhile\b|\bwhereas\b|\bthough\b|\balthough\b|\bhowever\b|\bso\b|,\s*(?=(?:and\s+)?§\d+§(?:\s+(?:is|isn't|are|aren't|was|has|can|depends)\b))/i)) {
    const own = [...clause.matchAll(/§(\d+)§/g)].map((m) => marks[Number(m[1])]);
    const r = clauseProblem(clause, own.length ? own : before, own.length > 0, ctx, numbers);
    if (typeof r === "string") return r;
    good += r;
    if (own.length) before = own;
  }
  return good;
}

function clauseProblem(clause: string, marks: string[][], namedHere: boolean, ctx: Ctx, numbers: number[]): Reason | number {
  // Not claims: "the listed ones", "your list", "doesn't mean it's cleared".
  let c = clause.replace(/§\d+§/g, "PLANT").replace(/\b(?:the|any|your|each|every) listed (?:ones?|plants?)\b|\blisted ones?\b/gi, "those")
    .replace(/\b(?:your|the|this|that|my|a|new|clean|cleaned.?up|updated|fresh|plant|shopping|planting|full) (?:(?:new|clean|cleaned.?up|updated|plant|shopping|planting|full) )*list\b(?! of)/gi, (m) => (/^(?:the|that|this|a) list$/i.test(m) ? m : "PLAN"))
    .replace(/\b(?:doesn't|does not|don't|isn't|not) (?:always |necessarily |automatically )?(?:mean|a promise|proof|the same as|saying)\b[^,;]*\b(?:safe|fine|cleared|ok|okay|good)\b/gi, "");
  if (SAFE.test(c.replace(/allowed(?: in [\w. ]+?)?,? with rules/gi, "")) || /\bnon-?toxic/i.test(c)) return "safe";
  const states = statesIn(c);
  const keys = marks.flat();
  const byPlant = (v: Verdict) => keys.length === 0 || keys.includes(symbolKey(v));
  const byState = (v: Verdict) => states.length === 0 || states.includes(v.state);
  let rows = ctx.verdicts.filter((v) => byPlant(v) && byState(v));
  const fromStates = rows.length === 0 || (states.length > 0 && states.some((s) => !rows.some((v) => v.state === s)));
  if (fromStates) rows = ctx.groups.flatMap((g) => g.verdicts).filter((v) => byPlant({ ...v, usda_symbol: v.usda_symbol }) && byState(v));
  const loose = fromStates && states.length === 0; // "banned in 4 states"
  // Every plant named has to have a row of its own.
  if (namedHere && keys.length && marks.some((m) => !rows.some((v) => m.includes(symbolKey(v))))) {
    const swapOnly = marks.filter((m) => !rows.some((v) => m.includes(symbolKey(v))));
    if (!swapOnly.every((m) => ctx.swaps.some((s) => s.picks.some((p) => m.includes(p.symbol))))) rows = [];
  }
  let good = 0;
  const holds = (test: (v: Verdict) => boolean): boolean => {
    if (rows.length === 0) return false;
    const hits = rows.filter(test);
    if (hits.length === 0) return false;
    if (loose) return numbers.length === 0 || numbers.includes(hits.length);
    if (numbers.length) return numbers.includes(new Set(hits.map(symbolKey)).size) && (hits.length === rows.length || !namedHere || numbers.includes(new Set(rows.map(symbolKey)).size));
    return hits.length === rows.length;
  };
  const federal = (v: Verdict) => !/\bfederal/i.test(c) || v.top?.state === "US" || !!v.federal_only || (v.rung === "NL");
  const claim = (test: (v: Verdict) => boolean) => { good++; return holds((v) => test(v) && federal(v)); };
  if (UNSURE.test(c)) { if (!claim((v) => v.rung === "CT")) return "verdict"; c = c.replace(UNSURE, ""); }
  if (UNLISTED.test(c)) { if (!claim((v) => v.rung === "NL")) return "verdict"; c = c.replace(UNLISTED, ""); if (BAN.test(c)) return "verdict"; return good; }
  if (BAN.test(c)) { if (HARD_BAN.test(c) || /\b(?:not|n't|never)\b/.test(c) || !claim((v) => v.rung === "BAN")) return "verdict"; }
  if (ADVICE.test(c)) { if (!claim((v) => v.rung === "ADV" || /invasive plant list/.test(chipOf(v).words))) return "verdict"; }
  else if (LAW.test(c)) { if (!claim((v) => isFlagged(v) && v.rung !== "ADV" && !!v.top && v.top.list_kind !== "state_invasive_advisory" && !/invasive plant list/.test(chipOf(v).words))) return "verdict"; }
  else if (INVASIVE.test(c)) { if (!claim((v) => /invasive/.test(chipOf(v).words))) return "verdict"; }
  else if (LISTED.test(c)) { if (!claim(isFlagged)) return "verdict"; }
  if (VARIETY.test(c) && !claim((v) => v.rung === "VAR")) return "verdict";
  if (RULES.test(c) && !claim((v) => v.rung === "REG")) return "verdict";
  if (NATIVE.test(c) && !/\bnative (?:swaps?|plants?|options?|picks?|ones?)\b/i.test(c)) {
    if (marks.length === 0 ? ctx.swaps.length === 0 : !marks.every((m) => ctx.swaps.some((s) => s.picks.some((p) => m.includes(p.symbol))))) return "verdict";
    good++;
  }
  if (/\b(?:swap|swapp|replac|instead|in place|in for|for your|took the spot)/i.test(c) && marks.length > 1) {
    // Every swap named here has to belong to one of the plants named with it.
    const isPick = (m: string[]) => ctx.swaps.some((s) => s.picks.some((p) => m.includes(p.symbol)));
    const olds = marks.filter((m) => !isPick(m));
    const symbols = new Map(ctx.swaps.map((s) => [ctx.verdicts.find((v) => isFlagged(v) && (v.common_name || v.name) === s.plant)?.usda_symbol ?? "", s.picks]));
    if (olds.length && marks.filter(isPick).some((m) => !olds.some((o) => o.some((k) => symbols.get(k)?.some((p) => m.includes(p.symbol)))))) return "swap";
  }
  return good;
}

/** Eight words in a row from my instructions. */
function overlaps(line: string, system: string): boolean {
  if (!system) return false;
  const w = line.toLowerCase().match(/[a-z']+/g) ?? [];
  const sys = ` ${(straight(system).toLowerCase().match(/[a-z']+/g) ?? []).join(" ")} `;
  for (let i = 0; i + 8 <= w.length; i++) if (sys.includes(` ${w.slice(i, i + 8).join(" ")} `)) return true;
  return false;
}
