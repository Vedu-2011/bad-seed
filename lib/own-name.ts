import { findCultivar } from "./cultivars";
import { normalizeKey } from "./clean";
import { loadIndex } from "./data";

/** Letters and digits only, one space between words, and the last word without its plural: "English  Ivies" → "english ivy". Nothing is thrown away, so extra words still count. */
const bare = (t: string): string => t.normalize("NFKC").toLowerCase().replace(/['’‘]/g, "").replace(/[^\p{L}\p{N}×]+/gu, " ").trim().replace(/ies$/, "y").replace(/s$/, "");

/**
 * The plant's own name that this text is, or undefined when there is anything else in it. A shop's title or a shared link can put any words
 * around a name ("Approved English ivy"), and the site finds the plant in there, but those words are not the plant's name and I don't repeat them as if they were.
 */
export function ownName(text: string, symbol: string | undefined | null): string | undefined {
  const t = symbol ? loadIndex().bySymbol.get(symbol) : undefined, key = bare(text);
  return t && key ? [...t.common_names, t.accepted_name, ...t.synonyms].find((n) => bare(n) === key) : undefined;
}

/** Words for how a plant looks, which can sit in front of its name and say nothing else. */
const LOOKS = /^(?:dwarf|compact|tall|weeping|climbing|trailing|variegated|white|red|pink|purple|blue|yellow|orange|gold|golden|silver|green|black)$/;
/** True when the text is the plant's own name, alone, with a word for its looks ("dwarf burning bush"), or with a variety I know: "Euonymus alatus 'Fireball'". */
export function isPlantName(text: string, symbol: string | undefined | null): boolean {
  if (!symbol) return false;
  if (ownName(text, symbol)) return true;
  const t = loadIndex().bySymbol.get(symbol), key = bare(text), at = ` ${key} `;
  if (!t) return false;
  return [...t.common_names, t.accepted_name, ...t.synonyms].some((n) => {
    const name = ` ${bare(n)} `, from = at.indexOf(name);
    if (from < 0 || name.length < 5) return false;
    const rest = `${at.slice(0, from)} ${at.slice(from + name.length)}`.trim();
    if (rest.split(/ +/).every((w) => LOOKS.test(w))) return true;
    const row = rest && findCultivar(loadIndex().cultivars, symbol, normalizeKey(rest));
    return !!row && [row.name, ...(row.aka ?? [])].some((c) => bare(c) === bare(rest));
  });
}
