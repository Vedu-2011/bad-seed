/**
 * Does the title really hold a name of this plant? A title is a stranger's text, and it could talk the AI into naming any plant. So code looks
 * for a word that names it: the genus in its Latin name, the naming word of an everyday name in that genus ("maple", "kudzu"), or a whole
 * everyday name ("butterfly bush"). A describing word ("Japanese", "old", "with") never counts.
 */
import { normalizeKey } from "../clean";
import { matchName, sharedNameKin, type NameIndex } from "../match";
import type { Taxon } from "../schema";

/** A naming word used in more genera than this ("grass", "lily") says nothing about which plant it is. */
export const COMMON_WORD_GENERA = 15;
const MIN_LETTERS = 3, TYPO_LETTERS = 6;

export const plainLetters = (s: string): string => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/(\p{L}{3})['’]s(?!\p{L})/gu, "$1").replace(/['’]/g, "");
/** One plant or many: "bushes", "elms" and "lilies" come out the same as "bush", "elm" and "lily". "Ladys" is "lady's" without its mark. */
export const single = (w: string): string => (w.length < 4 ? w : w.replace(/(?:ies|y|(?<=.{3})ys)$/, "i").replace(/(ss|sh|ch|x|z|to)es$/, "$1").replace(/([^s])s$/, "$1"));

/** Last words of everyday names that are also ordinary words or shop words. They count only inside the whole name: "red shrub" names nothing. */
export const ORDINARY = new Set(`annual california chicken climber cream dwarf ground horse house hummingbird native norway pearl penny river rock smooth wild
apron ball balm basket beard beauty bell bill bird bit black blue board bonnet bottle bouquet bower box breath breeches brush bush button calico candle candlestick
cap claw club cluster coat coffee color comb common complex corn cotton creeper cross crown cup curse cushion delight ear ears earth egg eggs evergreen everlasting exotic eye eyes feather field finger fire
fivespot flag flame flower foot forb friend fruit garden giant glass globe glory gloss glossy glove gold golden green gum hair hand hat head heart hearts hedge herb hood hybrid jack jacket japanese jump kiss knot
lace ladder lady lamp lantern leaf leaves light love man mat meadow milk miller mint minute mirror mist mix moon morning mother mountain mouth nail needle nest nightcap noon not nut orange paint paper
perennial pillow pincushion pink pipe plant pleasure plume pod powder prairie pride puff purple purse queen rainbow red ribbon ring robin rocket rod root rope rubber sage scale seed shield shoe shower shrub silver
slipper snow snowball snowflake soap soldier spear spider spike spp spring star stem stick stock stone summer sun sunbonnet sweet sword tail tear texas thorn thread tongue tooth top torch tree trumpet turf
variety varieties velvet vine wand water wax weed wheel white wick wing winter wood wool wreath yellow`.split(/\s+/).flatMap((w) => wordsOf(w)));

export function wordsOf(s: string): string[] {
  return plainLetters(s).split(/[^\p{L}]+/u).filter((w) => w.length >= MIN_LETTERS).map(single);
}
const latinGenus = (name: string): string => name.replace(/^[×x]\s*/, "").split(" ")[0];
const genusOf = (t: Taxon): string => latinGenus(t.accepted_name).toLowerCase();

/** Some names are written backwards ("knapweed, spotted"). This turns them around, so the naming word is the last one. */
export const forwards = (name: string): string => { const at = name.indexOf(","); return at < 0 ? name : `${name.slice(at + 1)} ${name.slice(0, at)}`; };

