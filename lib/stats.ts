import type { DataBundle } from "./schema";
import { currentRows } from "./dates";
import { effectOf, isSeedOnly, readWords } from "./copy";
import { pickerStates, stateName } from "./states";

/** `label` is the picker text: the name, plus "(federal list only)" when the state has no lists of its own. `checked` is when I read these lists. */
export interface StateStat { name: string; label: string; plants: number; lists: number; checked: string }

/**
 * Distinct plants and lists the checker uses for each state: that state's rows plus the federal list.
 * Rows past their end date and seed-law rows (weed seed in seed for planting) don't count, as in the checker (review 050 P2).
 */
/** `states` = [code, picker label] pairs (pickerStates): every state + DC, federal-only ones labelled. */
export function statsFor(b: DataBundle, states: [string, string][], today: string): Record<string, StateStat> {
  const used = currentRows(b.entries, today).filter((e) => !isSeedOnly(e));
  const out: Record<string, StateStat> = {};
  for (const [code, label] of states) {
    const rows = used.filter((e) => e.state === code || e.state === "US");
    out[code] = { name: stateName(code), label, plants: new Set(rows.map((e) => e.usda_symbol)).size, lists: new Set(rows.map((e) => e.list_name)).size, checked: readWords(rows, b.as_of) };
  }
  return out;
}

export interface StateCoverage { code: string; name: string; law: number; advice: number; plants: number }

/** The /method coverage table: each state's own law and advice lists, and the plants flagged there (its lists plus the federal list). */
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
