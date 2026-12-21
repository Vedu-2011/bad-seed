import type { DataBundle } from "./schema";
import { currentRows } from "./dates";
import { isSeedOnly } from "./copy";
import { stateName } from "./states";

/** `label` is the picker text: the name, plus "(federal list only)" when the state has no lists of its own. */
export interface StateStat { name: string; label: string; plants: number; lists: number }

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
    out[code] = { name: stateName(code), label, plants: new Set(rows.map((e) => e.usda_symbol)).size, lists: new Set(rows.map((e) => e.list_name)).size };
  }
  return out;
}
