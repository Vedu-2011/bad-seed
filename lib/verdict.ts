import type { DataBundle, ListEntry, NameMatch, Verdict } from "./schema";
import { matchName, indexFor, type NameIndex } from "./match";

/** The ONE verdict function. The site and the extension both call it, so their answers cannot disagree. */
export function verdictFor(input: string, state: string, bundle: DataBundle, index: NameIndex = indexFor(bundle)): Verdict {
  const match: NameMatch = matchName(input, index);
  return verdictFromMatch(match, state, bundle);
}

export function verdictFromMatch(match: NameMatch, state: string, bundle: DataBundle): Verdict {
  const base = { input_text: match.input_text, state };
  if (!match.usda_symbol) {
    return { ...base, result: "Can't tell", entries: [], reason: match.confidence_note };
  }
  const entries: ListEntry[] = bundle.entries.filter(
    (e) => e.usda_symbol === match.usda_symbol && (e.state === state || e.state === "US"),
  );
  const legal = entries.some((e) => e.list_kind === "federal_noxious" || e.list_kind === "state_noxious");
  if (legal) return { ...base, result: "Illegal here", entries, reason: `${match.proposed_name} is on a legal noxious weed list.` };
  if (entries.length > 0) {
    return { ...base, result: "On invasive list here", entries, reason: `${match.proposed_name} is on an invasive plant list (advice, not a law).` };
  }
  return { ...base, result: "Not on any list here", entries: [], reason: `${match.proposed_name} is on none of the lists I have for ${state}.` };
}
