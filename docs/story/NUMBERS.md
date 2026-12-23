# NUMBERS — every number in DEVPOST.md and VIDEO.md, traced to a file

First checked Tue Dec 22 2026 by ck6 against branch `next` @ 98f671e. Rechecked Wed Dec 23 (ck6 085) against `next` @ b1bd488.
App numbers were recomputed by running the app's own code (`lib/data.ts`, `lib/verdict.ts`, `lib/states.ts`) in a throwaway
vitest probe on this commit (probe deleted, not committed). Audit and accuracy numbers come from the files below and match
`~/Hackathons/_data/cracklehacks/audit/FACTS.md` (ck3's registry, rechecked by its `test_facts.py`).
Rule: if a file changes, change the write-up, never the other way round.

## Recount of the list data (Dec 23 2026, ck1 140, `next` @ af8dcb0)
Every list number below comes from this script, run from the repo root. Run it again after any change to `public-data/live/`.

```python
import json, collections as C
b = json.load(open('public-data/live/bundle.json')); E = b['entries']
eff = C.Counter(e['legal_effect'] for e in E)
ban = {e['state'] for e in E if e['legal_effect'] == 'sale_ban' and e.get('sale_quote')}
lists = {(e['state'], e['list_name']) for e in E}
advice = {(e['state'], e['list_name']) for e in E if e['legal_effect'] == 'advisory'}
other = {(e['state'], e['list_name']) for e in E if e['legal_effect'] != 'advisory'}
print('list rows', len(E)); print('plants', len(b['taxa'])); print('lists', len(lists))
print('  advice only', len(advice - other), '| law or federal', len(other - advice), '| both', len(advice & other))
print('by effect', dict(eff))
print('kinds', dict(C.Counter(e['list_kind'] for e in E)))
print('states with a quoted sale-ban line', len(ban), ' '.join(sorted(ban)))
print('sale-ban rows without quote', sum(e['legal_effect']=='sale_ban' and not e.get('sale_quote') for e in E))
st = {e['state'] for e in E} - {'US'}
print('places with their own list', len(st), '| DC in it', 'DC' in st, '| missing', sorted({'AZ','MA'} - st))
print('rows with no printed date', sum(e['as_of'] == 'not printed' for e in E))
d = C.defaultdict(set)
for e in E: d[e['read_on']].add((e['state'], e['list_name']))
print('lists by day read', {k: len(v) for k, v in sorted(d.items())})
print('California + federal: plants', len({e['usda_symbol'] for e in E if e['state'] in ('CA','US')}), '| lists', len({(e['state'],e['list_name']) for e in E if e['state'] in ('CA','US')}))
print('MN', dict(C.Counter(e['legal_effect'] for e in E if e['state']=='MN')), len({e['usda_symbol'] for e in E if e['state']=='MN'}))
s = json.load(open('public-data/live/swaps_by_state.json'))
print('swap places', len(s), '| swap lists', sum(len(v) for v in s.values()))
```

```text
list rows 6150
plants 1744
lists 85
  advice only 27 | law or federal 58 | both 0
by effect {'on_law_list': 2421, 'advisory': 3123, 'sale_ban': 591, 'regulated': 15}
kinds {'federal_noxious': 111, 'state_invasive_advisory': 3123, 'state_noxious': 2916}
states with a quoted sale-ban line 13 AR CT FL ME MN MS MT NH NY OH PA TX UT
sale-ban rows without quote 0
places with their own list 49 | DC in it True | missing ['AZ', 'MA']
rows with no printed date 2348
lists by day read {'2026-12-20': 77, '2026-12-23': 8}
California + federal: plants 517 | lists 4
MN {'advisory': 311, 'sale_ban': 56, 'regulated': 6} 318
swap places 49 | swap lists 1928
```

| # | Number as written | Where it is used | File (repo path unless marked) | How computed |
|---|---|---|---|---|
| N1 | **6 of 74** listings, 3 of 6 shops (ck3's exact sentence) | tagline area, Accomplishments, results table, video 1:40 | `public/data/audit-public.json` → `headline_sentences[0]`, `counts.open_and_sale_ban_in_force` = 6, `counts.page_confirms_species` = 74, `counts.sale_ban_listings_by_shop_count` = 3, `counts.sellers_read` = 6 | read directly. Same as FACTS F28, F24, F29, F20, F34. `/audit` renders it via `lib/audit.ts` |
| N2 | **15,465** listings read | How I built it | `public/data/audit-public.json` → `counts.listings_read` | read directly (FACTS F21) |
| N3 | **2,181** listings tied to a USDA plant | How I built it | `public/data/audit-public.json` → `counts.matched_to_usda_plant` | read directly (FACTS F22). 112 of the 2,181 were on a state law list (`counts.on_a_state_law_list_by_resolver`); only those product pages were opened, and 74 name the same species |
| N4 | **32 of 74** blocked by the seller in every listed state | Accomplishments (the fair side) | `public/data/audit-public.json` → `counts.page_blocks_every_listed_state` | read directly (FACTS F25). Never written as a problem count |
| N5 | **67 right, 15 wrong, 18 can't tell, of 100** (held-out) | tagline area, results table, video 1:23 | `public/benchmark/resolver-heldout.json` → `right`, `wrong`, `cant_tell`, `total` | read directly (FACTS F10–F13). `ai_enabled: false`, one run 2026-12-20. This is set 1. `/method` and JUDGE-WALK.md also show set 2, the sealed one: **88 / 0 / 12** with rules only and **89 / 0 / 11** with the AI step (`resolver-frozen-sealed-v2.json`, `resolver-ai-sealed-v2.json`). Always say which set |
| N6 | exact-name baseline **12 right, 0 wrong, 88 can't tell** | results table, video 1:36 | `scripts/benchmark/baseline-set1.json` | FACTS F14–F16. Not shown on the live site yet; the write-up says where it comes from |
| N28 | 95% ranges: 67 (57 to 75), 15 (9 to 23), 12 (7 to 20), 0 (0 to 4), 88 (80 to 93), and 6 of 74 = 8.1% (3.8% to 16.6%); plant by plant, 67 is about 49 to 83 | results table and under it | N1, N5, N6 counts; `scripts/benchmark/ranges.py`; `scripts/benchmark/ranges-audit-set1.json` | Wilson, z = 1.96; plant by plant = redraw whole plants. The six shops are not a random sample |
| N27 | The app's own matcher: **27 right, 9 wrong, 64 can't tell** on the same 100 set 1 titles | opener, under the results table, RUBRIC | `scripts/benchmark/app-names.mjs` run through `scripts/benchmark/score.py` on the set 1 titles (not in this repo), saved in `scripts/benchmark/results-app-set1.json` | run Dec 23 2026 (ck3 130 and ck1 140 got the same). It's the paste box. The extension reads a page title a little differently: 25 / 9 / 66 (ck3 130). Never mix it with N5 |
| N7 | **6,150** list rows (was 6,088, 5,823) | What it does, How I built it | `public-data/live/bundle.json` → `entries.length` | probe: `loadBundle().entries.length` = 5823 (Dec 23, after the genus fix; FACTS F05 says 5822, from before it). `/method` prints the same. ck1 080 (Dec 23) added 265 rows from 7 official lists: 6,088. ck1 130 added Minnesota's noxious weed list, 62 rows: 6,150 |
| N8 | **85** lists (was 84, 77) | What it does, How I built it | `public-data/live/bundle.json` | probe: distinct `state|list_name` = 77 (the `/method` formula). FACTS F03 counts 77 list_ids in the raw file too. ck1 080 added two for AR and one each for CO, DC, KS, KY and LA: 84. ck1 130 added Minnesota's: 85. 27 are advice only, 58 are law or federal |
| N9 | **48** states and Washington, D.C. + the federal list (was 43 states) | tagline area, What it does | `public-data/live/bundle.json` via `loadStates()` | Before ck1 080: `loadStates().length` was 43 (the number `/extension` prints and ext:build logs). `offeredStates()` was 45 because KY and LA have seed-law rows only; DEVPOST.md then said 45 states held the 77 lists and 43 could flag a plant (ck1 070). After ck1 080: `loadStates()` and `offeredStates()` are both 49 = 48 states + D.C. Never write "49 states" |
| N10 | **1,744** plants (was 1,742, 1,714) | How I built it | `public-data/live/bundle.json` → `taxa.length` | probe = 1714 (Dec 23, after the genus fix; FACTS F04 says 1707). ck1 080 moved 28 plants in from the name-only file: 1,742. With Minnesota's list: 1,744 |
| N11 | **13** states where I quote a "banned from sale" line (was 12, 11; MN is new) (AR, CT, FL, ME, MN, MS, MT, NH, NY, OH, PA, TX, UT) | What it does | `public-data/live/bundle.json` | probe: states with an entry where `legal_effect == "sale_ban"` and `sale_quote` set (the `/method` formula) |
| N12 | **3** states with a verified report email (CA, OR, WA) | What it does, Challenges, What's next | `lib/offices.ts` → `OFFICES` keys | read directly. Every other state: blank "To", draft links the list's source |
| N13 | **48** states and D.C. with native-swap lists (was 45), **1,928** (was 1,768) plant-and-state swap lists | How I built it | `public-data/live/swaps_by_state.json` | probe: key count 45, sum of per-state plant counts 1768 (FACTS F06, F07). Rechecked Dec 23 after ash and elm came out: same counts. ck1 080 added 40 each for AR, CO, DC and KS. Most flagged plants have no swap: in California 13 of the 517 do; over all places about 8% of plant-and-place pairs (rough count, ck1 140; don't publish the percent) |
| N14 | **50** plants pasted at once | What it does | `lib/check.ts` → `MAX_LINES` | FACTS F45 |
| N15 | I checked the Terms of **10** shops: **4** forbid bots, **2** wouldn't load (so 8 were read) | Challenges | `~/Hackathons/_data/cracklehacks/private-prep/SELLER-TERMS.md` (moved out of the repo) | FACTS F40–F42 The notes name shops, so they can't be linked or put in this repo |
| N16 | **More than 550** automated tests (553 counted; was 445, 305, 225) · 161 in the Dec 22 video script · 122 in older drafts | How I built it, judge's map, video S10 | `tests/*.test.ts` | `npx vitest run` on next, Dec 23 2026 (ck1 070): 20 files, 200 passed. After ck1 080: 21 files, 225 tests. After ck1 100 (all branches together, Dec 23): 25 files, 305 tests. On next @ b1bd488 (ck6 085, Dec 23): 29 files, 445 tests. On next @ af8dcb0 (ck1 140, Dec 23): 35 files, 553 tests. The words say "more than 550" so they stay true when more tests are added. `video/narration.json` still says 445 |
| N17 | **18 months** (Dr. Huebner's study) | The app's Fix my cart card (`lib/swap-notes.ts`); no longer in the write-up | `docs/experts/EXPERTS.md` | her exact words, quoted in context |
| N18 | **61%** of **1,285** invasive plants still sold, **1,330** sellers (Beaury et al. 2021) | Inspiration | cited paper, link opened by ck6 research step (see RUBRIC.md "Citations") | from the paper's abstract; see the citation note for the exact sentence |
| N19 | **Dec 20 to 23, 2026** lists checked (was Dec 20; 8 lists were added Dec 23). The site footer prints the newest day, Dec 23. California's 4 lists are all Dec 20, so the 517 at the start of the video keeps Dec 20 | What it does, video | `public-data/live/bundle.json` → `read_on` on each row: 2026-12-20 for 77 lists, 2026-12-23 for the other 8 | the recount script above |
| N21 | **2** places say "federal list only": Arizona and Massachusetts (was 8: AR, AZ, CO, DC, KS, KY, LA, MA) | /method coverage table, state picker | `data/state-lists.json` → `not_loaded`; `coverageFor()` in lib/stats.ts | Arizona's and Massachusetts's own sites turned away automated readers on Dec 23, so I skipped them instead of trusting old copies |
| N20 | Demo-shop verdicts: PA tree of heaven = "Banned from sale in Pennsylvania"; CA Scotch broom = "On California's noxious weed list"; CA butterfly bush = "advice, not a law"; OR butterfly bush = "On Oregon's noxious weed list"; OR report To = info@oda.oregon.gov; Pacific ninebark = "Not on any list I check"; Mystery Vine = "Can't tell" | video shot list | `lib/demo-shop.ts` names, run through `verdictFor()` + `RUNG_LABEL` + `reportDraft()` on `bundle.json` | probe output, Dec 22 2026 |

## Four-state listing research (N22–N26)
Source: `data/research/stats.json`, on `next` since ck3-research-2 was merged. Every row here was checked against it again on Dec 23 2026
(ck1 140, `next` @ af8dcb0). This study (19 sellers) is separate from
the 6-shop audit (N1–N4). Never add the states together: it's the same 19 sellers, and one listing can count in several states.
Lead with Minnesota and California. Oregon and Washington are always a range, with the caveat.

| # | Number as written | Where it is used | Key in stats.json | Notes |
|---|---|---|---|---|
| N22 | Minnesota **6 of 62**, 4 sellers | opener, results, Accomplishments | `states[MN].plants_counted` / `listed_plants` / `sellers_counted` | 2 of the 6 are specially regulated and can still be sold with extra rules (`plants_counted_by_kind`). 2 without rows that rest on a list of excluded states (`if_exclusion_lists_not_counted`); 14 with general U.S. shipping counted (`if_general_us_shipping_counted`) |
| N23 | California **3 of 175**, 2 sellers | opener, results, Accomplishments | `states[CA]`, same keys | Being on California's list is not by itself a sale ban. 1 and 8 under the other two shipping rules |
| N24 | Oregon **1 to 3 of 133**, 1 to 2 sellers | results | low: `states[OR].open_question.plants_low` / `sellers_low`; high: `plants_counted` / `sellers_counted` | Low end if the state reads "agricultural seed" (ORS 633.511) to cover the 2 sold as tree or shrub seed |
| N25 | Washington **3 to 4 of 132**, 3 to 4 sellers | results | same keys under `states[WA]` | Low end if the state exempts all fennel, not just the bulbing kind |
| N26 | **19** sellers read, **87** skipped | opener, results | `sellers_checked`; sum of `sellers_skipped` (28 + 9 + 9 + 30 + 11) | Sellers are numbered, never named |

## Numbers I chose NOT to use
- 81.7% precision / 74.4% recall: in the held-out JSON, but I only use the right / wrong / can't tell counts (N5).
- 90 / 0 / 10 dev-set score: tuned on, not an accuracy claim (FACTS F17).
- 5,981 raw list rows: differs from the app's 6,150; never mix them.
- 517 plants in California (was 519 until Dec 23: punagrass and Himalayan knotweed were each counted twice, once as a genus and once
  as a species; ck1 070 fixed it): MOVED to use (Dec 22). It now opens the tagline, matching gallery card 1. Source: `statsFor()` in lib/stats.ts on
  public-data/live/bundle.json (as_of 2026-12-20) for CA = 517 distinct USDA plants on 4 lists (California's lists + the federal list),
  past-end-date and seed-law rows left out; probe run Dec 23 2026. Same number as the home page hero ("N plants are on a noxious or
  invasive plant list in California"). Always say "in California": other states give other numbers.
- "Online shoppers can still buy some" (tagline and video line 2, Dec 23): 3 plants on California's noxious weed list (joint-vetch, tree of
  heaven, Scotch broom) for sale with shipping to California, from 2 of the 19 sellers I checked, Dec 23, 2026
  (`data/research/stats.json`). All 3 are in the 517. Keep the word "some". It doesn't say a sale is illegal.
