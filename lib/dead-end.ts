/** Server side: a pasted line with no plant found says what to type next. It never picks a plant: every answer here stays "Can't tell". */
import type { DataBundle, Taxon, Verdict } from "./schema";
import { normalizeKey, quotedOf, type NameCheck } from "./clean";
import { rungWords } from "./copy";
import { NOT_FOUND, type NameIndex } from "./match";
import { stateName } from "./states";
import { allPlants, asksAbout, isLink, namesInSentence, runTogether, singulars } from "./typed";
import { verdictFor } from "./verdict";

const TRY_FULL_NAME = "Try its full English or Latin name.";
const SHOWN = 4;
const STRENGTH = ["BAN", "LAW", "VAR", "REG", "ADV"];

interface Group { count: number; listed: Taxon[]; genus: boolean }
const groupCache = new WeakMap<NameIndex, Map<string, { all: Set<string>; genus: boolean }>>();
/** Every last word of a common name ("rose") and every genus ("Hedera"), with the plants under it. */
function groupsOf(index: NameIndex) {
  const hit = groupCache.get(index);
  if (hit) return hit;
  const out = new Map<string, { all: Set<string>; genus: boolean }>();
  const add = (word: string, symbol: string, genus: boolean) => {
    const g = out.get(word) ?? { all: new Set<string>(), genus };
    g.all.add(symbol);
    out.set(word, g);
  };
  for (const t of index.bySymbol.values()) {
    for (const c of t.common_names) { const w = normalizeKey(c).split(" "); if (w.length > 1) add(w[w.length - 1], t.usda_symbol, false); }
    const [genus, species] = normalizeKey(t.accepted_name).split(" ");
    if (species) add(genus, t.usda_symbol, true);
  }
  groupCache.set(index, out);
  return out;
}

/** The plants a bare word covers, or null when it is no such word. `listed` are the ones on any list. */
function groupFor(word: string, bundle: DataBundle, index: NameIndex): Group | null {
  const group = groupsOf(index).get(word);
  if (!group || (!group.genus && group.all.size < 2)) return null;
  return { count: group.all.size, genus: group.genus, listed: bundle.taxa.filter((t) => group.all.has(t.usda_symbol)) };
}

/** "Rose": which plants of that name this state lists, strongest answer first, each with its own answer to check. */
function askForFullName(v: Verdict, word: string, group: Group, bundle: DataBundle, index: NameIndex): Verdict {
  const cultivar = quotedOf(v.input_text);
  const here = group.listed.flatMap((t) => {
    const query = cultivar ? `${t.accepted_name} ${cultivar}` : t.accepted_name;
    const own = verdictFor(query, v.state, bundle, index);
    if (own.usda_symbol !== t.usda_symbol || !STRENGTH.includes(own.rung)) return [];
    const answer = rungWords(own.rung, v.state, own.top, own.federal_only);
    return [{ rank: STRENGTH.indexOf(own.rung), symbol: t.usda_symbol, name: t.accepted_name, query, words: answer.charAt(0).toLowerCase() + answer.slice(1) }];
  }).sort((a, b) => a.rank - b.rank);
  const candidates = here.slice(0, SHOWN).map(({ rank: _, ...c }) => c);
  const more = here.length - candidates.length;
  const lead = `“${word}” ${group.genus ? "is a whole genus" : "can mean many plants"}, so I need the full name.`;
  const names = candidates.map((c) => `${c.name}, ${c.words}`).join("; ");
  const listed = candidates.length ? ` ${candidates.length + more === 1 ? "One of them is" : `${candidates.length + more} of them are`} on a list I check for ${stateName(v.state)}${more ? ", like" : ":"} ${names}.` : " Look for it on the plant's label.";
  const { suggestion: _, ...rest } = v;
  return { ...rest, reason: `${lead}${listed}`, ...(candidates.length ? { candidates } : {}) };
}

const listed = (names: string[]): string => { const q = names.map((n) => `“${n}”`); return q.length < 2 ? q.join("") : `${q.slice(0, -1).join(", ")} and ${q[q.length - 1]}`; };

function askAboutSentence(v: Verdict, check: NameCheck): Verdict {
  const names = namesInSentence(v.input_text, check);
  const lead = "I read one plant name per line, not whole sentences.";
  const { suggestion: _, candidates: __, ...rest } = v;
  if (names.length === 0) return { ...rest, reason: `${lead} Type just the plant's name.` };
  return { ...rest, reason: `${lead} Do you mean ${listed(names)}?`, ...(names.length === 1 ? { suggestion: names[0] } : { split: names }) };
}

