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

/** The key a comma name is stored under: each part normalized, joined by commas. */
export const commaKey = (parts: string[]): string => parts.map((p) => normalizeKey(p)).filter(Boolean).join(",");

/** Shop words that make a line look like one product title: a digit, a price, a pot or a pack. */
const SHOP_TITLE = /\d|\$|\b(pots?|containers?|pack)\b/i;

/** A part that is only a quoted cultivar ("'Fireball'"), maybe with a size: it belongs to the plant before it (codex review 050 P2). */
const QUOTED_ONLY = /^['‘’"“”][^'‘’"“”]+['‘’"“”]$/;

/**
 * Commas split a line into parts. A part that is only a size or price ("3 Gal. Pot") or only a quoted cultivar ("'Fireball'")
 * stays with the part before it.
 */
function commaParts(line: string): string[] {
  const parts: string[] = [];
  for (const p of line.split(",")) {
    const cleaned = cleanPlantName(p);
    if (parts.length > 0 && (cleaned === "" || QUOTED_ONLY.test(cleaned))) parts[parts.length - 1] += `,${p}`;
    else parts.push(p);
  }
  return parts;
}

/** A comma line that reads two ways: one plant whose name the data records with this comma, or separate plants. */
export interface TwoReadings { plants: string[]; parts: string[] }

/**
 * Comma rule (review 040 P1, codex review 050 P1 rounds 1–3):
 * - a part that is only a size, a price or a quoted cultivar stays with its plant ("Butterfly Bush, 3 Gal. Pot" = 1 plant);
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
  const parts = commaParts(line);
  if (parts.length === 1) return { items: [line] };
  const shopTitle = SHOP_TITLE.test(line);
  if (!check) return { items: shopTitle ? [line] : parts };
  const named = parts.map((p) => check.part(cleanPlantName(p)));
  const recorded = check.commaName(parts);
  if (recorded.length > 0) {
    if (!named.every((n) => n.named)) return { items: [line] };
    if (named.some((n) => n.symbol !== null && recorded.includes(n.symbol))) return { items: parts };
    return { items: [line], readings: { plants: recorded, parts: parts.map((p) => cleanPlantName(p)) } };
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

/** The same paste with one checked item swapped for another name, using the same line and comma rules as splitList. */
export function replaceItem(text: string, typed: string, replacement: string, check?: NameCheck): string {
  return text.split(/\r?\n/).map((line) => {
    const parts = itemsOfLine(line, check);
    if (parts.length === 1) return cleanPlantName(line) === typed ? replacement : line;
    return parts.map((p) => (cleanPlantName(p) === typed ? ` ${replacement}` : p)).join(",").trim();
  }).join("\n");
}

export function normalizeKey(name: string): string {
  return cleanPlantName(name).toLowerCase().replace(/[‘’']/g, "").replace(/[^a-z0-9× ]+/g, " ").replace(/\s+/g, " ").trim();
}
