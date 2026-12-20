import type { ListKind, VerdictResult } from "./schema";

/** ck-rules rule 3: legal words ONLY for federal/state noxious lists. */
export const LIST_KIND_WORDS: Record<ListKind, (state: string) => string> = {
  federal_noxious: () => "On the federal noxious weed list, so it is illegal to sell or move",
  state_noxious: (s) => `On ${s}'s noxious weed list, so it is illegal to sell or grow here`,
  state_invasive_advisory: (s) => `On ${s}'s invasive plant list (advice, not a law)`,
};

export const RESULT_LABEL: Record<VerdictResult, (state: string) => string> = {
  "Illegal here": (s) => `Illegal in ${s}`,
  "On invasive list here": (s) => `On ${s}'s invasive list`,
  "Not on any list here": (s) => `Not on any list I check for ${s}`,
  "Can't tell": () => "Can't tell",
};
