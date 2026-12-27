/**
 * The matcher's own answer for every line of a list, before anyone is asked. The site never shows this: it asks first (lib/confirm.ts,
 * tests/confirm-first.test.ts). These older tests hold the matcher itself to its rules, because its best guess is what the question offers
 * and its verdict is what a yes gives.
 */
import { fixCart, reportDraft, swapsFor } from "../lib/actions";
import { MAX_LINES, checkList as askFirst, guessFor } from "../lib/check";
import { listItems, type NameCheck } from "../lib/clean";
import { loadBundle, loadIndex, loadSwaps } from "../lib/data";
import { nameCheckFor } from "../lib/match";
import type { Verdict } from "../lib/schema";
import { rowsFor } from "../lib/verdict";

export function checkList(text: string, wanted: string | undefined, nameCheck: NameCheck = nameCheckFor(loadIndex())) {
  const r = askFirst("", wanted, nameCheck); // the state, its notices, and nothing about the plants
  const index = loadIndex();
  const listed = new Set(rowsFor(loadBundle(), r.state).map((e) => e.usda_symbol));
  const swapsOf = (v: Verdict) => swapsFor(v, loadSwaps()[r.state], index.bySymbol, listed);
  const all = listItems(text, Number.POSITIVE_INFINITY, nameCheck);
  const lines = r.invalid ? [] : all.slice(0, MAX_LINES);
  const items = lines.map((l) => { const v = guessFor(l, r.state, nameCheck); return { v, swaps: swapsOf(v), draft: reportDraft(v) }; });
  return { ...r, total: all.length, capped: !r.invalid && all.length > MAX_LINES, items, cart: fixCart(items.map(({ v }, i) => (lines[i].raw ? { ...v, input_text: lines[i].raw! } : v)), swapsOf) };
}
