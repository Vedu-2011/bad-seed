/**
 * "Type the plant's name": the next step under a "Can't tell" that only means no plant by that name was found.
 * The reader types or picks a name and the usual matcher and lists answer for it. It never picks for them, and the answer is for the plant
 * they picked, not for the listing, so the card it sits under stays "Can't tell". Runs in the browser only: nothing is sent or saved.
 */
import { listItems, normalizeKey } from "./clean";
import { matchName, nameCheckFor, sharedNameKin, type NameIndex } from "./match";
import { MAX_NAME, NOTHING_TYPED, NOT_IN_DATA, ONE_AT_A_TIME, SPELLING } from "./pick-rule";
import type { DataBundle, Taxon, Verdict } from "./schema";
import { runTogether } from "./typed";
import { verdictFor, verdictFromMatch } from "./verdict";

/** How many part matches to show. Every plant that has the typed name itself is shown, however many. */
export const SHOWN = 8;
const MIN_LETTERS = 2;
/** Right after the plants that have the typed name itself (rank 0), before part matches (rank 1 and up). */
const KIN_RANK = 0.5;

export interface PickOption {
  symbol: string;
  /** The common name that fits what was typed, or the plant's first one. "" when it has none. */
  common: string;
  /** Accepted scientific name. */
  name: string;
  /** Another scientific name, when that is the one that fits what was typed. */
  other?: string;
  /** The full typed name when it named this plant by itself, so a cultivar in it ('Fine Line') still counts when the state changes. */
  typed?: string;
}
export interface PickAnswer { option: PickOption; v: Verdict }
export type PickReply =
  | { kind: "answer"; answer: PickAnswer }
  | { kind: "choose"; options: PickOption[]; say: string }
  | { kind: "none"; say: string };

const clip = (typed: string): string => typed.slice(0, MAX_NAME);

export type Named = { key: string; shown: string; kind: "common" | "accepted" | "synonym" };
const nameCache = new WeakMap<NameIndex, [Taxon, Named[]][]>();
export function namesOf(index: NameIndex): [Taxon, Named[]][] {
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

/** Some lists print their own note inside a name: "Houndstongue (County Noxious Weed)". That is an answer, so it never shows as part of a name. */
const LIST_NOTE = /\s*\([^()]*\b(?:noxious|invasive|prohibited|banned|quarantined?|exotics?|except)\b[^()]*\)/gi;
export const nameOnly = (common: string): string => common.replace(LIST_NOTE, "").trim();

export function optionFor(t: Taxon, fits?: Named): PickOption {
  return {
    symbol: t.usda_symbol,
    common: nameOnly(fits?.kind === "common" ? fits.shown : t.common_names[0] ?? ""),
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
  });
  const exact = fits.filter((f) => f.rank === 0).length;
  // USDA gives the bare name "iris" to two rare hybrids only, so the other plants of that genus called "... iris" are always shown too.
  const kin = new Set(exact > 1 ? sharedNameKin(fits.filter((f) => f.rank === 0).map((f) => f.option.symbol), key, index) : []);
  const place = (f: (typeof fits)[number]): number => (f.rank > 0 && kin.has(f.option.symbol) ? KIN_RANK : f.rank);
  const sorted = [...fits].sort((a, b) => place(a) - place(b) || a.named.key.length - b.named.key.length || a.option.name.localeCompare(b.option.name));
  const always = fits.filter((f) => place(f) <= KIN_RANK).length;
  return { options: sorted.slice(0, Math.max(SHOWN, always)).map((f) => f.option), total: fits.length, exact };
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
  if (option.typed) {
    const v = verdictFor(option.typed, state, bundle, index);
    if (v.usda_symbol === option.symbol) return { option, v };
  }
  const match = { input_text: option.name, proposed_name: option.name, usda_symbol: option.symbol, how: "exact" as const, confidence_note: "Name matches exactly." };
  return { option, v: verdictFromMatch(match, state, bundle, index) };
}

/** "Check this name": answers when the typed name is one plant, and asks when it fits several. */
export function answerTyped(typed: string, state: string, bundle: DataBundle, index: NameIndex): PickReply {
  const text = clip(typed).trim();
  if (!text) return { kind: "none", say: NOTHING_TYPED };
  const key = normalizeKey(text);
  if (!key) return { kind: "none", say: NOT_IN_DATA };
  const choose = (options: PickOption[], total = options.length): PickReply => ({
    kind: "choose", options,
    say: total > options.length
      ? `“${text}” fits ${total.toLocaleString("en-US")} plants. Here are ${options.length}. Pick the one you mean, or type more of the name.`
      : `“${text}” fits ${total} plants. Pick the one you mean.`,
  });
  const found = findPlants(text, index);
  const hits = index.byKey.get(key) ?? [];
  // A scientific name answers for its own plant, unless other plants use the same word as an everyday name ("wisteria").
  const own = hits.find((h) => h.kind === "accepted")?.taxon.usda_symbol;
  const isOnlyScientific = !!own && !hits.some((h) => h.kind === "common" && h.taxon.usda_symbol !== own);
  if (found.exact > 1 && !isOnlyScientific) return choose(found.options, found.total);
  const check = nameCheckFor(index);
  if (found.exact === 0 && listItems(text, 2, check).length > 1) return { kind: "none", say: ONE_AT_A_TIME };
  const v = verdictFor(text, state, bundle, index);
  if (v.usda_symbol) {
    const plant = index.bySymbol.get(v.usda_symbol);
    const option = found.options.find((o) => o.symbol === v.usda_symbol) ?? (plant ? optionFor(plant) : { symbol: v.usda_symbol, common: v.common_name, name: v.name });
    return { kind: "answer", answer: { option: { ...option, typed: text }, v } };
  }
  if (v.split?.length || runTogether(text, check).length > 1) return { kind: "none", say: ONE_AT_A_TIME };
  const several = optionsFor([...(matchName(text, index, { suggest: false }).candidates ?? []), ...(v.candidates ?? []).map((c) => c.symbol)], index);
  if (several.length > 1) return choose(several);
  if (!v.no_name) return { kind: "none", say: v.reason };
  if (found.total > 0) return { kind: "choose", options: found.options, say: countWords(found) };
  const close = v.suggestion ? findPlants(v.suggestion, index) : null;
  return close?.exact ? { kind: "choose", options: close.options.slice(0, close.exact), say: SPELLING } : { kind: "none", say: NOT_IN_DATA };
}
