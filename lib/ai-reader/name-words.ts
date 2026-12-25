/**
 * Does the title really hold a name of this plant? A title is a stranger's text, and it could talk the AI into naming any plant. So code looks
 * for a word that names it: the genus in its Latin name, the naming word of an everyday name in that genus ("maple", "kudzu"), or a whole
 * everyday name ("butterfly bush"). A describing word ("Japanese", "old", "with") never counts.
 */
import type { NameIndex } from "../match";
import type { Taxon } from "../schema";

/** A naming word used in more genera than this ("grass", "lily") says nothing about which plant it is. */
export const COMMON_WORD_GENERA = 15;
const MIN_LETTERS = 3, TYPO_LETTERS = 6;

/** Last words of everyday names that are also ordinary words or shop words. They count only inside the whole name: "red shrub" names nothing. */
const ORDINARY = new Set(`annual california chicken climber cream dwarf ground horse house hummingbird native norway pearl penny river rock smooth wild
apron ball balm basket beard beauty bell bill bird bit black blue board bonnet bottle bouquet bower box breath breeches brush bush button calico candle candlestick
cap claw club cluster coat coffee color comb common complex corn cotton creeper cross crown cup curse cushion delight ear ears earth egg eggs evergreen everlasting exotic eye eyes feather field finger fire
fivespot flag flame flower foot forb friend fruit garden giant glass globe glory gloss glossy glove gold golden green gum hair hand hat head heart hearts hedge herb hood hybrid jack jacket japanese jump kiss knot
lace ladder lady lamp lantern leaf leaves light love man mat meadow milk miller mint minute mirror mist mix moon morning mother mountain mouth nail needle nest nightcap noon not nut orange paint paper
perennial pillow pincushion pink pipe plant pleasure plume pod powder prairie pride puff purple purse queen rainbow red ribbon ring robin rocket rod root rope rubber sage scale seed shield shoe shower shrub silver
slipper snow snowball snowflake soap soldier spear spider spike spp spring star stem stick stock stone summer sun sunbonnet sweet sword tail tear texas thorn thread tongue tooth top torch tree trumpet turf
variety varieties velvet vine wand water wax weed wheel white wick wing winter wood wool wreath yellow`.split(/\s+/).flatMap((w) => wordsOf(w)));

export function wordsOf(s: string): string[] {
  return s.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= MIN_LETTERS).map((w) => (w.length > 4 ? w.replace(/(?:ies|y)$/, "i").replace(/([^s])s$/, "$1") : w));
}
const latinGenus = (name: string): string => name.replace(/^[×x]\s*/, "").split(" ")[0];
const genusOf = (t: Taxon): string => latinGenus(t.accepted_name).toLowerCase();

interface Words { naming: Map<string, Set<string>>; genera: Map<string, Set<string>>; known: Set<string> }
const kept = new WeakMap<NameIndex, Words>();
function nameWords(index: NameIndex): Words {
  const old = kept.get(index);
  if (old) return old;
  const naming = new Map<string, Set<string>>(), genera = new Map<string, Set<string>>(), known = new Set<string>();
  const add = (map: Map<string, Set<string>>, key: string, value: string) => { map.set(key, (map.get(key) ?? new Set<string>()).add(value)); };
  for (const t of index.bySymbol.values()) for (const name of t.common_names) {
    const words = wordsOf(name), last = words.at(-1);
    for (const w of words) known.add(w);
    if (last && !ORDINARY.has(last)) { add(naming, genusOf(t), last); add(genera, last, genusOf(t)); }
  }
  const made = { naming, genera, known };
  kept.set(index, made);
  return made;
}

/** One letter added, left out, or changed inside a long word. */
export function oneSlip(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < TYPO_LETTERS || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/** `words` is the part of the title the AI says it read the plant's name from. */
export function holdsNameOf(words: string, taxon: Taxon, index: NameIndex): boolean {
  const { naming, genera, known } = nameWords(index), read = wordsOf(words), glued = new Set([...read, ...read.slice(1).map((w, i) => read[i] + w)]);
  const latin = [taxon.accepted_name, ...taxon.synonyms].map(latinGenus).flatMap(wordsOf);
  const everyday = [...(naming.get(genusOf(taxon)) ?? [])].filter((w) => (genera.get(w)?.size ?? 0) <= COMMON_WORD_GENERA);
  // A slip only counts in a word that isn't a word of some plant's name itself.
  const odd = read.filter((w) => !known.has(w) && !ORDINARY.has(w));
  if ([...latin, ...everyday].some((w) => glued.has(w) || odd.some((r) => oneSlip(r, w)))) return true;
  const line = ` ${read.join(" ")} `;
  return taxon.common_names.map(wordsOf).some((n) => n.length > 1 && line.includes(` ${n.join(" ")} `));
}
