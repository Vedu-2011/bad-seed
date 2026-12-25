import type { DataBundle, NameMatch, Taxon } from "./schema";
import { cleanPlantName, commaKey, normalizeKey, turnComma, type NameCheck } from "./clean";
import { isSeedOnly } from "./copy";
import SHARED from "./shared-names.json";
import { DEFAULT_CULTIVARS, findCultivar, type CultivarData } from "./cultivars";
import { isShopWord, isSlip, meansOtherAfter, meansOtherBefore, NOT_PLANT_WORD, plainPacket, SEPARATOR, shareASlip, titlePieces, trimShopWords, withoutAuthorMarks, withoutOldNames } from "./title";
import { COLOR, buildShopIndex, fitsShortLatin, readShopTitle, shopIndexFromTable, shopTable, wholeName, type Meaning, type ShopIndex, type ShopNames, type ShopTable, withNextWord } from "./shopnames";

type How = "exact" | "synonym";
type Kind = "accepted" | "common" | "synonym";
export interface NameIndex {
  byKey: Map<string, Hit[]>;
  /** scientific names only (accepted + synonyms), for the "first two words" rescue */
  sciKeys: Set<string>;
  bySymbol: Map<string, Taxon>;
  /** Names of listed plants (the bundle's taxa), for "Did you mean …?" after a typo. */
  listedNames: { key: string; shown: string }[];
  /** Names recorded with a comma ("Buckthorn, Glossy"), by commaKey → plants, for the comma rule in clean.ts. */
  commaNames: Map<string, string[]>;
  /** Known cultivars of listed plants (lib/cultivars.json), so "Burning bush fireball" reads as the plant + its cultivar. */
  cultivars: CultivarData;
  /** Genus → every species word used with it, for a typo in the second word of a Latin name. */
  species: Map<string, Set<string>>;
  /** Keys of the names shared-names.json says belong to one plant only, so one word is enough ("kudzu"). */
  sureNames: Set<string>;
  /** Keys of names that mean another plant with a word in front ("prairie mimosa tree"), so they only count whole. */
  wholeNames: Set<string>;
  /** Last words of common names ("fern", "ivy"): an unknown name that ends in one is probably a plant too. */
  plantWords: Set<string>;
  /** Keys of names that describe a group more than one plant ("climbing rose"), so they never answer alone. */
  loose: Set<string>;
  /** Names that answer alone and stay open with a word in front ("Joan Lionetti Live Oak"). */
  family: Set<string>;
  /** Parents of garden hybrids, with those hybrids. */
  crosses: Map<string, string[]>;
  /** Names USDA gives to one plant and GRIN to another ("star jasmine"). */
  contested: Set<string>;
  /** Names that keep their answer, though GRIN gives them to a plant on some list too ("pampas grass"). Used by spacedTwins. */
  alsoNamed: Map<string, { own: string; others: string[] }>;
  /** Everyday names for shop titles (shopnames.ts), asked last. Missing when that file isn't loaded. */
  shop?: ShopIndex;
  /** Scientific names only GRIN has ("Arctotis ×hybrida"), typed whole. */
  latin: Map<string, string>;
}
const latinKey = (name: string): string => normalizeKey(name).replace(/×/g, "");

/** Name-only plants (not on any list) as [symbol, accepted, synonyms, common names]. */
interface Hit { taxon: Taxon; how: How; kind: Kind }

export type NameOnly = [string, string, string[], string[]];

/** Bare words ("apple", "chestnut") that USDA prints beside a wild cross only, because every other plant of the genus has a longer name. They name the genus, not the cross, unless GRIN uses the word for that cross too ("lemon"). A listed cross ("peppermint") keeps its names: those plants are not passed in. */
function crossOnlyNames(plants: Taxon[], bySymbol: Map<string, Taxon>, shop?: ShopNames | ShopTable): [key: string, cross: string][] {
  if (!shop) return [];
  const grin = new Map(shop.plants.map(([sym, , names, commons]) => [sym, typeof names === "string" ? names.split("|") : commons as string[]]));
  const sizes = new Map<string, number>();
  for (const t of bySymbol.values()) sizes.set(genusOf(t), (sizes.get(genusOf(t)) ?? 0) + 1);
  return plants.filter((t) => t.accepted_name.includes(" ×") && (sizes.get(genusOf(t)) ?? 0) > 1).flatMap((t) => {
    const inGrin = (grin.get(t.usda_symbol) ?? []).map(normalizeKey);
    return t.common_names.map(normalizeKey).filter((key) => key && !key.includes(" ") && !inGrin.includes(key)).map((key): [string, string] => [key, t.usda_symbol]);
  });
}

export function buildIndex(taxa: Taxon[], extra: NameOnly[] = [], cultivars: CultivarData = DEFAULT_CULTIVARS, shop?: ShopNames | ShopTable): NameIndex {
  const byKey: NameIndex["byKey"] = new Map();
  const sciKeys = new Set<string>();
  const bySymbol = new Map<string, Taxon>();
  const seenNames = new Set<string>();
  const listedNames: NameIndex["listedNames"] = [];
  const commaNames: NameIndex["commaNames"] = new Map();
  const sureNames = new Set<string>();
  for (const t of taxa) {
    for (const shown of [...t.common_names, t.accepted_name]) {
      const key = normalizeKey(shown);
      if (key && !seenNames.has(key)) { seenNames.add(key); listedNames.push({ key, shown }); }
    }
  }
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
    for (const n of [...t.common_names, ...t.synonyms, t.accepted_name]) {
      if (!n.includes(",")) continue;
      const key = commaKey(n.split(","));
      const list = commaNames.get(key) ?? [];
      if (!list.includes(t.usda_symbol)) commaNames.set(key, [...list, t.usda_symbol]);
    }
  }
  // Names people use for several plants though USDA gives them to one ("bush honeysuckle"): offer them all, never pick.
  for (const { names, symbols } of SHARED.shared) {
    const taxaFor = symbols.flatMap((s) => bySymbol.get(s) ?? []);
    if (taxaFor.length > 1) for (const n of names) for (const t of taxaFor) add(normalizeKey(n), t, "common");
  }
  for (const { name, symbol } of SHARED.groups) {
    const key = normalizeKey(name);
    const genus = (byKey.get(key) ?? []).filter((h) => h.taxon.usda_symbol === symbol);
    if (genus.length) byKey.set(key, genus);
  }
  for (const { names, symbol } of SHARED.means) {
    const taxon = bySymbol.get(symbol);
    if (taxon) for (const n of names) { byKey.set(normalizeKey(n), [{ taxon, how: "exact", kind: "common" }]); sureNames.add(normalizeKey(n)); }
  }
  // Plants only GRIN has. They get no names in the index above, so nothing but the shop step can answer with one.
  const latin: NameIndex["latin"] = new Map();
  for (const [usda_symbol, accepted_name, varieties] of [...(shop?.plants ?? []), ...(shop && "others" in shop ? shop.others ?? [] : [])]) {
    if (!bySymbol.has(usda_symbol)) bySymbol.set(usda_symbol, { usda_symbol, accepted_name, synonyms: [], common_names: [], growth_habit: "", native_states: [] });
    for (const name of [accepted_name, ...(Array.isArray(varieties) ? varieties : [])]) if (name.includes(" ")) latin.set(latinKey(name), usda_symbol);
  }
  for (const [key, cross] of crossOnlyNames(all.slice(taxa.length), bySymbol, shop)) if (!sureNames.has(key) && byKey.get(key)?.every((h) => h.taxon.usda_symbol === cross)) byKey.delete(key);
  // Names GRIN gives to another plant than USDA PLANTS does ("star jasmine"): offer them all, never pick.
  const alsoNamed = new Map((shop?.also ?? []).map(([name, own, others]) => [name, { own, others }]));
  for (const [name, symbols] of shop?.shared ?? []) {
    if (byKey.has(name)) for (const sym of symbols) { const taxon = bySymbol.get(sym); if (taxon) add(name, taxon, "common"); }
  }
  const plantWords = new Set(all.flatMap((t) => t.common_names).flatMap((c) => normalizeKey(c).split(" ").slice(1).slice(-1)).filter((w) => !NOT_PLANT_WORD.test(w)));
  return { latin, ...(shop ? { shop: "stop" in shop ? shopIndexFromTable(shop) : buildShopIndex(all, shop, (sym) => bySymbol.get(sym)?.accepted_name ?? "") } : {}), plantWords, byKey, sciKeys, bySymbol, listedNames, commaNames, cultivars, species: speciesWords(sciKeys), sureNames, loose: new Set(shop?.loose), family: new Set(shop?.family), crosses: new Map(shop?.crosses), contested: new Set((shop?.shared ?? []).map(([name]) => name)), alsoNamed, wholeNames: new Set(SHARED.means.flatMap((m) => ("whole" in m && m.whole ? m.names.map(normalizeKey) : []))) };
}

