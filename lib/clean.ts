import { asksAbout, isLink, joinedItems, nameIn } from "./typed";

/** Strip sizes, pot sizes, prices and pack counts from a shop line. Pure, shared by the site and the extension. */
const NOISE: RegExp[] = [
  /\$\s?\d[\d,]*(\.\d+)?/g,
  /\b\d+(\.\d+)?\s?(?:(?:gal(?:lon)?s?|qt|quarts?|oz|ft|feet|foot|inch(?:es)?|in|cm)(?:(?![a-z])\.?|(?=(?:pot|container)s?\b))|"|')/gi, // "3 in" and "3inPot", not the start of "3 Indigo bush"
  /#\s?\d+\s*(container|pot)?/gi,
  /\bpack of \d+\b/gi,
  /\b(in an? )?(pots?|containers?)\b/gi,
  /\b\d+\s?[- ]?(pack|pk|count|ct|plants?)\b/gi,
  /\b(qty|quantity)\s*:?\s*\d+\b/gi,
  /^\s*\d+\s*[x×]\s+/i,
  /\s\(?[x×]\s?\d+\)?\s*$/i, // "Kudzu x2", "Kudzu x 2", "Kudzu (x2)"
  /\b\d+\s?(?:pcs?|pieces?|units?|qty)\b\.?/gi, // "2 pcs", "1 qty"
  /\bqty\)?\s*$/i, // "Callery pear, qty"
  /\bU\.?S\.? plant patent (?:no\.? ?)?#?\d[\d,]*/gi,
  /\b(?:US)?PP(?:\s?#?\d[\d,]*|AF)\b/gi, // plant patent numbers: PP28,641, PPAF
  /\bCPBR(?:AF)?\b/g,
  /\(TM\)|\bTM\b/g,
  /[()[\]]/g,
];

export function cleanPlantName(raw: string): string {
  let s = raw.replace(/[™℠]/g, " ").normalize("NFKC"); // NFKC would glue the letters TM to the name
  for (const re of NOISE) s = s.replace(re, " ");
  return s.replace(/[,;|]+/g, " ").replace(/\s+/g, " ").trim();
}

/** What the comma rule asks the name data. The site builds it from the index (match.ts nameCheckFor). */
export interface NameCheck {
  /** Plants whose recorded name has these comma parts ("Buckthorn, Glossy" → glossy buckthorn); empty if none. */
  commaName(parts: string[]): string[];
  /**
   * The one plant this text names (null if none or several), whether it names any plant at all ("sedge" fits several = yes),
   * the cultivar words the matcher read after a full name ("Euonymus alatus Fireball" → "Fireball"), and whether the text is
 * exactly a plant's scientific name in any letter case ("Euonymus Alatus"), or just its genus ("Hydrilla").
   */
  part(text: string): { symbol: string | null; named: boolean; cultivar?: string | null; variety?: string | null; scientific?: boolean; genus?: boolean };
  /** True when the text is close to a plant name I know ("Purple Loostrife"), so it may be a misspelled plant. */
  near?(text: string): boolean;
  /** True when the whole text is a name shops or USDA use, even one several plants share ("yellow loosestrife"). */
  isName?(text: string): boolean;
  /** True when the text is a known cultivar of this plant (lib/cultivars.json), in any letter case, quoted or not. */
  knownCultivar?(symbol: string, text: string): boolean;
  /** True when the text is a name in the data as it stands, for finding names inside a sentence. */
  exact?(text: string): boolean;
}

/** Quoted words in a line: a cultivar ('Fine Line') or, sometimes, a plant name ("Burning Bush"). */
const QUOTED_WORDS = /['‘’"“”][^'‘’"“”]{1,40}['‘’"“”]/g;

/** Sizes like 12" or 3' use quote marks, so they go before quotes are read (codex review 050 round 6). */
const MEASURE = NOISE[1];
const withoutSizes = (text: string): string => text.replace(MEASURE, " ");

/** The quoted words of a line, joined, to carry a cultivar into a recheck ("Frangula alnus 'Fine Line'"). */
export const quotedOf = (line: string): string => (withoutSizes(line).match(QUOTED_WORDS) ?? []).join(" ");

/**
 * The key a comma name is stored under: each part normalized, joined by commas. Quoted words are left out, so a cultivar
 * doesn't hide a recorded name ("Buckthorn, Glossy, 'Fine Line'" → "buckthorn,glossy"; codex review 050 round 4).
 */
export const commaKey = (parts: string[]): string => parts.map((p) => normalizeKey(withoutSizes(p).replace(QUOTED_WORDS, " "))).filter(Boolean).join(",");

/**
 * "Fern, Asparagus" is asparagus fern, not the plant called fern asparagus. When no part of a title names the plant its words name when they are
 * joined across the comma, this gives the title turned around. Null when the title is fine as written, or when turning it settles nothing.
 */
export function turnComma(title: string, read: (text: string) => { symbol: string | null; variety?: string | null }, recorded: (parts: string[]) => boolean): string | null {
  const parts = title.split(",").map(cleanPlantName).filter((p) => normalizeKey(p));
  if (parts.length < 2 || recorded(parts)) return null;
  const joined = read(parts.join(" ")).symbol;
  const turned = [parts[1], parts[0], ...parts.slice(2)].join(" ");
  const other = read(turned);
  const another = other.symbol !== null && !other.variety && other.symbol !== joined;
  return another || (joined && !parts.some((p) => read(p).symbol === joined)) ? turned : null;
}

/** Shop words that make a line look like one product title: a digit, a price, a pot or a pack. */
const SHOP_TITLE = /\d|\$|\b(pots?|containers?|pack)\b/i;

/** A part that is only quoted words ("'Fireball'"), maybe with a size. */
const QUOTED_ONLY = /^['‘’"“”][^'‘’"“”]+['‘’"“”]$/;
const isQuotedOnly = (part: string): boolean => QUOTED_ONLY.test(cleanPlantName(part));
const SINGLE_QUOTED_ONLY = /^['‘’][^'‘’"“”]+['‘’]$/;
const isSingleQuotedOnly = (part: string): boolean => SINGLE_QUOTED_ONLY.test(cleanPlantName(part));

/**
 * Commas split a line into parts. A part that is only a size or price ("3 Gal. Pot") stays with the part before it, and so
 * does a part that is only a quoted cultivar ("'Purple Haze'"), unless the quoted words name a plant: then it stays its own part
 * and the line is asked about (codex review 050 rounds 3–4: "'Fireball'" may be a cultivar, "Burning Bush" may be a plant).
 */
/**
 * The line split at commas that are not inside a double-quoted field, so `"Barberry, Japanese"` stays one field (codex review 060
 * round 2). Single quotes are not fields: they mark cultivars and apostrophes ("Devil's walkingstick").
 */
function commaFields(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let open: string | null = null;
  for (const ch of line) {
    if (open === null && (ch === '"' || ch === "“") && cur.trim() === "") open = ch === "“" ? "”" : '"';
    else if (open !== null && (ch === open || (open === "”" && ch === '"'))) open = null;
    if (ch === "," && open === null) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out;
}

/** A part that is fully in double quotes: a field ("mystery plant"), not a cultivar. */
const isDoubleQuotedOnly = (part: string): boolean => isQuotedOnly(part) && !isSingleQuotedOnly(part);

/** The cultivar words the matcher already read in a part ("Burning Bush Fireball" → "Fireball"), quoted or not. */
const hasCultivar = (part: string, check?: NameCheck): boolean => {
  if (quotedOf(part)) return true;
  const p = check?.part(cleanPlantName(part));
  return !!p?.cultivar || !!p?.variety; // a trade name before the plant counts too ("Pink Cascade Butterfly Bush"; codex review 060 round 3)
};

function commaParts(line: string, check?: NameCheck): string[] {
  const parts: string[] = [];
  for (const p of commaFields(line)) {
    const cleaned = cleanPlantName(p);
    const prev = parts[parts.length - 1];
    // After a fully quoted field ("Burning bush", "mystery plant") a quoted part is the next field, not a cultivar (codex review 050 round 8).
    // Nor after a part that already has a cultivar ("Frangula alnus 'Fine Line', "mystery plant""; round 9).
    // Only single quotes mark an unknown cultivar ('Purple Haze'); double quotes are a field ("mystery plant") and stay their own item (codex review 060 round 1).
    const cultivar = isSingleQuotedOnly(p) && prev !== undefined && !isQuotedOnly(prev) && !hasCultivar(prev, check) && !check?.part(cleaned.slice(1, -1).trim()).named;
    if (parts.length > 0 && (cleaned === "" || cultivar || knownCultivarOf(prev, cleaned, check))) parts[parts.length - 1] += `,${p}`;
    else parts.push(p);
  }
  return parts;
}

/**
 * A part that is a KNOWN cultivar of the plant right before it, in any case and quoted or not, stays with that plant
 * ("Burning bush, fireball, 3 gal." = Euonymus alatus 'FireBall'; codex review 050 round 9 P1). An unknown word keeps today's split.
 * A part before that is a quoted field or already has a cultivar never takes one.
 */
function knownCultivarOf(prev: string | undefined, cleaned: string, check?: NameCheck): boolean {
  // A double-quoted field is its own item even when it is also a cultivar name: it may be a second plant (codex review 060 round 2).
  if (prev === undefined || !check?.knownCultivar || !cleaned || isQuotedOnly(prev) || hasCultivar(prev, check) || isDoubleQuotedOnly(cleaned)) return false;
  const plant = check.part(cleanPlantName(prev)).symbol;
  return !!plant && check.knownCultivar(plant, cleaned);
}

/**
 * A comma line that reads two ways: one plant (`plants`, checked with the line's quoted cultivar, `cultivar`) or separate plants (`parts`).
 */
export interface TwoReadings { plants: string[]; parts: string[]; cultivar: string }

const PRICE = NOISE[0];

/** Cultivar names are written with every word capitalized ("Fireball", "Fine Line"); a species name is not ("Euonymus alatus"). */
const CULTIVAR_STYLE = /^(?:[A-Z][\w'’.-]*)(?: [A-Z][\w'’.-]*){0,2}$/;

/**
 * True when a part may be a cultivar of the plant before it, so the line reads two ways (codex review 050 rounds 3–8):
 * - a quoted part that names a plant ("Burning Bush", 'Fireball'), unless the part before is itself a quoted field;
 * - an unquoted part in cultivar style after a plant, when the matcher reads the two as one plant and a cultivar
 *   ("Euonymus alatus, Fireball") or the line is a product title ("Burning Bush, Fireball, 3 gal."), and the two are not
 *   a recorded comma name ("Barberry, Japanese").
 * A part before that already has a cultivar ("Frangula alnus 'Fine Line'") never takes another.
 */
function mayBeCultivarOf(before: string, part: string, shopTitle: boolean, check: NameCheck): boolean {
  if (isQuotedOnly(before) || hasCultivar(before, check)) return false;
  if (isQuotedOnly(part)) {
    // A quoted scientific or genus name ("Hydrilla verticillata") is a plant, never a cultivar (codex review 060 round 3).
    const inner = check.part(cleanPlantName(part).slice(1, -1).trim());
    return !inner.scientific && !inner.genus;
  }
  const plant = check.part(cleanPlantName(before)).symbol;
  const alone = check.part(cleanPlantName(part));
  // A genus name ("Hydrilla") is Latin, and cultivar names can't be Latin, so it is a plant of its own (codex review 060 round 2).
  if (!plant || alone.scientific || alone.genus || !CULTIVAR_STYLE.test(cleanPlantName(part)) || check.commaName([before, part]).length > 0) return false;
  if (shopTitle) return true;
  // In a plain list, a part of two or more words that names one plant on its own is that plant ("Acer palmatum, Burning Bush"),
  // unless my cultivar data says it is a variety of the plant before it. The matcher reading trailing words as a cultivar is
  // not evidence (codex review 060 round 1).
  const words = cleanPlantName(part);
  if (alone.symbol && words.split(/\s+/).length >= 2 && !check.knownCultivar?.(plant, words)) return false;
  const both = check.part(cleanPlantName(`${before} ${part}`));
  return both.symbol === plant && !!both.cultivar;
}

/** One item of a line: its raw text (a comma-joined slice of the line) and, if it reads two ways, both readings. */
interface LineItem { text: string; readings?: TwoReadings }

/** Items as groups of part numbers; `ask` holds the plants when the group is a recorded comma name that reads two ways. */
interface PartGroup { at: number[]; ask?: string[] }

/**
 * Comma rule for parts with no quoted plant name (review 040 P1, codex review 050 P1 rounds 1–6):
 * - a name the data records WITH its comma stays whole ("Barberry, Japanese" = Berberis thunbergii). If every part also
 *   names a plant on its own, either one part IS that plant ("Alligatorweed, Pigweed": a list, so it splits and loses
 *   nothing) or the line reads two ways ("Spurge, Myrtle") and the checker asks instead of guessing;
 * - any other line with no shop words is a list ("Burning bush, Scotch broom", "Redwood, sorrel", "cattail, sedge");
 *   a whole-line match never joins two names the shopper separated;
 *   the one exception is a plant's full name written back to front, when one part names no plant ("Olive, Russian");
 * - a line with shop words splits only when every part names a plant on its own, an ambiguous name counting as a plant
 *   ("Burning bush, Scotch broom 1 gal." = 2 plants; "Butterfly Bush, Pink Cascade, 3 gal" = 1 product title).
 */
function groupParts(parts: string[], shopTitle: boolean, check: NameCheck): PartGroup[] {
  const all = [{ at: parts.map((_, i) => i) }];
  const each = parts.map((_, i) => ({ at: [i] }));
  if (parts.length === 1) return all;
  const named = parts.map((p) => check.part(cleanPlantName(p)));
  const recorded = check.commaName(parts);
  if (recorded.length > 0) {
    if (!named.every((n) => n.named)) return all;
    if (named.some((n) => n.symbol !== null && recorded.includes(n.symbol))) return each;
    return [{ at: all[0].at, ask: recorded }];
  }
  // "Olive, Russian": one part names nothing, and turned around the two are one plant's full name, so this is no list of two plants.
  if (parts.length === 2 && !named.every((n) => n.named) && !parts.some(isQuotedOnly)) {
    const turned = check.part(parts.map(cleanPlantName).reverse().join(" "));
    if (turned.symbol && !turned.variety && !turned.cultivar) return all;
  }
  if (parts.length === 2) {
    const [first, last] = parts.map(cleanPlantName);
    const bare = [first, last].every((p) => p && !p.includes(" "));
    // "Loosestrife, Yellow": one bare word names nothing and "yellow loosestrife" is a name, so the other word alone must not get an answer.
    if (bare && !named.every((n) => n.named) && (/^(?:false|mock)$/i.test(last) || check.isName?.(`${last} ${first}`))) return all;
    // "Mustard, Garlic": both words name plants, and turned around they are a third. It could be either, so ask.
    const turned = bare ? check.part(`${last} ${first}`) : null;
    if (turned?.symbol && !turned.variety && !turned.cultivar && !named.some((n) => n.symbol === turned.symbol)) return [{ at: all[0].at, ask: [turned.symbol] }];
  }
  if (!shopTitle) return each;
  return named.every((n) => n.named) ? each : all;
}

/** "Radish Seeds", "Dahlia Tubers": a part that ends in what is sold, so the next one may be the variety. */
const SOLD_AS_END = /\S\s+(?:seeds|bulbs|corms|tubers|plugs)\s*$/i;
/** "Porcelain Vine": words that end like a plant's own name, so not a variety. */
const PLANT_END = /\b(?:vines?|trees?|shrubs?|bush(?:es)?|grass(?:es)?|ferns?|lil(?:y|ies)|iv(?:y|ies)|weeds?|worts?|plants?|palms?|bamboos?|daisy|daisies|reeds?|clovers?|thistles?)\s*$/i;
/**
 * One product written "plant seeds, variety" ("Okra Seeds, Red Burgundy"). Only when the later parts are in cultivar style, name no plant
 * themselves, and the whole title is read as the same one plant the first part names. Anything else keeps the rules below.
 */
function isSeedAndVariety(parts: string[], check: NameCheck): boolean {
  if (!SOLD_AS_END.test(cleanPlantName(parts[0])) || !parts.slice(1).every((p) => CULTIVAR_STYLE.test(cleanPlantName(p)) && !check.part(cleanPlantName(p)).named && !PLANT_END.test(cleanPlantName(p)) && !check.near?.(cleanPlantName(p)))) return false;
  const first = check.part(cleanPlantName(parts[0])).symbol;
  return !!first && check.part(cleanPlantName(parts.join(","))).symbol === first;
}

/**
 * Commas split a line into parts. A size or price part and a quoted cultivar stay with the part before (commaParts). A quoted
 * part that names a plant ("Burning Bush", 'Fireball') reads two ways, but only with the item right before it: a cultivar of
 * that plant, or a plant of its own. The rest of the line is grouped as if the quoted part weren't there, so a recorded
 * comma name or another plant on the line is never hidden (codex review 050 rounds 3–6). A second quoted plant name after
 * the same item is its own item. Without a NameCheck (no data loaded), shop lines stay whole and other lines split, as before.
 */
function readCommas(raw: string, check?: NameCheck): { items: LineItem[] } {
  // A price is noise, and its commas ($1,299.00) are not item breaks (codex review 050 round 7).
  const line = raw.replace(PRICE, " ");
  if (!line.includes(",")) return { items: [{ text: raw }] };
  const parts = commaParts(line, check);
  if (parts.length === 1) return { items: [{ text: raw }] };
  const shopTitle = SHOP_TITLE.test(raw);
  if (check && isSeedAndVariety(parts, check)) return { items: [{ text: raw }] };
  if (!check) return { items: shopTitle ? [{ text: raw }] : parts.map((text) => ({ text })) };
  const quoted = parts.map((p, i) => i > 0 && mayBeCultivarOf(parts[i - 1], p, shopTitle, check));
  const base = parts.flatMap((_, i) => (quoted[i] ? [] : [i]));
  const regroup = (at: number[]): PartGroup[] => {
    const own = at.map((i) => parts[i]);
    // The size or price belongs to the whole line, so every group of it is read as part of a product title (codex review 050 round 9).
    return groupParts(own, shopTitle, check).map((g) => ({ ...g, at: g.at.map((k) => at[k]) }));
  };
  // A product-title group that holds the plant before a quoted name lets that plant go, so the question stays local to it
  // (codex review 050 round 6); a recorded comma name ("Barberry, Japanese") stays whole.
  const groups = regroup(base).flatMap((g) => {
    const before = g.at.find((i) => quoted[i + 1]);
    if (before === undefined || g.at.length === 1 || g.ask || check.commaName(g.at.map((i) => parts[i])).length > 0) return [g];
    return [{ at: [before] }, ...regroup(g.at.filter((i) => i !== before))];
  });
  const quoteOf = new Map<PartGroup, number>();
  const alone: PartGroup[] = [];
  parts.forEach((_, i) => {
    if (!quoted[i]) return;
    const owner = groups.find((g) => g.at.includes(i - 1));
    if (owner && !quoteOf.has(owner)) quoteOf.set(owner, i);
    else alone.push({ at: [i] });
  });
  const items = [...groups, ...alone].sort((a, b) => a.at[0] - b.at[0]).flatMap((g): LineItem[] => {
    const q = quoteOf.get(g);
    const own = g.at.map((i) => parts[i]).join(",");
    const ownParts = g.at.map((i) => cleanPlantName(parts[i]));
    if (q === undefined) return [{ text: own, ...(g.ask ? { readings: { plants: g.ask, parts: ownParts, cultivar: quotedOf(own) } } : {}) }];
    const cultivar = quotedOf(parts[q]) || `'${cleanPlantName(parts[q])}'`;
    const text = `${own},${parts[q]}`;
    const recorded = g.at.length > 1 ? check.commaName(g.at.map((i) => parts[i])) : [];
    // One plant: the plant the cultivar follows ("California Poppy, Burning Bush" → Eschscholzia, never the trailing burning bush;
    // codex review 050 round 9), or else the whole text.
    const whole = (g.at.length === 1 ? check.part(cleanPlantName(own)).symbol : null) ?? check.part(cleanPlantName(text)).symbol;
    const one = g.ask ?? (recorded.length > 0 ? recorded : whole ? [whole] : []);
    if (one.length === 0) return [{ text: own }, { text: parts[q] }];
    // The group is one plant in the split; it keeps its commas so a recheck reads it the same ("Spurge, Myrtle" still asks;
    // codex review 050 round 7).
    const split = [withoutSizes(own).replace(/\s+/g, " ").trim(), cleanPlantName(parts[q])];
    return [{ text, readings: { plants: one, parts: split, cultivar } }];
  });
  return { items };
}

/** Web tags copied along with a name: "<b>English ivy</b>". */
const TAG = /<\/?[a-z][^<>]*>/gi;
/** A line's items: commas first, then "and", "&", ";" and "/" between plants. A question or a web link stays whole. */
function readLine(line: string, check?: NameCheck): { items: LineItem[] } {
  const raw = line.replace(TAG, " ").replace(/&(?:amp;)+/gi, "&").replace(/&nbsp;/gi, " ");
  if (asksAbout(raw, check) || isLink(raw)) return { items: [{ text: raw }] };
  const shopTitle = SHOP_TITLE.test(raw);
  return { items: readCommas(raw, check).items.flatMap((i) => (i.readings ? [i] : joinedItems(i.text, cleanPlantName, shopTitle, check).map((text) => ({ text })))) };
}

export function itemsOfLine(line: string, check?: NameCheck): string[] {
  return readLine(line, check).items.map((i) => i.text);
}

/** One checked item: the cleaned text, plus both readings when a comma line could be one plant or several. */
export interface ListItem {
  text: string;
  readings?: TwoReadings;
  /** The item as typed, commas kept, for a line that reads two ways: the fixed cart copies it unchanged (codex review 060 round 2). */
  raw?: string;
}

/** An item as typed, plus the line's shop words it lost (the price is cut before commas are read), so it reads the same again. */
function rawOf(item: string, line: string): string {
  const lost = shopBits(line).filter((b) => !item.includes(b));
  return [item.replace(/[\s,]+$/, ""), ...lost].join(", ").replace(/\s+/g, " ").trim();
}

/** An item's words without its commas. A name written back to front ("1. Fern, Asparagus, 3 gal.") is turned around first, without its list number. */
const titleText = (item: string, check?: NameCheck): string =>
  (check && item.includes(",") && turnComma(item.split(",").map((p) => nameIn(cleanPlantName(p))).join(","), check.part, (parts) => check.commaName(parts).length > 0)) || cleanPlantName(item);
/** An item's plant name. A link is kept as pasted, because cleaning would take it apart. An item that reads two ways is never turned around. */
const itemName = (item: string, check?: NameCheck, twoWays = false): string => (isLink(item) ? item.trim() : nameIn(titleText(item, twoWays ? undefined : check), check));

export function listItems(text: string, max = 50, check?: NameCheck): ListItem[] {
  return text
    .split(/\r?\n/)
    .flatMap((line) => readLine(line, check).items.map((i): ListItem => ({ ...i, text: itemName(i.text, check, !!i.readings), ...(i.readings ? { raw: rawOf(i.text, line) } : {}) })))
    .filter((i) => i.text.length > 0)
    .slice(0, max);
}

export function splitList(text: string, max = 50, check?: NameCheck): string[] {
  return listItems(text, max, check).map((i) => i.text);
}

/**
 * The same paste with item number `at` (its place in listItems) swapped for another name, using the same line and comma
 * rules. By place, not by text, so a second line with the same words keeps its own answer (codex review 050 round 4).
 * A line with several items is written one item per line, so its other items keep their own answers.
 */
/** The price, size, pot and pack words of a line ("$12.00", "1 gal.", "#2 container"). */
const SHOP_BITS = NOISE.slice(0, 7); // price, size, #N, pack of N, pots, N-pack, qty N
const shopBits = (line: string): string[] => SHOP_BITS.flatMap((re) => line.match(re) ?? []).map((x) => x.trim()).filter(Boolean);

export function replaceItem(text: string, at: number, replacement: string, check?: NameCheck): string {
  return replacerFor(text, check)(at, replacement);
}

/** replaceItem for many swaps of one paste. The paste is read once, on the first swap, not again for every link on the page. */
export function replacerFor(text: string, check?: NameCheck): (at: number, replacement: string) => string {
  let read: { line: string; parts: string[]; places: number[] }[] | undefined;
  const readAll = () => {
    let n = 0;
    return text.split(/\r?\n/).map((line) => {
      const parts = itemsOfLine(line, check);
      return { line, parts, places: parts.map((p) => (itemName(p, check).length > 0 ? n++ : -1)) };
    });
  };
  return (at, replacement) => (read ??= readAll()).map(({ line, parts, places }) => {
    if (!places.includes(at)) return line;
    if (parts.length === 1) return replacement;
    // Each item of the line goes on its own line, so the items around the one replaced keep their answers (codex review 050 round 6).
    // A comma item keeps the line's size and price parts, so it is still read as part of a product title (codex review 060 round 1).
    // Inline or standalone, the size and price words are carried (codex review 060 round 2).
    const bits = SHOP_TITLE.test(line) ? shopBits(line) : [];
    const keep = (p: string): string => (p.includes(",") && bits.length > 0 && !SHOP_TITLE.test(p) ? `${p.trim()}, ${bits.join(" ")}` : p.trim());
    return parts.flatMap((p, i) => (places[i] === at ? [replacement] : places[i] < 0 ? [] : [keep(p)])).join("\n");
  }).join("\n");
}

/** Reading one title asks for the same stretches many times, so the last few thousand keys are kept. */
const keys = new Map<string, string>();
export function normalizeKey(name: string): string {
  let key = keys.get(name);
  if (key === undefined) {
    if (keys.size >= 5000) keys.clear();
    keys.set(name, (key = keyOf(name)));
  }
  return key;
}

function keyOf(name: string): string {
  return cleanPlantName(name).toLowerCase().replace(/\bu\. ?s\.(?: ?a\.)?/g, "us").replace(/[‘’']/g, "").replace(/[^a-z0-9× ]+/g, " ").replace(/\bssp\b/g, "subsp").replace(/\s+/g, " ")
    .replace(/([a-z]{3,}) (?:x|×) (?=[a-z]{3,})/g, "$1 ×").trim(); // "Typha x glauca" = "Typha ×glauca"
}
