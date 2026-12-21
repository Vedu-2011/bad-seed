import type { DataBundle } from "./schema";
import { currentRows } from "./dates";
import { isSeedOnly } from "./copy";

export interface StateStat { name: string; plants: number; lists: number }

/**
 * Distinct plants and lists the checker uses for each state: that state's rows plus the federal list.
 * Rows past their end date and seed-law rows (weed seed in seed for planting) don't count, as in the checker (review 050 P2).
 */
export function statsFor(b: DataBundle, states: Record<string, string>, today: string): Record<string, StateStat> {
  const used = currentRows(b.entries, today).filter((e) => !isSeedOnly(e));
  const out: Record<string, StateStat> = {};
  for (const [code, name] of Object.entries(states)) {
    const rows = used.filter((e) => e.state === code || e.state === "US");
    out[code] = { name, plants: new Set(rows.map((e) => e.usda_symbol)).size, lists: new Set(rows.map((e) => e.list_name)).size };
  }
  return out;
}
