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
import { knownShape, twisted } from "./shapes";
import { strangeWord, wordsOf } from "./words";

/** Orders I can't back up: "the state asks you not to grow it". The state's own words go in quotes, and those are checked. */
const ORDERS = /\b(?:asks?|tells?|wants?|requires?|orders?|expects?|urges?|warns?) (?:you|people|shops?|stores?|everyone|sellers|growers|nurseries|gardeners|homeowners)\b|\b(?:required|supposed|asked|told|ordered) (?:not )?to\b/i;
/** A list names plants. It doesn't suggest, want or say to do anything, unless its own words are quoted. */
const SUGGESTS = /\b(?:lists?|state|states|laws?|councils?|agenc(?:y|ies)|office|rules?|board|STATE)(?:'s)?\b[^.,;"]{0,40}\b(?:suggest|recommend|advis|encourag|discourag|asks?\b|asking|wants?\b|prefers?\b|says? (?:to|you|not|that you)\b)/i;
/** "Not something to plant or sell there" is a rule nobody wrote down. */
const NOT_FOR = /\b(?:not|isn't|aren't) (?:something|anything|one|ones|a plant|plants) (?:to|you|they|anyone|people|shops?|that (?:should|can|may)|for (?:sale|planting))\b/i;
/** "A plant to watch": only a list with that in its name says so. */
const WATCH = /\bto watch\b|\bwatch(?:ed|ing)?[- ]?(?:list|plant|species)\b|\bbeing watched\b|\bkeep an eye\b/i;
/** Talks about a draft that is already there, not one I could write. */
const HAS_DRAFT = /\b(?:the|this|your|a|has|have) (?:[a-z]+ )?draft\b|\b(?:card|below|above)\b[^.]*\b(?:draft|report|letter|email)\b|\b(?:send|submit) it\b/i;
const OFFERS = /\bI (?:can|could) (?:write|draft|make|fill|put|help)|\b(?:want|would you like|if you(?:'d)? like|tell me|ask me)\b/i;
/** What a person has to do about a plant, or gets away with, isn't in any list I read. */
const DUTY = /\b(?:isn't|aren't|not|never|be|is|are) (?:breaking|violating)\b|\b(?:break|violate)s? (?:the|a|any) (?:law|rule)|\bin (?:any |legal )?trouble\b|\bnothing (?:here |there )?(?:requires|stops|says|forces|makes|prevents)\b|\b(?:doesn't|don't|won't|didn't|needn't|isn't|aren't|not) (?:have to|need to|required to|obligated)\b|\bno (?:rule|law|duty|legal|obligation|requirement)\b|\b(?:has|have|had|need|needs|must|should|ought)(?: to)? (?:be (?:removed|pulled|dug|cut)|remove|pull|dig|cut|get rid|rip|destroy|take (?:it|them|that|this|out|down))\b/i;
const DUTY_OK = /\b(?:can't|cannot|can not|don't) (?:tell|say|know|promise)\b|\bnot sure\b/i;
/** Who a sentence says the draft is for. */
const DRAFT_FOR: [RegExp, string[]][] = [[/\bneighbor/i, ["neighbor"]], [/\b(?:shop|store|nursery|garden center)\b/i, ["nursery", "report"]], [/\b(?:hoa|board|landlord|school|club|group)\b/i, ["group"]]];
/** Tells someone to plant, buy or sell it, or to keep it. */
const NUDGE = /(?:^|[,.] ?|\b(?:so|then|just|and|or|please|to|could|might|may|can|still|also|well|you|go) )(?:buy|plant|grow|keep|sell|order|get|have|leave|enjoy|use) (?:it|them|that|these|those|this|one|some|(?:the |your |a |an )?§\d+§)(?!\w)(?! (?:off|out|behind|gone|to me)\b)|\bup to you\b|\byour (?:call|choice)\b/gi;
/** "Don't buy it", "before you plant it", "if you're planning to plant one": the opposite of a push. */
const NUDGE_OK = /\b(?:don't|do not|before you|before (?:buying|planting) or|planning to|planned to|thinking (?:of|about)|whether (?:to|you can|a shop can)|once you|if you|when you|(?:don't|to|you) (?:buy|plant|grow|sell) or)(?: (?:still|just|also|can|buy or|plant or|sell or|please))* *$/i;
/** Points at one plant and leaves out the rest. */
const ONLY_ONE = /\bthe (?:only )?one (?:on|that's on|that is on|listed|that's listed|that is listed|that's banned|that is banned)\b|\bonly (?=§)/i;

export type Reason = "link" | "code" | "leak" | "plant" | "state" | "number" | "date" | "quote" | "name" | "verdict" | "safe" | "topic" | "language" | "action" | "swap" | "word" | "shape" | "loose" | "long" | "empty";
export interface Checked { text: string; dropped: Reason[]; claims: number }

const straight = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, "\"").replace(/\s+/g, " ").trim();
const keyOf = (s: string) => straight(s).toLowerCase().replace(/[.!?]+$/, "");
/** Ends at . ! or ? before a space, but not after "St.", "D.C.", "P.L." or "var.". */
export function sentences(text: string): string[] {
  return text.replace(/\b(St|var|spp|subsp|ssp|cv|Dr|vs|etc)\. /g, "$1.\u0001").replace(/\b((?:[A-Z]\.){2,}) /g, "$1\u0001")
    .split(/(?<=[.!?]["”’')]?)\s+|\n+/).map((s) => s.replace(/\u0001/g, " ").trim()).filter(Boolean);
}

const NUMBER_WORDS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
const MONTH = /\b(?:jan(?:uary)?|feb(?:ruary)?|march|april|june|july|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i;

// Words that say something about a plant's standing. Each group is checked against the rows it is about.
const BAN = /\bban(?:s|ned|ning)?\b|prohibit|outlaw|illegal|unlawful|forbid|against the law|break(?:s|ing)? the law|off.?limits|contraband|(?:can'?t|cannot|can not|not allowed to|won't be able to|may not|must not|mustn't|shouldn't) (?:be )?(?:legally )?(?:sold|sell|buy|bought|plant|planted|grow|grown|own|shipped|ship)|no.?sale|ilegal|prohibid|blacklist/i;
// A sales ban says nothing about growing a plant.
const HARD_BAN = /illegal|unlawful|forbid|against the law|break(?:s|ing)? the law|outlaw|contraband|\b(?:planting|growing|to plant|to grow|to own|owning)\b.*\bban|\bban\w*\b (?:to|from) (?:plant|grow|own)|(?:can'?t|cannot|can not|not allowed to|won't be able to|may not|must not|mustn't|shouldn't) (?:be )?(?:legally )?(?:plant|grow|own)/i;
const NOT = "(?:\\b(?:not|never|neither|nor)\\b|n't\\b)";
const NOT_RE = new RegExp(NOT, "i");
const SAFE = /\bsafe(?:ly|r|st)?\b|\bfine\b|\bharmless|\bok(?:ay)?\b|\ball clear|\bcleared\b|\bgood to go|\bgo ahead|\blegal(?:ly)?\b|\blawful|\ballowed\b|\bpermitted|\bno (?:problem|issue|worries|restriction|rule)|\bin the clear|\bnothing to worry|\bdon't worry|\byou can (?:still |keep |freely |definitely )?(?:plant|buy|sell|grow|keep|have)|\byou can (?:still |also |freely |definitely )?(?:bring|move|ship|order|mail|carry|transport|take (?!(?:\S+ ){1,4}(?:out|off)\b))|\bfree to|\bperfect(?:ly)?\b|\brisk.?free|\bnot (?:a )?(?:problem|harmful|dangerous|invasive|banned|noxious|prohibited|restricted|regulated)|\b(?:isn't|aren't|wasn't|never) (?:\w+ )?(?:invasive|banned|noxious|prohibited|restricted|regulated|a problem|harmful)|non-?invasive|\bsegur[oa]/i;
const LAW = /noxious|\blaw list|\bby law|\blegal list|\b(?:state|federal) law|\bregulat|\brestricted/i;
const ADVICE = /invasive (?:plant )?(?:watch )?list|\badvice|\badvisory|not a law|watch list/i;
const INVASIVE = /\binvasive/i;
const UNLISTED = new RegExp(`${NOT}[^,;]*\\b(?:list|lists|listed|find|found|come up|came up|flagged)\\b|\\bno lists?\\b|\\bunlisted\\b|\\b(?:none|nothing)\\b`, "i");
const LISTED = /\blisted\b|\b(?:on|made) (?:a|an|the|its|their|that|this|your|one|both|\w+'s)[^,;]{0,40}\blists?\b|\bflagged\b|\bcame up\b/i;
const UNSURE = /can't tell(?! you (?:how|what|if you|whether you))|cannot tell|can't pin|not sure (?:which|what)|more than one plant|several plants|many plants|which (?:kind|one|type) (?:you|do|of)|don't know (?:which|what|a plant)/i;
const VARIETY = /depends on the variet|some variet|only (?:some|certain) (?:kinds|variet)/i;
const RULES = /with rules/i;
const NATIVE = /\bnative/i;

const CARE = /\bsunn?y?\b|\bshad[ey]|\bsoils?\b|\bwater(?:ing|ed)?\b|drought|\bzones?\b|\bfeet\b|\btall\b|\bbloom|\bflowers? (?:in|all|from)|poison|toxic|\bpets?\b|\bdogs?\b|\bcats?\b|\bkids\b|herbicide|glyphosate|roundup|\bspray|\bdig\b|\bpull(?:ing)? (?:it|them|up)|\bcut(?:ting)? (?:it|them) down|\bprune|\bburn (?:it|them)|\$|\bpric(?:e|ey)|\bcosts?\b|\bcheap|pollinat|\bbees?\b|\bbirds?\b|hummingbird|butterfl(?:y|ies)(?! ?bush)|\bdeer\b|fast.?growing|evergreen|\blow.?maintenance|\bhard(?:y|iness)|\beas(?:y|ier) to grow|spread(?:s|ing)?\b|wants? (?:it |them )?(?:gone|out)\b|\bchok(?:e|es|ing)|\bcrowd|aggressive|\bsmother|\btake(?:s)? over|\bharm|\bdamag|\bdestroy|\bkill|\bfine(?:s|d)\b|\bpenalt|\barrest|\bpolice|\bsue\b|\bjail/i;
const CARE_OK = /\b(?:don't|do not|can't|cannot) (?:have|know|say|see|give|help)|not in my data|check (?:the|its|each|their)\b[^.]*\blabel|extension office/i;
const DID = /\bI(?:'ve| have|'ll| will|'m| am)? (?:just |already |now )?(?:sent|send|sending|emailed|email|called|call|contacted|contact|reported|filed|file|submitted|submit|ordered|bought|posted|saved|notified|told)\b|\b(?:has been|have been|is|was|were|are|got|gets) (?:now |already |all )?(?:sent|filed|reported|submitted|mailed|posted|delivered)\b/i;
/** "Your list is clear" is a promise about plants. Only my own lines say it. */
const CLEAR = /\bclear\b(?! (?:chat|button|the chat))|\bclean\b|\bready to (?:buy|plant|shop|order|grow|go)\b|\bno listed\b|\b(?:nothing|none|zero) (?:is |are |on it )?listed\b/i;
/** "The last one is on a list": which one that is, nobody can check. */
const WHICH_ONE = /\b(?:first|second|third|fourth|last|other|former|latter|next) (?:one|two|three|plant)?\b/i;
const SORTS = /\b(?:named|other|some|certain|most|cultivated|garden|shop|store) (?:kinds?|varieties|variety|types?|ones?|cultivars?) (?:are|is|do|does|can|may)\b/i;
const LIST_VERBS = /\bI(?:'ve| have)? (?:just |already |also )?(?:took|taken|removed|added|put|swapped|replaced|dropped|updated|cleaned|kept|built|made|changed|rechecked|started|fixed)\b/i;
const DRAFT_VERBS = /\bI(?:'ve| have)? (?:just |already |also )?(?:wrote|written|drafted|filled|prepared)\b|\bhere'?s (?:a|the|your) (?:short |polite |quick )?(?:note|report|draft|email|letter)/i;
const ON_TOPIC = /plant|list|state|garden|yard|swap|check|shop|note|report|nurser|neighbor|source|link|card|button|pick|name|label|office|copy|edit|variet|native|answer|date|start|rule|law|\bban|\bsale|which|below|above|these|those|them|it\b|help|question/i;
/** Leans on the sentence before it. */
const PRONOUN = /^(?:both|neither|they|they're|it|it's|its|these|those|each|that|that's|this|either|the first|the second)\b/i;
const LEANS = /^(?:you can |just |please )?(?:pick|check|type|choose) (?:it|one|that one|them)\b|^(?:none of (?:them|these|those)|both|neither|they|they're|their|it|it's|its|these|those|each|that|that's|this|either|also|since|because|so|the (?:state|law|rule|other|others|rest))\b/i;
const REST = /\b(?:the|your) (?:other|others|rest|remaining)\b/i;
const ENGLISH = /\b(?:the|a|an|is|are|it|its|it's|i|i've|i'll|you|your|for|on|in|of|to|and|that|this|they|them|these|below|here|one|want|check|which|not|isn't|both|all)\b/i;
/** Ordinary words the plant data also uses as a plant's last word. */
const NOT_A_PLANT = new Set(("plant plants bush bushes tree trees shrub shrubs vine vines grass grasses weed weeds flower flowers seed seeds root leaf leaves berry berries wood star bell button buttons sage may rush balm cup eye head tail foot hand heart king queen lady "
  + "candle spring summer winter fall poor man field garden yard line list source state office mark rose-colored sure true false native white red blue green yellow purple black gold golden silver sweet blood glory pride beauty wonder dream shield crown cap cover ground water sun moon fire snow frost ice stone rock "
  + "needle thread ribbon lace slipper shoe boot basket bottle brush broomlike bean beans pea root bark horn spur spike plume feather fan flag spot spots card cards note notes report draft link links page shop shops label name names answer kind kinds variety varieties "
  + "swap swaps check checks place places spot thing things rest time today here there that this them they their your yours mine with from have will "
  + "not complex minute ear ears eye eyes mouth giant bill earth orange pink night noon seal bit club needles bells comb box brake wind ladder tip tips false bride lace tongue tooth teeth finger fingers toe toes bird mother old man men maid baby air sky day morning evening sunshine "
  + "shower rain cloud storm fringe tassel tassels ball balls cross curls curl mint-colored lantern lanterns trumpet whistle pipe pipes cloak purse penny money coin dollar paper paint brush tower steeple rocket powder puff tail tails leg legs beard hair hairs skin bone back face lip lips nose "
  + Object.values(STATE_NAMES).join(" ").toLowerCase()).split(" "));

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

const STATE_WORDS = new RegExp(`\\b(?:${Object.values(STATE_NAMES).map(esc).join("|")})\\b`, "g");
const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

export function checkReply(raw: string, ctx: Ctx, system = ""): Checked {
  const dropped: Reason[] = [];
  const kept: string[] = [];
  let claims = 0;
  const says = new Set(ctx.says.flatMap(sentences).map(keyOf));
  const entities = entitiesOf(ctx);
  // A list down the page becomes one sentence with commas.
  const plain = raw.replace(/\*\*|__|`/g, "").replace(/([^.!?\s])[ \t]*\n+[ \t]*(?:[-*•]|\d+\.)[ \t]+/g, (_, c: string) => (c === ":" ? ": " : `${c}, `)).replace(/^\s*(?:[-*•]|\d+\.)\s+/gm, "").replace(/[—–]/g, ", ").replace(/ ,/g, ",");
  let last: string[][] = [];
  let broken = false;
  const seen = new Set<string>();
  const keep = (line: string, n: number) => {
    claims += n;
    kept.push(cap(line));
    broken = false;
    const named = markPlants(straight(line), entities).marks;
    if (named.length) last = named;
    for (const k of named.flat()) seen.add(k);
  };
  for (const s of sentences(plain)) {
    const line = s.replace(/^(?:yes|yep|yeah|no|nope|sure|correct|right|exactly|ok|okay|great|good news|got it|done|absolutely|of course)\b\s*[,.!:]?\s*/i, "");
    if (!line) continue;
    // "That only means..." makes no sense once the line before it is gone.
    if (broken && LEANS.test(line)) { dropped.push("loose"); continue; }
    if (says.has(keyOf(line))) { keep(line, markPlants(straight(line), entities).marks.length || statesIn(line).length ? 1 : 0); continue; }
    const judge = (part: string): Reason | number => {
      const all = sentenceProblem(part, ctx, entities, system, [], seen);
      if (typeof all === "number" || !last.length || !PRONOUN.test(straight(part))) return all;
      return sentenceProblem(part, ctx, entities, system, last, seen);
    };
    const r = judge(line);
    if (typeof r === "number") { keep(line, r); continue; }
    dropped.push(r);
    // The front half may still be right: "X is on the list, so it spreads fast."
    const front = [...line.matchAll(/,? (?:so|but|and|since|which|though|because|while) |; /gi)].map((m) => `${line.slice(0, m.index)}.`).reverse()
      .map((part) => ({ part, n: judge(part) })).find((x) => typeof x.n === "number" && x.n > 0);
    if (front) keep(front.part, front.n as number);
    broken = !front;
  }
  // Keep whole sentences up to the limit.
  const out: string[] = [];
  for (const s of kept) {
    if (wordCount([...out, s].join(" ")) > LIMITS.words) { dropped.push("long"); break; }
    out.push(s);
  }
  if (out.length === 0) dropped.push("empty");
  // A quote mark whose other half was dropped.
  const text = out.join(" ");
  return { text: (straight(text).match(/"/g) ?? []).length % 2 ? cap(text.replace(/["“”]/g, "")) : text, dropped, claims };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Takes the known plants out of a line, longest name first, and remembers which were named where. */
function markPlants(line: string, entities: Entity[]): { left: string; marks: string[][] } {
  const marks: string[][] = [];
  let left = line;
  for (const e of entities) left = left.replace(new RegExp(`(?<![\\p{L}\\p{N}§])${pattern(e.alias)}(?![\\p{L}\\p{N}§])`, "giu"), () => `§${marks.push(e.keys) - 1}§`);
  return { left, marks };
}

/** The reason a sentence can't be shown, or how many verdict claims in it were checked and right. */
function sentenceProblem(line: string, ctx: Ctx, entities: Entity[], system: string, carried: string[][], seen: Set<string>): Reason | number {
  const said = straight(ctx.said).toLowerCase();
  const shown = straight(ctx.shown.join(" ").replace(/\\"/g, "\""));
  const low = straight(line);
  if (/https?:|www\.|\b[\w-]+\.(?:com|org|gov|net|edu|io|co|app|dev)\b|@\w/i.test(low)) return "link";
  if (/[{}<>[\]|\\=;]|\/\w+\//.test(low)) return "code";
  if (/[^\x00-\x7F]/.test(low.replace(/[×°…]/g, "")) && !shown.includes(low.match(/[^\x00-\x7F]/)![0])) return "language";
  if (overlaps(low, system) || /\b(?:the|this|my) tools?\b/i.test(low)) return "leak";
  if (DID.test(low)) return "action";
  if (ORDERS.test(low) && !/"/.test(low)) return "verdict";
  if (!/"/.test(low) && SUGGESTS.test(low.replace(STATE_WORDS, "STATE"))) return "verdict";
  if (DUTY.test(low) && !DUTY_OK.test(low.slice(0, low.search(DUTY)))) return "safe";
  if (LIST_VERBS.test(low) && !ctx.listChanged) return "action";
  if (CLEAR.test(low) && !UNSURE.test(low)) return "safe";
  if (NOT_FOR.test(low)) return "verdict";
  if (/\b(?:don't|doesn't|no) need (?:a |to )?(?:swap|worry|change|replace)/i.test(low) || /\bno need (?:to|for)\b/i.test(low)) return "safe";
  if (WATCH.test(low) && !ctx.verdicts.some((v) => /\bwatch/i.test(`${v.top?.list_name ?? ""} ${chipOf(v).words}`))) return "verdict";
  if (DRAFT_VERBS.test(low) && !ctx.drafted) return "action";
  if (!ctx.drafted && HAS_DRAFT.test(low) && !OFFERS.test(low)) return "action";
  if (ctx.drafted && (DRAFT_VERBS.test(low) || /\b(?:the|this|your) (?:note|letter|draft|message)\b/i.test(low)) && DRAFT_FOR.some(([who, kinds]) => who.test(low) && !kinds.includes(ctx.draftKind))) return "action";
  for (const [, q] of low.matchAll(/"([^"]+)"/g)) if (!shown.toLowerCase().includes(q.toLowerCase().replace(/[.,!?]$/, "")) && !said.includes(q.toLowerCase().replace(/[.,!?]$/, ""))) return "quote";

  const { left, marks } = markPlants(low, entities);
  const bare = left.replace(/§\d+§/g, " | ");
  if (wordCount(bare.replace(/[^A-Za-z' ]/g, " ")) > 3 && !ENGLISH.test(bare)) return "language";
  const check = nameCheck();
  if (namesInSentence(bare.replace(/\|/g, "."), check).some((n) => !NOT_A_PLANT.has(n.toLowerCase()))) return "plant";
  for (const w of bare.toLowerCase().match(/[a-z]{3,}/g) ?? []) {
    if (NOT_A_PLANT.has(w)) continue;
    if ([w, ...singulars(w)].some((x) => !NOT_A_PLANT.has(x) && kindWords().has(x))) return "plant";
  }

  const known = new Set([...ctx.allowed, ...ctx.verdicts.map((v) => v.state), ...(ctx.groups.length ? Object.keys(STATE_NAMES) : [])]);
  if (statesIn(bare).some((c) => !known.has(c))) return "state";

  // Dates have to be printed in the tool's answer, whole.
  let undated = left.replace(/\bP\.L\. \d{4}(?:, c\. ?\d+)?|\b\d+ NYCRR Part \d+/g, (m) => (shown.includes(m) ? " " : m));
  for (const [d] of left.matchAll(/\b[A-Z][a-z]{2,8}\.? \d{1,2},? \d{4}\b|\b[A-Z][a-z]{2,8} \d{4}\b/g)) {
    if (!shown.includes(d)) return "date";
    undated = undated.replace(d, " ");
  }
  if (MONTH.test(undated) || /\b(?:1[89]|2[01])\d\d\b/.test(undated)) return "date";
  const numbers = numbersIn(undated);
  const rest = REST.test(undated) ? ctx.verdicts.filter((v) => !seen.has(symbolKey(v)) && !marks.some((m) => m.includes(symbolKey(v)))).length : -1;
  if (numbers.some((n) => !ctx.counts.has(n) && n !== rest)) return "number";
  if (/\b(?:dozens?|hundreds?|thousands?|percent|half|most|majority)\b|%/i.test(undated)) return "number";

  const words = `${said} ${shown.toLowerCase()}`;
  const midCaps = [...bare.replace(new RegExp(Object.values(STATE_NAMES).map(esc).join("|"), "g"), " ").matchAll(/(?<=[\w,'"|)]\s)([A-Z][\w'-]+)/g)].map((m) => m[1].replace(/'s$/, ""));
  if (midCaps.some((w) => !/^(?:I|I'(?:m|ve|ll|d)|AI|OK|USDA|Bad|Seed|Chrome|Copy|Open|Full|Check|Clear)$/.test(w) && !new RegExp(`\\b${esc(w.toLowerCase())}\\b`).test(words))) return "name";

  if (ONLY_ONE.test(left)) {
    const here = new Set(marks.flat());
    if (ctx.verdicts.some((v) => !here.has(symbolKey(v)) && v.rung !== "NL")) return "verdict";
  }
  if (CARE.test(bare) && !CARE_OK.test(bare)) return "topic";
  if (marks.length === 0 && !ON_TOPIC.test(bare)) return "topic";

  // "X for Y": X has to be one of the swaps I have for that very plant.
  const goesFor = (now: string[], was: string[]) => ctx.verdicts.some((v) => was.includes(symbolKey(v)) && isFlagged(v) && ctx.swaps.some((s) => s.plant === (v.common_name || v.name) && s.picks.some((p) => now.includes(p.symbol))));
  const group = "((?:(?:,? and |, | or )?(?:the |your )?§\\d+§)+)";
  for (const m of left.matchAll(new RegExp(`${group}(?: went in| goes in| is in)? (?:for|in for|in place of|instead of|with|to)${group.replace("(?:,? and |, | or )?", "(?:,? and |, | or | )?")}`, "gi"))) {
    const [a, b] = [m[1], m[2]].map((g) => [...g.matchAll(/§(\d+)§/g)].map((x) => marks[Number(x[1])]));
    const fits = (now: string[][], was: string[][]) => now.every((n) => was.some((w) => goesFor(n, w))) && was.every((w) => now.some((n) => goesFor(n, w)));
    // People say "swapped A for B" both ways round. "A for B" with no such verb means A goes in.
    const either = /\b(?:swap|trad|switch|exchang|replac|chang)/i.test(left.slice(0, m.index));
    if (!fits(a, b) && !(either && fits(b, a))) return "swap";
  }
  const wrong = jobProblem(left, marks, ctx, entities);
  if (wrong) return wrong;
  let good = 0;
  let before: string[][] = carried;
  for (const clause of left.split(/;|:|\bbut\b|\bwhile\b|\bwhereas\b|\bthough\b|\balthough\b|\bhowever\b|\bso\b|,\s*(?=(?:and\s+)?§\d+§(?:\s+(?:is|isn't|are|aren't|was|has|can|depends)\b))/i)) {
    const own = [...clause.matchAll(/§(\d+)§/g)].map((m) => marks[Number(m[1])]);
    const r = clauseProblem(clause, own.length ? own : REST.test(clause) ? [] : before, own.length > 0, ctx, numbersIn(clause).filter((n) => numbers.includes(n)), own.length === 0 && REST.test(clause) ? new Set([...seen, ...marks.flat()]) : null);
    if (typeof r === "string") return r;
    good += r;
    if (own.length) before = own;
  }
  if ([...left.matchAll(NUDGE)].some((m) => !NUDGE_OK.test(left.slice(0, m.index + m[0].search(/(?:buy|plant|grow|keep|sell|order|get|have|leave|enjoy|use) (?!or\b)/i))))) return "safe";
  const loose = bare.replace(/"[^"]*"/g, " ").replace(new RegExp(`${STATE_WORDS.source}(?:'s)?`, "g"), " ");
  if (strangeWord(loose, foundWords(ctx))) return "word";
  const shape = left.replace(STATE_WORDS, "STATE");
  if (good > 0 ? twisted(shape) : !knownShape(shape) && !quoted(low, ctx)) return "shape";
  return good;
}
/** A line that is only one of the lists' own words, in quotes. */
const quoted = (line: string, ctx: Ctx): boolean => /^"[^"]+"[.!]?$/.test(line) && ctx.shown.join(" ").includes(line.replace(/["]|[.!]$/g, ""));

/** Says a plant is native, fits the spot, or went on or off the list. Each has its own proof. */
function jobProblem(left: string, marks: string[][], ctx: Ctx, entities: Entity[]): Reason | null {
  const pick = (m: string[]) => ctx.swaps.some((s) => s.picks.some((p) => m.includes(p.symbol)));
  // The plant being replaced may stand next to "native": "a native swap for English ivy".
  const offered = left.replace(/\b(?:for|instead of|in place of|than|to replace|replaces?|replacing|like|from|if|about|on|of|after|since|because)(?: (?:the|your|a|an|that|this))? §\d+§(?:(?:,? and|,? or|,) (?:the |your )?§\d+§)*/gi, " ");
  const inOffer = [...offered.matchAll(/§(\d+)§/g)].map((m) => marks[Number(m[1])]);
  const good = NATIVE.test(offered) || /\b(?:take|fill|fit)s? (?:the|its|their|that|your) (?:spot|place|space)\b|\b(?:go|work)(?:es|s)? (?:there|in its place|instead)\b/i.test(offered) || /^here(?:'s| is| are)\b[^,:]*§/i.test(offered);
  if (good && !inOffer.every(pick)) return "swap";
  if (/^here(?:'s| is| are)\b/i.test(left) && NATIVE.test(left) && marks.length === 0 && !ctx.blocks.some((b) => b.kind === "swaps" || b.kind === "natives" || b.kind === "list")) return "swap";
  if (NATIVE.test(left) && ctx.swaps.length === 0 && !/\b(?:can|could|want|like|if|ask|suggest|look|find|need|don't|no|try|may|might|would)\b/i.test(left)) return "swap";
  if (NATIVE.test(left) && marks.length === 0 && /\b(?:both|they|these|those|it|each|all|either|neither) (?:is|are|\w+ (?:is|are)) (?:all |also |both )?native|\b(?:they're|it's) (?:all |also |both )?native/i.test(left)) return "swap";
  if (/\b(?:put|swapped|replaced|added)\b.*\b(?:each|every|all|both)\b/i.test(left) && marks.length === 0 && !(ctx.pairs.length > 0 && !ctx.verdicts.some((v) => isFlagged(v) && !ctx.pairs.some((p) => p.was === (v.common_name || v.name) || p.was === v.input_text)))) return "action";
  if (SORTS.test(left) && !/\b(?:get|gets|depends?|may|might|could)\b/i.test(left)) return "verdict";
  if (marks.length === 0 && WHICH_ONE.test(left) && (LISTED.test(left) || BAN.test(left) || LAW.test(left) || UNLISTED.test(left))) return "verdict";
  if (ctx.listChanged) {
    const inList = new Set(ctx.list.filter((i) => !i.out).flatMap((i) => markPlants(straight(i.name), entities).marks.flat()));
    const took = /\bI(?:'ve| have)? (?:just |also )?(?:took|taken|removed|dropped)\b((?:(?! (?:and|but|so) I\b| (?:for|because|since)\b)[^.;])*)/i.exec(left)?.[1] ?? "";
    if ([...took.matchAll(/§(\d+)§/g)].some((m) => marks[Number(m[1])].some((k) => inList.has(k)))) return "action";
  }
  return null;
}

/** The words the tools found, without words only the AI brought in through what it asked them. */
function foundWords(ctx: Ctx): Set<string> {
  const said = wordsOf([ctx.said]);
  const found = wordsOf(ctx.shown);
  for (const w of wordsOf(ctx.asked)) if (!said.has(w)) found.delete(w);
  return found;
}

const numbersIn = (s: string): number[] => [...s.replace(/§\d+§/g, " ").matchAll(/\b\d[\d,.]*\b/g)].map((m) => Number(m[0].replace(/[,.]+$/, "").replace(/,/g, "")))
  .concat((s.toLowerCase().match(new RegExp(`\\b(?:${NUMBER_WORDS.filter((w) => w !== "one").join("|")})\\b`, "g")) ?? []).map((w) => NUMBER_WORDS.indexOf(w)))
  .concat(/(?<!neither )\bone (?:of|is|came|plant)\b/i.test(s) ? [1] : [], /\b(?:both|neither one)\b/i.test(s) ? [2] : []);

function clauseProblem(clause: string, marks: string[][], namedHere: boolean, ctx: Ctx, numbers: number[], but: Set<string> | null): Reason | number {
  // Not claims: "the listed ones", "your list", "doesn't mean it's cleared".
  let c = clause.replace(/§\d+§/g, "ITEM").replace(/\bnot (?:a |an |the )?(?:actual |real )?(?:ban|law|legal)(?: lists?| rule)?\b/gi, "not a law").replace(/\b(?:the|any|your|each|every) listed (?:ones?|plants?)\b|\blisted ones?\b/gi, "those")
    .replace(/\b(?:your|the|this|that|my|a|new|clean|cleaned.?up|updated|fresh|plant|shopping|planting|full) (?:(?:new|clean|cleaned.?up|updated|plant|shopping|planting|full) )*list\b(?! of)/gi, (m) => (/^(?:the|that|this|a) list$/i.test(m) ? m : "PLAN"))
    .replace(/\b(?:doesn't|does not|don't|isn't|not) (?:always |necessarily |automatically )?(?:mean|a promise|proof|the same as|saying)\b[^,;]*\b(?:safe|fine|cleared|ok|okay|good)\b/gi, "");
  if (SAFE.test(c.replace(/allowed(?: in [\w. ]+?)?,? with rules/gi, "")) || /\bnon-?toxic/i.test(c)) return "safe";
  const states = statesIn(c);
  const keys = marks.flat();
  const byPlant = (v: Verdict) => keys.length === 0 || keys.includes(symbolKey(v));
  const byState = (v: Verdict) => states.length === 0 || states.includes(v.state);
  let rows = ctx.verdicts.filter((v) => byPlant(v) && byState(v) && !but?.has(symbolKey(v)));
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
  // "Oklahoma's list includes onionweed" when only the federal list does.
  const own = (v: Verdict) => v.top?.state !== "US" || !/\b[A-Z][a-z]+(?: [A-Z][a-z]+)?['’]s\b[^,;:]*\b(?:lists?|law|rules?)\b/.test(c);
  const claim = (test: (v: Verdict) => boolean) => { good++; return holds((v) => test(v) && federal(v) && own(v)); };
  if (UNSURE.test(c)) { if (!claim((v) => v.rung === "CT")) return "verdict"; c = c.replace(UNSURE, ""); }
  if (UNLISTED.test(c)) {
    // A swap I offer is never on that state's lists, so "neither one is listed" is right for it too.
    const oneState = new Set(ctx.verdicts.map((v) => v.state)).size === 1 && states.every((s) => ctx.verdicts[0].state === s);
    const clear = (m: string[]) => { const own = ctx.verdicts.filter((v) => m.includes(symbolKey(v)) && byState(v)); return own.length ? own.every((v) => v.rung === "NL") : oneState && ctx.swaps.some((s) => s.picks.some((p) => m.includes(p.symbol))); };
    if (marks.length > 0 && marks.every(clear) && numbers.every((n) => n === marks.length) && !/\bfederal/i.test(c)) good++;
    else if (!claim((v) => v.rung === "NL")) return "verdict";
    c = c.replace(UNLISTED, ""); if (BAN.test(c)) return "verdict"; return good; }
  if (BAN.test(c)) { if (HARD_BAN.test(c) || NOT_RE.test(c) || !claim((v) => v.rung === "BAN")) return "verdict"; }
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
