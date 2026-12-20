import { z } from "zod";

export const ListKind = z.enum(["federal_noxious", "state_noxious", "state_invasive_advisory"]);
export type ListKind = z.infer<typeof ListKind>;

export const Taxon = z.object({
  usda_symbol: z.string().min(1),
  accepted_name: z.string().min(1),
  synonyms: z.array(z.string()),
  common_names: z.array(z.string()),
  growth_habit: z.string(),
  native_states: z.array(z.string().length(2)),
});
export type Taxon = z.infer<typeof Taxon>;

export const ListEntry = z.object({
  usda_symbol: z.string().min(1),
  state: z.string().length(2), // "US" for federal rows
  list_kind: ListKind,
  list_name: z.string().min(1),
  source_url: z.string().url(),
  as_of: z.union([z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/), z.literal("not printed")]), // some sources print no date
});
export type ListEntry = z.infer<typeof ListEntry>;

export const NameMatch = z.object({
  input_text: z.string(),
  proposed_name: z.string(),
  usda_symbol: z.string().nullable(),
  how: z.enum(["exact", "synonym", "ai_proposed", "none"]),
  confidence_note: z.string(),
});
export type NameMatch = z.infer<typeof NameMatch>;

export const VerdictResult = z.enum([
  "Illegal here",
  "On invasive list here",
  "Not on any list here",
  "Can't tell",
]);
export type VerdictResult = z.infer<typeof VerdictResult>;

export const Verdict = z.object({
  input_text: z.string(),
  state: z.string().length(2),
  result: VerdictResult,
  entries: z.array(ListEntry),
  reason: z.string(),
});
export type Verdict = z.infer<typeof Verdict>;

export const Swap = z.object({
  for_symbol: z.string().min(1),
  native_symbol: z.string().min(1),
  why: z.string().min(1),
});
export type Swap = z.infer<typeof Swap>;

/** One data file: what ck2 (taxa, swaps) and ck4 (entries) fill later. */
export const DataBundle = z.object({
  is_sample: z.boolean(),
  as_of: z.string(),
  taxa: z.array(Taxon),
  entries: z.array(ListEntry),
  swaps: z.array(Swap),
});
export type DataBundle = z.infer<typeof DataBundle>;
