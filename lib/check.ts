/** Server side: check a pasted list for one state and build everything the result page shows. */
import { loadBundle, loadIndex, loadSwaps, loadStates } from "./data";
import { listItems, type ListItem, type NameCheck } from "./clean";
import { guessName, isGuess, splitByRead, type Reads } from "./ai-reader/lines";
import { loadListed } from "./ai-reader/listed";
import { plainLine, quoted } from "./ai-reader/quoted";
import { verdictForAi } from "./ai-reader/verdict";
import { verdictFor, verdictForReadings, rowsFor } from "./verdict";
import { nameCheckFor } from "./match";
import { fixCart, reportDraft, swapsFor, type SwapPick } from "./actions";
import { withNextStep } from "./dead-end";
import { missingFor, missingWords } from "./copy";
import { STATE_NAMES, stateName } from "./states";
import type { Taxon, Verdict } from "./schema";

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

/** One line of the answer: the item, its place in the pasted list, and the plant the AI read when my own reader couldn't. */
interface CheckedItem extends ListItem { at: number; line: number; ai?: Taxon; guess?: Guess }
/** What the AI thinks a line is when words in it could make it another plant. The line stays "Can't tell". `check` is the name to check if the shopper says it's theirs. */
export interface Guess { name: string; common: string; check: string }

/** Every item of the paste. The parts of a line only the AI could read become one item; a part my own reader understood is never changed by `reads`. */
function itemsWithReads(text: string, nameCheck: NameCheck, reads: Reads): CheckedItem[] {
  const index = loadIndex();
  let at = 0;
  return text.split(/\r?\n/).flatMap((l, line): CheckedItem[] => {
    const items = listItems(l, Number.POSITIVE_INFINITY, nameCheck).map((i) => ({ ...i, at: at++, line }));
    const ai = reads.has(line) ? index.bySymbol.get(reads.get(line)!) : undefined, split = ai && splitByRead(l, items, ai, index, loadListed());
    if (ai && !split && isGuess(l, items, ai, index, loadListed())) return [{ ...items[0], guess: { name: ai.accepted_name, common: ai.common_names[0] ?? "", check: guessName(ai, l, index) } }];
    if (!split) return items;
    const text = split.read.length ? split.unread.map((i) => i.text).join(", ") : l.trim();
    return [...split.read, { text, at: split.unread[0].at, line, ai }].sort((a, b) => a.at - b.at);
  });
}

/**
 * A valid state with no rows loaded stays that state and gets the federal check only (review finding 4).
 * An unknown code gets a friendly message and no verdicts. No state at all → the default.
 */
export function checkList(text: string, wanted: string | undefined, nameCheck: NameCheck = nameCheckFor(loadIndex()), reads: Reads = new Map()) {
  const states = loadStates();
  const code = (wanted ?? "").trim().toUpperCase();
  const all = itemsWithReads(text, nameCheck, reads);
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
  const verdicts = lines.map((l) => (l.ai ? verdictForAi(l.text, { symbol: l.ai.usda_symbol, name: l.ai.accepted_name }, state, loadBundle(), loadIndex()) : l.readings
    ? verdictForReadings(l.text, l.readings, state, bundle, index)
    : withNextStep(verdictFor(l.text, state, bundle, index), bundle, index, nameCheck)));
  const swapsOf = (v: Verdict): SwapPick[] => swapsFor(v, swapsState, index.bySymbol, listed);
  const missing = missingFor(bundle, state).map((m) => missingWords(state, m));
  const st = stateName(state);
  return {
    state,
    invalid: false as boolean,
    notice: loaded ? null : federalOnlyNotice(st, bundle.entries.some((e) => e.state === state)),
    total: all.length,
    capped: all.length > MAX_LINES,
    missing,
    items: verdicts.map((v, i) => ({ v: { ...v, input_text: plainLine(v.input_text) }, swaps: swapsOf(v), draft: reportDraft(v, { listing: quoted(v.input_text) }), at: lines[i].at, line: lines[i].line, ai: lines[i].ai?.accepted_name, guess: v.rung === "CT" ? lines[i].guess : undefined })),
    // A line that reads two ways goes into the fixed cart as typed, commas kept, so pasting it back still asks (codex review 060 round 2).
    cart: fixCart(verdicts.map((v, i) => (lines[i].raw ? { ...v, input_text: lines[i].raw } : v)), swapsOf),
  };
}
