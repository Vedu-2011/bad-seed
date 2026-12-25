import type { DataBundle, ListEntry, NameMatch, NoteLink, Rung, Taxon, Verdict, VerdictResult } from "./schema";
import { ASK_NAME, matchName, indexFor, printsKind, sharedNameKin, spacedTwins, type NameIndex } from "./match";
import { adviceList, citesRule, effectOf, formatAsOf, isSeedOnly, phaseInFor, rungWords, EXEMPTIONS_MAY_APPLY } from "./copy";
import { normalizeKey, type TwoReadings } from "./clean";
import { dateSentence, stillListed, todayISO } from "./dates";
import { stateName } from "./states";
import NATIVE_KINDS from "./native-kinds.json";
import CROP_KINDS from "./crop-kinds.json";
import { CULTIVAR_LINE, DEFAULT_CULTIVARS, exemptNameIn, findCultivar, isException, lawCultivarRule, type CultivarData, type CultivarRow, type ExemptName } from "./cultivars";

const LEGACY: Record<Rung, VerdictResult> = {
  BAN: "Illegal here", LAW: "Illegal here", VAR: "Illegal here", REG: "Illegal here",
  ADV: "On invasive list here", NL: "Not on any list here", CT: "Can't tell",
};

/** "Oregon's noxious weed list" style subject for a sentence. */
const entryLabel = (e: ListEntry) => (e.state === "US" ? "The federal noxious weed list" : `${stateName(e.state)}'s ${phaseInFor(e) ? "invasive plant list" : effectOf(e) === "advisory" ? adviceList(e) : "noxious weed list"}`);

const ORDER: Rung[] = ["BAN", "LAW", "VAR", "REG", "ADV", "NL", "CT"];

/** Iowa lists the wild sunflower and says "Wild strain only", so a packet of garden sunflower seeds is not on that list for sure. */
const WILD_ONLY = /\bwild strain only\b/i;

/** The rung one row gives on its own. */
export function rungOfEntry(e: ListEntry): Rung {
  const effect = effectOf(e);
  if (effect === "advisory") return "ADV";
  if (effect === "regulated") return "REG";
  if (e.variety_only || (e.limits ?? []).some((l) => WILD_ONLY.test(l))) return "VAR";
  return effect === "sale_ban" ? "BAN" : "LAW";
}

/** The ONE verdict function. The site and the extension both call it, so their answers cannot disagree. */
export function verdictFor(input: string, state: string, bundle: DataBundle, index: NameIndex = indexFor(bundle), today: string = todayISO(), opts: { shop?: boolean } = {}): Verdict {
  return verdictFromMatch(matchName(input, index, opts), state, bundle, index, today);
}

/**
 * A comma line that reads as one plant or as separate plants ("Spurge, Myrtle"): "Can't tell", never a guess (codex review 050 P1).
 * The card says what the one plant is in this state and offers both readings to check.
 */
export function verdictForReadings(input: string, readings: TwoReadings, state: string, bundle: DataBundle, index: NameIndex = indexFor(bundle), today: string = todayISO()): Verdict {
  const candidates = candidatesFor(readings.plants, state, bundle, index, today).map((c) => {
    if (!readings.cultivar) return c;
    // The preview is the verdict of the exact query the link checks, so an exempt cultivar reads as exempt (codex review 050 round 5).
    const query = `${c.name} ${readings.cultivar}`;
    const exact = verdictFor(query, state, bundle, index, today);
    // The query reads as another taxon ("Pueraria montana var. lobata"): preview that one, so the words match what the link checks (codex review 060 round 3).
    if (exact.usda_symbol && exact.usda_symbol !== c.symbol) {
      const other = rungWords(exact.rung, state, exact.top, exact.federal_only);
      return { symbol: exact.usda_symbol, name: exact.name, query, words: other.charAt(0).toLowerCase() + other.slice(1) };
    }
    if (exact.usda_symbol !== c.symbol) return { ...c, query };
    const words = rungWords(exact.rung, state, exact.top, exact.federal_only);
    return { ...c, query, words: words.charAt(0).toLowerCase() + words.slice(1) };
  });
  const one = candidates.map((c) => `${c.name}, ${c.words}`).join("; or ");
  const reason = `This could be one plant${one ? ` (${one})` : ""} or ${readings.parts.length} plants: ${readings.parts.join(" and ")}. I won't guess. Check the one you mean.`;
  return {
    input_text: input, state, rung: "CT", result: "Can't tell", usda_symbol: null, name: "", common_name: "", entries: [], top: null, reason,
    ...(candidates.length ? { candidates } : {}), split: readings.parts,
  };
}

/** Which rows a state's verdicts use: its own lists plus the federal list. */
export function rowsFor(bundle: DataBundle, state: string): ListEntry[] {
  return rowsInState(bundle.entries, state);
}

