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
 * Comma rule: a line with a digit, price, pot or pack word is ONE shop title, so its commas stay inside it
 * ("Butterfly Bush, 3 Gal. Pot"). Any other line with commas is a list: "Burning bush, Scotch broom" = 2 plants.
 */
const SHOP_TITLE = /\d|\$|\b(pots?|containers?|pack)\b/i;
export function itemsOfLine(line: string): string[] {
  return line.includes(",") && !SHOP_TITLE.test(line) ? line.split(",") : [line];
}

export function splitList(text: string, max = 50): string[] {
  return text
    .split(/\r?\n/)
    .flatMap(itemsOfLine)
    .map((l) => cleanPlantName(l))
    .filter((l) => l.length > 0)
    .slice(0, max);
}

/** The same paste with one checked item swapped for another name, using the same line and comma rules as splitList. */
export function replaceItem(text: string, typed: string, replacement: string): string {
  return text.split(/\r?\n/).map((line) => {
    const parts = itemsOfLine(line);
    if (parts.length === 1) return cleanPlantName(line) === typed ? replacement : line;
    return parts.map((p) => (cleanPlantName(p) === typed ? ` ${replacement}` : p)).join(",").trim();
  }).join("\n");
}

export function normalizeKey(name: string): string {
  return cleanPlantName(name).toLowerCase().replace(/[‘’']/g, "").replace(/[^a-z0-9× ]+/g, " ").replace(/\s+/g, " ").trim();
}
