/**
 * What people type or paste around plant names: cart rows, bullets, "and" lists, questions, web links. Only for pasted lists; a shop
 * page is read by pagename.ts. Pure words, no plant data: what is a plant comes from the NameCheck.
 */
import type { NameCheck } from "./clean";

/** Words of a cart or a spreadsheet header. A line with nothing else is not a plant. */
const CART_WORDS = new Set(("name names item items plant plants product products description qty quantity price prices unit units each cost amount size "
  + "total totals subtotal sub grand order shipping handling delivery tax taxes estimated sales discount cart shopping list my checkout").split(" "));
const words = (text: string): string[] => text.toLowerCase().split(/[^\p{L}\p{N}'’]+/u).filter(Boolean);
export function isCartRow(text: string): boolean {
  const left = words(text).filter((w) => !/^\d+$/.test(w));
  return left.length > 0 && left.every((w) => CART_WORDS.has(w));
}

const QUESTION_START = /^\s*(?:hi|hello|hey|is|are|can|could|should|will|would|do|does|did|am|i(?!\.)|i['’]m|we|what|what['’]s|whats|where|how|which|why|when|who|tell|please|help|want)\b/i;
const MIN_SENTENCE_WORDS = 3;
/** A question or a sentence about a plant, not a name: "Is English ivy banned in California?" */
export const isSentence = (line: string): boolean => words(line).length >= MIN_SENTENCE_WORDS && (QUESTION_START.test(line) || /\?\s*$/.test(line));
export const isLink = (line: string): boolean => /^\s*(?:https?:\/\/|www\.)\S+\s*$/i.test(line);

/** Bullets, emoji and "1." or "3" in front. Quotes stay (a cultivar), and so do × and + (a hybrid). */
const FRONT = /^(?:[^\p{L}\p{N}'‘"“×+]+|\d{1,3}(?:[.)]\s*|\s+))+(?=\S)/u;
/**
 * What is left of a price or a table row at the end: "-", "@ each", "x 2", "!!!", "2 4.00". No two parts can match the same letters, so a
 * long run of symbols is read once and never tried in every combination.
 */
const BACK = /(?:\s(?:each|ea)(?![\p{L}\p{N}])|\s[x×]\s?\d+(?:[.,]\d+)*|\s\d+(?:[.,]\d+)*|[^\p{L}\p{N}'’"”×])+$/iu;
const SMALL_WORDS = /^(?:(?:and|plus|also|some|my|our|the|an?)\s+)+/i;

/** The name in a cleaned item, or "" when the item is a cart row or has no letters. */
export function nameIn(text: string, check?: NameCheck): string {
  if (!/\p{L}/u.test(text) || isCartRow(text)) return "";
  if (isLink(text) || asksAbout(text, check)) return text;
  const name = text.replace(FRONT, "").replace(BACK, "");
  if (!check) return name;
  const plant = check.part(text).symbol; // "English ivy - Zone 5" reads as English ivy; without the 5 it doesn't
  if (plant && check.part(name).symbol !== plant) return text;
  if (!SMALL_WORDS.test(name)) return name;
  const whole = check.part(name); // "The Cedars manzanita" is a name; "a scotch broom" reads "a" as a variety
  return whole.named && !whole.variety ? name : name.replace(SMALL_WORDS, "");
}

/** Marks that can sit between two plants. "/" often gives one plant's other name, so there both sides have to be sure. */
const JOINS: { mark: RegExp; list?: boolean; sure?: boolean }[] = [{ mark: /\s*;\s*/, list: true }, { mark: /\s+(?:and|plus|&|\+)\s+/i }, { mark: /\s*\/\s*/, sure: true }];

/**
 * "English ivy and scotch broom" as two items. Only when every side names a plant, they are different plants, and the whole isn't one
 * plant's name itself. A Latin name beside a common name may be one plant said twice, so it stays whole and the matcher decides or asks.
 * Semicolons follow the comma rule: a plain line is a list, a shop title is one product.
 */
export function joinedItems(text: string, clean: (t: string) => string, shopTitle: boolean, check?: NameCheck): string[] {
  if (!check) return [text];
  const whole = check.part(clean(text));
  if (whole.symbol && !whole.variety && !whole.cultivar) return [text];
  return JOINS.reduce<string[]>((items, { mark, list, sure }) => items.flatMap((item) => {
    const parts = item.split(mark).filter((p) => clean(p));
    if (parts.length < 2) return [item];
    if (list && !shopTitle) return parts;
    if (!list && item.includes(";")) return [item];
    const read = parts.map((p) => check.part(nameIn(clean(p), check)));
    const symbols = read.flatMap((r) => r.symbol ?? []);
    const latin = read.filter((r) => r.scientific || r.genus).length;
    const apart = read.every((r) => (sure ? r.symbol : r.named)) && new Set(symbols).size === symbols.length && (latin === 0 || latin === read.length);
    return apart ? parts : [item];
  }), [text]);
}

const MAX_NAME_WORDS = 5;
const MAX_SENTENCE_WORDS = 40;
const MAX_LIST_WORDS = 400;
const MAX_FOUND = 4;
/** The words of a line without the marks between them. "&" stays: a few names have one. */
const wordsOf = (line: string): string[] => line.replace(/[?!.,;:()[\]]+/g, " ").split(/\s+/).filter((w) => /[\p{L}\p{N}&×]/u.test(w));
/** Every plant name in these words, in order, longest first at each word. */
function namesIn(all: string[], check: NameCheck): string[] {
  const found: string[] = [];
  for (let at = 0; at < all.length; at++) {
    for (let size = Math.min(MAX_NAME_WORDS, all.length - at); size > 0; size--) {
      const stretch = all.slice(at, at + size).join(" ");
      const read = check.exact?.(stretch);
      if (!read) continue;
      found.push(stretch);
      at += size - 1;
      break;
    }
  }
  return found;
}

/** The first name of each plant: "English ivy (Hedera helix)" is one plant, not two. */
function onePerPlant(names: string[], check: NameCheck): string[] {
  const plants = names.map((n) => check.part(n).symbol ?? n.toLowerCase());
  return names.filter((_, i) => plants.indexOf(plants[i]) === i);
}

/** The plants named inside a sentence. Only offered to check, never answered: "yellow foxtail lily" holds another plant's name. */
export const namesInSentence = (line: string, check: NameCheck): string[] => onePerPlant(namesIn(wordsOf(line).slice(0, MAX_SENTENCE_WORDS), check), check).slice(0, MAX_FOUND);

/** The plants in a line that is nothing but plant names one after another, or [] when a word is left over. */
export function allPlants(line: string, check: NameCheck): string[] {
  const all = wordsOf(line).slice(0, MAX_LIST_WORDS);
  const names = namesIn(all, check);
  return names.length > 0 && names.join(" ") === all.join(" ") ? onePerPlant(names, check) : [];
}
/** The same, when the line is sure to be a list. Two one-word names ("olive lily") may be one plant I don't know, so at least two have to be longer. */
export function runTogether(line: string, check: NameCheck): string[] {
  const long = namesIn(wordsOf(line).slice(0, MAX_LIST_WORDS), check).filter((n) => n.includes(" "));
  return long.length > 1 ? allPlants(line, check) : [];
}

const QUOTED_VARIETY = /(?<=\s)['‘"“]([^'‘’"“”]{1,40})['’"”]/g;
/** A sentence, unless it is one plant's name with a question mark: "Tree of heaven?", "2 English ivy?", "Scotch broom 'Lena'?" */
export function asksAbout(line: string, check?: NameCheck): boolean {
  if (!isSentence(line)) return false;
  if (!check || QUESTION_START.test(line)) return true;
  // Quoted words are a variety, unless they are a plant's name themselves.
  const plain = line.replace(QUOTED_VARIETY, (quoted, inside: string) => (check.exact?.(inside) ? quoted : " "));
  const all = wordsOf(plain).filter((w) => /[^\d]/.test(w)).slice(0, MAX_SENTENCE_WORDS);
  const names = namesIn(all, check);
  return names.join(" ") !== all.join(" ") || onePerPlant(names, check).length !== 1;
}

/** The last word as one plant: "English ivies" → "English ivy", "roses" → "rose". The likeliest spelling first. */
export function singulars(name: string): string[] {
  if (!/[a-z]{3,}s$/i.test(name) || /ss$/i.test(name)) return [];
  return [...(/ies$/i.test(name) ? [name.slice(0, -3) + "y"] : []), name.slice(0, -1), ...(/es$/i.test(name) ? [name.slice(0, -2)] : [])];
}

/** The list travels in the address, and servers refuse a very long one with a blank page. This much always fits. */
export const MAX_LINK_LIST = 6000;
const encoded = (list: string): number => new URLSearchParams({ list }).toString().length;
/** How many lines were pasted, from the address: only a plain whole number that is more than what arrived counts. */
export function pastedLines(param: unknown, arrived: number): number | null {
  const n = typeof param === "string" && /^\d{1,6}$/.test(param) ? Number(param) : 0;
  return n > arrived ? n : null;
}
export const fitsInLink = (list: string): boolean => encoded(list) <= MAX_LINK_LIST;
/** The result page's address for a list too long to send whole: its first lines, and how many lines were pasted. */
export function linkFor(state: string, list: string): string {
  const lines = list.split(/\r?\n/).filter((l) => l.trim());
  let size = 0;
  const cut = lines.findIndex((l) => (size += encoded(`${l}\n`)) > MAX_LINK_LIST);
  // One line that is too long by itself is no plant name; its start is enough to say so.
  const kept = cut < 0 ? lines : cut === 0 ? [[...lines[0]].slice(0, 200).join("")] : lines.slice(0, cut);
  return `/result?${new URLSearchParams({ state, list: kept.join("\n"), pasted: String(lines.length) })}`;
}
