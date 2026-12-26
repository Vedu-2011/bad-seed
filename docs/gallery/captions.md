# Devpost gallery captions

Made by `scripts/captions5.mjs` from the app at commit 406c265 (branch join-fixes). The pictures and page numbers were checked on Dec 25, 2026 against the Netlify preview of that branch at cd54113, not the live site; no data file and nothing in the pictures changed between the two. Three captions are new: cards 07, 08 and 11. The others are the same words as out4. File names are inside the bad-seed repo. Upload in this order, and only after join-fixes is live.

## thumbnail.png
457 plants are on a noxious or invasive list for California. The card is Bad Seed on a made-up demo shop.

- **457**: `public-data/live/bundle.json`: different plant names on California's own lists plus the federal one (4 lists). The home page prints 457. Left out: 76 plants that are only named on Cal-IPC's watch list ("Rating" column of https://www.cal-ipc.org/paf-csv/); 533 with them.

## card-01.png
457 plants are on a noxious or invasive list for California. Is one in your cart?

- **457**: same as the thumbnail
- **the picture**: the home page at phone size, from the join-fixes preview, Dec 25, 2026. Its shop is made up

## card-02.png
Press “Check this page” on a plant page. The card names the lists, with a source for each. This shop is made up.

- **no number of mine**: the price and the shop are samples, and the page says so. List dates come from each list’s row in `public-data/live/bundle.json`

## card-03.png
Change the state to Pennsylvania and the card quotes the state’s sale ban. Try it: bad-seed.vercel.app/demo-shop

- **the quote**: `public-data/live/bundle.json`, tree of heaven, PA, `sale_quote`; state page: https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists
- **3 CCR 3060.3**: https://www.law.cornell.edu/regulations/california/3-CCR-3060.3; the state’s summary: https://pi.cdfa.ca.gov/pqm/manual/htm/107.htm (read Dec 23, 2026)

## card-04.png
Fix my cart: two plants on a law or watch list out, two California natives in. The poppy isn’t on a list, so it stays.

- **2 plants**: the app’s own answer for Butterfly bush, Scotch broom and California poppy in California; swaps from `public-data/live/swaps_by_state.json` (USDA PLANTS). Scotch broom is on California’s noxious weed list. Butterfly bush is only on Cal-IPC’s watch list, so it isn’t one of the 457

## card-05.png
268 of California’s 457 have their own line on a law list. The other 189 don’t: they’re on Cal-IPC’s list or the state’s pest ratings.

- **268 and 189**: `public-data/live/bundle.json`: a plant counts as law if any current California or federal row for it is not `advisory`; the rest have rows only on Cal-IPC’s inventory or CDFA’s Weed Pest Ratings (35 are there only because of the ratings, a state agency’s, so I don’t call them all advice: 26 are on nothing else and 9 are also on Cal-IPC’s watch list). A few of the 189, like Onopordum acanthium, have no line of their own on a law list, but one has a line for their whole genus or species, so the app’s card shows the law list. Watch-only plants are left out. They add up to 457. One seed is one plant.
- **76**: plants whose only California listing is rated "Watch" in Cal-IPC’s file, https://www.cal-ipc.org/paf-csv/ (saved copy: `_data/cracklehacks/lists/raw/L004.source`; the live file gave the same count Dec 23, 2026)

## card-06.png
Report this listing writes a draft with the plant, the list and the link. You change it and send it yourself.

- **no number of mine**: the draft the app writes for tree of heaven in California (`lib/actions.ts`); the three offices with an email are in `lib/offices.ts`

## card-07.png
Of 74 listings for regulated plants, 6 leave open a state that bans the sale. At 12 other shops: 11 of 192, checked by AI only.

- **6 of 74, 6 shops, 5 sold out, read Dec 20, 2026**: `public/data/audit-public.json`, `public/data/audit-by-shop.json`
- **8.1%, 3.8 to 16.6**: `public/data/audit-second-check.json`, `first_check`
- **grouped by plant 0.0 to 25.7**: `public/data/audit-second-check.json`, `ranges_95.first_check_redraw_plants`, and `docs/impact/shop-interval.json`
- **11 of 192, 5.7%, 3.2 to 10.0, read Dec 25, 2026**: `public/data/audit-second-check.json`, `headline`
- **grouped by shop 0.6 to 24.4**: `public/data/audit-second-check.json`, `ranges_95.redraw_sellers`
- **12 shops, 118 from one of them, 146 pages with no state list**: `public/data/audit-second-check.json`, `sellers.read`, `biggest_seller`, `outcomes.no_state_list`
- **6 of 64 and 11 of 27 on pages that list states**: `public/data/audit-second-check.json`, `pages_with_a_state_list`
- **not a blind test: all 11 pages were saved on Dec 23**: the /audit page, “How I did the second check”
- **Claude read the state rules (first check), AI + rules (second)**: the /audit page. Never add the two checks together

## card-08.png
200 real shop titles: my paste box got 39 right, plain Claude 171. Mine was wrong on 1 and said “Can’t tell” on 160.

- **39 / 0 / 1 / 160**: `public/benchmark/fresh-200-baselines.json`, `readers.live_paste_box.plants` (right, wrong variety, wrong, can’t tell)
- **171 / 5 / 12 / 12**: `public/benchmark/fresh-200-baselines.json`, `readers.plain_claude.plants`; model claude-opus-5-6, one short prompt
- **20% (15 to 26) and 86% (80 to 90); by shop 8 to 38 and 81 to 91**: `public/benchmark/fresh-200-baselines.json`, `range_95_by_title.right` and `range_95_by_shop.right`
- **8 shops, half picked because the plant is on a list**: `docs/story/DEVPOST.md`, the 200-title line, and /method
- **code made the answer key, no botanist**: `public/benchmark/fresh-200-baselines.json`, `answers_written_by`

## card-09.png
Dr. Cynthia Huebner answered my question, and I changed the swap note. Study: doi.org/10.1017/inp.2025.10034

- **the quotes**: her email of Dec 21, 2026, quoted with permission (`docs/experts/EXPERTS.md`). The big quote is one sentence from a longer email. She does not endorse Bad Seed.
- **the picture**: the app’s own note, cut above its study link

## card-10.png
The extension’s real popup. It reads only the page you check, on your computer, and sends nothing.

- **no number**: `extension/manifest.json` asks for storage, activeTab and scripting, and for no website. `extension/src` has no code that sends anything.

## card-11.png
Plants on 8 states’ lists that I found for sale with shipping there: from 14 of 145 in Wisconsin to 0 of 23 in Michigan.

- **Minnesota 6 of 62, California 3 of 175, Oregon 1 to 3 of 133, Washington 3 to 4 of 132, Wisconsin 14 of 145, Michigan 0 of 23, New York 6 of 75, Pennsylvania 4 to 5 of 164**: `data/research/stats.json`, `states[].headline`, printed on /data
- **19 sellers, read Dec 23, 2026**: `data/research/stats.json`, `sellers_checked`, `read_date_pt`
- **4 of New York’s 6, 2 of Minnesota’s 6**: `data/research/stats.json`, `plants_counted_by_kind`
- **Wisconsin 9 and Minnesota 2 without shops that only name states they won’t ship to**: `data/research/stats.json`, `if_exclusion_lists_not_counted`
- **the rings, and California’s seed**: the notes for each state on /data: a ring is a plant that counts only if the rule is read my way

## card-12.png
6,317 list rows from 85 lists: the federal one, plus lists for 48 states and Washington, D.C.

- **6,317 rows, 85 lists, 48 states and Washington, D.C.**: `public-data/live/bundle.json`; https://bad-seed.vercel.app/method prints them
- **79 and 6**: `public-data/live/bundle.json`: lists with any whole-plant row, and lists only about weed seed
- **the table**: https://bad-seed.vercel.app/method, “What I check in each state”, first rows
