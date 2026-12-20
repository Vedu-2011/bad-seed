import type { ListEntry, Rung } from "./schema";
import { stateName } from "./states";

/**
 * ck-rules rule 3 + job 020: the row's legal effect decides the words.
 * "Banned from sale" ONLY for sale_ban rows that carry the law's quoted line.
 */
export const RUNG_LABEL: Record<Rung, (state: string, top?: ListEntry | null) => string> = {
  BAN: (s) => `Banned from sale in ${stateName(s)}`,
  LAW: (s, top) => (top?.state === "US" ? "On the federal noxious weed list" : `On ${stateName(s)}'s noxious weed list`),
  VAR: () => "Depends on the variety",
  REG: (s) => `Allowed in ${stateName(s)}, with rules`,
  ADV: (s) => `On ${stateName(s)}'s invasive list (advice, not a law)`,
  NL: (s) => `Not on any list I check for ${stateName(s)}`,
  CT: () => "Can't tell",
};

/** Icon shape per rung, so color is never the only signal. */
export const RUNG_ICON: Record<Rung, string> = { BAN: "⬣", LAW: "▲", VAR: "◐", REG: "◧", ADV: "◆", NL: "○", CT: "?" };

/** Tone used for styling: stop / caution / info / none. */
export const RUNG_TONE: Record<Rung, "bad" | "warn" | "info" | "ok" | "na"> = {
  BAN: "bad", LAW: "bad", VAR: "warn", REG: "warn", ADV: "info", NL: "ok", CT: "na",
};

/** Words for one list row, used in the detail lines under a verdict. */
export function entryWords(e: ListEntry): string {
  const effect = effectOf(e);
  if (effect === "sale_ban") return `Banned from sale in ${stateName(e.state)}`;
  if (effect === "regulated") return `Allowed in ${stateName(e.state)}, with rules`;
  if (effect === "advisory") return `On ${stateName(e.state)}'s invasive list (advice, not a law)`;
  return e.state === "US" ? "On the federal noxious weed list" : `On ${stateName(e.state)}'s noxious weed list`;
}

/** Old data (sample) has no legal_effect: law lists are on_law_list, council lists advisory. Never sale_ban without a quote. */
export function effectOf(e: ListEntry): NonNullable<ListEntry["legal_effect"]> {
  if (e.legal_effect === "sale_ban" && !e.sale_quote) return "on_law_list";
  if (e.legal_effect) return e.legal_effect;
  return e.list_kind === "state_invasive_advisory" ? "advisory" : "on_law_list";
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-01-01" → "Jan 1, 2026"; "2026" → "2026"; "not printed" → "no date printed". */
export function formatAsOf(asOf: string): string {
  if (asOf === "not printed") return "no date printed";
  const [y, m, d] = asOf.split("-");
  if (d) return `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}`;
  if (m) return `${MONTHS[Number(m) - 1]} ${y}`;
  return y;
}

/** Back-compat for older imports: legal words per list kind (no "illegal" for plain law lists). */
export const LIST_KIND_WORDS = {
  federal_noxious: () => "On the federal noxious weed list",
  state_noxious: (s: string) => `On ${stateName(s)}'s noxious weed list`,
  state_invasive_advisory: (s: string) => `On ${stateName(s)}'s invasive list (advice, not a law)`,
} as const;

/** Legacy label map (takes a state NAME). Never says "illegal": a law list alone does not ban a sale. New code uses RUNG_LABEL. */
export const RESULT_LABEL = {
  "Illegal here": (s: string) => `On ${s}'s law list`,
  "On invasive list here": (s: string) => `On ${s}'s invasive list (advice, not a law)`,
  "Not on any list here": (s: string) => `Not on any list I check for ${s}`,
  "Can't tell": () => "Can't tell",
} as const;

export type MissingList = { kind: "noxious" | "invasive"; status: string; note: string };
/** Say plainly when a state's data is missing a list (e.g. Oregon's council list), so a "not listed" answer is read right. */
export function missingWords(state: string, m: MissingList): string {
  const st = stateName(state);
  const what = m.kind === "invasive" ? `${st}'s invasive plant council list` : `${st}'s noxious weed list`;
  return `I don't have ${what} yet (${m.status.toLowerCase()}), so answers for ${st} leave it out.`;
}

/** Links Dr. Samuel Chan (Oregon State Sea Grant) sent on Dec 20 2026 for what a list check can't catch (_coord/experts/LEDGER.md). */
export const HACCP_URL = "https://www.fws.gov/program/hazard-analysis-and-critical-control-point-planning-prevent-spread-invasive-species";
export const ISCC_URL = "https://www.iscc.ca.gov/species.html";
