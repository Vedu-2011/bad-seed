# Devpost gallery captions

Made by `scripts/captions3.mjs` from the app at commit 193df0d. **Put this version of the app live before uploading:** on Dec 23, 2026 the live site still printed 517 plants and 6,150 rows. Upload in this order. The thumbnail also works as the video thumbnail.
The numbers are read from the data; run live3, make3 and captions3 again after the data changes.

## thumbnail.png
457 plants are on a noxious or invasive list for California. The card is Bad Seed on a made-up demo shop.

- **457**: `public-data/live/bundle.json`: different plant names on California's own lists plus the federal one (4 lists). The home page prints 457 once this version is live. Left out: 76 plants that are only named on Cal-IPC's watch list ("Rating" column of https://www.cal-ipc.org/paf-csv/); 533 with them.

## card-01.png
457 plants are on a noxious or invasive list for California. Is one in your cart?

- **457**: same as the thumbnail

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
6 of 74 listings leave open a state that bans selling the plant. Without the shop with the most: 3 of 38.

- **6 of 74, 3 of 6 shops, 5 sold out, read 2026-12-20**: `public/data/audit-public.json`, `public/data/audit-by-shop.json`, printed on https://bad-seed.vercel.app/audit
- **3 of 36, 3 of 38, 2 of 5 shops**: `public/data/audit-by-shop.json`: the shop with the most of the 74 (not the one with the most pages), and the others

## card-08.png
On my first 100 real shop titles: 15 right, 1 wrong, 84 “Can’t tell”. My newest 200 went worse: 42 right, 13 wrong, 145 “Can’t tell”.

- **15 / 1 / 84**: `public/benchmark/shop-titles.json`, `app_reader`: one run, before the reader’s plant names were last changed, answers written by AI, no botanist. 73 = `missed_resolvable`. Half the titles were picked because the shop’s text names a listed plant (13 of those 50 right, 2 of the other 50)
- **42 / 13 / 145**: `scripts/benchmark/live-reader-fix/result.json`, the paste box that was live on Dec 27. The picture still shows only the older 100, so it looks better than the reader is
- **64 / 14 / 22**: `public/benchmark/app-heldout.json`, `paste_box`, printed on https://bad-seed.vercel.app/method as set 1 (not a clean test)

## card-09.png
Dr. Cynthia Huebner answered my question, and I changed the swap note. Study: doi.org/10.1017/inp.2025.10034

- **the quotes**: her email of Dec 21, 2026, quoted with permission (`docs/experts/EXPERTS.md`). The big quote is one sentence from a longer email. She does not endorse Bad Seed.
- **the picture**: the app’s own note, cut above its study link

## card-10.png
The extension’s real popup. It reads only the page you check, on your computer, and sends nothing.

- **no number**: `extension/manifest.json` asks for storage, activeTab and scripting, and for no website. `extension/src` has no code that sends anything.

## card-11.png
RISCC’s viewer shows more places at once: riscctools.org/regulatory-visualization. Mine works on the shop page.

- **13 states**: `public-data/live/bundle.json`: states with a `sale_ban` row that has a `sale_quote`; https://bad-seed.vercel.app/method prints it
- **RISCC facts**: https://www.riscctools.org/regulatory-visualization/ (read Dec 23, 2026): pick a state, province or species; regulated lists from the National Plant Board, Invasive.org and CCIPR; its “here” link opens the sheet with the states’ wording

## card-12.png
6,317 list rows from 85 lists: the federal one, plus lists for 48 states and Washington, D.C.

- **6,317 rows, 85 lists, 48 states and Washington, D.C.**: `public-data/live/bundle.json`; https://bad-seed.vercel.app/method prints them once this version is live
- **79 and 6**: `public-data/live/bundle.json`: lists with any whole-plant row, and lists only about weed seed
- **the table**: https://bad-seed.vercel.app/method, “What I check in each state”, first rows
