/** Server side: check a pasted list for one state and build everything the result page shows. */
import { loadBundle, loadIndex, loadSwaps, loadStates } from "./data";
import { splitList } from "./clean";
import { verdictFor, rowsFor } from "./verdict";
import { fixCart, reportDraft, swapsFor, type SwapPick } from "./actions";
import { missingWords } from "./copy";
import type { Verdict } from "./schema";

export const MAX_LINES = 50;

export function checkList(text: string, wanted: string | undefined) {
  const states = loadStates();
  const state = wanted && states.includes(wanted) ? wanted : "CA";
  const bundle = loadBundle();
  const index = loadIndex();
  const swapsState = loadSwaps()[state];
  const listed = new Set(rowsFor(bundle, state).map((e) => e.usda_symbol));
  const all = splitList(text, Number.POSITIVE_INFINITY);
  const lines = all.slice(0, MAX_LINES);
  const verdicts = lines.map((l) => verdictFor(l, state, bundle, index));
  const swapsOf = (v: Verdict): SwapPick[] => swapsFor(v, swapsState, index.bySymbol, listed);
  const missing = (bundle.missing_lists?.[state] ?? []).map((m) => missingWords(state, m));
  return {
    state,
    total: all.length,
    capped: all.length > MAX_LINES,
    missing,
    items: verdicts.map((v) => ({ v, swaps: swapsOf(v), draft: reportDraft(v) })),
    cart: fixCart(verdicts, swapsOf),
  };
}