export interface Words { naming: Map<string, Set<string>>; genera: Map<string, Set<string>>; known: Set<string> }
const kept = new WeakMap<NameIndex, Words>();
export function nameWords(index: NameIndex): Words {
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

const stem = (w: string): string => w.replace(/(?:us|um|is|ae|ii|[aeiu])$/, "");
/** One Latin word with a slip or another ending: "japonica" and "japonicum". "Macro" (large) and "micro" (small) are two words. */
export const sameLatin = (a: string, b: string): boolean => a === b || (oneSlip(a, b) && !(/^m[ai]cro/.test(a) && /^m[ai]cro/.test(b) && a[1] !== b[1])) || (stem(a).length > 3 && stem(a) === stem(b));

/** The parts of a title between commas, brackets, numbers and lone dashes. Words in two parts don't make one name: "rope knot, weed puller". */
const partsOf = (words: string): string[] => words.replace(/(^|\s)-+(?=\s|$)|-{2,}/g, "|").split(/[^\p{L}\p{M}\s'’-]+/u);
/** Two words that stand side by side in one part, also as one: "butter cup". */
const gluedPairs = (part: string[]): string[] => part.slice(1).map((w, i) => part[i] + w);

/** `words` is the part of the title the AI says it read the plant's name from, with the title's own commas and dashes. */
export function holdsNameOf(words: string, taxon: Taxon, index: NameIndex): boolean {
  const { naming, genera, known } = nameWords(index), read = wordsOf(words), parts = partsOf(words).map(wordsOf), glued = new Set([...read, ...parts.flatMap(gluedPairs)]);
  // An old name's genus counts only with its own species word: "Hedera" alone isn't Virginia creeper, which was once Hedera quinquefolia.
  const itsOld = (name: string) => latinGenus(name).toLowerCase() === genusOf(taxon) || wordsOf(name).slice(1).some((w) => read.includes(w));
  const latin = [taxon.accepted_name, ...taxon.synonyms.filter(itsOld)].map(latinGenus).flatMap(wordsOf);
  const everyday = [...(naming.get(genusOf(taxon)) ?? [])].filter((w) => (genera.get(w)?.size ?? 0) <= COMMON_WORD_GENERA);
  // A slip only counts in a word that isn't a word of some plant's name itself.
  const odd = read.filter((w) => !known.has(w) && !ORDINARY.has(w));
  if ([...latin, ...everyday].some((w) => glued.has(w) || odd.some((r) => oneSlip(r, w)))) return true;
  const has = (part: string[], name: string[]): boolean => name.length > 1 && ` ${part.join(" ")} `.includes(` ${name.join(" ")} `);
  // Only a name that is written backwards has a comma of its own ("knapweed, spotted").
  return taxon.common_names.some((n) => parts.some((p) => has(p, wordsOf(n)) || has(p, wordsOf(forwards(n)))) || (n.includes(",") && has(read, wordsOf(n))));
}

/** USDA symbols of the plants that are on a list in any state. */
export type Listed = ReadonlySet<string>;
const wideKept = new WeakMap<Listed, ReadonlySet<string>>();
/** The listed plants and every kind below them. A list that names a species covers its kinds, and one that names a genus its species, so their own names and old names count as listed too. */
function withKinds(index: NameIndex, listed: Listed): ReadonlySet<string> {
  const old = wideKept.get(listed);
  if (old) return old;
  const groups = new Set([...listed].flatMap((s) => index.bySymbol.get(s)?.accepted_name ?? []));
  const isBelow = (name: string): boolean => { const words = name.split(" "); return words.some((_, i) => i > 0 && groups.has(words.slice(0, i).join(" "))); };
  // The listed plants come last: where two names have the same letters ("burningbush", "Burning Bush"), the list's own spelling counts.
  const made = new Set([...[...index.bySymbol.values()].filter((t) => isBelow(t.accepted_name) && !listed.has(t.usda_symbol)).map((t) => t.usda_symbol), ...listed]);
  wideKept.set(listed, made);
  return made;
}
interface ListedName { words: string[]; taxon: Taxon }
const listedKept = new WeakMap<Listed, Map<string, ListedName[]>>();
/** Every name of the plants my lists carry, by its first word. */
function listedByFirstWord(index: NameIndex, listed: Listed): Map<string, ListedName[]> {
  const old = listedKept.get(listed);
  if (old) return old;
  const made = new Map<string, ListedName[]>();
  for (const symbol of withKinds(index, listed)) {
    const taxon = index.bySymbol.get(symbol);
    if (!taxon) continue;
    for (const name of [taxon.accepted_name, ...taxon.synonyms, ...taxon.common_names, ...taxon.common_names.map(forwards)]) {
      const words = bareWords(name);
      if (words.length > 1 || (words.length === 1 && !ORDINARY.has(words[0]))) made.set(words[0], [...(made.get(words[0]) ?? []), { words, taxon }]);
    }
  }
  listedKept.set(listed, made);
  return made;
}

const has = (words: string[], name: string[]): boolean => ` ${words.join(" ")} `.includes(` ${name.join(" ")} `);
const MIN_GLUED = 7, MAX_RUN = 6;
const lettersOf = (name: string): string => plainLetters(name).replace(/[^\p{L}]+/gu, "");
const gluedKept = new WeakMap<Listed, Map<string, string>>();
/** Every name of the plants my lists carry as one run of letters: "treeofheaven" → "tree of heaven". */
function gluedNames(index: NameIndex, listed: Listed): Map<string, string> {
  const old = gluedKept.get(listed);
  if (old) return old;
  const names = [...withKinds(index, listed)].flatMap((s) => { const t = index.bySymbol.get(s); return t ? [t.accepted_name, ...t.synonyms, ...t.common_names, ...t.common_names.map(forwards)] : []; });
  const made = new Map(names.filter((n) => wordsOf(n).length > 1 || !ORDINARY.has(wordsOf(n)[0])).map((n) => [lettersOf(n), n] as const).filter(([run]) => run.length >= MIN_GLUED));
  gluedKept.set(listed, made);
  return made;
}
/** Names of listed plants whose spaces were moved or left out: "Treeofheaven", "velve tleaf", "Burningbushshrub". */
function gluedInTitle(title: string, index: NameIndex, listed: Listed): string[][] {
  const { known } = nameWords(index), names = gluedNames(index, listed), typed = plainLetters(title).split(/[^\p{L}]+/u).filter(Boolean);
  const found = new Set<string>();
  for (let from = 0; from < typed.length; from++) for (let n = 1; n <= MAX_RUN && from + n <= typed.length; n++) {
    const run = typed.slice(from, from + n).join(""), name = names.get(run) ?? names.get(run.replace(/(?:es|s)$/, "")) ?? names.get(run.replace(/s$/, ""));
    if (name) found.add(name);
  }
  // A long word that is in no plant's name may hide one inside it.
  for (const word of typed) if (word.length > MIN_GLUED && !known.has(single(word))) for (const [run, name] of names) if (run.length > MIN_GLUED && word.includes(run)) found.add(name);
  return [...found].map(wordsOf).filter((words) => words.length > 0);
}

/** "Var.", "ssp." and "subspecies" say what kind of name follows, and shops write them in many ways or leave them out, so they count for nothing. */
const RANKS = new Set(["var", "ssp", "subsp", "subspec", "subvar", "varieta", "variety", "varieties", "subspecies", "form", "forma"].map(single));
const bareWords = (name: string): string[] => { const words = wordsOf(name), bare = words.filter((w) => !RANKS.has(w)); return bare.length ? bare : words; };
const latinNames = (t: Taxon): string[][] => [t.accepted_name, ...t.synonyms].map(bareWords).filter((w) => w.length > 1);
/** The last word of a kind's own Latin name: "lanceolata" in "Prunella vulgaris subsp. lanceolata". */
const kindWord = (t: Taxon): string | undefined => { const words = bareWords(t.accepted_name.replace(/[×✕]/g, " ")); return / (?:var|subsp|ssp|f)\. /.test(t.accepted_name) ? words.at(-1) : undefined; };
/** Letters stuck to the end of a name, like a mark's or a footnote's: "maplesm". */
const stuckOn = (typed: string, word: string): boolean => typed.startsWith(word) && (word.length > 4 ? typed.length <= word.length + 2 : /^(?:tm|sm|r|c)$/.test(typed.slice(word.length)));
const under = (name: string, group: string): boolean => name.startsWith(`${group} `);
/** True when my own reader takes the text for a listed plant that isn't this one or a kind of it, or can't choose and one of the choices is such a plant. */
export function readsAsListed(text: string, plant: Taxon, index: NameIndex, listed: Listed): boolean {
  const { usda_symbol, candidates = [] } = matchName(text, index), wide = withKinds(index, listed);
  return [usda_symbol, ...candidates, ...sharedNameKin(candidates, text, index)].some((s) => {
    const other = s && s !== plant.usda_symbol && wide.has(s) ? index.bySymbol.get(s) : undefined;
    return other !== undefined && !under(other.accepted_name, plant.accepted_name);
  });
}

const MAX_SHARED = 4;
const sharedKept = new WeakMap<Listed, Map<string, Taxon[]>>();
/** When several plants go by this name: the listed ones among them ("umbrella tree"), and those whose longer everyday name ends with it ("yellow loosestrife" → creeping yellow loosestrife). */
function listedBehind(name: string, index: NameIndex, listed: Listed): Taxon[] {
  const kept = sharedKept.get(listed) ?? new Map<string, Taxon[]>();
  sharedKept.set(listed, kept);
  const old = kept.get(name);
  if (old) return old;
  const wide = withKinds(index, listed), hits = index.byKey.get(name) ?? [];
  const found = hits.length < 2 ? [] : [...hits.filter((h) => h.kind === "common" && wide.has(h.taxon.usda_symbol)).map((h) => h.taxon), ...sharedNameKin(matchName(name, index).candidates ?? [], name, index)
    .flatMap((s) => index.bySymbol.get(s) ?? []).filter((t) => wide.has(t.usda_symbol) && t.common_names.some((c) => normalizeKey(c).endsWith(` ${name}`)))];
  kept.set(name, found);
  return found;
}
/**
 * True when some words side by side are a name that several plants share, and a listed plant goes by it or by a longer name that ends with it: "Healthy Yellow Loosestrife for ponds"
 * may well be the listed creeping yellow loosestrife. A longer name of the AI's own plant around them, or its current Latin name, says which one it is.
 */
function sharesNameWithListed(title: string, plant: Taxon, index: NameIndex, listed: Listed): boolean {
  const typed = plainLetters(title).split(/[^\p{L}]+/u).filter(Boolean), words = typed.map(single);
  if (has(words, bareWords(plant.accepted_name))) return false;
  const own = plant.common_names.flatMap((n) => [bareWords(n), bareWords(forwards(n))]).filter((n) => has(words, n));
  for (let from = 0; from < words.length; from++) for (let n = 2; n <= MAX_SHARED && from + n <= words.length; n++) {
    const run = words.slice(from, from + n);
    if (own.some((o) => o.length > n && has(o, run))) continue;
    // "Iris" is one plant already, so the words count the way they were typed too.
    if ([typed.slice(from, from + n), run].some((name) => listedBehind(name.join(" "), index, listed).some((t) => t.usda_symbol !== plant.usda_symbol && !under(t.accepted_name, plant.accepted_name)))) return true;
  }
  return false;
}

/**
 * True when the title holds a whole name of a plant on my lists, in any word order, and the AI says it is some other plant. The AI may never talk
 * a warning away, so then the answer stays as it was. That also goes for a name both plants share, because the title doesn't say which one it is;
 * only the current Latin name of the AI's plant settles that. A longer name of the AI's plant around it is fine ("eastern burning bush"), and so
 * is its full Latin name when both plants are in one genus and its own names have the same words ("Butterfly bush, Buddleja alternifolia"). "Norway
 * maple, Acer rubrum" has a word that is only the listed plant's, so there the title names two plants.
 */
export function namesListedOther(title: string, plant: Taxon, index: NameIndex, listed: Listed): boolean {
  const plain = asLetters(title);
  return holdsListedOther(title, plant, index, listed) || (plain !== title && holdsListedOther(plain, plant, index, listed));
}
const LOOKS: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "$": "s", "@": "a" };
/** "Burn1ng bush" and "b u r n i n g bush" the way a person reads them. */
const asLetters = (title: string): string => title.replace(/(?<=\p{L})[013457$@](?=\p{L})/gu, (c) => LOOKS[c])
  .replace(/(?<![\p{L}\p{M}])(?:\p{L}[^\p{L}\p{M}\p{N}]+){3,}\p{L}(?![\p{L}\p{M}])/gu, (run) => run.replace(/[^\p{L}]/gu, ""));
function holdsListedOther(title: string, plant: Taxon, index: NameIndex, listed: Listed): boolean {
  if (readsAsListed(title, plant, index, listed)) return true;
  const byFirst = listedByFirstWord(index, listed), { known } = nameWords(index), typedWords = wordsOf(title).filter((w) => !RANKS.has(w));
  if (sharesNameWithListed(title, plant, index, listed)) return true;
  // A listed name with its spaces moved is read as if it was typed right. It goes after the title's own words, so nothing else moves.
  const read = [...typedWords, ...gluedInTitle(title, index, listed).filter((words) => !words.every((w) => typedWords.includes(w))).flat()];
  const same = (typed: string, word: string) => typed === word || (!known.has(typed) && (oneSlip(typed, word) || stuckOn(typed, word)));
  const at = (words: string[], from: number) => from + words.length <= read.length && words.every((w, i) => same(read[from + i], w));
  const latin = latinNames(plant), current = bareWords(plant.accepted_name).join(" ");
  const own = [...latin, ...plant.common_names.flatMap((n) => [bareWords(n), bareWords(forwards(n))])].flatMap((words) =>
    read.flatMap((_, from) => (words.length && at(words, from) ? [read.slice(from, from + words.length).map((__, i) => from + i)] : [])));
  /** Every word of the name is in the title (as often as in the name: "vulgaris vulgaris"), outside a longer name of the AI's own plant that already holds them all. */
  const holds = (words: string[]): boolean => {
    const covered = new Set(own.filter((o) => o.length > words.length && words.every((w) => o.some((i) => same(read[i], w)))).flat());
    return words.every((w) => read.filter((typed, i) => !covered.has(i) && same(typed, w)).length >= words.filter((other) => other === w).length);
  };
  const latinInTitle = latin.some((words) => read.some((_, from) => at(words, from)));
  // "robertianum subsp. robertianum": the kind's word is the species' own word again, so only that word twice, or with its rank in front, says which kind it is.
  const saysKind = (w: string): boolean => {
    const again = bareWords(plant.accepted_name).filter((other) => sameLatin(other, w)).length > 1;
    return again ? typedWords.filter((r) => sameLatin(r, w)).length > 1 || new RegExp(`(?<!\\p{L})(?:var|ssp|subsp|subspecies|variety|varietas|forma?)\\.?\\s+${w}`, "u").test(plainLetters(title)) : typedWords.some((r) => sameLatin(r, w));
  };
  // The AI may not choose between two kinds of one plant when my lists have the other kind and the title doesn't say which one it is.
  // A variety below a listed subspecies is that listed plant too, but the lists only name the subspecies. The AI may not pick one that no list names.
  if (!listed.has(plant.usda_symbol) && [...listed].some((s) => { const t = index.bySymbol.get(s); return t !== undefined && kindWord(t) !== undefined && under(plant.accepted_name, t.accepted_name); })) return true;
  const kind = kindWord(plant), species = bareWords(plant.accepted_name).slice(0, 2).join(" ");
  if (kind && !saysKind(kind) && !plant.common_names.some((n) => has(typedWords, bareWords(n)) && bareWords(n).length > 1)
    && [...listed].some((s) => { const t = s === plant.usda_symbol ? undefined : index.bySymbol.get(s); return t !== undefined && kindWord(t) !== undefined && bareWords(t.accepted_name).slice(0, 2).join(" ") === species; })) return true;
  const everyday = plant.common_names.flatMap(wordsOf), groupWords = nameWords(index).naming.get(genusOf(plant));
  /** A word that the AI's plant goes by as well: "butterfly" and "bush" in "alternate-leaf butterflybush", or its group's word. */
  const isEveryday = (w: string): boolean => everyday.some((own) => own.includes(w.replace(/i$/, "")));
  // "Alfalfa" is one plant's whole name, so the clovers beside it in the group don't go by it.
  const isShared = (w: string): boolean => groupWords?.has(w) === true || isEveryday(w);
  const isOther = ({ words, taxon }: ListedName): boolean => {
    if (taxon.usda_symbol === plant.usda_symbol || !holds(words)) return false;
    const itsOwn = (name: string[]) => name.join(" ") === current && current !== bareWords(taxon.accepted_name).join(" ");
    if (itsOwn(words)) return false;
    const kindOfListed = under(plant.accepted_name, taxon.accepted_name);
    if (under(taxon.accepted_name, plant.accepted_name)) return false; // the verdict already says the list names some kinds of it
    if (latinInTitle && !kindOfListed && genusOf(taxon) === genusOf(plant)) return !words.every((w) => isShared(w) && (words.length > 1 || isEveryday(w))) || latinNames(taxon).some((name) => !itsOwn(name) && holds(name));
    if (!kindOfListed) return true;
    // A kind of a listed plant. The verdict covers it, but some lists leave a kind out, so the title must say which kind it is.
    const kind = bareWords(plant.accepted_name).slice(bareWords(taxon.accepted_name).length);
    // A listed kind whose own name is the group's name ("kudzu") needs no other word. An unlisted one does: "cattail" doesn't say it is the native one.
    const sameName = listed.has(plant.usda_symbol) && plant.common_names.some((n) => wordsOf(n).join(" ") === words.join(" "));
    return kind.length > 0 && !sameName && !kind.some(saysKind);
  };
  const firsts = new Set(read.flatMap((typed) => (known.has(typed) || typed.length < TYPO_LETTERS ? [typed] : [...byFirst.keys()].filter((w) => same(typed, w)))));
  return [...firsts].flatMap((w) => byFirst.get(w) ?? []).some(isOther);
}

/** The one USDA plant a scientific name means, or null. An accepted name wins over the same words used as another plant's old name. */
export function usdaPlant(name: string, index: NameIndex): Taxon | null {
  const key = normalizeKey(name.replace(/✕/g, "×").replace(/['‘"“][^'’"”]*['’"”]/g, " "));
  if (!key.includes(" ") || !index.sciKeys.has(key)) return null;
  const hits = (index.byKey.get(key) ?? []).filter((h) => h.kind !== "common"), accepted = hits.filter((h) => h.kind === "accepted");
  const found = accepted.length ? accepted : hits;
  return found.length === 1 ? found[0].taxon : null;
}
