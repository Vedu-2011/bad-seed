import type { DataBundle, ListEntry, NameMatch, Rung, Taxon, Verdict, VerdictResult } from "./schema";
import { matchName, indexFor, type NameIndex } from "./match";
import { effectOf } from "./copy";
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
export function verdictFor(input: string, state: string, bundle: DataBundle, index: NameIndex = indexFor(bundle)): Verdict {
  return verdictFromMatch(matchName(input, index), state, bundle, index);
}

/** Which rows a state's verdicts use: its own lists plus the federal list. */
export function rowsFor(bundle: DataBundle, state: string): ListEntry[] {
  return bundle.entries.filter((e) => e.state === state || e.state === "US");
}

function reasonFor(rung: Rung, name: string, state: string, top: ListEntry | null): string {
  const st = stateName(state);
  switch (rung) {
    case "BAN": return `The law says: “${top!.sale_quote}”`;
    case "LAW": return top!.state === "US" ? "It is on the federal noxious weed list, which applies in every state." : `It is on ${st}'s noxious weed list, which is law.`;
    case "VAR": return `${top!.state === "US" ? "The federal" : `${st}'s`} noxious weed list names only some kinds of ${name}.`;
    case "REG": return `${st} allows it with rules.`;
    case "ADV": return `${st}'s invasive plant council lists it. That is advice, not a law.`;
    case "NL": return `${name} is not on any list I have for ${st}. That doesn't make it native or harmless.`;
    default: return "";
  }
}

export function verdictFromMatch(match: NameMatch, state: string, bundle: DataBundle, index?: NameIndex): Verdict {
  const base = { input_text: match.input_text, state };
  if (!match.usda_symbol) {
    return { ...base, rung: "CT", result: "Can't tell", usda_symbol: null, name: "", common_name: "", entries: [], top: null, reason: match.confidence_note };
  }
  const taxon: Taxon | undefined = index?.bySymbol.get(match.usda_symbol);
  const entries = bundle.entries
    .filter((e) => e.usda_symbol === match.usda_symbol && (e.state === state || e.state === "US"))
    .sort((a, b) => ORDER.indexOf(rungOfEntry(a)) - ORDER.indexOf(rungOfEntry(b)) || (a.state === "US" ? 1 : 0) - (b.state === "US" ? 1 : 0));
  const top = entries[0] ?? null;
  // A variety-only row never outranks a full listing; a full LAW row beats VAR (ORDER handles it).
  const listed: Rung = top ? rungOfEntry(top) : "NL";
  const common_name = taxon?.common_names[0] ?? "";
  if (match.variety_text) {
    // Only the plant type matched; the named variety was not checked. A law list may leave some varieties out, so never say more than "depends".
    const rung: Rung = listed === "BAN" || listed === "LAW" ? "VAR" : listed;
    const note = match.confidence_note;
    const reason = rung === "VAR" && listed !== "VAR"
      ? `${note} ${entryLabel(top!)} names ${match.proposed_name}. Some lists leave out certain varieties, so check the source.`
      : `${note} ${reasonFor(rung, match.proposed_name, state, top)}`;
    return { ...base, rung, result: LEGACY[rung], usda_symbol: match.usda_symbol, name: match.proposed_name, common_name, entries, top, reason };
  }
  return {
    ...base, rung: listed, result: LEGACY[listed], usda_symbol: match.usda_symbol, name: match.proposed_name,
    common_name, entries, top,
    reason: reasonFor(listed, match.proposed_name, state, top),
  };
}
