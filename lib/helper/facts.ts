/** Turns the checker's own answers into cards. Every verdict word, quote, date and link the chat draws is made here, never by the AI. */
import { checkList } from "@/lib/check";
import { loadBundle, loadIndex, loadSwaps } from "@/lib/data";
import { nameCheckFor } from "@/lib/match";
import { normalizeKey, type NameCheck } from "@/lib/clean";
import { chipWords, todayISO } from "@/lib/dates";
import { FLAGGED, rowQuoteUrl, swapsFor, type SwapPick } from "@/lib/actions";
import { RUNG_ICON, RUNG_LABEL, dateWords, quoteLead, shownLimits, toneOf } from "@/lib/copy";
import { STATE_NAMES, stateName } from "@/lib/states";
import { rowsFor, verdictFor } from "@/lib/verdict";
import type { Rung, Verdict } from "@/lib/schema";
import type { Chip, Pick, VerdictRow } from "./types";

let check: NameCheck | null = null;
export const nameCheck = (): NameCheck => (check ??= nameCheckFor(loadIndex()));

export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const chipOf = (v: Verdict): Chip => ({ words: chipWords(v), icon: RUNG_ICON[v.rung], tone: toneOf(v) });
export const isFlagged = (v: Verdict): boolean => FLAGGED.has(v.rung);

/** The same check the result page runs. One typed name can hold two plants ("ivy and broom"), so it can give more than one answer. */
export function verdictsOf(names: string[], state: string): Verdict[] {
  return names.flatMap((n) => {
    const key = `${state}|${chipDay()}|${n}`;
    const hit = seen.get(key);
    if (hit) return hit;
    const found = checkList(oneLine(n), state, nameCheck()).items.map((i) => i.v);
    if (seen.size >= MAX_SEEN) seen.clear();
    seen.set(key, found);
    return found;
  });
}
/** Editing a list asks about the same names many times in one answer. The day is in the key because some rows start or end on a date. */
const seen = new Map<string, Verdict[]>();
const MAX_SEEN = 2000;
const chipDay = () => todayISO();
const oneLine = (name: string): string => name.replace(/\s*[\r\n]+\s*/g, " ");
export const verdictOf = (name: string, state: string): Verdict => verdictsOf([name], state)[0] ?? verdictFor(oneLine(name), state, loadBundle(), loadIndex());

/** Native swaps for one plant, the same ones the result page offers. */
export function swapPicks(v: Verdict): SwapPick[] {
  const listed = new Set(rowsFor(loadBundle(), v.state).map((e) => e.usda_symbol));
  return swapsFor(v, loadSwaps()[v.state], loadIndex().bySymbol, listed);
}

const MAX_PICKS = 5;
const sendFor = (name: string) => `I mean ${name}`;
interface Named { name: string; key: string; latin: string; size: number }
let ending: Map<string, Named[]> | null = null;
/** Every plant by the last word of its common names, so "ivy" finds them at once. One name per plant and word. */
function endingIn(): Map<string, Named[]> {
  if (ending) return ending;
  ending = new Map();
  for (const t of loadIndex().bySymbol.values()) {
    const done = new Set<string>();
    for (const name of t.common_names) {
      const key = normalizeKey(name);
      const last = key.split(" ").at(-1)!;
      if (done.has(last)) continue;
      done.add(last);
      const all = ending.get(last) ?? [];
      all.push({ name, key, latin: t.accepted_name, size: name.split(" ").length });
      ending.set(last, all);
    }
  }
  return ending;
}
/** The plant's name that has the typed word in it, so the button looks like what they asked for. */
const nameWith = (all: string[], word: string) => all.find((n) => ` ${normalizeKey(n)} `.includes(` ${word} `)) ?? all[0];
/** Buttons for a name that fits several plants: the listed ones the checker offers, its typo fix, or plants whose name ends in the word. */
export function picksFor(v: Verdict): Pick[] {
  if (v.rung !== "CT" || v.usda_symbol) return [];
  if (v.suggestion) return [{ label: cap(v.suggestion), send: sendFor(v.suggestion) }];
  const index = loadIndex();
  const label = (common: string | undefined, latin: string) => (common && normalizeKey(common) !== normalizeKey(latin) ? `${cap(common)} (${latin})` : latin);
  const listed = (v.candidates ?? []).map((c) => ({ label: label(nameWith(index.bySymbol.get(c.symbol)?.common_names ?? [], normalizeKey(v.input_text)), c.name), send: sendFor(c.query ?? c.name) }));
  if (listed.length >= MAX_PICKS) return listed.slice(0, MAX_PICKS);
  const word = normalizeKey(v.input_text);
  if (!word || word.length < 3) return listed;
  const near = (endingIn().get(word.split(" ").at(-1)!) ?? []).filter((n) => ` ${n.key}`.endsWith(` ${word}`) && n.key !== word)
    .sort((a, b) => a.size - b.size || a.latin.split(" ").length - b.latin.split(" ").length || a.name.length - b.name.length)
    .slice(0, MAX_PICKS * 2).map((n) => ({ label: label(n.name, n.latin), send: sendFor(n.latin) }));
  const seen = new Set(listed.map((p) => p.send));
  return [...listed, ...near.filter((n) => !seen.has(n.send))].slice(0, MAX_PICKS);
}

