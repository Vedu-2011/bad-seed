/** Turns the checker's own answers into cards. Every verdict word, quote, date and link the chat draws is made here, never by the AI. */
import { checkList } from "@/lib/check";
import { loadBundle, loadIndex, loadSwaps } from "@/lib/data";
import { nameCheckFor } from "@/lib/match";
import { normalizeKey, type NameCheck } from "@/lib/clean";
import { CULTIVAR_LINE } from "@/lib/cultivars";
import { singulars } from "@/lib/typed";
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

/** The list names one kind ("Prunus cerasifera") and the name typed means the whole group ("plum"). */
export const oneKindOnly = (v: Verdict): boolean => isFlagged(v) && v.rung !== "VAR" && !!v.top?.variety_only && !v.name.includes(" ");

/** Every kind of that plant the state's lists name, as printed, the one on the card first. "Wisteria" in Georgia is Chinese and Japanese wisteria. */
export function kindsListed(v: Verdict): string[] {
  const { bySymbol } = loadIndex();
  const kinds = [...new Set(rowsFor(loadBundle(), v.state).map((e) => e.usda_symbol))].flatMap((s) => bySymbol.get(s)?.accepted_name ?? []).filter((n) => n.startsWith(`${v.name} `));
  const said = kinds.map((n) => verdictOf(n, v.state)).filter(isFlagged).map((k) => k.top?.listed_as ?? k.name);
  return [...new Set([v.top?.listed_as ?? "one kind", ...said])];
}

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
  // A plant I pick is never on a law, sale-ban or advice list there, whatever the swap data says.
  return swapsFor(v, loadSwaps()[v.state], loadIndex().bySymbol, listed).filter((s) => !isFlagged(verdictOf(s.name, v.state)));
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
/** Plants whose name ends in the typed word, or in its singular ("daylilies"), or every plant of a genus ("hosta"). */
function endsWith(typed: string): { word: string; found: Named[] } {
  const key = normalizeKey(typed);
  if (key.length < 3) return { word: key, found: [] };
  const tries = [key, ...singulars(key).map(normalizeKey)].filter((w, i, all) => w && all.indexOf(w) === i);
  for (const word of tries) {
    const found = (endingIn().get(word.split(" ").at(-1)!) ?? []).filter((n) => ` ${n.key}`.endsWith(` ${word}`) && n.key !== word);
    if (found.length) return { word, found };
  }
  for (const word of tries) {
    const found = (genera().get(word) ?? []);
    if (found.length) return { word, found };
  }
  return { word: key, found: [] };
}
let byGenus: Map<string, Named[]> | null = null;
function genera(): Map<string, Named[]> {
  if (byGenus) return byGenus;
  byGenus = new Map();
  for (const t of loadIndex().bySymbol.values()) {
    const words = t.accepted_name.split(" ");
    if (words.length < 2) continue;
    const name = t.common_names[0] ?? t.accepted_name;
    const genus = words[0].toLowerCase();
    byGenus.set(genus, [...(byGenus.get(genus) ?? []), { name, key: normalizeKey(name), latin: t.accepted_name, size: name.split(" ").length }]);
  }
  return byGenus;
}

let names: Map<string, { name: string; key: string; latin: string; symbol: string }[]> | null = null;
/** Every common name by its last word. */
function allNames() {
  if (names) return names;
  names = new Map();
  for (const t of loadIndex().bySymbol.values()) {
    if (!t.accepted_name.includes(" ")) continue;
    for (const name of t.common_names) {
      const key = normalizeKey(name), last = key.split(" ").at(-1)!;
      const all = names.get(last) ?? [];
      all.push({ name, key, latin: t.accepted_name, symbol: t.usda_symbol });
      names.set(last, all);
    }
  }
  return names;
}
/** Other plants, listed in this state, whose name ends with the name typed: "purple pampas grass" for "pampas grass". Two at most. */
export function cousinsOf(v: Verdict): Verdict[] {
  if (v.rung !== "NL" || !v.usda_symbol) return [];
  const typed = normalizeKey(v.input_text);
  if (!typed || typed === normalizeKey(v.name)) return [];
  const seen = new Set<string>([v.usda_symbol]);
  const found = (allNames().get(typed.split(" ").at(-1)!) ?? []).filter((n) => n.key.endsWith(` ${typed}`) && !seen.has(n.symbol) && seen.add(n.symbol));
  return found.slice(0, 60).map((n) => ({ ...verdictOf(n.latin, v.state), common_name: n.name })).filter((k) => k.usda_symbol && isFlagged(k)).slice(0, 2);
}

