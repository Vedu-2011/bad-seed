import type { DataBundle, ListEntry } from "./schema";
import { currentRows } from "./dates";
import { effectOf, isSeedOnly, readWords } from "./copy";
import { pickerStates, stateName } from "./states";

/** `label` is the picker text: the name, plus "(federal list only)" when the state has no lists of its own. `checked` is when I read these lists. `listsFrom` says who keeps them. */
export interface StateStat { name: string; label: string; plants: number; lists: number; listsFrom?: string; checked: string }

/** Lists kept by a group that isn't a government office. Only California's are sorted out so far, so only its line says who keeps them. */
const CAL_IPC = "Cal-IPC Inventory and Watch List";
const caListsFrom = (names: Set<string>): string | undefined =>
  names.has(CAL_IPC) && names.size > 1 ? `${names.size - 1} from government, 1 from the California Invasive Plant Council` : undefined;

/**
 * Distinct plants and lists the checker uses for each state: that state's rows plus the federal list.
 * Rows past their end date and seed-law rows (weed seed in seed for planting) don't count, as in the checker (review 050 P2).
 * Plants that are only on a watch list don't count either: the list itself says they are not invasive there now (ck7 040).
 */
/** `states` = [code, picker label] pairs (pickerStates): every state + DC, federal-only ones labelled. */
export function statsFor(b: DataBundle, states: [string, string][], today: string): Record<string, StateStat> {
  const used = currentRows(b.entries, today).filter((e) => !isSeedOnly(e));
  const out: Record<string, StateStat> = {};
  for (const [code, label] of states) {
    const rows = used.filter((e) => e.state === code || e.state === "US");
    const names = new Set(rows.map((e) => e.list_name));
    out[code] = { name: stateName(code), label, plants: new Set(rows.filter((e) => !e.watch).map((e) => e.usda_symbol)).size, lists: names.size, ...(code === "CA" && { listsFrom: caListsFrom(names) }), checked: readWords(rows, b.as_of) };
  }
  return out;
}

/** How a state's count splits: on its own lists, only on the federal list, and left out because only a watch list names it. */
export function splitFor(b: DataBundle, state: string, today: string): { own: number; federalOnly: number; watchOnly: number } {
  const rows = currentRows(b.entries, today).filter((e) => !isSeedOnly(e) && (e.state === state || e.state === "US"));
  const count = (some: ListEntry[]) => new Set(some.map((e) => e.usda_symbol)).size;
  const listed = rows.filter((e) => !e.watch);
  const own = count(listed.filter((e) => e.state === state));
  return { own, federalOnly: count(listed) - own, watchOnly: count(rows) - count(listed) };
}

/**
 * California's count split by what the lists are: a line of their own on a law list, no line of their own on one, and of those the plants
 * that are there only because of CDFA's weed ratings (a state agency's ratings, which CDFA says "are not laws").
 */
export function caLawSplit(b: DataBundle, today: string): { law: number; noLine: number; ratingsOnly: number } {
  const rows = currentRows(b.entries, today).filter((e) => !isSeedOnly(e) && !e.watch && (e.state === "CA" || e.state === "US"));
  const symbols = (some: ListEntry[]) => new Set(some.map((e) => e.usda_symbol));
  const law = symbols(rows.filter((e) => effectOf(e) !== "advisory"));
  const council = symbols(rows.filter((e) => effectOf(e) === "advisory" && e.list_name !== "CDFA Weed Pest Ratings"));
  const noLine = [...symbols(rows)].filter((s) => !law.has(s));
  return { law: law.size, noLine: noLine.length, ratingsOnly: noLine.filter((s) => !council.has(s)).length };
}

export interface StateCoverage { code: string; name: string; law: number; advice: number; plants: number }

/** The /method coverage table: each state's own law and advice lists, and the plants listed there (its lists plus the federal list, less any that are only on a watch list). */
export function coverageFor(b: DataBundle, today: string): StateCoverage[] {
  const states = pickerStates([]);
  const stats = statsFor(b, states, today);
  const used = currentRows(b.entries, today).filter((e) => !isSeedOnly(e));
  return states.map(([code]) => {
    const own = used.filter((e) => e.state === code);
    const count = (advice: boolean) => new Set(own.filter((e) => (effectOf(e) === "advisory") === advice).map((e) => e.list_name)).size;
    return { code, name: stateName(code), law: count(false), advice: count(true), plants: stats[code].plants };
  });
}
