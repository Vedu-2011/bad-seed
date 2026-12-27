import raw from "./cultivars.json";
import { normalizeKey } from "./clean";
import type { ListEntry } from "./schema";

/**
 * The cultivar rule (a plant-invasion researcher's advice, docs/experts/EXPERTS.md): a trade or cultivar name gets its parent plant's
 * verdict, unless an official assessment shows the cultivar is sterile AND easy to tell apart. Look-alikes never get an exception.
 * An assessment speaks for its own state only (UF/IFAS = Florida), never for another state's law.
 */
export interface CultivarSource { name: string; short: string; kind: "assessment" | "reference"; state?: string; url: string }
export interface CultivarRow {
  name: string; aka?: string[]; source: string; url: string; read_on: string;
  status?: string; sterile?: string; tell_apart?: string; evidence?: string;
}
export interface CultivarData { sources: Record<string, CultivarSource>; bySymbol: Map<string, CultivarRow[]> }

interface CultivarFile { sources: Record<string, CultivarSource>; plants: { usda_symbol: string; cultivars: CultivarRow[] }[] }

export function cultivarData(file: CultivarFile): CultivarData {
  return { sources: file.sources, bySymbol: new Map(file.plants.map((p) => [p.usda_symbol, p.cultivars])) };
}

export const DEFAULT_CULTIVARS: CultivarData = cultivarData(raw as CultivarFile);

/** One plain line for a card whose plant was typed with a variety name. */
export const CULTIVAR_LINE = "A named variety gets the same answer as its plant, unless an official list shows it is sterile and easy to tell apart.";

const QUOTES = /['‘’"“”]/g;
/** Letter case, spaces and quotes don't matter: 'Fire Ball' = FireBall = fireball. */
export const cultivarKey = (text: string): string => normalizeKey(text.replace(QUOTES, " ")).replace(/ /g, "");

/** Words that say nothing about which variety it is. */
const PLAIN = /^(?:shrubs?|plants?|live)$/;
export interface ExemptName { name: string; sure: boolean }
/**
 * Which of a list's exempt names the typed text means, or null. Shops print a plant's code name and its trade name together
 * ("'NCEA1' Fire Ball Seedless® PP28,641"), so it is sure only when exempt names, and the plant's own names, cover every word.
 * With other words left ("'Compactus', compare NCEA1", or "Aurea Nana", another plant than 'Aurea') it is not sure, so never "exempt".
 */
export function exemptNameIn(names: string[], typed: string, plantNames: string[] = []): ExemptName | null {
  const words = normalizeKey(typed.replace(QUOTES, " ")).split(" ").filter(Boolean);
  const covered = words.map((w) => PLAIN.test(w));
  const cover = (key: string): boolean => {
    let hit = false;
    for (let from = 0; key && from < words.length; from++) {
      for (let to = from + 1; to <= words.length; to++) {
        if (words.slice(from, to).join("") === key) { covered.fill(true, from, to); hit = true; }
      }
    }
    return hit;
  };
  // The longest name first, so the answer quotes "Fire Ball Seedless" and not a part of it.
  const hits = [...names].sort((a, b) => cultivarKey(b).length - cultivarKey(a).length).filter((n) => cover(cultivarKey(n)));
  if (!hits.length) return null;
  for (const n of plantNames) cover(cultivarKey(n));
  return { name: hits[0], sure: covered.every(Boolean) };
}

/** The known cultivar row of this plant that the text names, or null. */
export function findCultivar(data: CultivarData, symbol: string, text: string): CultivarRow | null {
  const want = cultivarKey(text);
  if (!want) return null;
  return (data.bySymbol.get(symbol) ?? []).find((r) => [r.name, ...(r.aka ?? [])].some((n) => cultivarKey(n) === want)) ?? null;
}

/** Only an official assessment row that shows the cultivar is sterile AND easy to tell apart earns an exception. */
export function isException(row: CultivarRow, data: CultivarData): boolean {
  const src = data.sources[row.source];
  return src?.kind === "assessment" && !!src.state && row.sterile === "yes" && row.tell_apart === "yes";
}

/** What a law row's own words say about a typed cultivar: it names it as left out, or it leaves some cultivars out ("depends"). */
export type LawCultivarRule = { kind: "exempt"; name: string } | { kind: "depends"; words: string } | null;

const SAYS = /^The list says: (.+)$/;
const NAMED_EXCEPT = /\bexcept the cultivars? (.+)$/i;
const ONLY_INCLUDED = /\bincluding the cultivars? (.+?) and excluding all other cultivars\b/i;
/** Wisconsin's barberry row: the plain plant and these cultivars, no others. */
const THESE_ONLY = /\bonly applies to\b.*\bthe following cultivars: (.+)$/i;
const SOME_LEFT_OUT = /\bexcept all cultivars\b|\bexcept male cultivars\b|\bcultivated varieties are exempt\b|\bexempted varieties\b|\bvarieties may be exempted\b|\byellow and gold leaf forms\b/i;

const namesIn = (list: string): string[] => list.split(/,?\s+and\s+|,\s*/).map((n) => n.replace(QUOTES, "").trim()).filter(Boolean);

export function lawCultivarRule(e: ListEntry, cultivar: string, plantNames: string[] = []): LawCultivarRule {
  const want = cultivarKey(cultivar);
  if (!want) return null;
  for (const line of e.limits ?? []) {
    const words = SAYS.exec(line)?.[1];
    if (!words) continue;
    const only = ONLY_INCLUDED.exec(words) ?? THESE_ONLY.exec(words);
    if (only) return namesIn(only[1]).some((n) => cultivarKey(n) === want) ? null : { kind: "depends", words };
    const named = NAMED_EXCEPT.exec(words);
    if (named) {
      const hit = exemptNameIn(namesIn(named[1]), cultivar, plantNames);
      if (hit) return hit.sure ? { kind: "exempt", name: hit.name } : { kind: "depends", words };
    }
    if (SOME_LEFT_OUT.test(words)) return { kind: "depends", words };
  }
  return null;
}