function speciesWords(sciKeys: Iterable<string>): NameIndex["species"] {
  const out: NameIndex["species"] = new Map();
  for (const key of sciKeys) {
    const [genus, second] = key.replace(/×/g, "").split(" ");
    if (second) out.set(genus, (out.get(genus) ?? new Set()).add(second));
  }
  return out;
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

const rankWords = (h: Hit) => h.taxon.accepted_name.trim().split(/\s+/).length;

interface Lookup { hit: Hit | null; many: boolean; candidates: string[] }
function lookup(key: string, index: NameIndex): Lookup {
  const found = lookupHits(key, index);
  return found.hit && index.loose.has(key) ? { hit: null, many: true, candidates: [found.hit.taxon.usda_symbol] } : found;
}

function lookupHits(key: string, index: NameIndex): Lookup {
  let hits = index.byKey.get(key) ?? [];
  if (hits.length <= 1) return { hit: hits[0] ?? null, many: false, candidates: [] };
  // A current (accepted) scientific name beats old names and common names that happen to be spelled the same.
  const accepted = hits.filter((h) => h.kind === "accepted");
  if (accepted.length === 1) return { hit: accepted[0], many: false, candidates: [] };
  // A genus that shares a common name with one of its own species ("poison hemlock" = Conium and Conium maculatum):
  // the person means the species, so the genus drops out. A genus with no species of its own in the hits stays.
  // A hybrid that only borrows the genus name ("knapweed" = Centaurea and Centaurea ×pouzinii) is the reverse: the genus stays.
  const isHybrid = (h: Hit) => /[×]|\sx\s/i.test(h.taxon.accepted_name);
  const under = (g: Hit, o: Hit) => o.taxon.accepted_name.toLowerCase().startsWith(`${g.taxon.accepted_name.toLowerCase()} `);
  hits = hits.filter((h) => {
    if (rankWords(h) === 1) return !hits.some((o) => under(h, o) && !isHybrid(o));
    return !(isHybrid(h) && hits.some((g) => rankWords(g) === 1 && under(g, h)));
  });
  if (hits.length === 1) return { hit: hits[0], many: false, candidates: [] };
  const sp = speciesOf(hits);
  return { hit: sp, many: !sp, candidates: sp ? [] : hits.map((h) => h.taxon.usda_symbol) };
}

const twinCache = new WeakMap<NameIndex, Map<string, string[]>>();
const squeeze = (key: string): string => key.replace(/ /g, "");
/** Every spaced name that fits several plants, with its spaces taken out ("salt cedar" → "saltcedar"), and the plants it fits. */
function sharedSqueezed(index: NameIndex): Map<string, string[]> {
  const hit = twinCache.get(index);
  if (hit) return hit;
  const out = new Map<string, string[]>();
  for (const [key, hits] of index.byKey) {
    if (hits.length < 2 || !key.includes(" ")) continue;
    const { many, candidates } = lookup(key, index);
    if (many) out.set(squeeze(key), [...new Set([...(out.get(squeeze(key)) ?? []), ...candidates])]);
  }
  twinCache.set(index, out);
  return out;
}

/**
 * The other plants that go by the one-word common name the person typed, once it is written as two words: USDA gives "saltcedar" to
 * one plant, but lists print "salt cedar" for three more. Empty when the text has no such name, or when it also gives the plant's
 * scientific name ("Saltcedar (Tamarix ramosissima)"), because then the person has said which plant they mean.
 * The same for a name GRIN also gives to another plant on a list ("pampas grass" is jubata grass too).
 * It only goes one way on purpose: a two-word name that reads as one plant ("burning bush") keeps its answer.
 */
export function spacedTwins(taxon: Taxon, input: string, index: NameIndex): string[] {
  const typed = ` ${normalizeKey(input)} `;
  const has = (name: string): boolean => { const key = normalizeKey(name); return !!key && typed.includes(` ${key} `); };
  if ([taxon.accepted_name, ...taxon.synonyms].some(has)) return [];
  const shared = sharedSqueezed(index);
  const also = [...index.alsoNamed].flatMap(([key, { own, others }]) => (own === taxon.usda_symbol && typed.includes(` ${key} `) ? others : []));
  const names = taxon.common_names.filter(has).map(normalizeKey).filter((key) => !key.includes(" ") && !index.sciKeys.has(key));
  return [...new Set([...names.flatMap((key) => shared.get(key) ?? []), ...also])].filter((s) => s !== taxon.usda_symbol);
}

const kinCache = new WeakMap<NameIndex, Map<string, string[]>>();
const genusOf = (taxon: Taxon): string => taxon.accepted_name.split(" ")[0];

const generaCache = new WeakMap<NameIndex, Map<string, { taxon: Taxon; at: number }[]>>();
/** Every plant of these genera, in the index's own order. */
function plantsInGenera(genera: Set<string>, index: NameIndex): Taxon[] {
  const byGenus = generaCache.get(index) ?? new Map<string, { taxon: Taxon; at: number }[]>();
  if (!generaCache.has(index)) {
    for (const [at, taxon] of [...index.bySymbol.values()].entries()) {
      const list = byGenus.get(genusOf(taxon));
      if (list) list.push({ taxon, at }); else byGenus.set(genusOf(taxon), [{ taxon, at }]);
    }
    generaCache.set(index, byGenus);
  }
  return [...genera].flatMap((g) => byGenus.get(g) ?? []).sort((a, b) => a.at - b.at).map((x) => x.taxon);
}

/** Plants in the same genera as the ones a shared name fits, whose own common name ends with that name ("yellow flag iris" for "iris"). */
function kinOfKey(key: string, candidates: string[], index: NameIndex): string[] {
  const cache = kinCache.get(index) ?? new Map<string, string[]>();
  kinCache.set(index, cache);
  const cached = cache.get(key);
  if (cached) return cached;
  const genera = new Set(candidates.flatMap((s) => { const t = index.bySymbol.get(s); return t ? [genusOf(t)] : []; }));
  const kin = plantsInGenera(genera, index)
    // A whole genus stays out: lists describe one in a sentence ("Salt cedar (tamarisk)"), and its line would speak for species this state doesn't list.
    .filter((t) => t.accepted_name.includes(" ") && !candidates.includes(t.usda_symbol) && t.common_names.some((c) => normalizeKey(c).endsWith(` ${key}`)))
    .map((t) => t.usda_symbol);
  cache.set(key, kin);
  return kin;
}

/**
 * More plants the person may mean by a shared name: USDA gives the bare name "iris" to two rare hybrids only, but a person who types
 * "iris" may have yellow flag iris, which states list. Same genus only, so "lettuce" never brings in water lettuce.
 * This is for showing choices; it never picks a plant.
 */
export function sharedNameKin(candidates: string[], input: string, index: NameIndex): string[] {
  const words = normalizeKey(input).split(" ").filter(Boolean);
  const kin = new Set<string>();
  for (let start = 0; start < words.length; start++) {
    for (let end = start + 1; end <= Math.min(words.length, start + MAX_SHARED_NAME_WORDS); end++) {
      const key = words.slice(start, end).join(" ");
      const found = lookup(key, index);
      if (!found.many || !found.candidates.every((s) => candidates.includes(s))) continue;
      for (const symbol of kinOfKey(key, found.candidates, index)) if (!candidates.includes(symbol)) kin.add(symbol);
    }
  }
  return [...kin];
}
const MAX_SHARED_NAME_WORDS = 4;

const MAX_SUGGEST_DISTANCE = 2;
/** Edit distance, stopping early once it passes `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** A slip in a short word is rarely in its first letter: "weed" is not "reed", and a cart's "price" is not "rice". */
const SHORT_NAME = 6;
/** The one listed-plant name a typo is closest to (1 letter off for short names, 2 for longer ones). Ties → none. */
export function suggestName(key: string, index: NameIndex): string | undefined {
  if (key.length < 4) return undefined;
  const max = key.length <= SHORT_NAME ? 1 : MAX_SUGGEST_DISTANCE;
  let best = max + 1;
  let found: string[] = [];
  for (const n of index.listedNames) {
    if (key.length <= SHORT_NAME && key[0] !== n.key[0]) continue;
    const d = distance(key, n.key, Math.min(max, best));
    if (d === 0) return undefined; // it matched something, so this is not a typo
    if (d < best) { best = d; found = [n.shown]; } else if (d === best && d <= max) found.push(n.shown);
  }
  return best <= max && new Set(found.map((f) => f.toLowerCase())).size === 1 ? found[0] : undefined;
}

const RANKS = ["subsp", "var", "f"];
/** Stands where a quoted cultivar was, so "var. 'Crimson Pygmy' shrub" isn't read as "var. shrub". */
const QUOTE_MARK = "“";
/** Words that say "a kind of this species" in any letter case. "f." and "variety" say it only sometimes: see rankedKinds. */
const RANK = /^(?:subsp|ssp|sub-?species|var|forma)[.:]?$/i;
const NOT_A_KIND = /^(?:ex|et|and|or|of|in|with|pack|mix|mixed)$/i;
const LEFT_OUT = /^(?:except|excluding|excludes?)$/i;
const LOOSE = /^(?:not|other|syn|synonyms?)$/i;
/** "not subsp. x", "not the native subsp. x", "other than subsp. x". Not "not invasive subsp. x", which sells x. */
const DENIED = /\b(?:not|other than)(?: (?:the|our|an?)(?: \S+)?| native)?$/i;
/** What comes before an "f." that isn't a rank: a person ("Thunb.", "Royle", "(l f)") or a temperature ("zone 5 f"). */
const BEFORE_F = /^[A-Z]|\.$|^.$|\d/;
/** Longer text is a description, not a name; reading all of it would be slow. */
const MAX_WORDS = 60;

interface RankedKind {
  own: string; before: string; after: string;
  /** False when the words may mean something else, so they count only if the data has that very kind. */
  sure: boolean;
  /** Two words right before the rank that look like another Latin name: "brassica kaber", or "p communis" when it is shortened. */
  pair: string | null;
}
/**
 * Every "rank word + name" after the species, wherever an author or a note in parentheses puts it ("Phragmites australis (Cav.) Trin. ex
 * Steud. subsp. americanus"). Ones outside parentheses come first, read as if the parentheses weren't there. Not sure: "variety"
 * (shops write "mixed variety shrub"), "f." right after a person ("L. f." is Linnaeus's son), and a rank that may belong to
 * another name in the text ("syn. Convolvulus sepium subsp. americanus"). "F. Schmidt" is a person, and "except var. x" isn't this plant.
 */
function rankedKinds(text: string): RankedKind[] {
  const spaced = text.replace(/[([]/g, " ‹ ").replace(/[)\]]/g, " › ").replace(/\b(subsp|ssp|var)\.(?=[a-z])/gi, "$1. ").replace(/(^|\s)f\.(?=[a-z]{3})/g, "$1f. ");
  let inside = false;
  const tokens: { word: string; inside: boolean }[] = [];
  for (const word of cleanPlantName(spaced).split(" ").slice(0, MAX_WORDS)) {
    if (word === "‹" || word === "›") inside = word === "‹";
    else tokens.push({ word, inside });
  }
  const capitals = !/[a-z]/.test(text);
  const words = (list: typeof tokens) => list.map((t) => t.word).filter((w) => /[A-Za-z0-9×]/.test(w));
  const found = tokens.flatMap((t, i) => {
    const own = /^[A-Za-z][A-Za-z-]+/.exec(tokens[i + 1]?.word ?? "")?.[0];
    if (!own || NOT_A_KIND.test(own)) return [];
    const before = words(tokens.slice(0, i).filter((x) => t.inside || !x.inside));
    const prev = before[before.length - 1];
    if (before.length < 2 || DENIED.test(before.slice(-4).join(" ")) || before.some((w) => LEFT_OUT.test(w))) return [];
    const form = /^f\.?$/.test(t.word) ? /^[a-z]/.test(own) : capitals && t.word === "F." && before.length === 2 && /(?:A|UM|US|IS|II)$/.test(own);
    const variety = /^variety:?$/i.test(t.word);
    if (!form && !variety && !RANK.test(t.word)) return [];
    const second = before.length > 3 && /^[A-Z](?:[a-z]{2,}|\.)$/.test(before[before.length - 2]) && /^[a-z]{3,}$/.test(prev);
    const loose = variety || (form && before.length > 2 && BEFORE_F.test(prev)) || before.some((w) => LOOSE.test(w.replace(/\W/g, "")));
    return [{ own: own.toLowerCase(), before: [...before, t.word].join(" "), after: words(tokens.slice(i + 2)).join(" "), sure: !loose, pair: second ? normalizeKey(before.slice(-2).join(" ")) : null, inside: t.inside }];
  });
  return [...found.filter((k) => !k.inside), ...found.filter((k) => k.inside)];
}

/** True when a Latin name goes below the species ("subsp. americanus", or "not subsp. australis"): often the native kind of a listed plant. */
export const namesKind = (text: string): boolean => rankedKinds(text.replace(/\b(?:not|except|exclud(?:es?|ing))\b/gi, " ")).length > 0;

/** True when a list's own printed name is this kind of this species ("Centaurea stoebe ssp. australis"), and not as an exception. */
export const printsKind = (listedAs: string, species: string, own: string): boolean =>
  rankedKinds(listedAs).some((k) => k.sure && (!k.pair || k.pair === species) && k.own === own && normalizeKey(k.before).startsWith(`${species} `));

interface BelowSpecies { key: string | null; own: string; rest: string; typed: string }
/**
 * "Phragmites australis subsp. americanus": a species, then a kind of it. The kind is often the native one a list leaves out, so it is
 * never dropped (G3 fixes, item 2). `key` is the kind's own name in the data, or null when the data doesn't have it. Null = no kind is
 * named here: no rank word, the species' own type ("alatus var. alatus"), or a known cultivar written after "var.".
 */
function belowSpecies(text: string, words: string[], index: NameIndex): BelowSpecies | null {
  const species = words.slice(0, 2).join(" ");
  if (words.length < 3) return null;
  const keyOf = (own: string) => RANKS.map((r) => `${species} ${r} ${normalizeKey(own)}`).find((k) => index.sciKeys.has(k)) ?? null;
  // "Sinapis arvensis (Brassica kaber var. pinnatifida)": the kind belongs to the second name. "Common reed" is not a second name.
  const another = (pair: string | null) => !!pair && (/^[a-z] /.test(pair) ? pair.slice(2) !== words[1] : pair !== species && index.sciKeys.has(pair));
  for (const { own, before, after, sure, pair } of rankedKinds(text)) {
    const key = keyOf(own);
    if (key) return { key, own, rest: after, typed: own };
    if (!sure || another(pair)) continue;
    if (own === words[1] || !index.sciKeys.has(species)) return null;
    const parent = lookup(species, index).hit?.taxon.usda_symbol;
    if (parent && findCultivar(index.cultivars, parent, normalizeKey(`${own} ${after}`))) return null;
    return { key: null, own, rest: after, typed: `${before.split(" ").pop()} ${own}` };
  }
  const key = keyOf(words[2]); // "Phragmites australis americanus", without "subsp."
  return key ? { key, own: words[2], rest: cleanPlantName(text.replace(QUOTE_MARK, " ")).split(" ").slice(3).join(" "), typed: words[2] } : null;
}

export const NOT_FOUND = "I couldn't find a plant with that name in my data.";
/** Letters without a space for longer than any plant word: nothing to read, and slow to try. */
const NO_WORD = /\p{L}{80}/u;
const FROM_SEED = /\bseed(?:s|lings?)?\b/i;
/** Seeds don't come true to a cultivar, so "'Aurea' seeds" keeps the word: a list that leaves 'Aurea' out doesn't leave its seeds out. */
function withSeeds(m: NameMatch): NameMatch {
  const variety = m.cultivar_text ?? m.variety_text;
  if (!variety || FROM_SEED.test(variety) || !FROM_SEED.test(m.input_text.replace(QUOTED, " "))) return m;
  return { ...m, [m.cultivar_text ? "cultivar_text" : "variety_text"]: `${variety} seeds` };
}

/** `shop: false` leaves out the last step for shop titles (shopnames.ts). */
interface ReadOptions { suggest?: boolean; shop?: boolean }
/** Code decides the match. More than one candidate, or none → no match (never a guess). */
export function matchName(input: string, index: NameIndex, opts: ReadOptions = {}): NameMatch {
  if (NO_WORD.test(input)) return notFound(input);
  if (input.includes(",")) {
    const turned = turnedTitle(input, index, opts);
    if (turned) return { ...matchName(turned, index, opts), input_text: input };
  }
  const packet = plainPacket(input);
  const first = readName(input, index, opts);
  const m = first.usda_symbol || first.candidates || first.near || first.kind_of || packet === input ? first : { ...readName(packet, index, opts), input_text: input };
  // "Summer cypress burning bush": the words in front are a whole name too, of another plant. One of the two is wrong here, so ask.
  const second = opts.shop !== false && m.usda_symbol && m.variety_text ? otherWholeName(m, index) : [];
  if (second.length) return severalPlants(input, [m.usda_symbol!, ...second]);
  return maybeHybrid(m, index) ?? withSeeds(m);
}

/** "Armstrong Red Maple Tree" is sold as red maple and is a hybrid of it: with a variety's name and no Latin name, both stay open. */
function maybeHybrid(m: NameMatch, index: NameIndex): NameMatch | null {
  const hybrids = m.usda_symbol && m.variety_text && !m.cultivar_text ? index.crosses.get(m.usda_symbol) : undefined;
  if (!hybrids || normalizeKey(m.input_text).split(" ").some((w) => index.species.has(w) && w === normalizeKey(m.proposed_name.split(" ")[0]))) return null;
  return severalPlants(m.input_text, [m.usda_symbol!, ...hybrids.filter((sym) => index.bySymbol.has(sym))]);
}

/** The one question that settles a Can't tell. */
export const ASK_NAME = "What scientific name is on the tag or the page? Type that one to check it.";
const notFound = (input: string): NameMatch => ({ input_text: input, proposed_name: "", usda_symbol: null, how: "none", confidence_note: `${NOT_FOUND} ${ASK_NAME}` });

const HAND_SHARED = new Map(SHARED.shared.flatMap(({ names, symbols }) => names.map((n): [string, string[]] => [normalizeKey(n), symbols])));
function readName(input: string, index: NameIndex, opts: ReadOptions): NameMatch {
  const plain = plainMatch(input, index);
  // A name with nothing around it, and a kind of a plant my data doesn't have, are settled.
  if (plain.match && plain.exact && !plain.match.kind_of) return plain.match;
  const grin = index.bySymbol.get(index.latin.get(latinKey(input)) ?? "");
  if (grin && (!plain.match || plain.match.kind_of)) return { input_text: input, proposed_name: grin.accepted_name, usda_symbol: grin.usda_symbol, how: "exact", confidence_note: "Name matches exactly." };
  if (plain.match?.kind_of) return plain.match;
  // "Reynoutria japonica (syn. Fallopia japonica)": the first name is the plant, the others are its old names.
  const newer = withoutOldNames(input);
  const named = newer ? plainMatch(newer, index).match : null;
  if (named?.usda_symbol) return { ...named, input_text: input };
  // "Canary date palm" is a plant of its own, not a "Canary" variety of the date palm.
  const typed = input.trim().split(/\s+/);
  if (opts.shop !== false && plain.match?.variety_text && anotherPlant([typed, trimShopWords(typed)], plain.match, index)) {
    // "Pink baby's breath" is the name of another plant, but a pink one of the usual kind is sold under it too: name both and ask.
    const kin = [typed, trimShopWords(typed)].flatMap((words) => (index.shop && wholeName(words, index.shop)?.kin) ?? []).filter((sym) => index.bySymbol.has(sym));
    return shopTitle(input, index) ?? (kin.length ? severalPlants(input, [...new Set([plain.match.usda_symbol!, ...kin])]) : notFound(input));
  }
  // "Lettuce Seeds" is the crop, though USDA gives the bare word to three wild lettuces. The bare word still offers them all.
  const inner = trimShopWords(typed);
  const crop = opts.shop !== false && !plain.match && (inner.length < typed.length || !HAND_SHARED.has(normalizeKey(input))) && index.shop?.look(inner.map(normalizeKey).join(""))?.crop ? shopTitle(input, index) : null;
  if (crop) return crop;
  const title = titleMatch(input, index) ?? typoMatch(input, index);
  if (title) return { ...title, input_text: input };
  // Part of the title is something I can't read ("Snake plant - English ivy"): it may be a second plant, so the other part doesn't decide.
  if (plain.match && titlePieces(withoutAuthorMarks(input.replace(QUOTED, " "))).length < 2) return plain.match;
  if (plain.candidates.length) return severalPlants(input, plain.candidates);
  const shop = opts.shop === false ? null : shopTitle(input, index);
  if (shop) return shop;
  const choices = tailChoices(trimShopWords(typed), index);
  if (choices.length) return severalPlants(input, choices);
  const suggestion = opts.suggest === false ? undefined : suggestName(normalizeKey(input.replace(QUOTED, " ")), index);
  return {
    input_text: input, proposed_name: "", usda_symbol: null, how: "none",
    confidence_note: suggestion ? `${NOT_FOUND} Did you mean “${suggestion}”?` : notFound(input).confidence_note,
    ...(suggestion ? { suggestion } : {}),
  };
}

/** True when a whole name is surely not the plant that was read in it. Two kinds of one species are not two plants. */
const isAnother = (whole: Meaning, was: NameMatch, index: NameIndex): boolean =>
  whole.elsewhere ? !whole.kin?.some((sym) => { const name = index.bySymbol.get(sym)?.accepted_name ?? ""; return twoWords(name) === twoWords(was.proposed_name) || name === was.proposed_name.split(" ")[0]; }) : (!!whole.symbol && twoWords(index.bySymbol.get(whole.symbol)?.accepted_name ?? "") !== twoWords(was.proposed_name));
/** The plants of other genera whose own name of two words or more the "variety" words are. */
function otherWholeName(match: NameMatch, index: NameIndex): string[] {
  const words = trimShopWords((match.variety_text ?? "").trim().split(/\s+/).filter((w) => !/^(?:seeds?|bulbs?|plants?)$/i.test(w)));
  const whole = index.shop && wholeName(words, index.shop);
  const plants = (whole?.symbol ? [whole.symbol] : whole?.kin ?? []).filter((sym) => index.bySymbol.has(sym));
  const genus = genusOfSymbol(match.usda_symbol!, index);
  return plants.some((sym) => genusOfSymbol(sym, index) === genus) ? [] : plants;
}

/** The same for words read as "variety + name", with and without the shop words at their ends ("Climbing Umbrella Plant"). */
const anotherPlant = (texts: string[][], was: NameMatch, index: NameIndex): boolean =>
  texts.some((words) => { const whole = index.shop && wholeName(words, index.shop); return !!whole && isAnother(whole, was, index); });
const genusOfSymbol = (symbol: string, index: NameIndex) => index.bySymbol.get(symbol)?.accepted_name.split(" ")[0];
const twoWords = (name: string) => name.replace("×", "").split(" ").slice(0, 2).join(" ");

/** The title with its comma turned around, when that is how it was meant (turnComma). */
export const turnedTitle = (title: string, index: NameIndex, opts: ReadOptions = {}): string | null => turnComma(title, (text) => {
  const read = matchName(text, index, { ...opts, suggest: false });
  return { symbol: read.usda_symbol, variety: read.variety_text };
}, (parts) => index.commaNames.has(commaKey(parts)));

/** The last step: an everyday name from USDA's GRIN with a variety and shop words around it (shopnames.ts). */
function shopTitle(input: string, index: NameIndex): NameMatch | null {
  if (!index.shop) return null;
  const quoted = (input.match(QUOTED) ?? []).map((q) => q.slice(1, -1).trim()).filter(Boolean).join(" ");
  const read = readShopTitle(input.replace(QUOTED, " "), quoted, index.shop, (w) => index.species.has(normalizeKey(w)),
    (a, b) => genusOfSymbol(a, index) === genusOfSymbol(b, index));
  const taxon = read && index.bySymbol.get(read.symbol);
  if (!read || !taxon || !fitsShortLatin(input, taxon.accepted_name)) return null;
  // A variety in front doesn't settle a name that shared-names.json says two plants go by ("Flying Dragon Bitter Orange").
  const words = trimShopWords(input.replace(QUOTED, " ").trim().split(/\s+/)).map(normalizeKey);
  const shared = read.variety ? words.map((_, i) => HAND_SHARED.get(words.slice(i).join(" "))).find(Boolean)?.filter((sym) => index.bySymbol.has(sym)) : undefined;
  if (shared && shared.length > 1) return severalPlants(input, shared);
  return {
    input_text: input, proposed_name: taxon.accepted_name, usda_symbol: taxon.usda_symbol, how: "exact",
    confidence_note: read.variety ? `I read “${read.variety}” as a variety name and checked the plant, ${taxon.accepted_name}.` : "Matches a common name of this plant.",
    ...(read.variety ? { variety_text: read.variety } : {}),
  };
}

const severalPlants = (input: string, candidates: string[]): NameMatch =>
  ({ input_text: input, proposed_name: "", usda_symbol: null, how: "none", candidates, confidence_note: "That name fits more than one plant, so I won't guess." });

/** `exact`: the text is a plant's name, maybe with a cultivar after it. Otherwise a variety was read off the words around a name. */
interface PlainMatch { match: NameMatch | null; exact: boolean; candidates: string[] }

/** The text read as one name, with no shop words in it. */
function plainMatch(input: string, index: NameIndex): PlainMatch {
  const keys = [normalizeKey(input), normalizeKey(input.replace(QUOTED, " "))];
  const words = keys[1].split(" ");
  const unquoted = input.replace(QUOTED, " ");
  const kind = belowSpecies(input.replace(QUOTED, ` ${QUOTE_MARK} `), words, index);
  if (kind?.key) keys.push(kind.key);
  else if (!kind && words.length > 2 && index.sciKeys.has(words.slice(0, 2).join(" "))) keys.push(words.slice(0, 2).join(" ")); // "Buddleja davidii Black Knight"
  // The cultivar the match dropped, so a list's named exemption ('Fine Line') can be checked against it.
  const quoted = (input.match(QUOTED) ?? []).map((q) => q.slice(1, -1).trim()).filter(Boolean).join(" ");
  const rest = kind?.key ? kind.rest : unquoted.trim().split(/\s+/).slice(2).join(" ");
  // Shop words are no cultivar ("Hedera helix 4 in pot"). With a separator every word stays, so a list's exemption can't match half of them.
  const typedRest = SEPARATOR.test(rest) ? rest : trimShopWords(rest.split(/\s+/).filter(Boolean)).join(" ");
  let many = false;
  let candidates: string[] = [];
  for (const [i, key] of keys.entries()) {
    const r = lookup(key, index);
    many ||= r.many;
    if (r.many && candidates.length === 0) candidates = r.candidates;
    if (r.hit) {
      const { taxon, how } = r.hit;
      if (i === 2 && (meansOtherAfter(rest) || addsPlant(rest, index) || isOtherShortLatin(rest, words[0], taxon, index) || namesOtherLatin(rest, taxon, index))) return { match: null, exact: false, candidates: [] };
      const cultivar = i === 0 ? "" : [quoted, i === 2 ? typedRest : ""].filter(Boolean).join(" ");
      return { exact: i !== 2 || !rest.trim(), candidates: [], match: {
        input_text: input, proposed_name: taxon.accepted_name, usda_symbol: taxon.usda_symbol, how,
        confidence_note: how === "exact" ? "Name matches exactly." : "Matched an older or alternate name.",
        ...(cultivar ? { cultivar_text: cultivar } : {}),
      } };
    }
  }
  const typedWords = input.replace(QUOTED, " ").trim().split(/\s+/);
  if (kind && !kind.key) {
    const parent = lookup(words.slice(0, 2).join(" "), index).hit?.taxon;
    const species = parent?.accepted_name ?? typedWords.slice(0, 2).join(" ");
    return { exact: false, candidates: [], match: {
      input_text: input, proposed_name: "", usda_symbol: null, how: "none",
      confidence_note: `I know ${species}, but “${kind.typed}” isn't a kind of it in my data. A list can mean some kinds and not others, so I won't guess. Is it spelled that way on the tag?`,
      kind_of: { species: words.slice(0, 2).join(" "), own: kind.own, typed: kind.typed, name: species, symbol: parent?.usda_symbol ?? null },
    } };
  }
  // "Common forget-me-not" is a whole name two plants have, not a "common" variety of the forget-me-not.
  const near = many && index.contested.has(keys[1]) ? null : headMatch(words, typedWords, index) ?? tailMatch(words, typedWords, index, quoted);
  return { match: near && { input_text: input, ...near }, exact: false, candidates: many ? candidates : [] };
}

/** What one stretch of a title names. `sure` is false for a one-word name ("olive", "lily"), which can back up another name but never decide. */
/** `not`: the words are another plant's whole name, one I don't answer with, though they hold the name of this plant ("Common Milk Thistle"). `read` is this plant, or "" when the name is known to be another one. */
interface Read { match: NameMatch; sure: boolean; not?: { read: string; meant: string[] } }

/** The plants a stretch can be with the shop word that was trimmed off its end (withNextWord), when none of them is the one that was read. */
function heldName(words: string[], text: string, was: NameMatch, index: NameIndex): string[] | null {
  const read = text.split(/\s+/);
  const from = words.findIndex((_, i) => words.slice(i, i + read.length).join(" ") === text);
  if (from < 0 || !index.shop) return null;
  const plants = withNextWord(read, words[from + read.length], index.shop, (sym) => genusOfSymbol(sym, index) === was.proposed_name.split(" ")[0]);
  return plants && plants.filter((sym) => index.bySymbol.has(sym));
}

/** Reads a stretch of a title that has to be a name from end to end, apart from the shop words around it. */
function readStretch(words: string[], index: NameIndex): Read | null {
  const text = trimShopWords(words, (s) => index.byKey.has(normalizeKey(s))).join(" ");
  const key = normalizeKey(text);
  if (!key || isShopWord(text)) return null;
  // "Hedera helix with spider plant": a second plant, but the "plant" was just trimmed off.
  if (SOME_PLANT.test(words.join(" "))) return null;
  const { match, candidates } = plainMatch(text, index);
  const held = match?.usda_symbol ? heldName(words, text, match, index) : null;
  if (held) return { match: held.length ? severalPlants(text, [match!.usda_symbol!, ...held]) : notFound(text), sure: false };
  // "Annual White Clover Seed" is no "Annual" variety of white clover.
  if (match?.variety_text && anotherPlant([words, text.split(/\s+/)], match, index)) {
    const whole = index.shop && (wholeName(words, index.shop) ?? wholeName(text.split(/\s+/), index.shop));
    return { match: notFound(text), sure: false, not: { read: whole?.symbol ? "" : match.proposed_name, meant: [whole?.symbol ?? [], whole?.kin ?? []].flat() } };
  }
  if (match) return { match, sure: key.includes(" ") || index.sureNames.has(key) };
  return candidates.length ? { match: severalPlants(text, candidates), sure: false } : null;
}

const isLatin = (m: NameMatch, index: NameIndex) => index.sciKeys.has(normalizeKey(m.input_text).split(" ").slice(0, 2).join(" "));

/** "E. angustifolia" after a full name: the same plant when the letter and the species word fit. */
function isShortLatin(words: string[], plant: string): boolean {
  const [letter, second, ...more] = normalizeKey(words.join(" ")).split(" ");
  const [genus, species] = plant.toLowerCase().split(/\s+/);
  return more.length === 0 && letter?.length === 1 && genus.startsWith(letter) && second === species;
}

/** Looks like a Latin name even when it isn't in the data: a capital, then a small-letter word with a Latin ending ("Buxus sempervirens"). */
const LATIN_SHAPE = /^[A-Z][a-z]{2,} [a-z]{2,}(?:us|um|a|is|ii|i|oides|assipes|ens|ans|e|or|on)$/;
/** The same with only the endings an English word rarely has, for words in front of a common name. */
const SURE_LATIN = /(?:^|\s)[A-Z][a-z]{2,} (?!magenta|sienna|tiara|panda)[a-z]{3,}(?:us|um|is|ii|ae|oides|ens|ans|a)(?=\s|$)/;
/** "Echinacea angustifolia E. purpurea": a second species, shortened, somewhere after the first. */
function isOtherShortLatin(rest: string, genus: string, plant: Taxon, index: NameIndex): boolean {
  return [...rest.matchAll(/(?:^|\s)([A-Z])\.\s*([a-z]{3,})/g)].some(([, letter, second]) => {
    // "Lythrum salicaria L. seeds": that L. is Linnaeus. So is "L. var. …". Another genus needs a Latin ending ("Hedera helix V. minor").
    if (/^(?:var|ssp|subsp|subvar|forma)$/.test(second) || !trimShopWords([second]).length || isShortLatin([letter, second], plant.accepted_name)) return false;
    // "Centaurea virgata subsp. squarrosa (syn. C. squarrosa)": an old name of the same plant.
    if (letter.toLowerCase() === genus[0] && lookup(`${genus} ${second}`, index).hit?.taxon.usda_symbol === plant.usda_symbol) return false;
    if (letter === "L") return genus[0] === "l" && SURE_LATIN.test(`Xxx ${second}`); // "Lythrum salicaria L. purple flowers"
    return letter.toLowerCase() === genus[0] || LATIN_SHAPE.test(`Xxx ${second}`);
  });
}

/** "with spider plant", but not "with live plant" or "with 2 plants". */
const SOME_PLANT = /\b(?:with|plus)\s+(?:\S+\s+)*?(?!(?:live|potted|rooted|starter|healthy|mature|established|flowering|blooming|large|small|young|strong|free|one|each|\d+)\s)\p{L}+ plants?$/iu;
/**
 * "Hedera helix with Boston fern", "Acer rubrum not Norway maple": another plant after the first one. "with pot", "with Purple Flowers" and
 * "not subsp. americanus" are the same plant. Quoted cultivars are already out, so "not 'Aurea'" is only "not" here, and that is no kind I know.
 */
function addsPlant(rest: string, index: NameIndex): boolean {
  const m = /\b(with|plus|not|except|unlike)\b\s*(.*)$/i.exec(rest);
  if (!m) return false;
  const added = trimShopWords(m[2].split(/\s+/).filter(Boolean));
  if (!added.length) return !/^(?:with|plus)$/i.test(m[1]);
  // "spider plant" loses its "plant" above, so the whole text is looked up too.
  const known = [added.join(" "), m[2]].map((name) => lookup(normalizeKey(name), index)).some((r) => r.hit || r.many);
  // An unknown name: a genus ("Hosta"), "Snake Plant", or one that ends like a plant's name ("Boston ferns").
  const last = normalizeKey(added[added.length - 1]);
  return known || SOME_PLANT.test(rest) || index.species.has(last) || index.plantWords.has(last) || index.plantWords.has(last.replace(/s$/, ""));
}

/** A second Latin name after the first ("Lythrum salicaria Lythrum alatum"). The same plant said twice doesn't count. */
function namesOtherLatin(rest: string, plant: Taxon, index: NameIndex): boolean {
  const words = rest.split(/\s+/).filter((w) => normalizeKey(w));
  return words.some((w, i) => {
    const next = words[i + 1];
    if (!next || !/^[a-z]{3,}$/.test(next)) return false;
    if (!index.species.get(normalizeKey(w))?.has(next) && !LATIN_SHAPE.test(`${w} ${next}`)) return false;
    return lookup(normalizeKey(`${w} ${next}`), index).hit?.taxon.usda_symbol !== plant.usda_symbol;
  });
}

/**
 * Every name in the title has to mean one plant. A Latin name beats a common name for the same species ("Kudzu (Pueraria montana)").
 * "conflict" = the names mean different plants; null = nothing here is sure.
 */
function agree(reads: Read[], index: NameIndex): NameMatch | "conflict" | null {
  const nameOf = (m: NameMatch) => m.proposed_name.toLowerCase();
  const sure = reads.filter((r) => r.sure && r.match.usda_symbol).map((r) => r.match);
  const best = sure.find((m) => isLatin(m, index)) ?? sure[0];
  if (!best) return null;
  const within = (a: string, b: string) => a === b || a.startsWith(`${b} `);
  const fits = ({ match: m, sure: s, not }: Read) => {
    // The title's own Latin name settles what such a name means here: "Common Milk Thistle (Silybum marianum)", but not "Quercus alba Common Milk Thistle".
    if (not) return isLatin(best, index) && [not.read, ...not.meant.map((sym) => index.bySymbol.get(sym)?.accepted_name ?? "")].some((name) => twoWords(name) === twoWords(best.proposed_name));
    if (!m.usda_symbol) return !!m.candidates?.includes(best.usda_symbol!);
    if (m.usda_symbol === best.usda_symbol) return true;
    // A species and its own variety, or a one-word genus name ("Euonymus"), when the Latin name settles which.
    return (isLatin(best, index) || !s) && (within(nameOf(best), nameOf(m)) || (nameOf(m).split(" ").length > 1 && within(nameOf(m), nameOf(best))));
  };
  if (!reads.every(fits)) return "conflict";
  // Words in front of a common name are a variety, unless a Latin name came first: then they can be its author ("… Sommier & Levier giant hogweed").
  const from = isLatin(best, index) ? sure.indexOf(best) : sure.length;
  const varieties = distinct(sure.slice(0, from).map((m) => m.variety_text));
  const late = sure.slice(from).map((m) => m.variety_text);
  // Some cultivars are old Latin names too ("Berberis thunbergii Atropurpurea"), so a third word counts as one here.
  // The plant's own name said again is no kind of it ("Caragana arborescens 'Pendula' (Siberian Peashrub)"), but a word before it can be
  // ("Rhamnus frangula Columnaris Glossy Buckthorn").
  const isOwnName = (words: string) => lookup(normalizeKey(words), index).hit?.taxon.usda_symbol === best.usda_symbol;
  const ownWords = (m: NameMatch) =>
    m.cultivar_text && !isOwnName(m.cultivar_text) ? m.cultivar_text : isLatin(m, index) ? trimShopWords(m.input_text.split(/\s+/).slice(2)).join(" ") : "";
  const named = varieties.length || late.some(Boolean) || sure.some((m) => m.cultivar_text);
  const { variety_text: _, cultivar_text: __, ...plant } = best;
  const kinds = named ? [...sure.map(ownWords), ...late].filter((c) => c && !isOwnName(c)) : [];
  return { ...plant, ...varietyWords(varieties, kinds) };
}

const distinct = (words: (string | undefined)[]): string[] => [...new Map(words.flatMap((w) => (w ? [[normalizeKey(w), w]] : []))).values()];
/**
 * The variety and cultivar words of a title. Different ones stay together, so neither one's exemption counts for the whole title:
 * "Rose Glow Japanese Barberry 'Aurea'" is not simply 'Aurea'. "Crimson King Norway Maple 'Crimson King'" says one thing twice.
 */
function varietyWords(varieties: string[], cultivars: (string | undefined)[]): Pick<NameMatch, "variety_text" | "cultivar_text"> {
  const named = distinct(cultivars);
  if (!named.length) return varieties.length ? { variety_text: varieties.join(" / ") } : {};
  const all = distinct([...named, ...varieties]);
  return { ...(all.length > named.length ? { variety_text: varieties.join(" / ") } : {}), cultivar_text: all.join(" / ") };
}

const MAX_TITLE_WORDS = 14;
/** One name, plus the name that follows it when the first is Latin: "Acer rubrum Norway maple" can be two plants instead of a cultivar. */
function readOne(words: string[], index: NameIndex): Read[] | null {
  const one = readStretch(words, index);
  if (!one) return null;
  const after = isLatin(one.match, index) && words.length > 3 ? readStretch(words.slice(2), index) : null;
  // The words between the two names are an author, not a variety ("Solanum viarum Dunal tropical soda apple").
  const rest = one.match.usda_symbol && !after && isLatin(one.match, index) ? trimShopWords(words.slice(2)) : [];
  const choices = tailChoices(rest, index); // "Rosa canina Japanese Morning Glory"
  const genus = one.match.proposed_name.split(" ")[0];
  if (choices.length && !choices.some((sym) => index.bySymbol.get(sym)?.accepted_name.split(" ")[0] === genus)) return [one, { match: severalPlants(rest.join(" "), choices), sure: false }];
  return after && (after.sure || after.match.candidates || after.not) ? [one, { ...after, match: { ...after.match, variety_text: undefined } }] : [one];
}

/** A stretch with no separators read as one name, or as two names side by side ("Norway Maple Acer platanoides"; brackets are already gone). */
function readPiece(words: string[], index: NameIndex): Read[] | null {
  if (words.length > MAX_WORDS) return null;
  const one = readOne(words, index);
  if (one || words.length > MAX_TITLE_WORDS) return one;
  for (let cut = 1; cut < words.length; cut++) {
    const left = readStretch(words.slice(0, cut), index);
    if (!left) continue;
    const rest = words.slice(cut);
    const right = readOne(rest, index);
    if (right) return [left, ...right];
    if (left.match.usda_symbol && isShortLatin(trimShopWords(rest), left.match.proposed_name)) return [left];
  }
  return null;
}

/**
 * A shop title: a plant's name, maybe twice (common and Latin), with shop words and separators around it. Every word has to be accounted
 * for, so "Yellow Foxtail Lily starter" or "Scotch broom alternative" stays "Can't tell". Null when the title has a word I can't place.
 */
function titleMatch(input: string, index: NameIndex): NameMatch | null {
  const quoted = (input.match(QUOTED) ?? []).map((q) => q.slice(1, -1).trim()).filter(Boolean).join(" ");
  const pieces = titlePieces(input.replace(QUOTED, " "));
  if (!pieces.length) return null;
  const reads = pieces.map((p) => readPiece(p, index));
  const known = reads.flatMap((r) => r ?? []);
  let found = agree(known, index);
  if (found === "conflict") {
    const symbols = [...new Set(known.flatMap((r) => r.match.usda_symbol ?? r.match.candidates ?? r.not?.meant.filter((sym) => index.bySymbol.has(sym)) ?? []))];
    return symbols.length > 1 ? severalPlants(input, symbols) : notFound(input);
  }
  for (const [i, words] of pieces.entries()) {
    if (reads[i]) continue;
    // A piece can also be a known cultivar of that plant ("Crimson Pygmy - Japanese barberry").
    const row = found?.usda_symbol && findCultivar(index.cultivars, found.usda_symbol, normalizeKey(words.join(" ")));
    if (!found || !row) return null;
    found = { ...found, cultivar_text: [found.cultivar_text, words.join(" ")].filter(Boolean).join(" / ") };
  }
  // Another plant's whole name and a variety in quotes ("Cypressvine Morning-Glory 'Alba'"): never the plant whose name it holds.
  if (!found && known.length === 1 && known[0].not) return shopTitle(input, index) ?? notFound(input);
  // One name and nothing but shop words: whatever that name says, even "Can't tell" ("Burning bush starter", "Native burning bush, potted").
  const answer = found ?? (known.length === 1 && (known[0].match.candidates || known[0].match.near || known[0].match.kind_of) ? known[0].match : null);
  if (!answer || !answer.usda_symbol || !quoted) return answer;
  const { variety_text, cultivar_text, ...plant } = answer;
  return { ...plant, ...varietyWords(variety_text ? [variety_text] : [], [quoted, cultivar_text]) };
}

/**
 * A Latin name with one slipped letter in its second word ("Lythrum saalicaria"). Only when the genus is spelled right and exactly one of
 * its species is that close. A typo in a common name only ever gets a "Did you mean …?".
 */
function typoMatch(input: string, index: NameIndex): NameMatch | null {
  const words = input.split(/\s+/);
  for (let i = 0; i + 1 < words.length; i++) {
    const known = index.species.get(normalizeKey(words[i]));
    const typed = normalizeKey(words[i + 1]);
    if (!known || !/^[a-z]+$/.test(typed) || known.has(typed) || isShopWord(typed)) continue;
    const close = [...known].filter((s) => isSlip(typed, s));
    if (close.length !== 1) continue;
    const fixed = [...words.slice(0, i + 1), close[0], ...words.slice(i + 2)].join(" ");
    const plain = plainMatch(fixed, index);
    const m = plain.match && plain.exact ? plain.match : plain.match?.kind_of ? null : titleMatch(fixed, index);
    // A guess about the spelling needs everything else in the title to be known: "Lythrum saalicaria killer" isn't the plant.
    const extra = m?.cultivar_text && normalizeKey(m.cultivar_text) !== normalizeKey((input.match(QUOTED) ?? []).join(" "));
    if (m?.usda_symbol && extra && !findCultivar(index.cultivars, m.usda_symbol, normalizeKey(m.cultivar_text!))) return null;
    return m?.usda_symbol ? { ...m, spelling_note: `I read “${typed}” as “${close[0]}”.` } : null;
  }
  return null;
}

/** Words in the shopper's spelling when they line up one to one with the normalized words. */
const shownWords = (typed: string[], words: string[]): string[] => (typed.length === words.length ? typed : words);

/**
 * A plant name followed by a KNOWN cultivar of that plant, in any letter case: "Burning bush fireball" = Euonymus alatus 'FireBall'.
 * Only cultivars in lib/cultivars.json count, so an unknown word after a plant is never read as a cultivar here.
 */
function headMatch(words: string[], typed: string[], index: NameIndex): Omit<NameMatch, "input_text"> | null {
  for (let end = words.length - 1; end >= 1; end--) {
    const r = lookup(words.slice(0, end).join(" "), index);
    if (!r.hit) continue;
    const row = findCultivar(index.cultivars, r.hit.taxon.usda_symbol, words.slice(end).join(" "));
    if (!row) continue;
    const { taxon, how } = r.hit;
    const cultivar = shownWords(typed, words).slice(end).join(" ");
    return { proposed_name: taxon.accepted_name, usda_symbol: taxon.usda_symbol, how, cultivar_text: cultivar, confidence_note: `I read “${cultivar}” as a named variety of ${taxon.accepted_name}.` };
  }
  return null;
}

/** "Kalanchoe Mother of Thousands", "Bean Improved Purple Queen": the first word is a genus or a crop, and not this plant's. */
function namesOtherGenus(front: string[], plant: Taxon, index: NameIndex): boolean {
  const [first] = front;
  const genus = normalizeKey(plant.accepted_name.split(" ")[0]);
  if (index.species.has(first)) return first !== genus && !plant.synonyms.some((s) => normalizeKey(s).startsWith(`${first} `));
  return CROP_FIRST.test(first) && !plant.common_names.some((c) => ` ${normalizeKey(c)} `.includes(` ${first} `));
}
/** Vegetables and grains that never start a variety's name. Fruits do ("Cherry Bomb", "Peach Drift"), so they are left out. */
const CROP_FIRST = /^(?:beans?|beets?|broccoli|cabbage|carrots?|cauliflower|celery|corn|cucumbers?|eggplants?|gourds?|kale|lettuce|okra|onions?|peas?|peppers?|potato(?:es)?|radish(?:es)?|soybeans?|spinach|squash|tomato(?:es)?|turnips?|watermelons?|zucchini)$/;

/** "Madison Star Jasmine": words in front of a name several plants have. The plants it can be, or none. */
function tailChoices(typed: string[], index: NameIndex): string[] {
  const words = normalizeKey(typed.join(" ").replace(QUOTED, " ")).split(" ").filter(Boolean);
  for (let start = 1; start <= Math.min(MAX_VARIETY_WORDS, words.length - 2); start++) {
    const key = words.slice(start).join(" ");
    if (!index.contested.has(key) && !index.loose.has(key) && !index.family.has(key)) continue;
    const front = words.slice(0, start);
    if (meansOtherBefore(front.join(" ")) || front.some((w) => NOT_IT.test(w) || index.species.has(w) || CROP_FIRST.test(w) || (NOT_PLANT_WORD.test(w) && !COLOR.test(w)))) return [];
    const { hit, candidates } = lookup(key, index);
    // USDA's "creeping waterprimrose" and GRIN's "creeping water-primrose" are two plants: the whole name's own plant is a choice too.
    const whole = index.shop?.look(words.join(""));
    const own = whole?.symbol ? [whole.symbol] : whole?.kin ?? [];
    return hit ? [...new Set([hit.taxon.usda_symbol, ...own, ...(index.alsoNamed.get(key)?.others ?? [])])].filter((sym) => index.bySymbol.has(sym)) : candidates;
  }
  return [];
}

const MAX_VARIETY_WORDS = 3;
/** Words that often mark a different plant, not a variety: "native burning bush" is not a kind of the invasive one. */
const NOT_IT = /^(?:false|mock|pseudo)$/;
const ORIGIN = /^(?:native|indigenous|american|north|south|eastern|western|northern|southern|canadian|us|usa)$/i;
/**
 * Shop titles often put a trade name before the plant type: "Pink Cascade Butterfly Bush".
 * If the last 2+ words are a COMMON name for exactly one plant and at most 3 words come before it, check that plant
 * and keep the leading words as the variety. The verdict then says the variety was not checked (see verdict.ts).
 */
function tailMatch(words: string[], typed: string[], index: NameIndex, quoted: string): Omit<NameMatch, "input_text"> | null {
  for (let start = 1; start <= Math.min(MAX_VARIETY_WORDS, words.length - 2); start++) {
    const key = words.slice(start).join(" ");
    const r = lookup(key, index);
    if (r.hit && r.hit.kind === "common") {
      // Keep the shopper's own spelling when the words line up one to one.
      const shown = shownWords(typed, words);
      const variety = shown.slice(0, start).join(" ");
      // "Iris, Yellow Flag": the plant's own genus in front is not a variety. A quoted one still counts ("Berberis 'Aurea' Japanese Barberry").
      if (normalizeKey(variety) === normalizeKey(r.hit.taxon.accepted_name.split(" ")[0])) {
        return { proposed_name: r.hit.taxon.accepted_name, usda_symbol: r.hit.taxon.usda_symbol, how: "exact", confidence_note: "Name matches exactly.", ...(quoted ? { cultivar_text: quoted } : {}) };
      }
      // A known cultivar of this plant ("Fireball Burning Bush") gets the plant's own answer, not "depends".
      if (findCultivar(index.cultivars, r.hit.taxon.usda_symbol, variety)) {
        return { proposed_name: r.hit.taxon.accepted_name, usda_symbol: r.hit.taxon.usda_symbol, how: "exact", cultivar_text: variety, confidence_note: `I read “${variety}” as a named variety of ${r.hit.taxon.accepted_name}.` };
      }
      // "False Queen Anne's lace" says itself that it is another plant.
      if (words.slice(0, start).some((w) => NOT_IT.test(w))) return null;
      if (meansOtherBefore(variety) || index.wholeNames.has(key)) return null; // "Norway maple or", "Alternative to"; "Prairie mimosa tree"
      // Another name in front: "Boston ivy English ivy", "Echinochloa crus-galli rough barnyardgrass".
      if (start > 1 && (words[start - 1] === words[words.length - 1] || index.species.has(words[0]) || SURE_LATIN.test(variety))) return null;
      if (namesOtherGenus(words.slice(0, start), r.hit.taxon, index)) return null;
      const front = start > 1 && lookup(words.slice(0, start).join(" "), index); // "Burning bush Japanese barberry"
      if (front && (front.hit || front.many)) return null;
      // "Plumosa Asparagus Fern" can be another plant of that name. "White Pampas Grass" only adds a colour, and the answer names the other plant beside it.
      if (index.family.has(key) && !(index.alsoNamed.has(key) && start === 1 && COLOR.test(words[0]))) return null;
      const plantType = shown.slice(start).join(" ").toLowerCase();
      if (words.slice(0, start).every((w) => ORIGIN.test(w))) {
        return { proposed_name: "", usda_symbol: null, how: "none", near: r.hit.taxon.usda_symbol, confidence_note: `“${variety}” in front of “${plantType}” can mean a different plant, often a native one, so I won't guess. Type the scientific name to check it.` };
      }
      return {
        proposed_name: r.hit.taxon.accepted_name, usda_symbol: r.hit.taxon.usda_symbol, how: "exact", variety_text: variety,
        confidence_note: `I read “${variety}” as a variety name and checked the plant type, ${plantType}.`,
      };
    }
    if (r.many) return null; // the plant type itself is ambiguous: don't guess
  }
  return null;
}

/**
 * The unlisted plants the extension needs, so it answers like the site:
 * - plants a list reaches through a relative (Arkansas lists the genus Crotalaria, so sunn hemp counts), with every name they have;
 * - plants that share a common name with one of those or with a listed plant, or are in shared-names.json, with only the shared common names.
 *   Without them the extension would pick one plant for a name the site calls "Can't tell", and without their old Latin names
 *   it would miss them in "Agrostis indica smut grass";
 * - any other name the extension would read as the wrong plant ("Utah bird's-foot trefoil", a native, as a variety of the listed trefoil);
 * - Latin names one typo away from the same misspelling as a listed one, so "Acer saccharium" (saccharum or saccharinum?) stays "Can't tell".
 */
export function nameOnlyFor({ taxa, entries }: Pick<DataBundle, "taxa" | "entries">, other: NameOnly[]): NameOnly[] {
  const nameOf = new Map(taxa.map((t) => [t.usda_symbol, t.accepted_name.toLowerCase()]));
  const listedNames = new Set(entries.filter((e) => !e.one_kind && !isSeedOnly(e)).flatMap((e) => nameOf.get(e.usda_symbol) ?? []));
  // Every shorter form of a listed name ("pueraria montana" from "pueraria montana var. lobata"): a species with a listed variety.
  const above = new Set([...listedNames].flatMap((n) => n.split(/\s+/).map((_, i, w) => w.slice(0, i).join(" "))).filter((n) => n.includes(" ")));
  const reached = (name: string) => {
    const words = name.toLowerCase().split(/\s+/);
    return above.has(words.join(" ")) || words.slice(1).some((_, i) => i < 2 && listedNames.has(words.slice(0, i + 1).join(" ")));
  };
  const kept = new Set(other.filter(([, name]) => reached(name)).map(([sym]) => sym));
  const inUse = new Set([...taxa.flatMap((t) => t.common_names), ...other.flatMap(([sym, , , commons]) => (kept.has(sym) ? commons : []))].map(normalizeKey));
  const wanted = new Set(SHARED.shared.flatMap((s) => s.symbols));
  const isShared = (c: string) => inUse.has(normalizeKey(c));
  const first = other.flatMap((plant): NameOnly[] => {
    const [sym, name, synonyms, commons] = plant;
    if (kept.has(sym)) return [plant];
    const shared = commons.filter(isShared);
    return shared.length || wanted.has(sym) ? [[sym, name, shared.length ? synonyms : [], shared]] : [];
  });
  const index = buildIndex(taxa, first);
  const have = new Set(first.map(([sym]) => sym));
  const named = other.flatMap((plant): NameOnly[] => {
    const [sym, name, synonyms, commons] = plant;
    if (kept.has(sym)) return [plant];
    const misread = (n: string) => {
      const { usda_symbol: as, near } = matchName(n, index, { suggest: false });
      // A kind of a listed plant the extension doesn't have reads "Can't tell" there and has an answer on the site, so it needs the name too.
      // So does "western red columbine", a plant of its own, once "red columbine" is there.
      return as ? as !== sym : !!near || belowSpecies(n, normalizeKey(n).split(" "), index)?.key === null;
    };
    const old = commons.some(isShared) ? synonyms : synonyms.filter(misread);
    const common = commons.filter((c) => isShared(c) || misread(c));
    return have.has(sym) || old.length || common.length || misread(name) ? [[sym, name, old, common]] : [];
  });
  return withTies(taxa, named, other);
}

/** Adds the Latin names one typo away from a misspelling the extension would otherwise fix, and then their own, until there are none left. */
function withTies(taxa: Taxon[], named: NameOnly[], other: NameOnly[]): NameOnly[] {
  const split = (name: string) => normalizeKey(name).replace(/×/g, "").split(" ");
  const latin = [...taxa.map((t) => [t.accepted_name, ...t.synonyms]), ...named.map(([, name, synonyms]) => [name, ...synonyms])];
  const known = speciesWords(latin.flat().map(normalizeKey));
  const missing = new Map<string, Map<string, { plant: NameOnly; name: string }[]>>(); // genus → species word → who uses it
  for (const plant of other) {
    for (const name of [plant[1], ...plant[2]]) {
      const [genus, second] = split(name);
      if (!second || !known.has(genus) || known.get(genus)!.has(second)) continue;
      const words = missing.get(genus) ?? new Map();
      missing.set(genus, words.set(second, [...(words.get(second) ?? []), { plant, name }]));
    }
  }
  const out = new Map(named.map((p) => [p[0], p]));
  for (const [genus, words] of missing) {
    const fixable = [...known.get(genus)!];
    const left = new Set(words.keys());
    for (let grew = true; grew; ) {
      grew = false;
      for (const word of left) {
        if (!fixable.some((other) => shareASlip(word, other))) continue;
        left.delete(word);
        fixable.push(word);
        grew = true;
        for (const { plant: [sym, accepted], name } of words.get(word)!) {
          const [, , synonyms, commons] = out.get(sym) ?? [sym, accepted, [], []];
          out.set(sym, [sym, accepted, name === accepted || synonyms.includes(name) ? synonyms : [...synonyms, name], commons]);
        }
      }
    }
  }
  return [...out.values()];
}

/** All the name data the extension carries on top of the lists: nameOnlyFor's plants, and shop-title names (shopnames.ts) for the plants it knows and food crops. */
export function extensionNames(bundle: Pick<DataBundle, "taxa" | "entries">, other: NameOnly[], shop: ShopNames): { name_only: NameOnly[]; shop_names: ShopTable } {
  const name_only = nameOnlyFor(bundle, other);
  const plants = [...bundle.taxa, ...other.map(([usda_symbol, accepted_name, , common_names]) => ({ usda_symbol, accepted_name, common_names }))];
  const nameOf = new Map([...shop.plants.map(([sym, name]): [string, string] => [sym, name]), ...plants.map((p): [string, string] => [p.usda_symbol, p.accepted_name])]);
  const shop_names = shopTable(plants, shop, (sym) => nameOf.get(sym) ?? "", new Set([...bundle.taxa.map((t) => t.usda_symbol), ...name_only.map(([sym]) => sym)]));
  const has = buildIndex(bundle.taxa, name_only, undefined, shop_names);
  // Shared and loose names, as far as the extension has them, with the Latin names of the plants it doesn't know.
  const shared = (shop.shared ?? []).filter(([n]) => has.byKey.has(n));
  const also = (shop.also ?? []).filter(([n]) => has.byKey.has(n));
  const crosses = (shop.crosses ?? []).filter(([sym]) => has.bySymbol.has(sym));
  const others = [...new Set([...shared, ...crosses].flatMap(([, symbols]) => symbols))].filter((sym) => !has.bySymbol.has(sym)).map((sym): [string, string] => [sym, nameOf.get(sym) ?? sym]);
  const [loose, family] = [shop.loose ?? [], shop.family ?? []].map((names) => names.filter((n) => has.byKey.has(n)));
  const table: ShopTable = { ...shop_names, shared, also, crosses, others, loose, family };
  // A name of a plant the extension doesn't know ("narrow corncockle", "Orophaca sericea") must never be read as a variety of one it does.
  const small = buildIndex(bundle.taxa, name_only, undefined, table);
  const species = (sym: string) => twoWords(nameOf.get(sym) ?? sym);
  const full = buildShopIndex(plants, shop, (sym) => nameOf.get(sym) ?? "");
  const owners = new Map<string, Set<string>>();
  for (const [sym, name, synonyms, commons] of [...other, ...shop.plants]) for (const n of [name, ...synonyms, ...commons]) owners.set(n, (owners.get(n) ?? new Set()).add(sym));
  const listed = new Map<string, string[]>(); // the lists' own names count too: "Creeping Water-Primrose" is a listed plant's
  for (const t of bundle.taxa) for (const n of t.common_names) { const key = normalizeKey(n).replace(/ /g, ""); listed.set(key, [...(listed.get(key) ?? []), t.usda_symbol]); }
  for (const n of shop.ask) owners.set(n, new Set([...(owners.get(n) ?? []), ...(shop.same?.[n] ?? []), ...(listed.get(normalizeKey(n).replace(/ /g, "")) ?? [])]));
  // "Seeds" too: "Shadow beni" alone is no plant to it, but "Shadow Beni Seeds" would be sesame ("beni").
  // "White crownvetch" is also typed "White Crown Vetch", which the listed plant's own name ("Crown vetch") is inside of.
  const apart = new Map(bundle.taxa.flatMap((t) => t.common_names).filter((n) => /[- ]/.test(n)).map((n) => [normalizeKey(n).replace(/ /g, ""), n]));
  const spelledApart = (n: string) => n.replace(/[^ -]+$/, (last) => apart.get(normalizeKey(last)) ?? last);
  const misread = [...owners].filter(([n, own]) => [...new Set([n, `${n} Seeds`, `${n} Tree`, n.replace(/[- ]bush$/i, " shrub"), spelledApart(n)])].some((title) => { const as = matchName(title, small, { suggest: false }).usda_symbol; return as && !own.has(as) && ![...own].some((sym) => species(sym) === species(as)); })).map(([n]) => {
    const key = normalizeKey(n).replace(/ /g, "");
    const whole = full.look(key);
    return whole?.symbol || whole?.elsewhere ? `${key}!` : key;
  });
  return { name_only, shop_names: { ...table, stop: [...new Set([shop_names.stop, ...misread])].join("|") } };
}

const cache = new WeakMap<DataBundle, NameIndex>();
export function indexFor(bundle: DataBundle, extra?: NameOnly[]): NameIndex {
  if (extra) return buildIndex(bundle.taxa, extra);
  const hit = cache.get(bundle);
  if (hit) return hit;
  const idx = buildIndex(bundle.taxa, bundle.name_only, undefined, bundle.shop_names as ShopTable | undefined);
  cache.set(bundle, idx);
  return idx;
}

/**
 * For the comma rule in clean.ts. Answers are remembered per text, and typo suggestions are skipped (codex review 050 P2/P3):
 * the result page asks again for every retry link.
 */
export function nameCheckFor(index: NameIndex): NameCheck {
  const seen = new Map<string, { symbol: string | null; named: boolean; cultivar: string | null; variety: string | null; scientific: boolean; genus: boolean }>();
  return {
    near: (text) => !!suggestName(normalizeKey(text), index) || [text, `${text}s`].some((t) => index.shop && wholeName(t.trim().split(/\s+/), index.shop)), // "Lamb's Ear" is lamb's-ears
    isName: (text) => { const m = matchName(text, index, { suggest: false }); return !!(m.usda_symbol && !m.variety_text) || !!m.candidates?.length || (!!index.shop && !!wholeName(text.trim().split(/\s+/), index.shop)); },
    exact: (text) => { const r = lookup(normalizeKey(text), index); return !!r.hit || r.many; },
    knownCultivar: (symbol, text) => !!findCultivar(index.cultivars, symbol, text),
    commaName: (parts) => index.commaNames.get(commaKey(parts)) ?? [],
    part: (text) => {
      const known = seen.get(text);
      if (known) return known;
      const m = text ? matchName(text, index, { suggest: false }) : null;
      const accepted = m?.usda_symbol ? index.bySymbol.get(m.usda_symbol)?.accepted_name : undefined;
      const scientific = !!accepted && normalizeKey(text) === normalizeKey(accepted);
      const genus = !!accepted && !text.trim().includes(" ") && normalizeKey(text) === normalizeKey(accepted.split(" ")[0]);
      const answer = { symbol: m?.usda_symbol ?? null, named: !!m?.usda_symbol || (m?.candidates?.length ?? 0) > 0, cultivar: m?.cultivar_text ?? null, variety: m?.variety_text ?? null, scientific, genus };
      seen.set(text, answer);
      return answer;
    },
  };
}
