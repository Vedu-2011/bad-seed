import type { DataBundle, ListEntry, NameMatch, Rung, Taxon, Verdict, VerdictResult } from "./schema";
import { matchName, indexFor, type NameIndex } from "./match";
import { effectOf, RUNG_LABEL } from "./copy";
import { normalizeKey } from "./clean";
import { dateSentence, stillListed, todayISO } from "./dates";
import { stateName } from "./states";

const LEGACY: Record<Rung, VerdictResult> = {
  BAN: "Illegal here", LAW: "Illegal here", VAR: "Illegal here", REG: "Illegal here",
  ADV: "On invasive list here", NL: "Not on any list here", CT: "Can't tell",
};

/** "Oregon's noxious weed list" style subject for a sentence. */
const entryLabel = (e: ListEntry) => (e.state === "US" ? "The federal noxious weed list" : `${stateName(e.state)}'s ${effectOf(e) === "advisory" ? "invasive list" : "noxious weed list"}`);

const ORDER: Rung[] = ["BAN", "LAW", "VAR", "REG", "ADV", "NL", "CT"];

/** The rung one row gives on its own. */
export function rungOfEntry(e: ListEntry): Rung {
  const effect = effectOf(e);
  if (effect === "advisory") return "ADV";
  if (effect === "regulated") return "REG";
  if (e.variety_only) return "VAR";
  return effect === "sale_ban" ? "BAN" : "LAW";
}

/** The ONE verdict function. The site and the extension both call it, so their answers cannot disagree. */
export function verdictFor(input: string, state: string, bundle: DataBundle, index: NameIndex = indexFor(bundle), today: string = todayISO()): Verdict {
  return verdictFromMatch(matchName(input, index), state, bundle, index, today);
}

/** Which rows a state's verdicts use: its own lists plus the federal list. */
export function rowsFor(bundle: DataBundle, state: string): ListEntry[] {
  return bundle.entries.filter((e) => e.state === state || e.state === "US");
}

/** Dr. Samuel Chan (Oregon State Sea Grant), Dec 20 2026: lists only work as one layer; they can't catch hitchhikers. */
export const NOT_A_GUARANTEE = "That is not a guarantee: it doesn't make the plant native or harmless, and no list can catch bugs or weed seeds hitchhiking in the pot.";

function reasonFor(rung: Rung, name: string, state: string, top: ListEntry | null): string {
  const st = stateName(state);
  switch (rung) {
    case "BAN": return `The law says: “${top!.sale_quote}”`;
    case "LAW": return top!.state === "US" ? "It is on the federal noxious weed list, which applies in every state." : `It is on ${st}'s noxious weed list, which is law.`;
    case "VAR": return `${top!.state === "US" ? "The federal" : `${st}'s`} noxious weed list names only some kinds of ${name}.`;
    case "REG": return `${st} allows it with rules.`;
    case "ADV": return `${st}'s invasive plant council lists it. That is advice, not a law.`;
    case "NL": return `${name} is not on any list I have for ${st}. ${NOT_A_GUARANTEE}`;
    default: return "";
  }
}

type Relatives = { byName: Map<string, string[]>; nameOf: Map<string, string> };
const relativesCache = new WeakMap<DataBundle, Relatives>();
/** Accepted name ↔ symbol for every plant in the bundle, so a species can find its listed varieties and a variety its species. */
function relativesFor(bundle: DataBundle): Relatives {
  const hit = relativesCache.get(bundle);
  if (hit) return hit;
  const byName = new Map<string, string[]>();
  const nameOf = new Map<string, string>();
  for (const t of bundle.taxa) {
    const n = t.accepted_name.toLowerCase();
    byName.set(n, [...(byName.get(n) ?? []), t.usda_symbol]);
    nameOf.set(t.usda_symbol, t.accepted_name);
  }
  const out = { byName, nameOf };
  relativesCache.set(bundle, out);
  return out;
}

/**
 * Rows that apply to the matched plant in a state:
 * - its own rows;
 * - rows for its genus and, when it is a variety or subspecies, its species (a list that names a group covers its members);
 * - rows for its own varieties or subspecies, marked "only some kinds" (kudzu: Oregon lists Pueraria montana var. lobata).
 */
const GENUS_WIDE = /\bspp\b|\ball other species\b|\bgenus\b/i;
const HAS_EXCEPTION = /\bexcept|\bexcluding\b|\bnot to include\b|\bother than\b|\bnative\b|\bonly\b|\bexotics?\b|\bnon-?native\b/i;

/** A genus row counts for a species only when it names the whole genus ("Tamarix spp.", "Cytisus"), not one hybrid filed under it. */
function genusRowFor(e: ListEntry, genus: string, plant: string): ListEntry | null {
  const listed = (e.listed_as ?? "").trim();
  const bare = new RegExp(`^${genus}\\b\\s*(L\\.|Mill\\.)?\\s*$`, "i").test(listed);
  if (!bare && !GENUS_WIDE.test(listed)) return null;
  if (!HAS_EXCEPTION.test(listed)) return { ...e, limits: [...(e.limits ?? []), `This row names the whole genus ${genus}, which includes ${plant}.`] };
  return { ...e, variety_only: true, limits: [...(e.limits ?? []), `This row names ${genus} with exceptions ("${listed}"), so check whether ${plant} is left out.`] };
}

