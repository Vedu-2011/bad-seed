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

/** What the row itself says the listing does (ck4 legal_effect). sale_ban only with a recorded quote. */
export const LegalEffect = z.enum(["sale_ban", "on_law_list", "regulated", "advisory"]);
export type LegalEffect = z.infer<typeof LegalEffect>;

export const ListEntry = z.object({
  usda_symbol: z.string().min(1),
  state: z.string().length(2), // "US" for federal rows
  list_kind: ListKind,
  list_name: z.string().min(1),
  source_url: z.string().url(),
  as_of: z.union([z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/), z.literal("not printed")]), // some sources print no date
  read_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), // the day I read the list (missing = sample data)
  legal_effect: LegalEffect.optional(), // missing (sample data) = from list_kind
  listed_as: z.string().optional(), // the line as printed on the list
  limits: z.array(z.string()).optional(), // region, variety, material, dates
  variety_only: z.boolean().optional(), // only some varieties are listed
  watch: z.boolean().optional(), // only on a "watch" part of an advice list: not invasive there now (scripts/california-count.mjs marks Cal-IPC's)
  genus_wide: z.boolean().optional(), // the list covers the whole genus though the printed line doesn't say "spp."
  one_kind: z.string().optional(), // the row names this one hybrid, which USDA has no symbol for, so it sits on the genus
  not_for: z.array(z.string()).optional(), // on a whole-genus row: species it doesn't reach (garden onion under "wild onion (Allium spp.)")
  sale_quote: z.string().optional(), // the law's own words, required for sale_ban
  sale_quote_where: z.string().optional(),
  sale_quote_url: z.string().url().optional(), // the page the quote is on, when it isn't the list's own page
}).refine((e) => e.legal_effect !== "sale_ban" || !!e.sale_quote, { message: "sale_ban needs a quoted line" });
export type ListEntry = z.infer<typeof ListEntry>;

export const NameMatch = z.object({
  input_text: z.string(),
  proposed_name: z.string(),
  usda_symbol: z.string().nullable(),
  how: z.enum(["exact", "synonym", "ai_proposed", "none"]),
  confidence_note: z.string(),
  candidates: z.array(z.string()).optional(), // USDA symbols when the name fits more than one plant
  near: z.string().optional(), // the plant whose name follows an origin word ("Western spotted knapweed"): never the answer, only named in it
  suggestion: z.string().optional(), // a listed plant's name one or two letters away from a name I couldn't find
  cultivar_text: z.string().optional(), // a quoted cultivar ('Fine Line') or the words after a two-word scientific name
  variety_text: z.string().optional(), // words before the plant type that look like a variety/trade name ("Pink Cascade")
  spelling_note: z.string().optional(), // the typo fixed in a Latin name, shown with the answer ("I read “saalicaria” as “salicaria”.")
  /** A kind of a known species that the data doesn't have ("Lonicera japonica var. halliana"). The verdict shows the species' rows, never as its own. */
  kind_of: z.object({ species: z.string(), own: z.string(), typed: z.string(), name: z.string(), symbol: z.string().nullable() }).optional(),
});
export type NameMatch = z.infer<typeof NameMatch>;

/** A short labelled link shown under a verdict's reason, with the date its list prints. */
export const NoteLink = z.object({ label: z.string().min(1), url: z.string().url(), as_of: z.string().optional(), read_on: z.string().optional() });
export type NoteLink = z.infer<typeof NoteLink>;

/** Old coarse code, kept so older callers keep working. New code reads `rung`. */
export const VerdictResult = z.enum(["Illegal here", "On invasive list here", "Not on any list here", "Can't tell"]);
export type VerdictResult = z.infer<typeof VerdictResult>;

/** The verdict ladder (SPEC section 2), strongest first. */
export const Rung = z.enum(["BAN", "LAW", "VAR", "REG", "ADV", "NL", "CT"]);
export type Rung = z.infer<typeof Rung>;

export const Verdict = z.object({
  input_text: z.string(),
  state: z.string().length(2),
  rung: Rung,
  result: VerdictResult, // legacy: derived from rung
  usda_symbol: z.string().nullable(),
  name: z.string(), // accepted scientific name, "" when not matched
  common_name: z.string(),
  entries: z.array(ListEntry), // every row for this plant in the state + federal, strongest first
  top: ListEntry.nullable(), // the row that sets the headline
  reason: z.string(),
  candidates: z.array(z.object({ symbol: z.string(), name: z.string(), words: z.string(), query: z.string().optional() })).optional(), // name fits more than one plant; query = what "Check" reruns (keeps a cultivar)
  suggestion: z.string().optional(), // "Did you mean …?" after a typo; never a verdict
  split: z.array(z.string()).optional(), // a comma line that may be several plants: the parts, offered as "Check as N plants"
  links: z.array(NoteLink).optional(), // sources for notes in the reason (exempt variety, seed law, NJDA guidance); never set the verdict
  federal_only: z.boolean().optional(), // on no list, but I have none of the state's own lists that cover live plants: never shown as a clean result
  cultivar_note: z.string().optional(), // one plain line when a named variety gets its plant's answer (lib/cultivars.ts)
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
  /** Unlisted plants whose common name a listed plant shares, so the extension says "Can't tell" where the site does. */
  name_only: z.array(z.tuple([z.string(), z.string(), z.array(z.string()), z.array(z.string())])).optional(),
  /** Everyday names for shop titles, the extension's small copy (shopnames.ts). */
  shop_names: z.object({ plants: z.array(z.tuple([z.string(), z.string(), z.string()]).rest(z.string())), stop: z.string(), shared: z.array(z.tuple([z.string(), z.array(z.string())])).optional(), crosses: z.array(z.tuple([z.string(), z.array(z.string())])).optional(), also: z.array(z.tuple([z.string(), z.string(), z.array(z.string())])).optional(), others: z.array(z.tuple([z.string(), z.string()])).optional(), loose: z.array(z.string()).optional() }).optional(),
  /** Lists a state has that I could not load, from the lists lane's coverage table. */
  missing_lists: z.record(z.string(), z.array(z.object({ kind: z.enum(["noxious", "invasive", "water"]), status: z.string(), note: z.string() }))).optional(),
});
export type DataBundle = z.infer<typeof DataBundle>;
