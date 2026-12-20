import type { DataBundle, NameMatch, Taxon } from "./schema";
import { normalizeKey } from "./clean";

type How = "exact" | "synonym";
type Kind = "accepted" | "common" | "synonym";
export interface NameIndex {
  byKey: Map<string, Hit[]>;
  /** scientific names only (accepted + synonyms), for the "first two words" rescue */
  sciKeys: Set<string>;
  bySymbol: Map<string, Taxon>;
}

/** Name-only plants (not on any list) as [symbol, accepted, synonyms, common names]. */
interface Hit { taxon: Taxon; how: How; kind: Kind }

export type NameOnly = [string, string, string[], string[]];

export function buildIndex(taxa: Taxon[], extra: NameOnly[] = []): NameIndex {
  const byKey: NameIndex["byKey"] = new Map();
  const sciKeys = new Set<string>();
  const bySymbol = new Map<string, Taxon>();
  const add = (key: string, taxon: Taxon, kind: Kind) => {
    if (!key) return;
    const list = byKey.get(key) ?? [];
    if (!list.some((x) => x.taxon.usda_symbol === taxon.usda_symbol)) list.push({ taxon, how: kind === "synonym" ? "synonym" : "exact", kind });
    byKey.set(key, list);
  };
  const all = [
    ...taxa,
    ...extra.map(([usda_symbol, accepted_name, synonyms, common_names]) => ({ usda_symbol, accepted_name, synonyms, common_names, growth_habit: "", native_states: [] })),
  ];
  for (const t of all) {
    if (bySymbol.has(t.usda_symbol)) continue;
    bySymbol.set(t.usda_symbol, t);
    const acc = normalizeKey(t.accepted_name);
    add(acc, t, "accepted");
    sciKeys.add(acc);
    for (const s of t.synonyms) { const k = normalizeKey(s); add(k, t, "synonym"); sciKeys.add(k); }
    for (const c of t.common_names) add(normalizeKey(c), t, "common");
  }
  return { byKey, sciKeys, bySymbol };
}

/**
 * A common name often covers a species and its own varieties (California poppy → the species + 2 varieties).
 * If one hit is a species and every other hit is a variety or subspecies OF it, that species is the answer.
 */
function speciesOf(hits: Hit[]) {
  for (const h of hits) {
    const base = h.taxon.accepted_name.toLowerCase();
    if (hits.every((o) => o === h || o.taxon.accepted_name.toLowerCase().startsWith(base + " "))) return h;
  }
  return null;
}

const QUOTED = /['‘’"“”][^'‘’"“”]{1,40}['‘’"“”]/g;

function lookup(key: string, index: NameIndex) {
  const hits = index.byKey.get(key) ?? [];
  if (hits.length <= 1) return { hit: hits[0] ?? null, many: false };
  // A current (accepted) scientific name beats old names and common names that happen to be spelled the same.
  const accepted = hits.filter((h) => h.kind === "accepted");
  if (accepted.length === 1) return { hit: accepted[0], many: false };
  const sp = speciesOf(hits);
  return { hit: sp, many: !sp };
}

/** Code decides the match. More than one candidate, or none → no match (never a guess). */
export function matchName(input: string, index: NameIndex): NameMatch {
  const keys = [normalizeKey(input), normalizeKey(input.replace(QUOTED, " "))];
  const words = keys[1].split(" ");
  if (words.length > 2 && index.sciKeys.has(words.slice(0, 2).join(" "))) keys.push(words.slice(0, 2).join(" ")); // "Buddleja davidii Black Knight"
  let many = false;
  for (const key of keys) {
    const r = lookup(key, index);
    many ||= r.many;
    if (r.hit) {
      const { taxon, how } = r.hit;
      return {
        input_text: input, proposed_name: taxon.accepted_name, usda_symbol: taxon.usda_symbol, how,
        confidence_note: how === "exact" ? "Name matches exactly." : "Matched an older or alternate name.",
      };
    }
  }
  const tail = tailMatch(words, input.replace(QUOTED, " ").trim().split(/\s+/), index);
  if (tail) return { input_text: input, ...tail };
  return {
    input_text: input, proposed_name: "", usda_symbol: null, how: "none",
    confidence_note: many ? "That name fits more than one plant, so I won't guess." : "I couldn't find a plant with that name in my data.",
  };
}

const MAX_VARIETY_WORDS = 3;
/**
 * Shop titles often put a trade name before the plant type: "Pink Cascade Butterfly Bush".
 * If the last 2+ words are a COMMON name for exactly one plant and at most 3 words come before it, check that plant
 * and keep the leading words as the variety. The verdict then says the variety was not checked (see verdict.ts).
 */
function tailMatch(words: string[], typed: string[], index: NameIndex): Omit<NameMatch, "input_text"> | null {
  for (let start = 1; start <= Math.min(MAX_VARIETY_WORDS, words.length - 2); start++) {
    const key = words.slice(start).join(" ");
    const r = lookup(key, index);
    if (r.hit && r.hit.kind === "common") {
      // Keep the shopper's own spelling when the words line up one to one.
      const shown = typed.length === words.length ? typed : words;
      const variety = shown.slice(0, start).join(" ");
      const plantType = shown.slice(start).join(" ").toLowerCase();
      return {
        proposed_name: r.hit.taxon.accepted_name, usda_symbol: r.hit.taxon.usda_symbol, how: "exact", variety_text: variety,
        confidence_note: `I read “${variety}” as a variety name and checked the plant type, ${plantType}.`,
      };
    }
    if (r.many) return null; // the plant type itself is ambiguous: don't guess
  }
  return null;
}

const cache = new WeakMap<DataBundle, NameIndex>();
export function indexFor(bundle: DataBundle, extra?: NameOnly[]): NameIndex {
  if (extra) return buildIndex(bundle.taxa, extra);
  const hit = cache.get(bundle);
  if (hit) return hit;
  const idx = buildIndex(bundle.taxa);
  cache.set(bundle, idx);
  return idx;
}
