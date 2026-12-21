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

/**
 * How well a piece of text names a plant: "exact" = the whole text is one plant's name (no variety words dropped),
 * "loose" = it names a plant only after dropping a variety or trade name, null = no plant. The site builds it from the index.
 */
export type NameCheck = (text: string) => "exact" | "loose" | null;

/** Shop words that make a line look like one product title: a digit, a price, a pot or a pack. */
const SHOP_TITLE = /\d|\$|\b(pots?|containers?|pack)\b/i;

/** Commas split a line into parts; a part that is only a size or price ("3 Gal. Pot") stays with the part before it. */
function commaParts(line: string): string[] {
  const parts: string[] = [];
  for (const p of line.split(",")) {
    if (parts.length > 0 && cleanPlantName(p) === "") parts[parts.length - 1] += `,${p}`;
    else parts.push(p);
  }
  return parts;
}

/**
 * Comma rule (review 040 P1):
 * - a line that is one plant's full name stays whole ("Barberry, Japanese" = Berberis thunbergii),
 *   unless every part also names a plant on its own ("Redwood, sorrel" = 2 plants; codex review 050 P1);
 * - a part that is only a size or price stays with its plant ("Butterfly Bush, 3 Gal. Pot" = 1 plant);
 * - a line with no shop words is a list ("Burning bush, Scotch broom" = 2 plants);
 * - a line with shop words splits only when every part names a plant on its own
 *   ("Burning bush, Scotch broom 1 gal." = 2 plants; "Butterfly Bush, Pink Cascade, 3 gal" = 1 product title).
 * Without a NameCheck (no data loaded), shop lines stay whole, as before.
 */
export function itemsOfLine(line: string, check?: NameCheck): string[] {
  if (!line.includes(",")) return [line];
  const parts = commaParts(line);
  if (parts.length === 1) return [line];
  const everyPartNamed = (): boolean => !!check && parts.every((p) => check(cleanPlantName(p)) !== null);
  if (check?.(cleanPlantName(line)) === "exact") return everyPartNamed() ? parts : [line];
  if (!SHOP_TITLE.test(line)) return parts;
  return everyPartNamed() ? parts : [line];
}

export function splitList(text: string, max = 50, check?: NameCheck): string[] {
  return text
    .split(/\r?\n/)
    .flatMap((line) => itemsOfLine(line, check))
    .map((l) => cleanPlantName(l))
    .filter((l) => l.length > 0)
    .slice(0, max);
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
