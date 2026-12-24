/**
 * The extension's data file, made small: list facts (name, link, date) are stored once and rows point at them.
 * compactBundle() runs at build time; expandBundle() runs in the content script and gives back a normal DataBundle.
 * expandBundle() also accepts a plain DataBundle (older builds and tests).
 */
import type { DataBundle, ListEntry, Taxon } from "./schema";
import type { MissingList } from "./copy";
import type { ShopTable } from "./shopnames";

type ListTuple = [state: string, kind: ListEntry["list_kind"], name: string, url: string, asOf: string, readOn?: string];
type TaxonTuple = [sym: string, accepted: string, synonyms: string[], commons: string[], native: string[]];
type EntryTuple = [sym: string, list: number, effect: ListEntry["legal_effect"] | 0, listedAs: string | 0, limits: string[] | 0, varietyOnly: 0 | 1, quote: string | 0, quoteWhere: string | 0, genus?: 0 | 1 | string, notFor?: string[] | 0, quoteUrl?: string | 0, watch?: 1];

export type CompactBundle = {
  v: 2; is_sample: boolean; as_of: string;
  lists: ListTuple[]; taxa: TaxonTuple[]; entries: EntryTuple[];
  swaps_by_state: Record<string, Record<string, string[]>>;
  missing_lists: Record<string, MissingList[]>;
  name_only?: [string, string, string[], string[]][];
  shop_names?: ShopTable;
};

export type ExtData = { bundle: DataBundle; swapsByState: Record<string, Record<string, string[]>> };

export function compactBundle(b: DataBundle, swapsByState: Record<string, Record<string, string[]>>): CompactBundle {
  const listKey = new Map<string, number>();
  const lists: ListTuple[] = [];
  const entries: EntryTuple[] = b.entries.map((e) => {
    const key = [e.state, e.list_kind, e.list_name, e.source_url, e.as_of, e.read_on ?? ""].join("|");
    if (!listKey.has(key)) { listKey.set(key, lists.length); lists.push([e.state, e.list_kind, e.list_name, e.source_url, e.as_of, ...(e.read_on ? [e.read_on] as [string] : [] as [])]); }
    const row: EntryTuple = [e.usda_symbol, listKey.get(key)!, e.legal_effect ?? 0, e.listed_as ?? 0, e.limits?.length ? e.limits : 0, e.variety_only ? 1 : 0, e.sale_quote ?? 0, e.sale_quote_where ?? 0, e.one_kind ?? (e.genus_wide ? 1 : 0)];
    if (e.not_for || e.sale_quote_url || e.watch) row.push(e.not_for ?? 0);
    if (e.sale_quote_url || e.watch) row.push(e.sale_quote_url ?? 0);
    if (e.watch) row.push(1);
    return row;
  });
  const taxa: TaxonTuple[] = b.taxa.map((t) => [t.usda_symbol, t.accepted_name, t.synonyms, t.common_names, t.native_states]);
  return { v: 2, is_sample: b.is_sample, as_of: b.as_of, lists, taxa, entries, swaps_by_state: swapsByState, missing_lists: (b.missing_lists ?? {}) as Record<string, MissingList[]>, ...(b.name_only ? { name_only: b.name_only } : {}), ...(b.shop_names ? { shop_names: b.shop_names as ShopTable } : {}) };
}

export function expandBundle(input: unknown): ExtData {
  const raw: unknown = typeof input === "string" ? JSON.parse(input) : input; // the build ships the file as text (faster than a JS object)
  const c = raw as Partial<CompactBundle>;
  if (c && c.v === 2 && Array.isArray(c.entries)) {
    const lists = c.lists!;
    const taxa: Taxon[] = c.taxa!.map(([usda_symbol, accepted_name, synonyms, common_names, native_states]) => ({ usda_symbol, accepted_name, synonyms, common_names, growth_habit: "", native_states }));
    const entries: ListEntry[] = c.entries.map(([usda_symbol, li, effect, listedAs, limits, varietyOnly, quote, where, genus, notFor, quoteUrl, watch]) => {
      const [state, list_kind, list_name, source_url, as_of, read_on] = lists[li];
      const e: ListEntry = { usda_symbol, state, list_kind, list_name, source_url, as_of };
      if (read_on) e.read_on = read_on;
      if (effect) e.legal_effect = effect;
      if (listedAs) e.listed_as = listedAs;
      if (limits) e.limits = limits;
      if (varietyOnly) e.variety_only = true;
      if (quote) e.sale_quote = quote;
      if (where) e.sale_quote_where = where;
      if (genus === 1) e.genus_wide = true;
      else if (genus) e.one_kind = String(genus);
      if (notFor) e.not_for = notFor;
      if (quoteUrl) e.sale_quote_url = quoteUrl;
      if (watch) e.watch = true;
      return e;
    });
    return { bundle: { is_sample: !!c.is_sample, as_of: c.as_of!, taxa, entries, swaps: [], missing_lists: c.missing_lists, ...(c.name_only ? { name_only: c.name_only } : {}), ...(c.shop_names ? { shop_names: c.shop_names } : {}) }, swapsByState: c.swaps_by_state ?? {} };
  }
  // A plain DataBundle (older builds, tests). It comes from this repo's own build, so only the shape is checked.
  const b = raw as DataBundle;
  if (!b || !Array.isArray(b.taxa) || !Array.isArray(b.entries)) throw new Error("Bad Seed: the data file is missing or broken.");
  return { bundle: b, swapsByState: {} };
}