/** "creeping jenny aurea" isn't a name I know, but "creeping jenny" is. Only ever shown as an "if", because dropping a word can change the plant. */
export function baseOf(v: Verdict): { name: string; v: Verdict } | null {
  if (v.rung !== "CT" || v.usda_symbol || v.suggestion || (v.candidates ?? []).length) return null;
  const words = normalizeKey(v.input_text).split(" ");
  if (words.length < 3 || words.length > 8 || endsWith(v.input_text).found.length) return null;
  for (let size = words.length - 1; size >= 2; size--) {
    for (let at = 0; at + size <= words.length; at++) {
      const name = words.slice(at, at + size).join(" ");
      const known = nameCheck().exact?.(name) ? verdictOf(name, v.state) : null;
      if (known?.usda_symbol && known.rung !== "CT") return { name, v: known };
    }
  }
  return null;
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
  const base = baseOf(v);
  if (base) return [{ label: label(base.name, base.v.name), send: sendFor(base.name) }];
  const near = [...endsWith(v.input_text).found]
    .sort((a, b) => a.size - b.size || a.latin.split(" ").length - b.latin.split(" ").length || a.name.length - b.name.length)
    .slice(0, MAX_PICKS * 2).map((n) => ({ label: label(n.name, n.latin), send: sendFor(n.latin) }));
  const seen = new Set(listed.map((p) => p.send));
  return [...listed, ...near.filter((n) => !seen.has(n.send))].slice(0, MAX_PICKS);
}

/** Where a plant is from isn't a kind of plant: "japanese" would sum up everything with Japanese in its name. */
export const PLACE_WORDS = new Set(("japanese chinese english american european african asian asiatic korean siberian norway norwegian indian mexican canadian australian himalayan persian turkish russian italian spanish french german dutch irish scotch "
  + "scottish swedish danish oriental mediterranean caucasian brazilian chilean peruvian argentine hawaiian californian texan bermuda carolina egyptian arabian ethiopian manchurian mongolian tatarian northern southern eastern western").split(" "));

