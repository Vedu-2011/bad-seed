/**
 * Ask before answering. A shop title or a pasted line never gets a verdict by itself: it becomes a question ("Is this the plant?"), or a
 * "Can't tell" with a few plants to pick from. The lists answer only for a plant the shopper said yes to or picked.
 * One exception: the text prints one plant's full scientific name and nothing else that could matter, so nothing was guessed (`scientificIn`).
 *
 * A `Reading` has no verdict in it on purpose: it carries names only, so a page that shows one can't show an answer by mistake.
 */
import { cleanPlantName, normalizeKey, quotedOf } from "./clean";
import { matchName, sharedNameKin, type NameIndex } from "./match";
import { nameOnly, namesOf, optionFor, type Named, type PickOption } from "./pick";
import type { DataBundle, Taxon, Verdict } from "./schema";
import { isShopWord, isTypeWord, meansOtherAfter, meansOtherBefore } from "./title";
import { verdictFor, verdictFromMatch } from "./verdict";

/** How many next-best plants "No, pick another" offers. */
export const NEXT_BEST = 3;
export const QUESTION = "Is this the plant?";
export const YES = "Yes, check it";
export const NO = "No, pick another";
export const CANT_TELL = "Can't tell";
export const ONE_OF_THESE = "Is it one of these?";
export const SCIENTIFIC_NOTE = "The full scientific name is written there, so I didn't have to ask.";

export type Reading =
  /** The full scientific name of one plant is printed, and the matcher reads the same plant. */
  | { kind: "scientific"; option: PickOption }
  | { kind: "ask"; best: PickOption; others: PickOption[] }
  /** No best match. `split` is set when the line holds several plants. `picker` is false when typing one name wouldn't help. */
  | { kind: "cant"; say: string; options: PickOption[]; split?: string[]; picker: boolean };

/** "Scotch broom (Cytisus scoparius)". */
export const plantWords = (o: PickOption): string => (o.common ? `${o.common.charAt(0).toUpperCase()}${o.common.slice(1)} (${o.name})` : o.name);
export const PICK_AGAIN = "Not this plant? Pick another";
export const confirmedWords = (o: PickOption): string => `You said this is ${plantWords(o)}.`;

/** A short mark of the line's words, so a yes never carries over to a line that has changed. */
function markOf(text: string): string {
  let h = 5381;
  // The key keeps a to z only, so every other letter is added: "érable" and "çrable" are not the same line.
  const key = normalizeKey(text), rest = (text.normalize("NFKC").match(/[^a-zA-Z\P{L}]/gu) ?? []).join("");
  for (const ch of key + rest || text.trim()) h = ((h * 33) ^ ch.codePointAt(0)!) >>> 0;
  return h.toString(36);
}
/** What a "yes" sends: the plant, and the mark of the line's words. Two lines with the same words share one yes. */
export const yesFor = (text: string, symbol: string): string => `${symbol}.${markOf(text)}`;
/** Takes the yes for this line back, so it is a question again. */
export const undoFor = (text: string): string => `.${markOf(text)}`;
/** True when the shopper pressed "Not this plant?" on this line last, so even a printed scientific name is a question again. */
export const tookBack = (yeses: string[], text: string): boolean => yeses.filter((y) => y.split(".")[1] === markOf(text)).pop() === undoFor(text);
/** The plant the shopper said this line is, or null. The last one wins. A yes for other words, or for a plant I don't have, counts for nothing. */
export function saidYes(yeses: string[], text: string, index: NameIndex): PickOption | null {
  const mark = markOf(text);
  const last = yeses.filter((y) => y.split(".")[1] === mark).pop();
  const t = last ? index.bySymbol.get(last.split(".")[0]) : undefined;
  return t ? optionIn(text, t) : null;
}

const RANK = /^(?:ssp|subsp|subspecies|var|variety|f|forma|x)$/;