const MAX_KINDS = 160;
export interface Kinds { word: string; listed: Verdict[]; all: number }
/** For a loose name like "lavender": every plant I know by that name, checked for this state. Null when there is nothing useful to add. */
export function kindsOf(v: Verdict): Kinds | null {
  if (v.rung !== "CT" || v.usda_symbol || v.suggestion) return null;
  const word = normalizeKey(v.input_text);
  if (word.length < 3) return null;
  const ends = (endingIn().get(word.split(" ").at(-1)!) ?? []).filter((n) => ` ${n.key}`.endsWith(` ${word}`)).map((n) => n.latin);
  const latin = [...new Set([...(v.candidates ?? []).map((c) => loadIndex().bySymbol.get(c.symbol)?.accepted_name ?? c.name), ...ends])];
  if (latin.length < 2 || latin.length > MAX_KINDS) return null;
  const vs = verdictsOf(latin, v.state);
  // A kind I can't settle either means I can't sum them up.
  if (vs.some((k) => k.rung === "CT")) return vs.some(isFlagged) ? { word, listed: vs.filter(isFlagged), all: 0 } : null;
  return { word, listed: vs.filter(isFlagged), all: vs.length };
}

/** The plants on one state's lists, the ones most states list first. Stops at `most`. */
export function plantsListedIn(state: string, wanted: (v: Verdict) => boolean, most: number): Verdict[] {
  const b = loadBundle();
  const spread = new Map<string, Set<string>>();
  for (const e of b.entries) spread.set(e.usda_symbol, (spread.get(e.usda_symbol) ?? new Set()).add(e.state));
  const own = [...new Set(rowsFor(b, state).map((e) => e.usda_symbol))].flatMap((s) => loadIndex().bySymbol.get(s) ?? [])
    .filter((t) => t.accepted_name.includes(" ") && t.common_names.length > 0)
    .sort((x, y) => (spread.get(y.usda_symbol)?.size ?? 0) - (spread.get(x.usda_symbol)?.size ?? 0) || x.accepted_name.localeCompare(y.accepted_name));
  const out: Verdict[] = [];
  for (const t of own) {
    if (out.length >= most) break;
    const v = verdictOf(t.accepted_name, state);
    if (v.usda_symbol && isFlagged(v) && wanted(v)) out.push(v);
  }
  return out;
}

/** Only pages this site has: a plant page exists for every plant in the name data. */
const plantHref = (symbol: string | null) => (symbol && loadIndex().bySymbol.has(symbol) ? `/plant/${encodeURIComponent(symbol)}` : undefined);

export function rowOf(v: Verdict): VerdictRow {
  const top = v.top;
  const picks = picksFor(v);
  const common = v.common_name || v.name || v.input_text;
  return {
    asked: v.input_text,
    plant: cap(common),
    latin: v.name && normalizeKey(v.name) !== normalizeKey(common) ? v.name : "",
    state: v.state,
    rung: v.rung,
    chip: chipOf(v),
    reason: [v.reason, v.cultivar_note].filter(Boolean).join(" "),
    limits: top ? shownLimits(top).slice(0, 2) : [],
    ...(top?.sale_quote ? { quote: { lead: quoteLead(top), text: top.sale_quote, url: rowQuoteUrl(top) } } : {}),
    ...(top ? { source: { label: top.list_name, url: top.source_url, date: dateWords(top) } } : {}),
    ...(plantHref(v.usda_symbol) && isFlagged(v) ? { href: plantHref(v.usda_symbol) } : {}),
    ...(picks.length ? { picks } : {}),
  };
}

/** What a state's answers leave out, in the site's own words, or "" when nothing is missing. */
export function gapsFor(state: string): string {
  const r = checkList("", state, nameCheck());
  return [r.notice, ...r.missing].filter(Boolean).join(" ");
}

/** Words for a group of states: the same verdict words without a state's name in them. */
const GROUP_WORDS: Record<Rung, string> = {
  BAN: "Banned from sale", LAW: "On a noxious weed list (law)", VAR: RUNG_LABEL.VAR(""), REG: "Allowed, with rules",
  ADV: "On an invasive list (advice)", NL: "Not on any list I check", CT: "Can't tell",
};
const FEDERAL_ONLY_WORDS = "I only have the federal list";
export interface StateGroup { rung: Rung; federalOnly: boolean; chip: Chip; states: string[] }
/** One plant in every state and D.C., grouped by the checker's answer, strongest first. */
export function statesFor(name: string): { verdicts: Verdict[]; groups: StateGroup[] } {
  const verdicts = Object.keys(STATE_NAMES).sort((a, b) => stateName(a).localeCompare(stateName(b))).map((s) => verdictOf(name, s));
  const groups = (["BAN", "LAW", "VAR", "REG", "ADV", "NL", "CT"] as Rung[]).flatMap((rung) => [false, true].flatMap((federalOnly) => {
    const hits = verdicts.filter((v) => v.rung === rung && !!v.federal_only === federalOnly);
    if (hits.length === 0) return [];
    const words = federalOnly ? FEDERAL_ONLY_WORDS : GROUP_WORDS[rung];
    return [{ rung, federalOnly, chip: { words, icon: RUNG_ICON[rung], tone: toneOf(hits[0]) }, states: hits.map((v) => v.state) }];
  }));
  return { verdicts, groups };
}
