import type { ListEntry, Verdict } from "./schema";
import { formatAsOf, phaseInFor, rungWords } from "./copy";
import { stateName } from "./states";

/**
 * Some list rows carry a start or end date in their limits (ck4 lists v1):
 *   "Comes off the list 2027-01-01"            (Wisconsin NR 40 revision)
 *   "Growing it for sale is banned from 2027-01-01" / "Selling it is banned from 2030-01-01"  (New Jersey)
 * A verdict shows the date instead of a flat yes/no.
 */
export interface RowDates {
  /** The day the row stops applying, if the list says so. */
  ends: string | null;
  /** Things that start on a date, e.g. { what: "Selling it is banned", date: "2030-01-01" }. */
  starts: { what: string; date: string }[];
}

const ISO = /\b(\d{4}-\d{2}-\d{2})\b/g;
const ENDS = /^Comes off the list (\d{4}-\d{2}-\d{2})$/;
const STARTS = /^(.+?) from (\d{4}-\d{2}-\d{2})$/;

/** Made once: building a date formatter is slow, and every check asks for today. */
const PACIFIC_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" });
/** Today in Pacific time as YYYY-MM-DD (the event runs on Pacific time). */
export function todayISO(now: Date = new Date()): string {
  return PACIFIC_DAY.format(now);
}

export function datesOf(e: ListEntry): RowDates {
  const limits = e.limits ?? [];
  const ends = limits.map((l) => ENDS.exec(l)?.[1]).find(Boolean) ?? null;
  // Phase-in lists (New Jersey) keep their dates out until they are reconciled with the law.
  const starts = phaseInFor(e) ? [] : limits.flatMap((l) => {
    const m = STARTS.exec(l);
    return m && !ENDS.test(l) ? [{ what: m[1], date: m[2] }] : [];
  });
  return { ends, starts };
}

/** False once a row's "comes off the list" day has come. */
export function stillListed(e: ListEntry, today: string): boolean {
  const { ends } = datesOf(e);
  return !ends || today < ends;
}

/** Rows still on their list today. The plant page and the home count use this, like the checker does. */
export function currentRows<T extends ListEntry>(entries: T[], today: string): T[] {
  return entries.filter((e) => stillListed(e, today));
}

/** "until Jan 1, 2027" for a row that comes off the list later; "" otherwise. */
export function untilWords(e: ListEntry | null | undefined, today: string): string {
  if (!e) return "";
  const { ends } = datesOf(e);
  return ends && today < ends ? `until ${formatAsOf(ends)}` : "";
}

/** One sentence about a row's dates, in the right tense for today; "" when the row has none. */
export function dateSentence(e: ListEntry | null | undefined, today: string): string {
  if (!e) return "";
  const { ends, starts } = datesOf(e);
  const parts: string[] = [];
  if (ends && today < ends) parts.push(`${stateName(e.state)}'s updated list drops it on ${formatAsOf(ends)}.`);
  for (const s of starts) {
    const what = s.what.replace(/ is banned$/, "");
    parts.push(today < s.date ? `${what} is banned starting ${formatAsOf(s.date)}.` : `${what} has been banned since ${formatAsOf(s.date)}.`);
  }
  return parts.join(" ");
}

/** A limit line with its ISO dates written the way people read them. */
export function prettyLimit(line: string): string {
  return line.replace(ISO, (d) => formatAsOf(d));
}

/** The verdict chip's words, with "until <date>" when the top row comes off the list later. Site and extension both use it. */
export function chipWords(v: Pick<Verdict, "rung" | "state" | "top" | "federal_only">, today: string = todayISO()): string {
  const label = rungWords(v.rung, v.state, v.top, v.federal_only);
  const until = v.rung === "NL" || v.rung === "CT" ? "" : untilWords(v.top, today);
  return until ? `${label} ${until}` : label;
}