/** Dr. Samuel Chan (Oregon State Sea Grant), Dec 20 2026: lists only work as one layer; they can't catch hitchhikers. */
export const NOT_A_GUARANTEE = "That is not a guarantee: it doesn't make the plant native or harmless, and no list can catch bugs or weed seeds hitchhiking in the pot.";

function reasonFor(rung: Rung, name: string, state: string, top: ListEntry | null, loaded = true): string {
  const st = stateName(state);
  const phase = top ? phaseInFor(top) : null;
  if (phase && (rung === "LAW" || rung === "VAR")) {
    const some = rung === "VAR" ? ` names ${name} but exempts some varieties` : ` names ${name}`;
    return `${st}'s invasive plant list${some}. Under P.L. 2025, c.290, sale and growing limits phase in, with exceptions and waivers. For dates and exemptions, see the ${phase.label} link below.`;
  }
  switch (rung) {
    case "BAN": return `The state says: “${top!.sale_quote}”`;
    case "LAW": return top!.state === "US" ? "It is on the federal noxious weed list, which applies in every state." : `It is on ${st}'s noxious weed list, which is law.`;
    case "VAR": return `${top!.state === "US" ? "The federal" : `${st}'s`} noxious weed list names only some kinds of ${name}, so ${EXEMPTIONS_MAY_APPLY}.`;
    case "REG": return `${st} allows it with rules.`;
    case "ADV":
      if (citesRule(top!)) {
        return top!.variety_only
          ? `${st}'s invasive list names only some kinds of ${name}. The list is advice, but the same page says a state rule covers at least one of them.`
          : `${st}'s invasive list names it. The list is advice, but the same page says a state rule covers this plant.`;
      }
      if (top!.watch) {
        const means = `at high risk of becoming invasive in ${st}, but not invasive there now. That is advice, not a law.`;
        return top!.variety_only ? `${st}'s invasive plant watch list names only some kinds of ${name}, as ${means}` : `It is on ${st}'s invasive plant watch list: ${means}`;
      }
      return top!.variety_only ? `${st}'s invasive list names only some kinds of ${name}. That is advice, not a law.` : `${st}'s invasive list names it. That is advice, not a law.`;
    case "NL": return loaded
      ? `${name} is not on any list I have for ${st}. ${NOT_A_GUARANTEE}`
      : `${name} is not on the federal noxious weed list, but it can still be on ${st}'s own lists, which I haven't loaded yet. ${NOT_A_GUARANTEE}`;
    default: return "";
  }
}