/** All a line may hold besides its words and quote marks. Anything else ("не", "仿真", "≠", "🚫", "é", "?") is something I can't explain. */
const PLAIN = /^[a-z0-9\s.,;:()[\]/\-–—‐‑·•|&+*#$£€™®©×½¼¾_'‘’"“”]*$/i;
/** Words from the shop list that are goods of their own: "Hedera helix plant label" is a label. */
const GOODS = /^(?:tags?|labels?|labeled|reads|trellis|trays?|cells?)$/;
/** One or two digits are a count. More may name a variety ("Cynodon dactylon 419"). */
const LONG_NUMBER = /^\d{3,}$/;

/** True when the text has quoted words that aren't one of the plant's own names. 'Tree' and '419' are varieties there, not shop words. */
function quotesMore(text: string, own: ReadonlySet<string>): boolean {
  return /['‘’"“”]/.test(text
    .replace(/(?<![\p{L}\p{N}])['‘"“]([^'‘’"“”]+)['’"”]/gu, (all, words: string) => (own.has(normalizeKey(words)) ? " " : all))
    .replace(/(?<!['‘"“]\s?|[\d.])\d+(?:\.\d+)?\s?['’"”]/g, " ") // 12" and 3'
    .replace(/(?<=\p{L})['’](?=\p{L})/gu, "")); // St. John's wort
}

/**
 * True when a text says nothing but the plant's scientific name (`printed`), its own common names, and shop words like "3 gal" or "vine".
 * Any other word may make it another plant or no plant at all ("v. americanus", "(native)", "'Americanus'", "silk", "remover"). There is no
 * list of such words: a word, a quoted name or a sign I can't explain means I ask.
 */
function saysOnly(text: string, t: Taxon, printed: string[]): boolean {
  const keys = new Set([...printed, ...t.common_names.map(normalizeKey), normalizeKey(t.accepted_name)].filter(Boolean).sort((a, b) => b.length - a.length));
  if (!PLAIN.test(text) || quotesMore(text, keys)) return false;
  let left = ` ${normalizeKey(cleanPlantName(text))} `;
  for (const key of keys) while (left.includes(` ${key} `)) left = left.replace(` ${key} `, " | ");
  return left.split(" ").every((w) => !w || w === "|" || (isShopWord(w) && !GOODS.test(w) && !LONG_NUMBER.test(w)) || isTypeWord(w));
}

/**
 * The plants whose full scientific name (genus and species) is printed in these texts. `sure` is false when anything around the name could
 * make it another plant: a subspecies, a cross, a second genus, words like "alternative to", or any word `saysOnly` can't explain.
 */
export function scientificIn(texts: string[], index: NameIndex): { symbols: string[]; sure: boolean } {
  const symbols = new Set<string>(), genera = new Set<string>(), loose = new Set<string>();
  const printed = new Set<string>();
  let sure = true;
  for (const text of texts) {
    const words = normalizeKey(text).split(" ");
    for (let i = 0; i < words.length; i++) {
      const cross = words[i + 1] === "x" ? 1 : 0;
      const keys = cross ? [`${words[i]} x ${words[i + 2]}`, `${words[i]} ${words[i + 2]}`] : [`${words[i]} ${words[i + 1]}`];
      const key = keys.find((k) => index.sciKeys.has(k));
      if (!key) { if (index.genera.has(words[i])) loose.add(words[i]); continue; }
      const end = i + cross + 2;
      printed.add(key);
      // Every plant that uses these two words counts, so a name two plants share is never sure.
      for (const h of index.byKey.get(key) ?? []) symbols.add(h.taxon.usda_symbol);
      genera.add(words[i]);
      const longer = index.byKey.get(`${key} ${words[end]}`);
      if (RANK.test(words[end] ?? "") || longer?.some((h) => !symbols.has(h.taxon.usda_symbol))) sure = false;
      if (meansOtherBefore(words.slice(0, i).join(" ")) || meansOtherAfter(words.slice(end).join(" "))) sure = false;
      i = end - 1;
    }
  }
  if ([...loose].some((g) => !genera.has(g))) sure = false;
  const only = symbols.size === 1 ? index.bySymbol.get([...symbols][0]) : undefined;
  if (!only || !texts.every((text) => saysOnly(text, only, [...printed]))) sure = false;
  return { symbols: [...symbols], sure };
}

interface Weighed { symbol: string; named: Named; words: string[] }
interface Words { byWord: Map<string, Weighed[]>; rare: (word: string) => number; place: Map<string, number> }
const wordCache = new WeakMap<NameIndex, Words>();
function wordsOf(index: NameIndex): Words {
  const hit = wordCache.get(index);
  if (hit) return hit;
  const byWord = new Map<string, Weighed[]>();
  let count = 0;
  for (const [t, names] of namesOf(index)) for (const named of names) {
    const w: Weighed = { symbol: t.usda_symbol, named, words: [...new Set(named.key.split(" "))] };
    count++;
    for (const word of w.words) { const list = byWord.get(word); if (list) list.push(w); else byWord.set(word, [w]); }
  }
  // On a tie the plants this has list rows for anywhere come first: those are the ones where the answer matters. bySymbol holds them first.
  const place = new Map([...index.bySymbol.keys()].map((s, i) => [s, i]));
  const out = { byWord, place, rare: (word: string) => Math.log(count / (byWord.get(word)?.length ?? count)) };
  wordCache.set(index, out);
  return out;
}

/** A word in the name that the text doesn't have costs this much of what a shared word earns. */
const MISSING_COST = 0.5;
/** The last plant word says what kind of plant it is ("Rose Glow Barberry" is a barberry), so it counts this many times. */
const KIND_WEIGHT = 1.5;
/** Scores this close are a tie. */
const TIE = 1;

/** Plants whose names share the most, and the rarest, words with the text. Names only: it never looks at a list. */
export function closestPlants(text: string, index: NameIndex, skip: ReadonlySet<string> = new Set(), max = NEXT_BEST): PickOption[] {
  const { byWord, rare, place } = wordsOf(index);
  const words = normalizeKey(text).split(" ").filter((w) => w.length > 2 && !isShopWord(w));
  // USDA runs some names together ("crapemyrtle", "blackgum") that shops write as two words.
  const typed = new Set([...words, ...words.slice(1).map((w, i) => words[i] + w).filter((w) => byWord.has(w))]);
  const kindWord = [...words].reverse().find((w) => !isTypeWord(w) && (index.plantWords.has(w) || index.genera.has(w)));
  const earns = (w: string): number => rare(w) * (w === kindWord ? KIND_WEIGHT : 1);
  const best = new Map<string, { score: number; named: Named }>();
  for (const word of typed) {
    if (isTypeWord(word)) continue;
    for (const { symbol, named, words: own } of byWord.get(word) ?? []) {
      if (skip.has(symbol)) continue;
      const score = own.reduce((sum, w) => sum + (typed.has(w) ? earns(w) : -MISSING_COST * rare(w)), 0);
      const had = best.get(symbol);
      if (score > 0 && (!had || score > had.score)) best.set(symbol, { score, named });
    }
  }
  const round = (n: number): number => Math.round(n / TIE);
  const ranked = [...best].sort(([a, x], [b, y]) => round(y.score) - round(x.score) || place.get(a)! - place.get(b)!);
  const out: PickOption[] = [];
  const species = new Set([...skip].map((s) => speciesOf(index.bySymbol.get(s)?.accepted_name ?? "")));
  for (const [symbol, { named }] of ranked) {
    const t = index.bySymbol.get(symbol);
    if (out.length === max) break;
    // One line per species: its subspecies and varieties would fill the list with the same plant.
    // A whole genus is not a plant to buy, so it is never a suggestion.
    if (!t || !t.accepted_name.includes(" ") || species.has(speciesOf(t.accepted_name))) continue;
    species.add(speciesOf(t.accepted_name));
    out.push(optionFor(t, named));
  }
  return out;
}
const speciesOf = (name: string): string => normalizeKey(name).replace(/ x /, " ").split(" ").slice(0, 2).join(" ");

/** The plant with the common name the text uses, if it uses one. */
function optionIn(text: string, t: Taxon): PickOption {
  const typed = ` ${normalizeKey(text)} `;
  const used = t.common_names.filter((c) => typed.includes(` ${normalizeKey(c)} `)).sort((a, b) => b.length - a.length)[0];
  return { ...optionFor(t), ...(used ? { common: nameOnly(used) } : {}) };
}

const SHARED_NAME = "More than one plant goes by that name, so I won't guess.";
const NO_PLANT = "I can't tell what plant this is.";

/**
 * What to show for a title or line before the shopper has said anything. `texts` are the places the shop prints a name (a page's title and its
 * "Botanical Name:" line); a pasted line is its own only text. `v` is the answer the lists would give, used only to know which plants the
 * matcher could mean: none of its words get out of here, apart from the ones that say how to retype a line. `ask` asks even when a full
 * scientific name is printed, for a shopper who said that isn't the plant.
 */
export function readName(v: Verdict, index: NameIndex, texts: string[] = [v.input_text], ask = false): Reading {
  const text = v.input_text;
  if (v.split?.length) {
    const two = !!v.candidates?.length;
    const options = two ? optionsFor(v.candidates!.map((c) => c.symbol), text, index).slice(0, NEXT_BEST) : [];
    return { kind: "cant", say: two ? `This could be one plant or ${v.split.length} plants: ${v.split.join(" and ")}. I won't guess. Pick the one you mean.` : v.reason, options, split: v.split, picker: false };
  }
  const m = matchName(text, index);
  const printed = scientificIn(texts, index);
  const matched = v.usda_symbol ?? m.usda_symbol;
  if (!ask && matched && printed.sure && printed.symbols.length === 1 && printed.symbols[0] === matched) return { kind: "scientific", option: optionsFor([matched], text, index)[0] };
  // A sentence or a link: the matcher may read a plant off its end, but the card has to say what to type instead.
  const meant = v.suggestion ? index.byKey.get(normalizeKey(v.suggestion)) ?? [] : [];
  const shared = [...(v.candidates ?? []).map((c) => c.symbol), ...(m.candidates ?? []), ...(meant.length > 1 ? meant.map((h) => h.taxon.usda_symbol) : [])];
  const onlyPrinted = printed.symbols.length === 1 ? printed.symbols[0] : undefined;
  const best = onlyPrinted ?? matched ?? m.kind_of?.symbol ?? m.near ?? (meant.length === 1 ? meant[0].taxon.usda_symbol : undefined);
  const known = [...(matched ? [matched] : []), ...printed.symbols, ...shared, ...(shared.length ? sharedNameKin(shared, text, index) : [])];
  const [first] = best ? optionsFor([best], text, index) : [];
  const next = (skip: string[], max: number): PickOption[] => {
    const named = optionsFor(known.filter((s) => !skip.includes(s)), text, index).slice(0, max);
    return [...named, ...closestPlants(text, index, new Set([...skip, ...named.map((o) => o.symbol)]), max - named.length)];
  };
  if (first) return { kind: "ask", best: first, others: next([first.symbol], NEXT_BEST) };
  const options = next([], NEXT_BEST);
  return { kind: "cant", say: shared.length ? SHARED_NAME : v.no_name && !v.candidates ? v.reason : NO_PLANT, options, picker: true };
}

function optionsFor(symbols: string[], text: string, index: NameIndex): PickOption[] {
  return [...new Set(symbols)].flatMap((s) => { const t = index.bySymbol.get(s); return t ? [optionIn(text, t)] : []; });
}

/** The lists' answer for the plant the shopper said yes to. The line's own words still count, so a variety a list leaves out is still left out. */
export function verdictOnceConfirmed(text: string, option: Pick<PickOption, "symbol" | "name">, state: string, bundle: DataBundle, index: NameIndex): Verdict {
  const own = verdictFor(text, state, bundle, index);
  if (own.usda_symbol === option.symbol || matchName(text, index).kind_of?.symbol === option.symbol) return own;
  const cultivar = quotedOf(text);
  if (cultivar) {
    const v = verdictFor(`${option.name} ${cultivar}`, state, bundle, index);
    if (v.usda_symbol === option.symbol) return { ...v, input_text: text };
  }
  const match = { input_text: option.name, proposed_name: option.name, usda_symbol: option.symbol, how: "exact" as const, confidence_note: "Name matches exactly." };
  return { ...verdictFromMatch(match, state, bundle, index), input_text: text };
}
