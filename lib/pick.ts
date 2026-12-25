/**
 * "Type the plant's name": the next step under a "Can't tell" that only means no plant by that name was found.
 * The reader types or picks a name and the usual matcher and lists answer for it. It never picks for them, and the answer is for the plant
 * they picked, not for the listing, so the card it sits under stays "Can't tell". Runs in the browser only: nothing is sent or saved.
 */
import { listItems, normalizeKey } from "./clean";
import { matchName, nameCheckFor, type NameIndex } from "./match";
import { MAX_NAME, NOTHING_TYPED, NOT_IN_DATA, ONE_AT_A_TIME } from "./pick-rule";
import type { DataBundle, Taxon, Verdict } from "./schema";
import { runTogether } from "./typed";
import { verdictFor, verdictFromMatch } from "./verdict";

/** How many part matches to show. Every plant that has the typed name itself is shown, however many. */
export const SHOWN = 8;
const MIN_LETTERS = 2;

export interface PickOption {
  symbol: string;
  /** The common name that fits what was typed, or the plant's first one. "" when it has none. */
  common: string;
  /** Accepted scientific name. */
  name: string;
  /** Another scientific name, when that is the one that fits what was typed. */
  other?: string;
}
export interface PickAnswer { option: PickOption; v: Verdict }
export type PickReply =
  | { kind: "answer"; answer: PickAnswer }
  | { kind: "choose"; options: PickOption[]; say: string }
  | { kind: "none"; say: string };

const clip = (typed: string): string => typed.slice(0, MAX_NAME);

type Named = { key: string; shown: string; kind: "common" | "accepted" | "synonym" };
const nameCache = new WeakMap<NameIndex, [Taxon, Named[]][]>();
function namesOf(index: NameIndex): [Taxon, Named[]][] {
  const hit = nameCache.get(index);
  if (hit) return hit;
  const named = (kind: Named["kind"]) => (shown: string): Named => ({ key: normalizeKey(shown), shown, kind });
  const all = [...index.bySymbol.values()].map((t): [Taxon, Named[]] => [t, [...t.common_names.map(named("common")), named("accepted")(t.accepted_name), ...t.synonyms.map(named("synonym"))]]);
  nameCache.set(index, all);
  return all;
}

/** 0 the name itself, 1 whole words of it ("maple" in "red maple"), 2 it starts the name, 3 it starts a later word, 4 every typed word starts some word. Null: no match. */
function rankOf(key: string, words: string[], name: string): number | null {
  if (name === key) return 0;
  const padded = ` ${name}`;
  if (`${padded} `.includes(` ${key} `)) return 1;
  if (name.startsWith(key)) return 2;
  if (padded.includes(` ${key}`)) return 3;
  return words.length > 1 && words.every((w) => padded.includes(` ${w}`)) ? 4 : null;
}

function optionFor(t: Taxon, fits?: Named): PickOption {
  return {
    symbol: t.usda_symbol,
    common: fits?.kind === "common" ? fits.shown : t.common_names[0] ?? "",
    name: t.accepted_name,
    ...(fits?.kind === "synonym" ? { other: fits.shown } : {}),
  };
}

export interface Found { options: PickOption[]; total: number; exact: number }

/** Plants whose common or scientific name fits what is typed so far, one line per plant. */
export function findPlants(typed: string, index: NameIndex): Found {
  const key = normalizeKey(clip(typed));
  if (key.length < MIN_LETTERS) return { options: [], total: 0, exact: 0 };
  const words = key.split(" ");
  const fits = namesOf(index).flatMap(([t, names]) => {
    let best: { rank: number; named: Named } | null = null;
    for (const named of names) {
      const rank = rankOf(key, words, named.key);
      if (rank !== null && (!best || rank < best.rank)) best = { rank, named };
      if (best?.rank === 0) break;
    }
    return best ? [{ ...best, option: optionFor(t, best.named) }] : [];
  }).sort((a, b) => a.rank - b.rank || a.named.key.length - b.named.key.length || a.option.name.localeCompare(b.option.name));
  const exact = fits.filter((f) => f.rank === 0).length;
  return { options: fits.slice(0, Math.max(SHOWN, exact)).map((f) => f.option), total: fits.length, exact };
}

const optionsFor = (symbols: string[], index: NameIndex): PickOption[] =>
  [...new Set(symbols)].flatMap((s) => { const t = index.bySymbol.get(s); return t ? [optionFor(t)] : []; });

/** The list while typing. When no name fits as typed, the matcher may still read one ("kudzu vine 3 gal"): it is offered, never chosen. */
export function suggestPlants(typed: string, index: NameIndex): Found {
  const found = findPlants(typed, index);
  if (found.total > 0 || normalizeKey(clip(typed)).length < MIN_LETTERS) return found;
  const m = matchName(clip(typed), index, { suggest: false });
  const options = optionsFor(m.usda_symbol ? [m.usda_symbol] : m.candidates ?? [], index);
  return { options, total: options.length, exact: 0 };
}

/** What to say over the list while typing. */
export function countWords({ options, total }: Found): string {
  if (total === 0) return "";
  if (total === 1) return "1 plant fits. Pick it if that's the one you mean.";
  if (options.length < total) return `Showing ${options.length} of ${total.toLocaleString("en-US")} plants. Type more of the name, or pick one.`;
  return `${total.toLocaleString("en-US")} plants fit. Pick the one you mean.`;
}

/** The answer for a plant the reader picked from the list. */
export function answerPick(option: PickOption, state: string, bundle: DataBundle, index: NameIndex): PickAnswer {
  const match = { input_text: option.name, proposed_name: option.name, usda_symbol: option.symbol, how: "exact" as const, confidence_note: "Name matches exactly." };
  return { option, v: verdictFromMatch(match, state, bundle, index) };
}

/** "Check this name": answers when the typed name is one plant, and asks when it fits several. */
export function answerTyped(typed: string, state: string, bundle: DataBundle, index: NameIndex): PickReply {
  const text = clip(typed).trim();
  if (!text) return { kind: "none", say: NOTHING_TYPED };
  const key = normalizeKey(text);
  if (!key) return { kind: "none", say: NOT_IN_DATA };
  const choose = (options: PickOption[]): PickReply => ({ kind: "choose", options, say: `“${text}” fits ${options.length} plants. Pick the one you mean.` });
  const found = findPlants(text, index);
  const hits = index.byKey.get(key) ?? [];
  if (found.exact > 1 && !hits.some((h) => h.kind === "accepted")) return choose(found.options.slice(0, found.exact));
  const check = nameCheckFor(index);
  if (found.exact === 0 && listItems(text, 2, check).length > 1) return { kind: "none", say: ONE_AT_A_TIME };
  const v = verdictFor(text, state, bundle, index);
  if (v.usda_symbol) {
    const plant = index.bySymbol.get(v.usda_symbol);
    const own = found.options.find((o) => o.symbol === v.usda_symbol);
    return { kind: "answer", answer: { option: own ?? (plant ? optionFor(plant) : { symbol: v.usda_symbol, common: v.common_name, name: v.name }), v } };
  }
  const several = optionsFor([...(matchName(text, index, { suggest: false }).candidates ?? []), ...(v.candidates ?? []).map((c) => c.symbol)], index);
  if (several.length > 1) return choose(several);
  if (v.split?.length) return { kind: "none", say: ONE_AT_A_TIME };
  if (!v.no_name) return { kind: "none", say: v.reason };
  if (found.total > 0) return { kind: "choose", options: found.options, say: countWords(found) };
  return { kind: "none", say: runTogether(text, check).length > 1 ? ONE_AT_A_TIME : NOT_IN_DATA };
}