const MAX_KINDS = 160;
export interface Kinds { word: string; listed: Verdict[]; all: number }
/** For a loose name like "lavender": every plant I know by that name, checked for this state. Null when there is nothing useful to add. */
export function kindsOf(v: Verdict): Kinds | null {
  if (v.rung !== "CT" || v.usda_symbol || v.suggestion) return null;
  const { word, found } = endsWith(v.input_text);
  if (word.length < 3) return null;
  if (PLACE_WORDS.has(word)) return null;
  // The data spells one tulip tree "tuliptree", and that one is native.
  const joined = word.includes(" ") ? (allNames().get(word.replace(/ /g, "")) ?? []).map((n) => n.latin) : [];
  const ends = [...found.map((n) => n.latin), ...joined];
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

/** "A named variety gets the same answer as its plant" is wrong next to a list that names only some varieties. */
export const noteOf = (v: Verdict): string => (v.cultivar_note === CULTIVAR_LINE && v.top && (v.top.variety_only || shownLimits(v.top).some((l) => /only these varieties|only certain|some kinds/i.test(l))) ? "" : v.cultivar_note ?? "");

export type NativeKind = "vine" | "tree" | "shrub" | "grass" | "flower" | "any";
const HABIT: Record<NativeKind, RegExp> = { vine: /vine/, tree: /\btree/, shrub: /(?:^|, )shrub/, grass: /graminoid/, flower: /forb/, any: /./ };
/** What kind of plant this is, so a tree is replaced by a tree. */
export function habitOf(v: Verdict): NativeKind {
  const symbol = v.usda_symbol ?? v.candidates?.[0]?.symbol ?? "";
  const first = loadIndex().bySymbol.get(symbol)?.growth_habit.split(",")[0] ?? "";
  return (["vine", "tree", "shrub", "grass", "flower"] as const).find((k) => HABIT[k].test(first)) ?? "any";
}
const natives = new Map<string, { pick: SwapPick; habit: string; uses: number }[]>();
/** Every native swap I have for one state, the ones that replace the most listed plants first. None of them is on a list there. */
export function nativesIn(state: string, kind: NativeKind, not: string[], most: number): SwapPick[] {
  const key = `${state}|${todayISO()}`;
  let all = natives.get(key);
  if (!all) {
    const found = new Map<string, { pick: SwapPick; habit: string; uses: number }>();
    for (const symbol of Object.keys(loadSwaps()[state] ?? {})) {
      const t = loadIndex().bySymbol.get(symbol);
      const v = t && verdictOf(t.accepted_name, state);
      if (!v || !isFlagged(v)) continue;
      for (const pick of swapPicks(v)) {
        const had = found.get(pick.symbol);
        if (had) had.uses++;
        else if (!isFlagged(verdictOf(pick.name, state))) found.set(pick.symbol, { pick, habit: loadIndex().bySymbol.get(pick.symbol)?.growth_habit ?? "", uses: 1 });
      }
    }
    all = [...found.values()].sort((a, b) => b.uses - a.uses || a.pick.name.localeCompare(b.pick.name));
    natives.set(key, all);
  }
  // "Not trumpet vine" leaves out trumpet creeper and trumpet honeysuckle too: the word before the kind is what they mean.
  const skip = not.map(normalizeKey).flatMap((n) => [n, n.replace(/ (?:vines?|trees?|shrubs?|bush(?:es)?|plants?|creepers?)$/, "")]).filter((n) => n.length > 2);
  // The habit named first is the usual one: "shrub, tree" is a shrub before it is a tree.
  const own = (h: string) => (HABIT[kind].test(h.split(",")[0]) ? 0 : 1);
  return all.filter((n) => HABIT[kind].test(n.habit) && !(kind === "vine" && /tree/.test(n.habit)) && !skip.some((s) => [n.pick.common, n.pick.name].some((x) => ` ${normalizeKey(x)} `.includes(` ${s} `))))
    .sort((a, b) => own(a.habit) - own(b.habit)).slice(0, most).map((n) => n.pick);
}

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
    reason: [v.reason, noteOf(v)].filter(Boolean).join(" "),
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

const JOINED = /^([a-z]{3,})(grass|fern|bush|gum|primrose|jack)$/i;
/** "Johnsongrass" is how people write Johnson grass, and the site's checker can't settle it either. So the answer stays "can't tell", and each plant it can be is named with what I found, the likely one first. "" for any other name. */
export function kindsNamed(v: Verdict): string {
  const m = JOINED.exec(v.input_text.trim()), all = v.candidates ?? [];
  if (!m || v.usda_symbol || all.length < 2 || all.length > 3 || all.some((c) => c.name.includes("."))) return "";
  const as = `${m[1]} ${m[2]}`, one = verdictOf(as, v.state).usda_symbol;
  if (!all.some((c) => c.symbol === one)) return "";
  const said = [...all].sort((a, b) => Number(b.symbol === one) - Number(a.symbol === one)).map((c) => `${c.symbol === one ? `${cap(as)} (${c.name})` : c.name}, ${c.words}`);
  return `${said.slice(0, -1).join("; ")}; or ${said.at(-1)}`;
}
