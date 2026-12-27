import { z } from "zod";
import raw from "../docs/checks/untested-results.json";

/**
 * The tests my own pages said I hadn't run, run on Dec 27, 2026. scripts/checks/results.py makes the file from docs/checks/runs.
 * The plan and its pass marks were committed first: docs/checks/untested-plan.md.
 */
const n = z.number().int().nonnegative();
const Range = z.tuple([z.number(), z.number()]);
const Agree = z.object({ titles: n, agree: n, disagree: n, can_check: n, cannot_check: n, agree_pct: z.number(), bar_pct: n, passed: z.boolean() });
const Titles = z.object({ titles: n, one_plant: n, right: n, wrong: n, cant_tell: n, passed: z.boolean() });
const Part = z.object({ pages: n, right: n });

export const UNTESTED = z.object({
  answer_key: Agree,
  earlier_100: Agree,
  set2: z.object({ paste_box: Titles, extension: Titles }),
  state_notes: z.object({ pages: n, lines_read: n, missed: n, passed: z.boolean() }),
  whole_pages: z.object({
    pages: n, shops: n, right: n, right_pct: z.number(), different_plant: n, cant_tell: n, range_95: Range, range_95_by_shop: Range, bar_pct: n, passed: z.boolean(), biggest_shop: Part, other_shops: Part,
  }),
  state_answers: z.object({
    cells: n, plants: n, not_a_plant: n, states: n, same: n, same_pct: z.number(), plants_only: z.object({ cells: n, same: n, same_pct: z.number() }), cant_tell: n, shared_names: z.array(z.string()), missed_law_list: n, bar_pct: n, passed: z.boolean(), with_scientific_names: z.object({ same: n }),
  }),
}).parse(raw);