const loadedCache = new WeakMap<DataBundle, Set<string>>();
/** States with at least one row of their own that can flag a live plant (seed-law rows never do, so they don't count). */
function hasStateRows(bundle: DataBundle, state: string): boolean {
  let set = loadedCache.get(bundle);
  if (!set) { set = new Set(bundle.entries.filter((e) => !isSeedOnly(e)).map((e) => e.state)); loadedCache.set(bundle, set); }
  return set.has(state);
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
/** How make-live-bundle.mjs starts the note that names what a row leaves out. */
const LEFT_OUT_NOTE = "Not listed:";
const GENUS_WIDE = /\bspp\b|\ball other species\b|\bgenus\b/i;
/** "The list says: Perennial members only." */
const ONLY_SOME = /^The list says: (?:[\w-]+ ){1,3}only\b/i;
const HAS_EXCEPTION = /\bexcept|\bexcluding\b|\bnot to include\b|\bother than\b|\bnative\b|\bonly\b|\bexotics?\b|\bnon-?native\b/i;

/** A genus row counts for a species only when it names the whole genus ("Tamarix spp.", "Cytisus"), not one hybrid filed under it. */
function genusRowFor(e: ListEntry, genus: string, plant: string): ListEntry | null {
  const listed = (e.listed_as ?? "").trim();
  if (e.one_kind) return null; // names one hybrid, and this is a different plant
  if (e.not_for?.some((s) => plant === s || plant.startsWith(`${s} `))) return null; // the list means other species, or names this one in its own row
  if (e.genus_wide) return { ...e, limits: [...(e.limits ?? []), `This row covers ${genus} as a group, which includes ${plant}.`] };
  const bare = new RegExp(`^${genus}\\b\\s*(L\\.|Mill\\.)?\\s*$`, "i").test(listed);
  // Never drop a genus row I can't read: that would answer "not on any list" (review 070). scripts/rekey-rules.json keeps this from happening.
  if (!bare && !GENUS_WIDE.test(listed)) return { ...e, variety_only: true, limits: [...(e.limits ?? []), `This row ("${listed}") is filed under ${genus}, so check whether it means ${plant}.`] };
  // Or say apart from the name that only some of the genus counts (Illinois, sorghum: "Perennial members only."). Asked for a species that is also
  // a farm crop; Johnsongrass, the weed such a row is about, keeps its answer.
  const crop = Object.hasOwn(CROP_KINDS.weeds, plant.toLowerCase().split(/\s+/).slice(0, 2).join(" "));
  if (crop && (e.limits ?? []).some((l) => ONLY_SOME.test(l))) return { ...e, variety_only: true, limits: [...e.limits!, `This row names only some of ${genus}, so check whether ${plant} is one of them.`] };
  // Some lists print the exceptions apart from the name ("Cuscuta spp." with "Not listed: Cuscuta americana, …").
  if ((e.limits ?? []).some((l) => l.startsWith(LEFT_OUT_NOTE))) return { ...e, variety_only: true, limits: [...e.limits!, `This row names ${genus} but leaves some kinds out, so check whether ${plant} is left out.`] };
  if (!HAS_EXCEPTION.test(listed)) return { ...e, limits: [...(e.limits ?? []), `This row names the whole genus ${genus}, which includes ${plant}.`] };
  return { ...e, variety_only: true, limits: [...(e.limits ?? []), `This row names ${genus} with exceptions ("${listed}"), so check whether ${plant} is left out.`] };
}

/** Rows that can flag the plant. Seed-law rows (weed seed in seed for planting) never flag a live plant (review finding 2). */
function rowsForPlant(symbol: string, name: string, state: string, bundle: DataBundle, today: string): ListEntry[] {
  return allRowsForPlant(symbol, name, state, bundle, today).filter((e) => !isSeedOnly(e));
}

/** The strongest row first, a state's own row before the federal one, a watch-list row after the other advice rows. Among advice rows that say the same, one that cites a state rule leads, so "not a law" never sits above it. */
function strongestFirst(rows: ListEntry[]): ListEntry[] {
  const sorted = [...rows].sort((a, b) => ORDER.indexOf(rungOfEntry(a)) - ORDER.indexOf(rungOfEntry(b)) || (a.state === "US" ? 1 : 0) - (b.state === "US" ? 1 : 0) || Number(!!a.watch) - Number(!!b.watch));
  const top = sorted[0];
  if (!top || rungOfEntry(top) !== "ADV" || citesRule(top)) return sorted;
  const cited = sorted.find((e) => rungOfEntry(e) === "ADV" && !!e.variety_only === !!top.variety_only && citesRule(e));
  return cited ? [cited, ...sorted.filter((e) => e !== cited)] : sorted;
}

/** A state's rows plus the federal ones, picked out once per data file: a page asks about the same state for every title on it. */
const stateRows = new WeakMap<ListEntry[], Map<string, ListEntry[]>>();
function rowsInState(entries: ListEntry[], state: string): ListEntry[] {
  const byState = stateRows.get(entries) ?? new Map<string, ListEntry[]>();
  stateRows.set(entries, byState);
  const rows = byState.get(state) ?? entries.filter((e) => e.state === state || e.state === "US");
  byState.set(state, rows);
  return rows;
}

/** Where each plant's rows sit in `rows`, so one check doesn't read every row of a state. Places keep the rows in the lists' own order. */
interface RowPlaces { rows: ListEntry[]; bySymbol: Map<string, number[]>; below: Map<string, number[]> }
const rowPlaces = new WeakMap<DataBundle, Map<string, RowPlaces>>();
/** `below` holds, for every shorter form of a row's plant name ("pueraria montana"), the rows for a kind of it ("pueraria montana var. lobata"). */
function placesFor(bundle: DataBundle, state: string): RowPlaces {
  const byState = rowPlaces.get(bundle) ?? new Map<string, RowPlaces>();
  rowPlaces.set(bundle, byState);
  const known = byState.get(state);
  if (known) return known;
  const { nameOf } = relativesFor(bundle);
  const out: RowPlaces = { rows: rowsInState(bundle.entries, state), bySymbol: new Map(), below: new Map() };
  const put = (map: Map<string, number[]>, key: string, at: number) => { const list = map.get(key); if (list) list.push(at); else map.set(key, [at]); };
  out.rows.forEach((e, at) => {
    put(out.bySymbol, e.usda_symbol, at);
    const name = (nameOf.get(e.usda_symbol) ?? "").toLowerCase();
    for (let i = name.indexOf(" "); i >= 0; i = name.indexOf(" ", i + 1)) put(out.below, name.slice(0, i), at);
  });
  byState.set(state, out);
  return out;
}

function allRowsForPlant(symbol: string, name: string, state: string, bundle: DataBundle, today: string): ListEntry[] {
  const rel = relativesFor(bundle);
  const lower = name.toLowerCase();
  const parts = lower.split(/\s+/);
  // A row whose "comes off the list" day has passed no longer counts.
  const { rows: entries, bySymbol, below } = placesFor(bundle, state);
  const rowsOf = (symbols: Iterable<string>): ListEntry[] => [...symbols].flatMap((s) => bySymbol.get(s) ?? []).sort((a, b) => a - b).map((at) => entries[at]);
  const listed = (e: ListEntry) => stillListed(e, today);
  // For a variety, its species' rows count in full.
  const species = new Set(parts.length > 2 ? rel.byName.get(parts.slice(0, 2).join(" ")) ?? [] : []);
  const own = new Set([symbol, ...species]);
  const rows = rowsOf(own).filter(listed);
  // A list may name a whole genus (Tamarix spp.); only those rows carry down to a species.
  const genusName = name.split(/\s+/)[0];
  const genusSyms = new Set(parts.length > 1 ? (rel.byName.get(parts[0]) ?? []).filter((g) => !own.has(g)) : []);
  const fromGenus = rowsOf(genusSyms)
    .filter(listed)
    .flatMap((e) => genusRowFor(e, genusName, name) ?? []);
  const kids = (below.get(lower) ?? []).map((at) => entries[at])
    .filter((e) => !own.has(e.usda_symbol) && !genusSyms.has(e.usda_symbol) && listed(e))
    .map((e): ListEntry => ({
      ...e, variety_only: true,
      limits: [...(e.limits ?? []), `This row names ${rel.nameOf.get(e.usda_symbol)}, one kind of ${name}.`],
    }));
  return strongestFirst([...rows, ...fromGenus, ...kids]);
}

const isNativeKind = (symbol: string): boolean => Object.hasOwn(NATIVE_KINDS.kinds, symbol);
/** Grain sorghum: a farm crop of the same species as a listed weed, shattercane (scripts/crop-kinds.mjs). */
const isCropKind = (symbol: string): boolean => Object.hasOwn(CROP_KINDS.kinds, symbol);
/**
 * Rows that name only the species of a kind USDA PLANTS calls native ("Phragmites australis" for its subsp. americanus). They don't say
 * if they mean the native kind too, so on their own they never flag it: the answer is "Can't tell" (G3 fixes, item 2).
 * The same for a crop whose species a list names for its weed. Rows for the kind itself, or for the whole genus, still count.
 */
function unclearRows(symbol: string, name: string, bundle: DataBundle, rows: ListEntry[]): ListEntry[] {
  if (!isNativeKind(symbol) && !isCropKind(symbol)) return [];
  const own = name.toLowerCase().split(/\s+/).at(-1) ?? "";
  const printsIt = (e: ListEntry) => isCropKind(symbol) && normalizeKey(e.listed_as ?? "").split(" ").filter((w) => w === own).length > (name.toLowerCase().split(/\s+/)[1] === own ? 1 : 0);
  const species = relativesFor(bundle).byName.get(name.toLowerCase().split(/\s+/).slice(0, 2).join(" ")) ?? [];
  return rows.filter((e) => !isSeedOnly(e) && e.usda_symbol !== symbol && species.includes(e.usda_symbol) && !printsIt(e));
}

/** The common name the person typed, if it is one of this plant's; otherwise USDA's first one. */
function commonNameFor(taxon: Taxon | undefined, input: string): string {
  if (!taxon) return "";
  const typed = ` ${normalizeKey(input)} `;
  const inInput = taxon.common_names.filter((c) => typed.includes(` ${normalizeKey(c)} `)).sort((a, b) => b.length - a.length);
  return inInput[0] ?? taxon.common_names[0] ?? "";
}

const MAX_CANDIDATES = 4;
/** Listed plants first, the strongest answer first. A plant I can't place ("CT") still comes before one on no list. */
const CANDIDATE_ORDER: Rung[] = ["BAN", "LAW", "VAR", "REG", "ADV", "CT", "NL"];
type Candidate = NonNullable<Verdict["candidates"]>[number];

/**
 * A name that fits more than one plant: still "Can't tell", but say what each plant is in this state. The card has room for a few,
 * so the ones this state lists go first: "Spurge" in Utah shows myrtle spurge, which Utah lists, before a spurge it doesn't.
 * `more` counts the listed plants that didn't fit, so the card can say so. `listed` counts every one this state lists.
 */
interface Ranked { rung: Rung; candidate: Candidate }
interface Candidates { shown: Candidate[]; more: number; listed: number; total: number }
const NO_CANDIDATES: Candidates = { shown: [], more: 0, listed: 0, total: 0 };
function candidatesByState(symbols: string[], state: string, bundle: DataBundle, index: NameIndex | undefined, today: string, added: string[] = []): Candidates {
  const rank = (symbol: string): Ranked[] => {
    const name = index?.bySymbol.get(symbol)?.accepted_name ?? relativesFor(bundle).nameOf.get(symbol);
    if (!name) return [];
    const rows = rowsForPlant(symbol, name, state, bundle, today);
    const unclear = unclearRows(symbol, name, bundle, rows);
    const top = rows.find((e) => !unclear.includes(e)) ?? null;
    const rung: Rung = top ? rungOfEntry(top) : unclear.length ? "CT" : "NL";
    const words = rungWords(rung, state, top, !hasStateRows(bundle, state));
    return [{ rung, candidate: { symbol, name, words: words.charAt(0).toLowerCase() + words.slice(1) } }];
  };
  // An added plant (same genus, name ends with the shared name) is only worth a line when this state lists it.
  const all = [...symbols.flatMap(rank), ...added.flatMap(rank).filter((r) => r.rung !== "NL")];
  const strength = (rung: Rung): number => CANDIDATE_ORDER.indexOf(rung);
  // A variety adds nothing when its own species is offered with the very same answer, or a stronger one ("Lupinus polyphyllus" and five of its varieties).
  const sameOrStronger = (o: Ranked, r: Ranked): boolean => strength(o.rung) < strength(r.rung) || o.candidate.words === r.candidate.words;
  const kept = all.filter((r) => r.candidate.name.includes("×") || !all.some((o) => o !== r && r.candidate.name.startsWith(`${o.candidate.name} `) && o.candidate.name.includes(" ") && sameOrStronger(o, r)));
  // Array.sort is stable, so plants with the same answer keep the order the names file gives them.
  const ranked = [...kept].sort((a, b) => strength(a.rung) - strength(b.rung));
  return {
    shown: ranked.slice(0, MAX_CANDIDATES).map((r) => r.candidate),
    more: ranked.slice(MAX_CANDIDATES).filter((r) => r.rung !== "NL").length,
    listed: ranked.filter((r) => r.rung !== "NL").length,
    total: ranked.length,
  };
}

const candidatesFor = (symbols: string[], state: string, bundle: DataBundle, index: NameIndex | undefined, today: string): Candidate[] =>
  candidatesByState(symbols, state, bundle, index, today).shown;

/** The sentence for a name several plants share. `total` is how many plants the name fits, shown or not. */
function sharedNameReason(shown: Candidate[], more: number, total: number, state: string): string {
  if (shown.length === 1 && !more) return `Shops use that name for more than one plant, so I won't guess. One of them is ${shown[0].name}: ${shown[0].words}. ${ASK_NAME}`;
  const count = shown.length === MAX_CANDIDATES && total > MAX_CANDIDATES ? "several" : `at least ${shown.length}`;
  const rest = more ? ` ${more} more ${more === 1 ? "plant with that name is" : "plants with that name are"} on a list I check for ${stateName(state)}.` : "";
  return `That name fits ${count} plants, so I won't guess. ${shown.map((c) => `${c.name}: ${c.words}.`).join(" ")}${rest} Type the scientific name to check one.`;
}

export function verdictFromMatch(match: NameMatch, state: string, bundle: DataBundle, index?: NameIndex, today: string = todayISO()): Verdict {
  const v = verdictParts(match, state, bundle, index, today);
  return { ...v, reason: v.reason.replace(/D\.C\.\.(?=\s|$)/g, "D.C.") }; // a sentence that ends in "D.C." needs one period
}

/** A row's printed name without the dot leaders and double spaces a PDF leaves in it. */
const printedName = (e: ListEntry): string => (e.listed_as ?? e.list_name).replace(/[.…]{3,}/g, " ").replace(/\s+/g, " ").trim();

/** True when a row says it leaves this kind out ("Not listed: Foeniculum vulgare var. azoricum"). */
const leavesOut = (e: ListEntry, own: string): boolean =>
  (e.limits ?? []).some((l) => l.startsWith(LEFT_OUT_NOTE) && ` ${normalizeKey(l)} `.includes(` ${normalizeKey(own)} `));

/**
 * A kind of a known species that USDA's names don't have ("Lonicera japonica var. halliana"). If a row in this state prints that very kind
 * ("Centaurea stoebe ssp. australis") or names the whole genus ("Tamarix spp."), those rows answer. If not, it stays "Can't tell", with the
 * species' own rows named and linked.
 */
function unknownKind(match: NameMatch, kind: NonNullable<NameMatch["kind_of"]>, state: string, bundle: DataBundle, index: NameIndex | undefined, today: string): Verdict {
  const base = { input_text: match.input_text, state };
  const all = kind.symbol ? rowsForPlant(kind.symbol, kind.name, state, bundle, today) : [];
  const rows = all.filter((e) => !leavesOut(e, kind.own));
  const printed = bundle.entries.filter((e) => (e.state === state || e.state === "US") && !isSeedOnly(e) && stillListed(e, today) && printsKind(e.listed_as ?? "", kind.species, kind.own));
  // Once a row names the kind, its species' other rows count too, as they do for any known kind: a law on the species outranks advice on the kind.
  const same = (a: ListEntry, b: ListEntry) => a.list_name === b.list_name && a.listed_as === b.listed_as;
  const entries = strongestFirst([...printed, ...rows.filter((r) => !printed.some((p) => same(p, r)))]);
  // A row for the whole genus covers every kind, but it only answers when the species' own rows don't say something stronger.
  const { nameOf } = relativesFor(bundle);
  const genus = entries.find((e) => !e.variety_only && /^\S+$/.test(nameOf.get(e.usda_symbol) ?? ""));
  if (printed.length || (genus && rungOfEntry(genus) === rungOfEntry(entries[0]))) {
    const top = printed.length ? entries[0] : genus!;
    const rung = rungOfEntry(top);
    const name = `${kind.name} ${kind.typed}`;
    const symbol = printed.length ? top.usda_symbol : kind.symbol;
    const taxon = symbol ? index?.bySymbol.get(symbol) : undefined;
    return {
      ...base, rung, result: LEGACY[rung], usda_symbol: symbol, name, common_name: commonNameFor(taxon, match.input_text), entries, top,
      reason: withDates(reasonFor(rung, name, state, top), top, today), ...noteLinks(top, []),
    };
  }
  const known = `I know ${kind.name}, but “${kind.typed}” isn't a kind of it in my data.`;
  return {
    ...base, rung: "CT", result: "Can't tell", usda_symbol: null, name: "", common_name: "", entries: [], top: null,
    reason: rows.length ? `${known} ${entryLabel(rows[0])} names “${printedName(rows[0])}”, and I can't tell if that covers this kind. Check the list before you buy.`
      : all.length ? `${known} ${entryLabel(all[0])} names ${kind.name} but leaves out some kinds, and “${kind.own}” is one it leaves out. Check the list before you buy.`
      : match.confidence_note,
    ...noteLinks(null, rows.length ? rows : all),
  };
}

function verdictParts(match: NameMatch, state: string, bundle: DataBundle, index: NameIndex | undefined, today: string): Verdict {
  const base = { input_text: match.input_text, state };
  if (match.kind_of) return unknownKind(match, match.kind_of, state, bundle, index, today);
  if (!match.usda_symbol) {
    const kin = match.candidates?.length && index ? sharedNameKin(match.candidates, match.input_text, index) : [];
    const { shown: candidates, more, total } = match.candidates?.length ? candidatesByState(match.candidates, state, bundle, index, today, kin) : NO_CANDIDATES;
    const near = match.near ? candidatesFor([match.near], state, bundle, index, today)[0] : undefined;
    const reason = near ? `${match.confidence_note} The shorter name means ${near.name}: ${near.words}. ${ASK_NAME}` : candidates.length
      ? sharedNameReason(candidates, more, total, state)
      : match.confidence_note;
    return {
      ...base, rung: "CT", result: "Can't tell", usda_symbol: null, name: "", common_name: "", entries: [], top: null, reason,
      ...(candidates.length ? { candidates } : near ? { candidates: [near] } : {}), ...(match.suggestion ? { suggestion: match.suggestion } : {}),
    };
  }
  const taxon: Taxon | undefined = index?.bySymbol.get(match.usda_symbol);
  const found = allRowsForPlant(match.usda_symbol, match.proposed_name, state, bundle, today);
  const unclear = unclearRows(match.usda_symbol, match.proposed_name, bundle, found);
  const all = found.filter((e) => !unclear.includes(e));
  if (unclear.length && !all.some((e) => !isSeedOnly(e))) {
    return {
      ...base, rung: "CT", result: "Can't tell", usda_symbol: match.usda_symbol, name: match.proposed_name,
      common_name: commonNameFor(taxon, match.input_text), entries: [], top: null,
      reason: `${entryLabel(unclear[0])} names “${printedName(unclear[0])}”. ${isNativeKind(match.usda_symbol)
        ? `USDA PLANTS says this kind, ${match.proposed_name}, is native in the lower 48 states, and I can't tell if the list means it too.`
        : `${match.proposed_name} is a farm crop in USDA's GRIN data, and I can't tell if the list means the crop or only its weedy relative.`} Check the list before you buy.`,
      ...noteLinks(null, unclear),
    };
  }
  const cultivar = match.cultivar_text ?? match.variety_text ?? "";
  const ownNames = [match.proposed_name, ...(taxon?.common_names ?? [])];
  const cv = cultivarRuleFor(match, state, index?.cultivars ?? DEFAULT_CULTIVARS);
  // A row that names this cultivar as exempt doesn't count for it (Pennsylvania: Rhamnus 'Fine Line'), nor does the invasive list of
  // the one state whose official assessment shows the cultivar is sterile and easy to tell apart.
  const exempt = all.filter((e) => !isSeedOnly(e) && (exemptCultivar(e, cultivar, ownNames) || cv.drops(e)));
  const entries = strongestFirst(all.filter((e) => !isSeedOnly(e) && !exempt.includes(e)).map((e) => lawDepends(e, match.cultivar_text ?? "", ownNames)));
  const notes = [
    ...(match.spelling_note ? [match.spelling_note] : []),
    ...exempt.filter((e) => exemptCultivar(e, cultivar, ownNames)).map((e) => `${entryLabel(e)} names ‘${exemptCultivar(e, cultivar, ownNames)}’ as an exempt variety, so that row doesn't count here.`),
    ...(entries.length || exempt.length ? cv.notes : []),
    ...seedNotes(all.filter(isSeedOnly)),
  ].join(" ");
  const top = entries[0] ?? null;
  // A variety-only row never outranks a full listing; a full LAW row beats VAR (ORDER handles it).
  const listed: Rung = top ? rungOfEntry(top) : "NL";
  const common_name = commonNameFor(taxon, match.input_text);
  // "Saltcedar" is one plant to USDA, but lists print "salt cedar" for others. Where one of those is listed, "not on any list" would be wrong.
  if (listed === "NL" && !exempt.length && taxon && index) {
    const twins = spacedTwins(taxon, match.input_text, index);
    const { shown, more, total, listed: twinsListed } = twins.length ? candidatesByState([match.usda_symbol, ...twins], state, bundle, index, today) : NO_CANDIDATES;
    if (twinsListed) {
      return {
        ...base, rung: "CT", result: "Can't tell", usda_symbol: null, name: "", common_name: "", entries: [], top: null,
        reason: sharedNameReason(shown, more, total, state), candidates: shown,
      };
    }
  }
  const loaded = hasStateRows(bundle, state);
  const federalOnly = (r: Rung) => (r === "NL" && !loaded ? { federal_only: true } : {});
  const links = noteLinks(top, [...exempt, ...all.filter(isSeedOnly)], entries.length || exempt.length ? cv.links : []);
  // One plain line when a named variety gets its plant's answer (UF/IFAS advice; docs/experts/EXPERTS.md).
  const cultivarLine = match.cultivar_text && !exempt.length && (["BAN", "LAW", "REG", "ADV"] as Rung[]).includes(listed) ? { cultivar_note: CULTIVAR_LINE } : {};
  const withNotes = (r: string) => (notes ? `${r} ${notes}` : r);
  if (match.variety_text) {
    // Only the plant type matched; the named variety was not checked. A law list may leave some varieties out, so never say more than "depends".
    const rung: Rung = listed === "BAN" || listed === "LAW" ? "VAR" : listed;
    const note = match.confidence_note;
    const reason = rung === "VAR" && listed !== "VAR"
      ? `${note} ${entryLabel(top!)} names ${match.proposed_name}. Some lists leave out certain varieties, so check the source.`
      : `${note} ${reasonFor(rung, match.proposed_name, state, top, loaded)}`;
    return { ...base, rung, result: LEGACY[rung], usda_symbol: match.usda_symbol, name: match.proposed_name, common_name, entries, top, reason: withDates(withNotes(reason), top, today), ...links, ...federalOnly(rung) };
  }
  // Every list that names the plant exempts this variety: lead with that, never with "not on any list".
  const reason = listed === "NL" && exempt.length
    ? `${notes} No other list I have for ${stateName(state)} names it. ${NOT_A_GUARANTEE}`
    : withNotes(reasonFor(listed, match.proposed_name, state, top, loaded));
  return {
    ...base, rung: listed, result: LEGACY[listed], usda_symbol: match.usda_symbol, name: match.proposed_name,
    common_name, entries, top,
    reason: withDates(reason, top, today), ...links, ...cultivarLine, ...federalOnly(listed),
  };
}

/**
 * Links for the notes in a reason (review 050 P2): the NJDA guidance for a phase-in list, and the source of every row
 * that only adds a note (exempt variety, seed law). Those rows stay out of `entries`, so they never set the verdict or a report.
 */
function noteLinks(top: ListEntry | null, noteRows: ListEntry[], extra: NoteLink[] = []): { links?: NoteLink[] } {
  const phase = top ? phaseInFor(top) : null;
  const all: NoteLink[] = [
    ...(phase ? [{ label: phase.label, url: phase.url }] : []),
    ...noteRows.map((e) => ({ label: e.list_name, url: e.source_url, as_of: e.as_of, ...(e.read_on ? { read_on: e.read_on } : {}) })),
    ...extra,
  ];
  const seen = new Set<string>();
  const links = all.filter((l) => !seen.has(`${l.label}|${l.url}`) && seen.add(`${l.label}|${l.url}`));
  return links.length ? { links } : {};
}

const NOT_LISTED = /^These varieties are not listed: (.+)$/;
/** The names in a row's "These varieties are not listed" line that the typed text means. */
function notListedIn(e: ListEntry, cultivar: string, plantNames: string[]): ExemptName | null {
  for (const l of e.limits ?? []) {
    const m = NOT_LISTED.exec(l);
    const hit = m && exemptNameIn(m[1].split(/,\s*/), cultivar, plantNames);
    if (hit) return hit;
  }
  return null;
}
/**
 * The exempt cultivar name that matches what the person typed, or "": from a row's "These varieties are not listed" line, or from
 * the list's own words "except the cultivars A, B, and C" (Wisconsin).
 */
function exemptCultivar(e: ListEntry, cultivar: string, plantNames: string[]): string {
  if (!cultivar) return "";
  // Several kinds in one title ("Fire Ball / Seedless") are exempt only when each one is.
  const kinds = cultivar.split(" / ").filter(Boolean);
  if (kinds.length > 1) return kinds.every((kind) => exemptCultivar(e, kind, plantNames)) ? kinds.join(" / ") : "";
  const hit = notListedIn(e, cultivar, plantNames);
  if (hit?.sure) return hit.name;
  const rule = lawCultivarRule(e, cultivar, plantNames);
  return rule?.kind === "exempt" ? rule.name : "";
}

/**
 * A law row whose own words leave some cultivars out ("except all cultivars") only says "depends" for a typed cultivar. So does a
 * row that names an exempt variety the text mentions next to words I can't place.
 */
const ONLY_LISTED = /^Only these varieties are listed: (.+)$/;
function lawDepends(e: ListEntry, cultivar: string, plantNames: string[]): ListEntry {
  if (!cultivar || effectOf(e) === "advisory") return e;
  // "Only these varieties are listed: Baltica, Pittsburgh, Star": a typed variety the row names is listed, so the row counts in full.
  const listed = (e.limits ?? []).map((l) => ONLY_LISTED.exec(l)?.[1]).find(Boolean);
  // One listed name has to cover all of it: "Pittsburgh Star" is neither 'Pittsburgh' nor 'Star'. Two listed names typed together look
  // the same here (the quotes are gone), so they get the safe answer, "depends", too.
  if (listed && e.variety_only && listed.split(/,\s*/).some((n) => exemptNameIn([n], cultivar, plantNames)?.sure)) return { ...e, variety_only: false };
  if (!notListedIn(e, cultivar, plantNames) && lawCultivarRule(e, cultivar, plantNames)?.kind !== "depends") return e;
  return { ...e, variety_only: true, limits: [...(e.limits ?? []), `You typed the variety ‘${cultivar.replace(/['‘’"“”]/g, "").trim()}’, and this list leaves some varieties out, so check the source.`] };
}

interface CultivarRule { drops: (e: ListEntry) => boolean; notes: string[]; links: NoteLink[] }
const NO_RULE: CultivarRule = { drops: () => false, notes: [], links: [] };

/**
 * What the cultivar data says about the typed cultivar. Only an official assessment's row counts, and only in its own state:
 * an exception (sterile AND easy to tell apart) drops that state's invasive-list rows, never a law row; anywhere else, or
 * for a look-alike, the cultivar gets the parent's answer and the card says why. Reference rows (Cornell) only say it exists.
 */
function cultivarRuleFor(match: NameMatch, state: string, data: CultivarData): CultivarRule {
  const row = match.cultivar_text && match.usda_symbol ? findCultivar(data, match.usda_symbol, match.cultivar_text) : null;
  const src = row ? data.sources[row.source] : undefined;
  if (!row || !src || src.kind !== "assessment" || !src.state) return NO_RULE;
  const links: NoteLink[] = [{ label: `${src.name}: ‘${row.name}’ (I read it ${formatAsOf(row.read_on)})`, url: row.url }];
  const here = src.state === state;
  if (isException(row, data)) {
    if (here) {
      return {
        drops: (e) => e.state === state && effectOf(e) === "advisory",
        notes: [`${src.short} finds ‘${row.name}’ sterile and easy to tell apart from ${match.proposed_name}, so ${stateName(state)}'s invasive list doesn't count for it. A law list still would.`],
        links,
      };
    }
    return { drops: () => false, notes: [`${src.short} finds ‘${row.name}’ sterile and easy to tell apart, but that is ${stateName(src.state)}'s assessment, not ${stateName(state)}'s rule, so it gets the same answer as ${match.proposed_name}.`], links };
  }
  return { drops: () => false, notes: [parentNote(row, src.short, match.proposed_name, here ? "" : ` That rating is for ${stateName(src.state)} only.`)], links };
}

const parentNote = (row: CultivarRow, source: string, parent: string, where: string): string =>
  `${source} rates ‘${row.name}’ “${row.status}”.${where} ${row.evidence ?? ""} So it gets the same answer as ${parent}.`.replace(/\s+/g, " ");

/** Seed-law rows say what they are, once per list, and never flag the plant. */
function seedNotes(rows: ListEntry[]): string[] {
  const byList = new Map(rows.map((e) => [`${e.state}|${e.list_name}`, e]));
  return [...byList.values()].map((e) =>
    `${e.state === "US" ? "A federal seed rule" : `${stateName(e.state)}'s seed law`} lists “${e.listed_as ?? e.list_name}” only as a weed seed in seed sold for planting. That rule is about seed purity, not live plants, so it doesn't count here.`);
}

/** A row with a start or end date says so in the reason, so no answer reads as a flat yes when a date changes it. */
function withDates(reason: string, top: ListEntry | null, today: string): string {
  const d = dateSentence(top, today);
  return d ? `${reason} ${d}` : reason;
}