const LAST_WORD_TYPE = / (?:trees?|shrubs?|plants?|bush(?:es)?|vines?|seeds?|bulbs?)$/;

function askAboutSeveral(v: Verdict, plants: string[]): Verdict {
  const shown = plants.length > SHOWN ? `${plants.slice(0, SHOWN).map((n) => `“${n}”`).join(", ")} and ${plants.length - SHOWN} more` : listed(plants);
  return { ...v, split: plants, reason: `That looks like ${plants.length} plants on one line: ${shown}. I read one plant name per line.` };
}

/** How firm an answer is, strongest first; "not on any list" comes after every list. */
const strength = (v: Verdict): number => { const at = STRENGTH.indexOf(v.rung); return at < 0 ? STRENGTH.length : at; };
/**
 * "red maple kudzu live oak": the matcher answers for the live oak and takes the rest for a variety name, so the kudzu is never named.
 * The plants on such a line, when it is sure to be a list or when one read as the variety has a stronger or an unsure answer here.
 */
function plantsHidden(v: Verdict, bundle: DataBundle, index: NameIndex, check: NameCheck): string[] {
  // The matcher asks which of two plants a line means. When the line is nothing but common names in a row, it is a list. A Latin name may say the other one again.
  if (v.rung === "CT" && v.candidates?.length) { const plants = runTogether(v.input_text, check); return plants.length > 1 && !plants.some((p) => check.part(p).scientific) ? plants : []; }
  const variety = v.rung === "CT" ? null : check.part(v.input_text).variety;
  if (!variety) return [];
  const sure = runTogether(v.input_text, check);
  if (sure.length > 1) return sure;
  const plants = allPlants(v.input_text, check);
  const stronger = (own: Verdict): boolean => (own.rung === "CT" ? v.rung === "NL" : strength(own) < strength(v)); // "whitetop" alone is a question, so it is one here too
  const inVariety = (p: string): boolean => ` ${normalizeKey(variety)} `.includes(` ${normalizeKey(p)} `); // never the plant the answer is about
  return plants.length > 1 && plants.some((p) => inVariety(p) && stronger(verdictFor(p, v.state, bundle, index))) ? plants : [];
}

/** The verdict with a next step when the line gave no plant or holds several. Any other verdict comes back as it is. */
export function withNextStep(v: Verdict, bundle: DataBundle, index: NameIndex, check: NameCheck): Verdict {
  if (isLink(v.input_text)) return { ...v, reason: "That is a web link, and I can't open links here. Type the plant's name instead." };
  if (asksAbout(v.input_text, check)) return askAboutSentence(cleared(v), check);
  const hidden = plantsHidden(v, bundle, index, check);
  if (hidden.length) return askAboutSeveral(cleared(v), hidden);
  if (v.rung !== "CT" || !v.reason.startsWith(NOT_FOUND)) return v;
  const quoted = quotedOf(v.input_text);
  const typed = (quoted ? v.input_text.replace(quoted, " ") : v.input_text).trim();
  const key = normalizeKey(typed);
  const didYouMean = (name: string): Verdict => ({ ...v, suggestion: name, reason: `${NOT_FOUND} Did you mean “${name}”?` });
  const one = groupFor(key, bundle, index) ? undefined : singulars(typed).find((name) => check.exact?.(name));
  if (one) return didYouMean(one);
  for (const name of [key, key.replace(LAST_WORD_TYPE, "")].flatMap((k) => [k, ...singulars(k)])) {
    const group = name.includes(" ") ? null : groupFor(name, bundle, index);
    if (group) return askForFullName(v, typed, group, bundle, index);
  }
  const several = runTogether(typed, check);
  if (several.length === 1) return didYouMean(several[0]);
  if (several.length) return askAboutSeveral(v, several);
  if (v.suggestion) return v;
  return { ...v, reason: `${NOT_FOUND} ${TRY_FULL_NAME}` };
}

/** A sentence never gets an answer of its own, even when the matcher read a plant off its end ("is this scotch broom"). */
const cleared = (v: Verdict): Verdict => ({ input_text: v.input_text, state: v.state, rung: "CT", result: "Can't tell", usda_symbol: null, name: "", common_name: "", entries: [], top: null, reason: "" });
