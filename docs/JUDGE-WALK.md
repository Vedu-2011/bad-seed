# Judge walk (ck1 job 030, Dec 20 2026)

## Step 1 — how I reached the app
- Preview `bad-seed-qev0kn94k-vedhanth.vercel.app` (commit f56d938): plain `curl` on /, /method, /extension, /demo-shop,
  /result, /plant/BUDA2 and /bad-seed-extension.zip all return **302 to the Vercel login** (sso-api).
- `vercel curl`: **NOT RUN on purpose.** The project has no "Protection Bypass for Automation" secret (read-only check of the
  project: `protectionBypass` is empty, ssoProtection = all_except_custom_domains). The CLI's curl command creates that secret
  when it is missing (vercel 54.11.1, `src/commands/curl/bypass-token.ts` POSTs `/v1/projects/<id>/protection-bypass`).
  That is a change to deployment protection, which this job forbids. Vedhanth decides.
- So the whole walk below ran on `next start -p 3050` of the **same commit** (local build = the preview's code). All 8 routes
  returned 200 locally: /, /method, /extension, /demo-shop, /demo-shop/scotch-broom, /audit, /result?state=CA&list=…, /plant/BUDA2.
- Production alias `bad-seed.vercel.app` returns 200 to anyone (public): it is the old 11:19 AM sample-data build. Left alone.

## Step 2 — the walk
Columns: step · what I did · what happened · fixed in commit.

| Step | What I did | What happened | Fixed in |
|---|---|---|---|
| 2a home | Opened / at 1440 and 375 | The first-screen preview card read **"Biddy-biddy — Can't tell, that name fits more than one plant"**: the code took the first CA law-list plant with any common name, without checking that it gives a clean verdict. Headline used the old "law list" words. | B1 → 3c41fc0 |
| 2a CA | Pasted `Scotch broom 1 gal.` / `Pink Cascade Butterfly Bush` / `California poppy` / `Pampas gras` / (blank) / `English ivy` / `Yellow starthistle` | Verdicts right (law list, advice list, not listed). Blank line skipped. Misspelling `Pampas gras` → "Can't tell, I couldn't find…" with no way forward. Butterfly bush card titled **"Orange eye butterflybush"** (USDA's first common name), not the name I typed. | B5, B6 → a750f06 |
| 2a OR | `Scotch broom` / `Pink Cascade Butterfly Bush` / `Pacific ninebark` / `Himalayan blackbery` / (blank) / `Purple loosestrife` / `English ivy` | **`Purple loosestrife` → "Can't tell, fits more than one plant"** (Lythrum salicaria and L. virgatum share the name), with no hint which one is listed. Typo dead end again. Missing-list note for Oregon's council list shows (correct). | B2, B6 → a750f06 (+ links 3c41fc0) |
| 2a WA | `Purple loosestrife 4 in. pot` / `Pink Cascade Butterfly Bush` / `Red flowering currant` / `Scotch brom` / (blank) / `Butterfly bush` / `Tansy ragwort` | `Tansy ragwort` card titled **"Stinking willie"**. Purple loosestrife and typo same as above. Variety rule says "Depends on the variety" (correct). | B2, B5, B6 → a750f06 |
| 2a sweep | Typed the first common name of every plant that has a CA, OR or WA row (736 checks, code only) | **29 gave "Not on any list" although the plant IS listed** in that state, e.g. poison hemlock (CA), spotted knapweed (WA), black henbane (CA, WA), whitetop (CA/OR/WA), kudzu (OR, WA). Two causes: (1) a genus that shares the common name with its own species won the match (`Conium` instead of `Conium maculatum`); (2) the list names only a subspecies or variety (Linaria dalmatica subsp. dalmatica, Pueraria montana var. lobata), and the species-level match ignored it. 35 more gave a dead-end "Can't tell". | B3, B4 → a750f06 |
| 2b | Fix my cart in CA, OR, WA at 375 + 1440 | Swapped list, keyboard focus moves to the new list, "Copy new list" puts exactly the list on the clipboard and says "Copied.". **Two flagged plants both became "Deerbrush"**, so the new list has the same plant twice. All 20 USDA links opened (HTTP 200, each page shows its symbol). | B7 → a750f06 |
| 2c | Report this listing in CA, OR, WA | Draft opens; To = ipcinfo@cdfa.ca.gov / info@oda.oregon.gov / noxiousweeds@agr.wa.gov, same as docs/OFFICES.md; body quotes the list row + source link; "Copy draft" copies To/Subject/body; "Open in my email app" is a mailto link; **0 non-GET requests** while using it (nothing sent). | — no break |
| 2d | Shipped zip (public/bad-seed-extension.zip) unpacked into real Chromium, test-only host permission for localhost:3050, page's own script blocked | Popup offers 45 states; OR Scotch broom card = "On Oregon's noxious weed list" + source; Fix my cart → Deerbrush; Report To = info@oda.oregon.gov, body has source + page URL, mailto ok; picking CA in the card re-renders and saves CA; ninebark not listed; mystery vine Can't tell. Butterfly bush card again titled "Orange eye butterflybush". | B5 → a750f06 (zip rebuilt 3c41fc0) |
| 2e | Empty paste (`/result?list=`), 200-line paste through the form, keyboard only, axe-core on /, /result, /plant/BUDA2, /extension, /demo-shop, /method at 375 + 1440 | Empty → "I didn't see any plants" + help (the home form also blocks an empty submit). 200 lines → "I checked the first 50." + 50 cards. Keyboard: home → submit → Fix my cart (Enter) → Report (Enter), focus ring 3px solid. axe: **0 violations of any level** on all 12 combos. No page or console errors, no sideways scroll. | — no break |
| 2e footer | Read the footer | "Lists checked: 2026-12-20" in raw ISO while the hero says "Dec 20, 2026". | B8 → 3c41fc0 |

## Step 3 — fixes and the rerun

Commits on `next`: **a750f06** (matcher + verdict + cart, with tests/judge-walk.test.ts written first and failing 10 of 11) and **3c41fc0** (home card, footer date, "Check … instead" links, extension zip rebuilt).

| Break | Fix | Rerun result |
|---|---|---|
| B1 | Home preview card uses Scotch broom when its CA check really comes out on a law list (else the first CA law-list plant that does), words from RUNG_LABEL | Card: "Scotch broom — On California's noxious weed list", note names CDFA CCR 4500 (after/home-1440.png) |
| B2 | A name that fits several plants still says Can't tell, but now names each one and what it is in this state, with a "Check <scientific name>" link per plant | OR purple loosestrife: "Lythrum salicaria: on Oregon's noxious weed list. Lythrum virgatum: not on any list…" + 2 links (after/cant-tell-375.png) |
| B3 | A genus that shares a common name with its own species drops out; a hybrid that only borrows the genus name ("knapweed" = Centaurea ×pouzinii) does not win over the genus | poison hemlock CA → Conium maculatum, listed |
| B4 | Rows that name a subspecies/variety count for the species as "Depends on the variety"; rows that name a whole genus ("Tamarix spp.") carry down; a genus row with exceptions ("except native") only carries down as "depends"; a hybrid row filed under its genus does not carry down | kudzu OR → Depends on the variety; cornflower CA not flagged by the Centaurea ×moncktonii row |
| B5 | Card title uses the common name the person typed when it is one of the plant's names | "Butterfly bush", "Tansy ragwort", "Yellow starthistle" |
| B6 | A typo within 1 letter (short names) or 2 letters (longer) of exactly one listed name gets "Did you mean …?" + a "Check … instead" link; ties and exact names get nothing | Pampas gras → Pampas grass; Himalayan blackbery → Himalayan blackberry; Scotch brom → Scotch broom |
| B7 | Fix my cart gives each flagged plant a different swap when there is one | WA: Deerbrush, then Pacific ninebark |
| B8 | Footer date through formatAsOf | "Lists checked: Dec 20, 2026." |

Rerun on `next start -p 3050` of 3c41fc0 (screenshots in docs/screenshots/030/after/):
- Walk CA/OR/WA at 375 + 1440: no page errors, no sideways scroll, clipboard matches, Report To matches docs/OFFICES.md, all 20 USDA links 200 and show their symbol.
- Extension (rebuilt zip, real Chromium): 45 states, OR card right, Fix my cart → Deerbrush, Report To info@oda.oregon.gov, CA saved, ninebark not listed, mystery vine Can't tell.
- axe-core: 0 violations on 14 combos (the 12 before + a Can't-tell result page at both widths).
- Keyboard path, empty paste, 200-line paste: same as before (pass).
- Sweep (first common name of every CA/OR/WA-listed plant): **0** say "Not on any list" (was 29). 40 say Can't tell; every one now names its candidates. These are real USDA name clashes (USDA also gives "Himalayan blackberry" to Rubus bifrons and "Johnsongrass" to Sorghum almum), so I keep Can't tell instead of guessing.
- typecheck PASS · vitest 52/52 PASS · next build PASS.
- Not fixed: "Red flowering currant" still says Can't tell with no suggestion (USDA's name is "redflower currant", 3 letters off). Wrong is worse than unsure, so I left it.

## Step 4 — honesty pass (on screen)

What changed:
- **/method → "How often I read the name right"** (`#accuracy`): two sets of 100 made-up shop titles, each one run. **Set 1** (partly disclosed, not a clean test): rules only 67 right, 15 wrong, 18 "Can't tell"; with the AI step 67 / 15 / 18 (no change). **Set 2** (sealed, the clean test): rules only 88 / 0 / 12; with the AI step 89 / 0 / 11. It says the AI step only proposes a scientific name, code accepts it only on an exact USDA name or synonym (a species with USDA varieties stays "Can't tell"), and with no key, an error or a timeout the reader gives the rules-only answer. It also says this is the **shop-audit** name reader, that the paste box and extension matcher was not scored (and does not use AI), and that it doesn't measure real shop pages. The numbers are read at build time from `public/benchmark/resolver-heldout.json`, `resolver-ai-heldout.json`, `resolver-frozen-sealed-v2.json` and `resolver-ai-sealed-v2.json` (copies of `_data/cracklehacks/tests/results/`, aggregate fields only, checked with zod), and the page links them. The dev-set score (tuned on) is not shown.
- **Clean results are not a guarantee.** Every "Not on any list" card (web + extension) says: "That is not a guarantee: it doesn't make the plant native or harmless, and no list can catch bugs or weed seeds hitchhiking in the pot." Web cards add a link to the USFWS HACCP planning page, plus California's ISCC species page for CA (both from the Chan rows in `_coord/experts/LEDGER.md`; both return 200). /method has a `#not-a-guarantee` section with Dr. Samuel Chan's quote (quote permission YES, LEDGER Dec 20 1:03 PM PT).
- **Dates instead of a flat yes/no** (`lib/dates.ts`): rows with "Comes off the list YYYY-MM-DD" (Wisconsin NR 40) show "On Wisconsin's noxious weed list until Jan 1, 2027" + "Wisconsin's updated list drops it on Jan 1, 2027.", and stop counting after that day (Pacific time). Rows with "<thing> from YYYY-MM-DD" (New Jersey's phased bans) add "Growing it for sale is banned starting Jan 1, 2027. Selling it is banned starting Jan 1, 2030." (or "has been banned since …" once the date passes). Limit lines print dates as "Jan 1, 2027", not ISO.

Checks on `next start -p 3050` of the step 4 build (screenshots in docs/screenshots/030/honesty/):
- /method, NJ English ivy, WI white poplar, CA California poppy, OR Pacific ninebark at 375 + 1440: axe-core 0 violations on all 10, no page errors, no sideways scroll.
- Extension from the rebuilt zip in real Chromium: same results as step 3 (OR card, Fix → Deerbrush, Report To info@oda.oregon.gov, CA saved, ninebark not listed, mystery vine Can't tell); the content script carries the not-a-guarantee sentence.
- typecheck PASS · vitest 58/58 PASS (6 new in tests/honesty.test.ts) · next build PASS.

Every number on screen and where it comes from:

| On screen | Value now | Source |
|---|---|---|
| Home hero "N plants are on a noxious or invasive plant list in <state>" | 457 (CA; it was 533 with the 76 watch-only plants, and 517 before the Dec 23 source fixes) | distinct `usda_symbol` in `public-data/live/bundle.json` rows for the state + US, without plants that are only on Cal-IPC's watch list (`statsFor`, app/page.tsx) |
| Home "N lists (3 from government, 1 from the California Invasive Plant Council), checked <date>" | 4 (CA), Dec 20, 2026 | distinct `list_name` in the same rows; the `read_on` days of those rows (`readWords`, lib/copy.ts) |
| /method "N list rows from N lists … lists for N states and Washington, D.C." | 6,317 rows, 85 lists, 48 states and D.C. | `bundle.entries.length`, distinct `list_name`, states in the bundle (`docs/story/NUMBERS.md` N7–N9) |
| /method accuracy, out of 100 (right / wrong / can't tell): set 1 67 / 15 / 18 → 67 / 15 / 18 (AI), sealed set 88 / 0 / 12 → 89 / 0 / 11 (AI), dates, commits | as shown | `public/benchmark/resolver-heldout.json` (ck5) and the other `resolver-*.json` files there (ck3 job 080, blind runs) |
| Dates on cards (Jan 1, 2027 / Jan 1, 2030) | per row | the row's `limits` line in bundle.json |
| "Source: … <date> (I read it <date>)" on cards | per row | the row's `list_name`, `as_of` (or "no date printed") and `read_on` in bundle.json |
| Footer "Lists checked: <dates>" | Dec 20 to 23, 2026 | first and last `read_on` in bundle.json (77 lists Dec 20, 8 lists and 20 Wisconsin rows Dec 23) |
| "I checked the first 50" | 50 | `MAX_LINES`, lib/check.ts |
| "N plants are on a list" (result page, Fix my cart) | per paste | count of flagged verdicts for the pasted lines |

Known, not changed: "onion" in GA says on a list (GA's seed-law row is "Allium spp."); "English ivy" in CA also shows a Hedera canariensis row (data). Wisconsin's source date reads "Jan 1, 2027" because that is the edition date of the list ck4 read.

## Dec 23 2026 — ck6 080, Try-it walk for the write-up (story rebased on next @ 76ca2a5, `next start -p 3056`, Playwright Chromium, headless)
- Demo shop → Tree of Heaven: card "On California's noxious weed list", CDFA CCR 4500 + Cal-IPC rows. State → Pennsylvania:
  "Banned from sale in Pennsylvania" + the quoted law line. Back to CA → Fix my cart: boxelder, Pacific dogwood, ponderosa pine,
  quaking aspen, western redcedar + Dr. Huebner's note. Report this listing: To ipcinfo@cdfa.ca.gov, draft only.
- Butterfly bush: CA "advice, not a law" (since ck7 040 the card says "On California's invasive plant watch list (advice, not a law)"); OR "On Oregon's noxious weed list". Mystery Vine: "Can't tell".
- Home paste (3 names, Oregon) → /result: butterfly bush + tree of heaven flagged, Fix my cart offered. 0 page errors.
- Extension: zip from /bad-seed-extension.zip unpacked, test-only host permission for localhost:3056, the page's own copy of
  content.js blocked. Popup state picker has 51 options. Oregon → "Check
  this page" on Scotch broom → "Checked this page. Look at the bottom right." and the card "On Oregon's noxious weed list".
- /extension prints "the federal noxious weed list plus 48 states and Washington, D.C."; /method prints 6,088 rows from 84 lists.
- Screenshots for the write-up: docs/screenshots/080/ (1440 x 900).
