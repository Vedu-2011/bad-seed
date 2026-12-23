import names from "./states.json";

/** All 50 states + DC. Which ones the picker offers comes from the data (offeredStates). */
export const STATE_NAMES: Record<string, string> = names;

export const stateName = (code: string): string => (code === "US" ? "the United States" : STATE_NAMES[code] ?? code);

/** The name at the end of a sentence: "Washington, D.C." already has its period. */
export const stateEnd = (code: string): string => stateName(code).replace(/\.?$/, ".");

/** "48 states and Washington, D.C.": D.C. is not a state, so it never counts as one. */
export function countStates(codes: string[]): string {
  const n = codes.filter((c) => c !== "DC").length;
  return `${n} ${n === 1 ? "state" : "states"}${codes.includes("DC") ? " and Washington, D.C." : ""}`;
}

export const FEDERAL_ONLY = "(federal list only)";

/** Every state + DC for a picker, by name. States with no lists of their own loaded say "(federal list only)" (review 050 P2). */
export function pickerStates(loaded: string[]): [string, string][] {
  const have = new Set(loaded);
  return Object.keys(STATE_NAMES)
    .sort((a, b) => STATE_NAMES[a].localeCompare(STATE_NAMES[b]))
    .map((s) => [s, have.has(s) ? STATE_NAMES[s] : `${STATE_NAMES[s]} ${FEDERAL_ONLY}`]);
}

/**
 * States with at least one loaded list row that `keep` accepts. Pickers pass "not seed-only", so a state whose only rows are
 * seed-law rows counts as federal-only: those rows never change a verdict (codex review 050 P2).
 */
export function offeredStates<E extends { state: string }>(entries: E[], keep: (e: E) => boolean = () => true): string[] {
  const have = new Set(entries.filter(keep).map((e) => e.state));
  return Object.keys(STATE_NAMES).filter((s) => have.has(s)).sort((a, b) => STATE_NAMES[a].localeCompare(STATE_NAMES[b]));
}
