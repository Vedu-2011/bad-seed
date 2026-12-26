/** Server side: check a pasted list for one state and build everything the result page shows. */
import { loadBundle, loadIndex, loadSwaps, loadStates } from "./data";
import { listItems, normalizeKey, type NameCheck } from "./clean";
import { verdictFor, verdictForReadings, rowsFor } from "./verdict";
import { nameCheckFor } from "./match";
import { fixCart, reportDraft, swapsFor, type SwapPick } from "./actions";
import { withNextStep } from "./dead-end";
import { missingFor, missingWords } from "./copy";
import { STATE_NAMES, stateName } from "./states";
import type { Verdict } from "./schema";

export const MAX_LINES = 50;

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
 * A valid state with no rows loaded stays that state and gets the federal check only (review finding 4).
 * An unknown code gets a friendly message and no verdicts. No state at all → the default.
 */
export function checkList(text: string, wanted: string | undefined, nameCheck: NameCheck = nameCheckFor(loadIndex())) {
  const states = loadStates();
  const code = (wanted ?? "").trim().toUpperCase();
  const all = listItems(text, Number.POSITIVE_INFINITY, nameCheck);
  if (code && !STATE_NAMES[code]) {
    const shown = (wanted ?? "").trim().slice(0, MAX_CODE_SHOWN);
    return {
      state: "", invalid: true as boolean, total: all.length, capped: false, missing: [] as string[], items: [],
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
  const verdicts = lines.map((l) => (l.readings
    ? verdictForReadings(l.text, l.readings, state, bundle, index)
    : withNextStep(verdictFor(l.text, state, bundle, index), bundle, index, nameCheck)));
  const swapsOf = (v: Verdict): SwapPick[] => swapsFor(v, swapsState, index.bySymbol, listed);
  /** The report names the plant, and repeats a pasted line only when it is one of the plant's own names. The list is in the page's address, so anyone's link could put other words there. */
  const listingFor = (v: Verdict): string => {
    const t = v.usda_symbol ? index.bySymbol.get(v.usda_symbol) : undefined, key = normalizeKey(v.input_text);
    const own = [v.common_name, v.name, ...(t ? [t.accepted_name, ...t.common_names, ...t.synonyms] : [])].find((n) => n && normalizeKey(n) === key);
    if (own) return /^[\w ,.'()-]+$/.test(v.input_text) ? v.input_text : own;
    const plant = v.common_name || v.name;
    return `${plant.charAt(0).toUpperCase()}${plant.slice(1)} (paste the shop's title here)`;
  };
  const missing = missingFor(bundle, state).map((m) => missingWords(state, m));
  const st = stateName(state);
  return {
    state,
    invalid: false as boolean,
    notice: loaded ? null : federalOnlyNotice(st, bundle.entries.some((e) => e.state === state)),
    total: all.length,
    capped: all.length > MAX_LINES,
    missing,
    items: verdicts.map((v) => ({ v, swaps: swapsOf(v), draft: reportDraft(v, { listing: listingFor(v) }) })),
    // A line that reads two ways goes into the fixed cart as typed, commas kept, so pasting it back still asks (codex review 060 round 2).
    cart: fixCart(verdicts.map((v, i) => (lines[i].raw ? { ...v, input_text: lines[i].raw } : v)), swapsOf),
  };
}
