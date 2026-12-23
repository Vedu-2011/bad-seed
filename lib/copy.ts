import type { ListEntry, Rung, Verdict } from "./schema";
import { stateName } from "./states";

/**
 * ck-rules rule 3 + job 020: the row's legal effect decides the words.
 * "Banned from sale" ONLY for sale_ban rows that carry the law's quoted line.
 */
export const RUNG_LABEL: Record<Rung, (state: string, top?: ListEntry | null) => string> = {
  BAN: (s) => `Banned from sale in ${stateName(s)}`,
  LAW: (s, top) => (top?.state === "US" ? "On the federal noxious weed list" : top && phaseInFor(top) ? `On ${stateName(s)}'s invasive plant list` : `On ${stateName(s)}'s noxious weed list`),
  VAR: () => "Depends on the variety",
  REG: (s) => `Allowed in ${stateName(s)}, with rules`,
  ADV: (s) => `On ${stateName(s)}'s invasive list (advice, not a law)`,
  NL: (s) => `Not on any list I check for ${stateName(s)}`,
  CT: () => "Can't tell",
};

/** A clean check in a place where the federal list is the only one I have is not "not on any list": say what I have instead (G3 #4). */
export const federalOnlyLabel = (state: string): string => `I only have the federal list for ${stateName(state)}`;
export const rungWords = (rung: Rung, state: string, top: ListEntry | null, federalOnly = false): string =>
  rung === "NL" && federalOnly ? federalOnlyLabel(state) : RUNG_LABEL[rung](state, top);

/** Icon shape per rung, so color is never the only signal. */
export const RUNG_ICON: Record<Rung, string> = { BAN: "⬣", LAW: "▲", VAR: "◐", REG: "◧", ADV: "◆", NL: "○", CT: "?" };

/** Tone used for styling: stop / caution / info / none. */
export const RUNG_TONE: Record<Rung, "bad" | "warn" | "info" | "ok" | "na"> = {
  BAN: "bad", LAW: "bad", VAR: "warn", REG: "warn", ADV: "info", NL: "ok", CT: "na",
};
/** The tone to paint: green only when the state's own lists were checked too. The site and the extension both use this. */
export const toneOf = (v: Pick<Verdict, "rung" | "federal_only">) => (v.rung === "NL" && v.federal_only ? "na" : RUNG_TONE[v.rung]);

/**
 * Lists whose start dates and exemptions I haven't reconciled with the law yet (review 2026-12-20, finding 3).
 * Their rows get membership words only: no dates, no ban words, no report draft.
 */
export interface PhaseIn { list: string; words: string; url: string; label: string }
export const PHASE_IN: Record<string, PhaseIn> = {
  NJ: {
    list: "New Jersey Prohibited Invasive Plant List",
    words: "sale and growing limits phase in under P.L. 2025, c.290",
    url: "https://www.nj.gov/agriculture/divisions/pi/prog/InvasivePlants.shtml",
    label: "NJDA guidance",
  },
};
export const phaseInFor = (e: ListEntry): PhaseIn | null => (PHASE_IN[e.state]?.list === e.list_name ? PHASE_IN[e.state] : null);

/** Seed-law rows: the plant is listed only as a weed seed in seed sold for planting. They never flag a live plant. */
const SEED_ONLY = /weed seed in seed sold for planting/i;
export const isSeedOnly = (e: ListEntry): boolean => (e.limits ?? []).some((l) => SEED_ONLY.test(l));

export const EXEMPTIONS_MAY_APPLY = "exemptions may apply";

/** Words for one list row, used in the detail lines under a verdict and in the report draft. Scoped rows never read as a flat ban. */
export function entryWords(e: ListEntry): string {
  const st = stateName(e.state);
  if (isSeedOnly(e)) return `On ${st}'s seed law, only as a weed seed in seed sold for planting`;
  const phase = phaseInFor(e);
  if (phase) return `On ${st}'s invasive plant list; ${phase.words}${e.variety_only ? `; some varieties are exempt` : ""}`;
  const effect = effectOf(e);
  if (effect === "regulated") return `Allowed in ${st}, with rules`;
  if (effect === "advisory") return `On ${st}'s invasive list (advice, not a law)`;
  const list = e.state === "US" ? "On the federal noxious weed list" : `On ${st}'s noxious weed list`;
  if (e.variety_only) return `${list} for some varieties only; ${EXEMPTIONS_MAY_APPLY}`;
  if (effect === "sale_ban") return `Banned from sale in ${st}`;
  return list;
}

/** Limit lines as people should read them. Phase-in rows drop their unreconciled start dates. */
export function shownLimits(e: ListEntry): string[] {
  const lines = e.limits ?? [];
  const kept = phaseInFor(e) ? lines.filter((l) => !/ from \d{4}-\d{2}-\d{2}$/.test(l) && !/\b(19|20)\d{2}\b/.test(l)) : lines;
  return kept.map(prettyDates);
}

/** "The law says" lead-in: a row that names only some kinds says so, so the quote never reads as covering every kind. */
export const quoteLead = (e: ListEntry): string => (e.variety_only ? "The law says, for the kinds it names" : "The law says");

const ISO_DAY = /\b(\d{4}-\d{2}-\d{2})\b/g;
const prettyDates = (line: string): string => line.replace(ISO_DAY, (d) => formatAsOf(d));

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
