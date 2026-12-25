/**
 * Does the title really hold a name of this plant? A title is a stranger's text, and it could talk the AI into naming any plant. So code looks
 * for a word of the plant's own names, or of a plant in the same genus ("maple", "kudzu"), and not just a word like "red", "vine" or "tree".
 */
import type { NameIndex } from "../match";
import type { Taxon } from "../schema";

/** A word used in the names of more genera than this ("red", "tree") says nothing about which plant it is. */
export const COMMON_WORD_GENERA = 25;
const MIN_LETTERS = 3, TYPO_LETTERS = 5;

export const wordsOf = (s: string): string[] =>
  s.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= MIN_LETTERS).map((w) => (w.length > 4 ? w.replace(/(?:ies|y)$/, "i").replace(/([^s])s$/, "$1") : w));
const latinGenus = (name: string): string => name.replace(/^[×x]\s*/, "").split(" ")[0];
const genusOf = (t: Taxon): string => latinGenus(t.accepted_name).toLowerCase();
/** The genus of a Latin name, never its second word: "montana" is in the names of many unrelated plants. */
const namesOf = (t: Taxon): string[] => [...[t.accepted_name, ...t.synonyms].map(latinGenus), ...t.common_names];

const kept = new WeakMap<NameIndex, { ofGenus: Map<string, Set<string>>; genera: Map<string, number> }>();
function genusWords(index: NameIndex) {
  const old = kept.get(index);
  if (old) return old;
  const ofGenus = new Map<string, Set<string>>(), genera = new Map<string, number>();
  for (const t of index.bySymbol.values()) {
    const genus = genusOf(t), words = ofGenus.get(genus) ?? new Set<string>();
    for (const w of namesOf(t).flatMap(wordsOf)) if (!words.has(w)) { words.add(w); genera.set(w, (genera.get(w) ?? 0) + 1); }
    ofGenus.set(genus, words);
  }
  const made = { ofGenus, genera };
  kept.set(index, made);
  return made;
}

/** One letter added, left out, or changed, in a long word. */
export function oneSlip(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < TYPO_LETTERS || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/** `words` is the part of the title the AI says it read the plant's name from. */
export function holdsNameOf(words: string, taxon: Taxon, index: NameIndex): boolean {
  const { ofGenus, genera } = genusWords(index), read = wordsOf(words), glued = new Set([...read, ...read.slice(1).map((w, i) => read[i] + w)]);
  const telling = [...(ofGenus.get(genusOf(taxon)) ?? [])].filter((w) => (genera.get(w) ?? 0) <= COMMON_WORD_GENERA);
  if (telling.some((w) => glued.has(w) || read.some((r) => oneSlip(r, w)))) return true;
  // A whole everyday name made of plain words ("butterfly bush") counts too.
  const line = ` ${read.join(" ")} `;
  return taxon.common_names.map(wordsOf).some((n) => n.length > 1 && line.includes(` ${n.join(" ")} `));
}
