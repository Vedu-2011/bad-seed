import names from "./states.json";

/** All 50 states + DC. Which ones the picker offers comes from the data (offeredStates). */
export const STATE_NAMES: Record<string, string> = names;

export const stateName = (code: string): string => (code === "US" ? "the United States" : STATE_NAMES[code] ?? code);

export const FEDERAL_ONLY = "(federal list only)";

/** Every state + DC for a picker, by name. States with no lists of their own loaded say "(federal list only)" (review 050 P2). */
export function pickerStates(loaded: string[]): [string, string][] {
  const have = new Set(loaded);
  return Object.keys(STATE_NAMES)
    .sort((a, b) => STATE_NAMES[a].localeCompare(STATE_NAMES[b]))
    .map((s) => [s, have.has(s) ? STATE_NAMES[s] : `${STATE_NAMES[s]} ${FEDERAL_ONLY}`]);
}

/** States with at least one loaded list row. Others stay out of the picker until their rows load. */
export function offeredStates(entries: { state: string }[]): string[] {
  const have = new Set(entries.map((e) => e.state));
  return Object.keys(STATE_NAMES).filter((s) => have.has(s)).sort((a, b) => STATE_NAMES[a].localeCompare(STATE_NAMES[b]));
}
