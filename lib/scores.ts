import { z } from "zod";
import raw from "../public/benchmark/all-scores.json";

/** Every score with its size, 95% Wilson range and coverage. Made by scripts/score-ranges.mjs; run it again when a score file changes. */
const Range = z.tuple([z.number(), z.number()]);
const Share = z.object({ count: z.number().int(), of: z.number().int(), pct: z.number(), range_95: Range, whole: z.object({ pct: z.number().int(), range_95: Range }) });
const Row = z.object({
  id: z.string(), reader: z.string(), n: z.number().int(), right: z.number().int(), variety: z.number().int(), wrong: z.number().int(), cant_tell: z.number().int(),
  coverage: Share, right_of_all: Share, wrong_of_all: Share, right_of_answered: Share.nullable(), right_range_by_shop: Range.optional(), wrong_plant_warnings: z.number().int().optional(),
});
const Count = z.object({ id: z.string(), what: z.string(), rate: Share, rate_if_strict: Share.nullish(), coverage: Share.nullable() });
const Whole = z.number().int();
/** One set of 200 real titles through the paste box. "No answer" is a "Can't tell" or, on the last set, a question. */
const TitleSet = z.object({ id: z.string(), name: z.string(), n: Whole, right: Whole, variety: Whole, wrong: Whole, no_answer: Whole, wrong_plant_warnings: Whole.optional() });
const Asked = z.object({
  n: Whole, at_once: z.object({ titles: Whole, right: Whole, variety: Whole, wrong: Whole, wrong_plant_warnings: Whole, wrong_share: Share }), answers_nobody_asked_for: Whole, no_answer: Whole,
  asked: z.object({ titles: Whole, right: Whole }), cant_tell: z.object({ titles: Whole, first_right: Whole, first_wrong: Whole }), first_right: Share, top3_right: Share, nothing_offered: Whole,
});
const Passes = z.object({ question_path: z.boolean(), scientific_name_path: z.boolean() });
const Scores = z.object({
  titles: z.array(z.object({ id: z.string(), name: z.string(), note: z.string(), rows: z.array(Row).min(1) })),
  title_sets: z.array(TitleSet).min(1),
  ask_first: z.object({
    shops: Whole, prints_scientific_name: Whole, fourth_prints_scientific_name: Whole,
    left_out: z.object({ variety: Whole, other_plant: Whole, two_meanings: Whole, no_scientific_name: Whole, not_in_usda: Whole, maybe_not_a_plant: Whole, list_unclear: Whole }), at_once_now: z.object({ paste: Whole, extension: Whole }), asked_now: z.object({ paste: Whole, extension: Whole }), first_changed_now: z.object({ paste: Whole, extension: Whole }), bar: z.object({ question_path_unconfirmed_verdicts: Whole, scientific_name_path_wrong_at_most: Whole }),
    passes: z.object({ paste: Passes, extension: Passes }), paste: Asked, extension: Asked,
  }),
  newer_is_live: z.boolean(),
  fix_is_here: z.boolean(),
  cant_tell: z.array(z.object({ id: z.string(), what: z.string(), reader: z.string(), right: Share })),
  audit: z.array(Count).min(1),
  second_check: z.object({ how: z.string(), shops: z.number().int(), range_95_by_shop: Range, row: Count }),
  states: z.array(Count).min(1),
  notes: z.object({
    set1_by_plant: z.object({ plants: z.number().int(), titles_per_plant: z.number().int(), titles_with_no_plant: z.number().int(), audit_right_range_95: Range }),
    newer_draft_had_run_on: z.number().int(),
    newest_test: z.object({ shops: z.number().int(), missed_warnings: z.object({ live_paste: z.number().int(), fixed_paste: z.number().int(), live_extension: z.number().int(), fixed_extension: z.number().int() }), bar: z.object({ wrong_at_most: z.number().int(), wrong_plant_warnings_at_most: z.number().int() }), passes: z.object({ paste: z.boolean(), extension: z.boolean() }) }),
    plain_claude: z.object({ titles: z.number().int(), middle_seconds: z.number(), cents_per_title: z.number() }),
  }),
});

export type ScoreShare = z.infer<typeof Share>;
export type ScoreCount = z.infer<typeof Count>;
export const SCORES = Scores.parse(raw);
export const SCORES_FILE = "/benchmark/all-scores.json";

/** One reader row by its id. */
export function readerRow(id: string) {
  const row = SCORES.titles.flatMap((t) => t.rows).find((r) => r.id === id);
  if (!row) throw new Error(`No reader row "${id}" in ${SCORES_FILE}`);
  return row;
}
/** One count row by its id. A missing id is a bug, so it stops the build. */
export function countRow(id: string): ScoreCount {
  const row = [...SCORES.audit, ...SCORES.states].find((r) => r.id === id);
  if (!row) throw new Error(`No row "${id}" in ${SCORES_FILE}`);
  return row;
}
