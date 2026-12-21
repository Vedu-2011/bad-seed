/** Strip sizes, pot sizes, prices and pack counts from a shop line. Pure, shared by the site and the extension. */
const NOISE: RegExp[] = [
  /\$\s?\d[\d,]*(\.\d+)?/g,
  /\b\d+(\.\d+)?\s?(gal(lon)?s?\.?|qt\.?|quarts?|oz\.?|ft\.?|feet|foot|in\.?|inch(es)?|cm|"|')/gi,
  /#\s?\d+\s*(container|pot)?/gi,
  /\bpack of \d+\b/gi,
  /\b(in an? )?(pots?|containers?)\b/gi,
  /\b\d+\s?[- ]?(pack|pk|count|ct|plants?)\b/gi,
  /\b(qty|quantity)\s*:?\s*\d+\b/gi,
  /^\s*\d+\s*[x×]\s+/i,
  /[()[\]]/g,
];

export function cleanPlantName(raw: string): string {
  let s = raw.normalize("NFKC");
  for (const re of NOISE) s = s.replace(re, " ");
  return s.replace(/[,;|]+/g, " ").replace(/\s+/g, " ").trim();
}

/** What the comma rule asks the name data. The site builds it from the index (match.ts nameCheckFor). */
export interface NameCheck {
  /** Plants whose recorded name has these comma parts ("Buckthorn, Glossy" → glossy buckthorn); empty if none. */
  commaName(parts: string[]): string[];
  /** The one plant this text names (null if none or several) and whether it names any plant at all ("sedge" fits several = yes). */
  part(text: string): { symbol: string | null; named: boolean };
}

/** Quoted words in a line: a cultivar ('Fine Line') or, sometimes, a plant name ("Burning Bush"). */
const QUOTED_WORDS = /['‘’"“”][^'‘’"“”]{1,40}['‘’"“”]/g;

/** The quoted words of a line, joined, to carry a cultivar into a recheck ("Frangula alnus 'Fine Line'"). */
export const quotedOf = (line: string): string => (line.match(QUOTED_WORDS) ?? []).join(" ");

/**
 * The key a comma name is stored under: each part normalized, joined by commas. Quoted words are left out, so a cultivar
 * doesn't hide a recorded name ("Buckthorn, Glossy, 'Fine Line'" → "buckthorn,glossy"; codex review 050 round 4).
 */
export const commaKey = (parts: string[]): string => parts.map((p) => normalizeKey(p.replace(QUOTED_WORDS, " "))).filter(Boolean).join(",");

/** Shop words that make a line look like one product title: a digit, a price, a pot or a pack. */
const SHOP_TITLE = /\d|\$|\b(pots?|containers?|pack)\b/i;

/** A part that is only quoted words ("'Fireball'"), maybe with a size. */
const QUOTED_ONLY = /^['‘’"“”][^'‘’"“”]+['‘’"“”]$/;
const isQuotedOnly = (part: string): boolean => QUOTED_ONLY.test(cleanPlantName(part));

/**
 * Commas split a line into parts. A part that is only a size or price ("3 Gal. Pot") stays with the part before it, and so
 * does a part that is only a quoted cultivar ("'Purple Haze'"), unless the quoted words name a plant: then it stays its own part
 * and the line is asked about (codex review 050 rounds 3–4: "'Fireball'" may be a cultivar, "Burning Bush" may be a plant).
 */
function commaParts(line: string, check?: NameCheck): string[] {
  const parts: string[] = [];
  for (const p of line.split(",")) {
    const cleaned = cleanPlantName(p);
    const cultivar = isQuotedOnly(p) && !check?.part(cleaned.slice(1, -1).trim()).named;
    if (parts.length > 0 && (cleaned === "" || cultivar)) parts[parts.length - 1] += `,${p}`;
    else parts.push(p);
  }
  return parts;
}

/**
 * A comma line that reads two ways: one plant (`plants`, checked with the line's quoted cultivar, `cultivar`) or separate plants (`parts`).
 */
export interface TwoReadings { plants: string[]; parts: string[]; cultivar: string }

/**
 * Comma rule (review 040 P1, codex review 050 P1 rounds 1–4):
 * - a part that is only a size, a price or a quoted cultivar stays with its plant ("Butterfly Bush, 3 Gal. Pot" = 1 plant);
 * - a quoted part that names a plant reads two ways ("Japanese maple, "Burning Bush"", "Burning bush, 'Fireball'"): ask;
 * - a name the data records WITH its comma stays whole ("Barberry, Japanese" = Berberis thunbergii). If every part also
 *   names a plant on its own, either one part IS that plant ("Alligatorweed, Pigweed": a list, so it splits and loses
 *   nothing) or the line reads two ways ("Spurge, Myrtle") and the checker asks instead of guessing (`readings`);
 * - any other line with no shop words is a list ("Burning bush, Scotch broom", "Redwood, sorrel", "cattail, sedge");
 *   a whole-line match never joins two names the shopper separated;
 * - a line with shop words splits only when every part names a plant on its own, an ambiguous name counting as a plant
 *   ("Burning bush, Scotch broom 1 gal." = 2 plants; "Butterfly Bush, Pink Cascade, 3 gal" = 1 product title).
 * Without a NameCheck (no data loaded), shop lines stay whole and other lines split, as before.
 */
function readLine(line: string, check?: NameCheck): { items: string[]; readings?: TwoReadings } {
  if (!line.includes(",")) return { items: [line] };
  const parts = commaParts(line, check);
  if (parts.length === 1) return { items: [line] };
  const shopTitle = SHOP_TITLE.test(line);
  if (!check) return { items: shopTitle ? [line] : parts };
  const ask = (plants: string[]) => ({ items: [line], readings: { plants, parts: parts.map((p) => cleanPlantName(p)), cultivar: quotedOf(line) } });
  if (parts.slice(1).some(isQuotedOnly)) {
    const whole = check.part(cleanPlantName(line)).symbol;
    return whole ? ask([whole]) : { items: parts };
  }
  const named = parts.map((p) => check.part(cleanPlantName(p)));
  const recorded = check.commaName(parts);
  if (recorded.length > 0) {
    if (!named.every((n) => n.named)) return { items: [line] };
    if (named.some((n) => n.symbol !== null && recorded.includes(n.symbol))) return { items: parts };
    return ask(recorded);
  }
  if (!shopTitle) return { items: parts };
  return { items: named.every((n) => n.named) ? parts : [line] };
}

export function itemsOfLine(line: string, check?: NameCheck): string[] {
  return readLine(line, check).items;
}

/** One checked item: the cleaned text, plus both readings when a comma line could be one plant or several. */
export interface ListItem { text: string; readings?: TwoReadings }

export function listItems(text: string, max = 50, check?: NameCheck): ListItem[] {
  return text
    .split(/\r?\n/)
    .flatMap((line) => {
      const { items, readings } = readLine(line, check);
      return items.map((l) => ({ text: cleanPlantName(l), ...(readings ? { readings } : {}) }));
    })
    .filter((i) => i.text.length > 0)
    .slice(0, max);
}

export function splitList(text: string, max = 50, check?: NameCheck): string[] {
  return listItems(text, max, check).map((i) => i.text);
}

/**
 * The same paste with item number `at` (its place in listItems) swapped for another name, using the same line and comma
 * rules. By place, not by text, so a second line with the same words keeps its own answer (codex review 050 round 4).
 */
export function replaceItem(text: string, at: number, replacement: string, check?: NameCheck): string {
  let n = 0;
  return text.split(/\r?\n/).map((line) => {
    const parts = itemsOfLine(line, check);
    const places = parts.map((p) => (cleanPlantName(p).length > 0 ? n++ : -1));
    if (!places.includes(at)) return line;
    if (parts.length === 1) return replacement;
    return parts.map((p, i) => (places[i] === at ? ` ${replacement}` : p)).join(",").trim();
  }).join("\n");
}

export function normalizeKey(name: string): string {
  return cleanPlantName(name).toLowerCase().replace(/[‘’']/g, "").replace(/[^a-z0-9× ]+/g, " ").replace(/\s+/g, " ").trim();
}
