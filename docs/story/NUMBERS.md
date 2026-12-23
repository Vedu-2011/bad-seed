# NUMBERS — every number in DEVPOST.md and VIDEO.md, traced to a file

Checked Tue Dec 22 2026 by ck6 against branch `next` @ 98f671e (same commit as `story` base).
App numbers were recomputed by running the app's own code (`lib/data.ts`, `lib/verdict.ts`, `lib/states.ts`) in a throwaway
vitest probe on this commit (probe deleted, not committed). Audit and accuracy numbers come from the files below and match
`~/Hackathons/_data/cracklehacks/audit/FACTS.md` (ck3's registry, rechecked by its `test_facts.py`).
Rule: if a file changes, change the write-up, never the other way round.

| # | Number as written | Where it is used | File (repo path unless marked) | How computed |
|---|---|---|---|---|
| N1 | **6 of 74** listings, 3 of 6 shops (ck3's exact sentence) | tagline area, Accomplishments, results table, video 1:50 | `public/data/audit-public.json` → `headline_sentences[0]`, `counts.open_and_sale_ban_in_force` = 6, `counts.page_confirms_species` = 74, `counts.sale_ban_listings_by_shop_count` = 3, `counts.sellers_read` = 6 | read directly. Same as FACTS F28, F24, F29, F20, F34. `/audit` renders it via `lib/audit.ts` |
| N2 | **15,465** listings read | How I built it, results table | `public/data/audit-public.json` → `counts.listings_read` | read directly (FACTS F21) |
| N3 | **2,181** listings tied to a USDA plant | How I built it | `public/data/audit-public.json` → `counts.matched_to_usda_plant` | read directly (FACTS F22) |
| N4 | **32 of 74** blocked by the seller in every listed state | Accomplishments (the fair side) | `public/data/audit-public.json` → `counts.page_blocks_every_listed_state` | read directly (FACTS F25). Never written as a problem count |
| N5 | **67 right, 15 wrong, 18 can't tell, of 100** (held-out) | tagline area, results table, video 1:35 | `public/benchmark/resolver-heldout.json` → `right`, `wrong`, `cant_tell`, `total` | read directly (FACTS F10–F13). `ai_enabled: false`, one run 2026-12-20. This is set 1. `/method` and JUDGE-WALK.md also show set 2, the sealed one: **88 / 0 / 12** with rules only and **89 / 0 / 11** with the AI step (`resolver-frozen-sealed-v2.json`, `resolver-ai-sealed-v2.json`). Always say which set |
| N6 | exact-name baseline **12 right, 0 wrong, 88 can't tell** | results table, video 1:35 | `~/Hackathons/_data/cracklehacks/tests/results/baseline-lists-heldout.json` (data repo, not the app repo) | FACTS F14–F16. Not shown on the live site yet; the write-up says where it comes from |
| N7 | **6,088** list rows (was 5,823) | What it does, How I built it | `public-data/live/bundle.json` → `entries.length` | probe: `loadBundle().entries.length` = 5823 (Dec 23, after the genus fix; FACTS F05 says 5822, from before it). `/method` prints the same. ck1 080 (Dec 23) added 265 rows from 7 official lists: 6,088 |
| N8 | **84** lists (was 77) | What it does, How I built it | `public-data/live/bundle.json` | probe: distinct `state|list_name` = 77 (the `/method` formula). FACTS F03 counts 77 list_ids in the raw file too. ck1 080 added two for AR and one each for CO, DC, KS, KY and LA: 84 |
| N9 | **48** states and Washington, D.C. + the federal list (was 43 states) | tagline area, What it does | `public-data/live/bundle.json` via `loadStates()` | probe: `loadStates().length` = 43 (the number `/extension` prints and ext:build logs). `offeredStates()` = 45 because KY and LA have seed-law rows only; DEVPOST.md now says 45 states hold the 77 lists and 43 can flag a plant (ck1 070). After ck1 080: `loadStates()` and `offeredStates()` are both 49 = 48 states + D.C. Never write "49 states" |
| N10 | **1,742** plants (was 1,714) | How I built it | `public-data/live/bundle.json` → `taxa.length` | probe = 1714 (Dec 23, after the genus fix; FACTS F04 says 1707). ck1 080 moved 28 plants in from the name-only file: 1,742 |
| N11 | **12** states where I quote a "banned from sale" line (was 11; AR is new) (AR, CT, FL, ME, MS, MT, NH, NY, OH, PA, TX, UT) | What it does | `public-data/live/bundle.json` | probe: states with an entry where `legal_effect == "sale_ban"` and `sale_quote` set (the `/method` formula) |
| N12 | **3** states with a verified report email (CA, OR, WA) | What it does, Challenges, What's next | `lib/offices.ts` → `OFFICES` keys | read directly. Every other state: blank "To", draft links the list's source |
| N13 | **48** states and D.C. with native-swap lists (was 45), **1,928** (was 1,768) plant-and-state swap lists | How I built it | `public-data/live/swaps_by_state.json` | probe: key count 45, sum of per-state plant counts 1768 (FACTS F06, F07). Rechecked Dec 23 after ash and elm came out: same counts. ck1 080 added 40 each for AR, CO, DC and KS |
| N14 | **50** plants pasted at once | What it does | `lib/check.ts` → `MAX_LINES` | FACTS F45 |
| N15 | **4 of 10** shops' Terms forbid bots, **2** more I couldn't read | Challenges | `docs/prep/SELLER-TERMS.md` | FACTS F40–F42 (and the "say 4 of 10, and 2 more" rule) |
| N16 | **305** automated tests (was 225) · 161 in the Dec 22 video script · 122 in older drafts | How I built it, judge's map, video S10 | `tests/*.test.ts` | `npx vitest run` on next, Dec 23 2026 (ck1 070): 20 files, 200 passed. After ck1 080: 21 files, 225 tests. After ck1 100 (all branches together, Dec 23): 25 files, 305 tests. VIDEO.md, RECORDING-SCRIPT.md and video/narration.json now say 305 (ck6 080, Dec 23) |
| N17 | **18 months** (Dr. Huebner's study) | Experts section | `docs/experts/EXPERTS.md` | her exact words, quoted in context |
| N18 | **61%** of **1,285** invasive plants still sold, **1,330** sellers (Beaury et al. 2021) | Inspiration | cited paper, link opened by ck6 research step (see RUBRIC.md "Citations") | from the paper's abstract; see the citation note for the exact sentence |
| N19 | **Dec 20, 2026** lists checked | What it does, video | `public-data/live/bundle.json` → `as_of` = 2026-12-20 | probe |
| N21 | **2** places say "federal list only": Arizona and Massachusetts (was 8: AR, AZ, CO, DC, KS, KY, LA, MA) | /method coverage table, state picker | `data/state-lists.json` → `not_loaded`; `coverageFor()` in lib/stats.ts | Arizona's and Massachusetts's own sites turned away automated readers on Dec 23, so I skipped them instead of trusting old copies |
| N20 | Demo-shop verdicts: PA tree of heaven = "Banned from sale in Pennsylvania"; CA Scotch broom = "On California's noxious weed list"; CA butterfly bush = "advice, not a law"; OR butterfly bush = "On Oregon's noxious weed list"; OR report To = info@oda.oregon.gov; Pacific ninebark = "Not on any list I check"; Mystery Vine = "Can't tell" | video shot list | `lib/demo-shop.ts` names, run through `verdictFor()` + `RUNG_LABEL` + `reportDraft()` on `bundle.json` | probe output, Dec 22 2026 |

## Numbers I chose NOT to use
- 81.7% precision / 74.4% recall: in the held-out JSON, but I only use the right / wrong / can't tell counts (N5).
- 90 / 0 / 10 dev-set score: tuned on, not an accuracy claim (FACTS F17).
- 5,981 raw list rows: differs from the app's 6,088; never mix them.
- 517 plants in California (was 519 until Dec 23: punagrass and Himalayan knotweed were each counted twice, once as a genus and once
  as a species; ck1 070 fixed it): MOVED to use (Dec 22). It now opens the tagline, matching gallery card 1. Source: `statsFor()` in lib/stats.ts on
  public-data/live/bundle.json (as_of 2026-12-20) for CA = 517 distinct USDA plants on 4 lists (California's lists + the federal list),
  past-end-date and seed-law rows left out; probe run Dec 23 2026. Same number as the home page hero ("N plants are on a noxious or
  invasive plant list in California"). Always say "in California": other states give other numbers.
