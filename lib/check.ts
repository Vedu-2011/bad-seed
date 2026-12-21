/** Server side: check a pasted list for one state and build everything the result page shows. */
import { loadBundle, loadIndex, loadSwaps, loadStates } from "./data";
import { splitList, type NameCheck } from "./clean";
import { verdictFor, rowsFor } from "./verdict";
import { nameCheckFor } from "./match";
import { fixCart, reportDraft, swapsFor, type SwapPick } from "./actions";
import { missingWords } from "./copy";
import { STATE_NAMES, stateName } from "./states";
import type { Verdict } from "./schema";

export const MAX_LINES = 50;

const MAX_CODE_SHOWN = 12;
const DEFAULT_STATE = "CA";

/**
 * A valid state with no rows loaded stays that state and gets the federal check only (review finding 4).
 * An unknown code gets a friendly message and no verdicts. No state at all → the default.
 */
export function checkList(text: string, wanted: string | undefined, nameCheck: NameCheck = nameCheckFor(loadIndex())) {
  const states = loadStates();
  const code = (wanted ?? "").trim().toUpperCase();
  const all = splitList(text, Number.POSITIVE_INFINITY, nameCheck);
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
  const verdicts = lines.map((l) => verdictFor(l, state, bundle, index));
  const swapsOf = (v: Verdict): SwapPick[] => swapsFor(v, swapsState, index.bySymbol, listed);
  const missing = (bundle.missing_lists?.[state] ?? []).map((m) => missingWords(state, m));
  const st = stateName(state);
  return {
    state,
    invalid: false as boolean,
    notice: loaded ? null : `I don't have ${st}'s own lists loaded yet, so this only checks the federal noxious weed list. A plant can still be on ${st}'s lists.`,
    total: all.length,
    capped: all.length > MAX_LINES,
    missing,
    items: verdicts.map((v) => ({ v, swaps: swapsOf(v), draft: reportDraft(v) })),
    cart: fixCart(verdicts, swapsOf),
  };
}
