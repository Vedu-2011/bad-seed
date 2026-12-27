/** Server side: check a pasted list for one state and build everything the result page shows. */
import { loadBundle, loadIndex, loadSwaps, loadStates } from "./data";
import { listItems, type NameCheck } from "./clean";
import { verdictFor, verdictForReadings, rowsFor } from "./verdict";
import { nameCheckFor } from "./match";
import { fixCart, reportDraft, swapsFor, type CartVerdict, type ReportDraft, type SwapPick } from "./actions";
import { withNextStep } from "./dead-end";
import { readName, saidYes, scientificIn, tookBack, yesFor, verdictOnceConfirmed, type Reading } from "./confirm";
import type { PickOption } from "./pick";
import { missingFor, missingWords } from "./copy";
import { STATE_NAMES, stateName } from "./states";
import type { Verdict } from "./schema";

export const MAX_LINES = 50;

/** One line of the list. Only a line the shopper confirmed, or one that prints a full scientific name, has a verdict to show. */
export type CheckedLine =
  | { text: string; reading: null; checked: PickOption; how: "yes" | "scientific"; v: Verdict; swaps: SwapPick[]; draft: ReportDraft | null }
  | { text: string; reading: Exclude<Reading, { kind: "scientific" }>; v: null };

const MAX_CODE_SHOWN = 12;
const DEFAULT_STATE = "CA";

/**
 * Why a state gets the federal check only. A state whose only rows are seed laws has lists loaded (none right now), but none flags a
 * live plant, so the notice says that instead of "no lists loaded" (codex review 050 round 3).
 */
export function federalOnlyNotice(st: string, hasSeedLaw: boolean): string {
  return hasSeedLaw
    ? `The ${st} lists I have only cover weed seed in seed sold for planting, which never flags a live plant. So this checks live plants against the federal noxious weed list. A plant can still be on ${st}'s other lists.`
    : `I don't have ${st}'s own lists loaded yet, so this only checks the federal noxious weed list. A plant can still be on ${st}'s lists.`;
}

/**
 * What the matcher would answer for one line if nobody were asked. Only `readName` and the matcher's own tests may use it: a page never
 * shows it (tests/confirm-first.test.ts keeps it that way).
 */
export function guessFor(line: ReturnType<typeof listItems>[number], state: string, nameCheck: NameCheck): Verdict {
  const bundle = loadBundle(), index = loadIndex();
  return line.readings ? verdictForReadings(line.text, line.readings, state, bundle, index) : withNextStep(verdictFor(line.text, state, bundle, index), bundle, index, nameCheck);
}

/**
 * `yeses` are the plants the shopper confirmed so far (lib/confirm.ts, yesFor). A line without one is a question, never an answer.
 * A valid state with no rows loaded stays that state and gets the federal check only (review finding 4).
 * An unknown code gets a friendly message and no verdicts. No state at all → the default.
 */
export function checkList(text: string, wanted: string | undefined, nameCheck: NameCheck = nameCheckFor(loadIndex()), yeses: string[] = []) {
  const states = loadStates();
  const code = (wanted ?? "").trim().toUpperCase();
  const all = listItems(text, Number.POSITIVE_INFINITY, nameCheck);
  if (code && !STATE_NAMES[code]) {
    const shown = (wanted ?? "").trim().slice(0, MAX_CODE_SHOWN);
    return {
      state: "", invalid: true as boolean, total: all.length, capped: false, missing: [] as string[], items: [] as CheckedLine[],
      notice: `I don't know the state code “${shown}”. Pick your state below and check again.` as string | null,
      cart: fixCart([], () => []),
    };
  }
  const state = code || DEFAULT_STATE;
  const loaded = states.includes(state);
  const bundle = loadBundle();
  const index = loadIndex();
  const swapsState = loadSwaps()[state];
  const listed = new Set(rowsFor(bundle, state).map((e) => e.usda_symbol));
  const lines = all.slice(0, MAX_LINES);
  const swapsOf = (v: Verdict): SwapPick[] => swapsFor(v, swapsState, index.bySymbol, listed);
  const items = lines.map((l): CheckedLine => {
    const yes = saidYes(yeses, l.text, index);
    const guess = yes ? null : guessFor(l, state, nameCheck);
    // The whole line has to be sure, not just this item: the rest of it may say it is another plant ("…, subsp. americanus", "Artificial, …").
    const reading = guess && readName(guess, index, undefined, tookBack(yeses, l.text) || !scientificIn([l.line], index).sure);
    if (reading && reading.kind !== "scientific") return { text: l.text, reading, v: null };
    const checked = yes ?? (reading as Extract<Reading, { kind: "scientific" }>).option;
    const v = guess ?? verdictOnceConfirmed(l.text, checked, state, bundle, index);
    return { text: l.text, reading: null, checked, how: yes ? "yes" : "scientific", v, swaps: swapsOf(v), draft: reportDraft(v) };
  });
  const missing = missingFor(bundle, state).map((m) => missingWords(state, m));
  const st = stateName(state);
  return {
    state,
    invalid: false as boolean,
    notice: loaded ? null : federalOnlyNotice(st, bundle.entries.some((e) => e.state === state)),
    total: all.length,
    capped: all.length > MAX_LINES,
    missing,
    items,
    // Only answered lines can change. A line that reads two ways goes in as typed, commas kept, so pasting it back still asks (codex review 060 round 2).
    cart: fixCart(items.map((it, i): CartVerdict => (it.v ? { ...it.v, input_text: lines[i].raw ?? it.text } : { input_text: lines[i].raw ?? it.text, unasked: true })), swapsOf),
  };
}

/**
 * The same check for plants I wrote down myself (the home page's sample garden and demo shop), so saying yes for them is mine to do.
 * Never call this with a visitor's list or a shop's title.
 */
export function checkMine(text: string, state: string) {
  const yeses = checkList(text, state).items.flatMap((it) => (it.reading?.kind === "ask" ? [yesFor(it.text, it.reading.best.symbol)] : []));
  const r = checkList(text, state, undefined, yeses);
  return { ...r, items: r.items.filter((it) => it.v !== null) };
}
