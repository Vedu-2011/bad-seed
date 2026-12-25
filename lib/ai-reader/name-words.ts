/**
 * Does the title really hold a name of this plant? A title is a stranger's text, and it could talk the AI into naming any plant. So code looks
 * for a word that names it: the genus in its Latin name, the naming word of an everyday name in that genus ("maple", "kudzu"), or a whole
 * everyday name ("butterfly bush"). A describing word ("Japanese", "old", "with") never counts.
 */
import { matchName, type NameIndex } from "../match";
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
  return s.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= MIN_LETTERS).map((w) => (w.length > 4 ? w.replace(/(?:ies|y)$/, "i").replace(/sses$/, "ss").replace(/([^s])s$/, "$1") : w));
}
const latinGenus = (name: string): string => name.replace(/^[×x]\s*/, "").split(" ")[0];
const genusOf = (t: Taxon): string => latinGenus(t.accepted_name).toLowerCase();

/** Some names are written backwards ("knapweed, spotted"). This turns them around, so the naming word is the last one. */
const forwards = (name: string): string => { const at = name.indexOf(","); return at < 0 ? name : `${name.slice(at + 1)} ${name.slice(0, at)}`; };

interface Words { naming: Map<string, Set<string>>; genera: Map<string, Set<string>>; known: Set<string> }
const kept = new WeakMap<NameIndex, Words>();
function nameWords(index: NameIndex): Words {
  const old = kept.get(index);
  if (old) return old;
  const naming = new Map<string, Set<string>>(), genera = new Map<string, Set<string>>(), known = new Set<string>();
  const add = (map: Map<string, Set<string>>, key: string, value: string) => { map.set(key, (map.get(key) ?? new Set<string>()).add(value)); };
  for (const t of index.bySymbol.values()) for (const name of t.common_names) {
    const words = wordsOf(forwards(name)), last = words.at(-1);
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

/** Two words that stand side by side in the title, also as one: "butter cup". A comma or a bracket between them keeps them apart. */
const gluedPairs = (words: string): string[] => words.split(/[^\p{L}\p{M}\s'’-]+/u).map(wordsOf).flatMap((part) => part.slice(1).map((w, i) => part[i] + w));

/** `words` is the part of the title the AI says it read the plant's name from. */
export function holdsNameOf(words: string, taxon: Taxon, index: NameIndex): boolean {
  const { naming, genera, known } = nameWords(index), read = wordsOf(words), glued = new Set([...read, ...gluedPairs(words)]);
  const latin = [taxon.accepted_name, ...taxon.synonyms].map(latinGenus).flatMap(wordsOf);
  const everyday = [...(naming.get(genusOf(taxon)) ?? [])].filter((w) => (genera.get(w)?.size ?? 0) <= COMMON_WORD_GENERA);
  // A slip only counts in a word that isn't a word of some plant's name itself.
  const odd = read.filter((w) => !known.has(w) && !ORDINARY.has(w));
  if ([...latin, ...everyday].some((w) => glued.has(w) || odd.some((r) => oneSlip(r, w)))) return true;
  const line = ` ${read.join(" ")} `;
  return taxon.common_names.flatMap((n) => [wordsOf(n), wordsOf(forwards(n))]).some((n) => n.length > 1 && line.includes(` ${n.join(" ")} `));
}

/** USDA symbols of the plants that are on a list in any state. */
export type Listed = ReadonlySet<string>;
interface ListedName { words: string[]; taxon: Taxon }
const listedKept = new WeakMap<Listed, Map<string, ListedName[]>>();
/** Every name of the plants my lists carry, by its first word. */
function listedByFirstWord(index: NameIndex, listed: Listed): Map<string, ListedName[]> {
  const old = listedKept.get(listed);
  if (old) return old;
  const made = new Map<string, ListedName[]>();
  for (const symbol of listed) {
    const taxon = index.bySymbol.get(symbol);
    if (!taxon) continue;
    for (const name of [taxon.accepted_name, ...taxon.synonyms, ...taxon.common_names, ...taxon.common_names.map(forwards)]) {
      const words = wordsOf(name);
      if (words.length > 1 || (words.length === 1 && !ORDINARY.has(words[0]))) made.set(words[0], [...(made.get(words[0]) ?? []), { words, taxon }]);
    }
  }
  listedKept.set(listed, made);
  return made;
}

const latinNames = (t: Taxon): string[][] => [t.accepted_name, ...t.synonyms].map(wordsOf).filter((w) => w.length > 1);
const RANKS = new Set(["var", "ssp", "subsp", "variet", "varieti", "form", "forma"]);
const under = (name: string, group: string): boolean => name.startsWith(`${group} `);
/** True when my own reader takes the text for a listed plant that isn't this one or a kind of it, or can't choose and one of the choices is such a plant. */
export function readsAsListed(text: string, plant: Taxon, index: NameIndex, listed: Listed): boolean {
  const { usda_symbol, candidates = [] } = matchName(text, index);
  return [usda_symbol, ...candidates].some((s) => {
    const other = s && s !== plant.usda_symbol && listed.has(s) ? index.bySymbol.get(s) : undefined;
    return other !== undefined && !under(other.accepted_name, plant.accepted_name);
  });
}

/**
 * True when the title holds a whole name of a plant on my lists, in any word order, and the AI says it is some other plant. The AI may never talk
 * a warning away, so then the answer stays as it was. That also goes for a name both plants share, because the title doesn't say which one it is;
 * only the current Latin name of the AI's plant settles that. A longer name of the AI's plant around it is fine ("eastern burning bush"), and so
 * is its full Latin name when both plants are in one genus ("Butterfly bush, Buddleja alternifolia").
 */
export function namesListedOther(title: string, plant: Taxon, index: NameIndex, listed: Listed): boolean {
  if (readsAsListed(title, plant, index, listed)) return true;
  const byFirst = listedByFirstWord(index, listed), { known } = nameWords(index), read = wordsOf(title);
  const same = (typed: string, word: string) => typed === word || (!known.has(typed) && oneSlip(typed, word));
  const at = (words: string[], from: number) => from + words.length <= read.length && words.every((w, i) => same(read[from + i], w));
  const latin = latinNames(plant), current = wordsOf(plant.accepted_name).join(" ");
  const own = [...latin, ...plant.common_names.flatMap((n) => [wordsOf(n), wordsOf(forwards(n))])].flatMap((words) =>
    read.flatMap((_, from) => (words.length && at(words, from) ? [read.slice(from, from + words.length).map((__, i) => from + i)] : [])));
  /** Every word of the name is in the title, outside a longer name of the AI's own plant that already holds them all. */
  const holds = (words: string[]): boolean => {
    const covered = new Set(own.filter((o) => o.length > words.length && words.every((w) => o.some((i) => same(read[i], w)))).flat());
    return words.every((w) => read.some((typed, i) => !covered.has(i) && same(typed, w)));
  };
  const latinInTitle = latin.some((words) => read.some((_, from) => at(words, from)));
  const isOther = ({ words, taxon }: ListedName): boolean => {
    if (taxon.usda_symbol === plant.usda_symbol || !holds(words)) return false;
    const itsOwn = (name: string[]) => name.join(" ") === current && current !== wordsOf(taxon.accepted_name).join(" ");
    if (itsOwn(words)) return false;
    const kindOfListed = under(plant.accepted_name, taxon.accepted_name);
    if (under(taxon.accepted_name, plant.accepted_name)) return false; // the verdict already says the list names some kinds of it
    if (latinInTitle && !kindOfListed && genusOf(taxon) === genusOf(plant)) return latinNames(taxon).some((name) => !itsOwn(name) && holds(name));
    if (!kindOfListed) return true;
    // A kind of a listed plant. The verdict covers it, but some lists leave a kind out, so the title must say which kind it is.
    const kind = wordsOf(plant.accepted_name).slice(2).filter((w) => !RANKS.has(w));
    return kind.length > 0 && !kind.some((w) => read.includes(w));
  };
  const firsts = new Set(read.flatMap((typed) => (known.has(typed) || typed.length < TYPO_LETTERS ? [typed] : [...byFirst.keys()].filter((w) => same(typed, w)))));
  return [...firsts].flatMap((w) => byFirst.get(w) ?? []).some(isOther);
}
