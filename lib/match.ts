import type { DataBundle, NameMatch, Taxon } from "./schema";
import { normalizeKey } from "./clean";

export interface NameIndex {
  byKey: Map<string, { taxon: Taxon; how: "exact" | "synonym" }[]>;
}

export function buildIndex(taxa: Taxon[]): NameIndex {
  const byKey: NameIndex["byKey"] = new Map();
  const add = (key: string, taxon: Taxon, how: "exact" | "synonym") => {
    if (!key) return;
    const list = byKey.get(key) ?? [];
    if (!list.some((x) => x.taxon.usda_symbol === taxon.usda_symbol)) list.push({ taxon, how });
    byKey.set(key, list);
  };
  for (const t of taxa) {
    add(normalizeKey(t.accepted_name), t, "exact");
    for (const s of t.synonyms) add(normalizeKey(s), t, "synonym");
    for (const c of t.common_names) add(normalizeKey(c), t, "exact");
  }
  return { byKey };
}

/** Code decides the match. More than one candidate, or none → no match (never a guess). */
export function matchName(input: string, index: NameIndex): NameMatch {
  const hits = index.byKey.get(normalizeKey(input)) ?? [];
  if (hits.length === 1) {
    const { taxon, how } = hits[0];
    return {
      input_text: input,
      proposed_name: taxon.accepted_name,
      usda_symbol: taxon.usda_symbol,
      how,
      confidence_note: how === "exact" ? "Name matches exactly." : "Matched an older or alternate name.",
    };
  }
  return {
    input_text: input,
    proposed_name: "",
    usda_symbol: null,
    how: "none",
    confidence_note: hits.length > 1 ? "The name fits more than one plant." : "No plant with that name in my data.",
  };
}

export function indexFor(bundle: DataBundle): NameIndex {
  return buildIndex(bundle.taxa);
}