function rowsForPlant(symbol: string, name: string, state: string, bundle: DataBundle, today: string): ListEntry[] {
  const rel = relativesFor(bundle);
  const lower = name.toLowerCase();
  const parts = lower.split(/\s+/);
  // A row whose "comes off the list" day has passed no longer counts.
  const inState = (e: ListEntry) => (e.state === state || e.state === "US") && stillListed(e, today);
  // For a variety, its species' rows count in full.
  const species = new Set(parts.length > 2 ? rel.byName.get(parts.slice(0, 2).join(" ")) ?? [] : []);
  const own = new Set([symbol, ...species]);
  const rows = bundle.entries.filter((e) => own.has(e.usda_symbol) && inState(e));
  // A list may name a whole genus (Tamarix spp.); only those rows carry down to a species.
  const genusName = name.split(/\s+/)[0];
  const genusSyms = new Set(parts.length > 1 ? (rel.byName.get(parts[0]) ?? []).filter((g) => !own.has(g)) : []);
  const fromGenus = bundle.entries
    .filter((e) => genusSyms.has(e.usda_symbol) && inState(e))
    .flatMap((e) => genusRowFor(e, genusName, name) ?? []);
  const kids = bundle.entries
    .filter((e) => !own.has(e.usda_symbol) && !genusSyms.has(e.usda_symbol) && inState(e) && (rel.nameOf.get(e.usda_symbol) ?? "").toLowerCase().startsWith(`${lower} `))
    .map((e): ListEntry => ({
      ...e, variety_only: true,
      limits: [...(e.limits ?? []), `This row names ${rel.nameOf.get(e.usda_symbol)}, one kind of ${name}.`],
    }));
  return [...rows, ...fromGenus, ...kids].sort((a, b) => ORDER.indexOf(rungOfEntry(a)) - ORDER.indexOf(rungOfEntry(b)) || (a.state === "US" ? 1 : 0) - (b.state === "US" ? 1 : 0));
}

/** The common name the person typed, if it is one of this plant's; otherwise USDA's first one. */
function commonNameFor(taxon: Taxon | undefined, input: string): string {
  if (!taxon) return "";
  const typed = ` ${normalizeKey(input)} `;
  const inInput = taxon.common_names.filter((c) => typed.includes(` ${normalizeKey(c)} `)).sort((a, b) => b.length - a.length);
  return inInput[0] ?? taxon.common_names[0] ?? "";
}

const MAX_CANDIDATES = 4;
/** A name that fits more than one plant: still "Can't tell", but say what each plant is in this state. */
function candidatesFor(symbols: string[], state: string, bundle: DataBundle, index: NameIndex | undefined, today: string): NonNullable<Verdict["candidates"]> {
  return symbols.slice(0, MAX_CANDIDATES).flatMap((symbol) => {
    const name = index?.bySymbol.get(symbol)?.accepted_name ?? relativesFor(bundle).nameOf.get(symbol);
    if (!name) return [];
    const top = rowsForPlant(symbol, name, state, bundle, today)[0] ?? null;
    const rung: Rung = top ? rungOfEntry(top) : "NL";
    const words = RUNG_LABEL[rung](state, top);
    return [{ symbol, name, words: words.charAt(0).toLowerCase() + words.slice(1) }];
  });
}

export function verdictFromMatch(match: NameMatch, state: string, bundle: DataBundle, index?: NameIndex, today: string = todayISO()): Verdict {
  const base = { input_text: match.input_text, state };
  if (!match.usda_symbol) {
    const candidates = match.candidates?.length ? candidatesFor(match.candidates, state, bundle, index, today) : [];
    const reason = candidates.length
      ? `That name fits ${candidates.length === MAX_CANDIDATES && (match.candidates?.length ?? 0) > MAX_CANDIDATES ? "several" : candidates.length} plants, so I won't guess. ${candidates.map((c) => `${c.name}: ${c.words}.`).join(" ")} Type the scientific name to check one.`
      : match.confidence_note;
    return {
      ...base, rung: "CT", result: "Can't tell", usda_symbol: null, name: "", common_name: "", entries: [], top: null, reason,
      ...(candidates.length ? { candidates } : {}), ...(match.suggestion ? { suggestion: match.suggestion } : {}),
    };
  }
  const taxon: Taxon | undefined = index?.bySymbol.get(match.usda_symbol);
  const entries = rowsForPlant(match.usda_symbol, match.proposed_name, state, bundle, today);
  const top = entries[0] ?? null;
  // A variety-only row never outranks a full listing; a full LAW row beats VAR (ORDER handles it).
  const listed: Rung = top ? rungOfEntry(top) : "NL";
  const common_name = commonNameFor(taxon, match.input_text);
  if (match.variety_text) {
    // Only the plant type matched; the named variety was not checked. A law list may leave some varieties out, so never say more than "depends".
    const rung: Rung = listed === "BAN" || listed === "LAW" ? "VAR" : listed;
    const note = match.confidence_note;
    const reason = rung === "VAR" && listed !== "VAR"
      ? `${note} ${entryLabel(top!)} names ${match.proposed_name}. Some lists leave out certain varieties, so check the source.`
      : `${note} ${reasonFor(rung, match.proposed_name, state, top)}`;
    return { ...base, rung, result: LEGACY[rung], usda_symbol: match.usda_symbol, name: match.proposed_name, common_name, entries, top, reason: withDates(reason, top, today) };
  }
  return {
    ...base, rung: listed, result: LEGACY[listed], usda_symbol: match.usda_symbol, name: match.proposed_name,
    common_name, entries, top,
    reason: withDates(reasonFor(listed, match.proposed_name, state, top), top, today),
  };
}

/** A row with a start or end date says so in the reason, so no answer reads as a flat yes when a date changes it. */
function withDates(reason: string, top: ListEntry | null, today: string): string {
  const d = dateSentence(top, today);
  return d ? `${reason} ${d}` : reason;
}
