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
| 2a home | Opened / at 1440 and 375 | The first-screen preview card read **"Biddy-biddy — Can't tell, that name fits more than one plant"**: the code took the first CA law-list plant with any common name, without checking that it gives a clean verdict. Headline used the old "law list" words. | B1 → step 3 |
| 2a CA | Pasted `Scotch broom 1 gal.` / `Pink Cascade Butterfly Bush` / `California poppy` / `Pampas gras` / (blank) / `English ivy` / `Yellow starthistle` | Verdicts right (law list, advice list, not listed). Blank line skipped. Misspelling `Pampas gras` → "Can't tell, I couldn't find…" with no way forward. Butterfly bush card titled **"Orange eye butterflybush"** (USDA's first common name), not the name I typed. | B5, B6 → step 3 |
| 2a OR | `Scotch broom` / `Pink Cascade Butterfly Bush` / `Pacific ninebark` / `Himalayan blackbery` / (blank) / `Purple loosestrife` / `English ivy` | **`Purple loosestrife` → "Can't tell, fits more than one plant"** (Lythrum salicaria and L. virgatum share the name), with no hint which one is listed. Typo dead end again. Missing-list note for Oregon's council list shows (correct). | B2, B6 |
| 2a WA | `Purple loosestrife 4 in. pot` / `Pink Cascade Butterfly Bush` / `Red flowering currant` / `Scotch brom` / (blank) / `Butterfly bush` / `Tansy ragwort` | `Tansy ragwort` card titled **"Stinking willie"**. Purple loosestrife and typo same as above. Variety rule says "Depends on the variety" (correct). | B2, B5, B6 |
| 2a sweep | Typed the first common name of every plant that has a CA, OR or WA row (736 checks, code only) | **29 gave "Not on any list" although the plant IS listed** in that state, e.g. poison hemlock (CA), spotted knapweed (WA), black henbane (CA, WA), whitetop (CA/OR/WA), kudzu (OR, WA). Two causes: (1) a genus that shares the common name with its own species won the match (`Conium` instead of `Conium maculatum`); (2) the list names only a subspecies or variety (Linaria dalmatica subsp. dalmatica, Pueraria montana var. lobata), and the species-level match ignored it. 35 more gave a dead-end "Can't tell". | B3, B4 |
| 2b | Fix my cart in CA, OR, WA at 375 + 1440 | Swapped list, keyboard focus moves to the new list, "Copy new list" puts exactly the list on the clipboard and says "Copied.". **Two flagged plants both became "Deerbrush"**, so the new list has the same plant twice. All 20 USDA links opened (HTTP 200, each page shows its symbol). | B7 |
| 2c | Report this listing in CA, OR, WA | Draft opens; To = ipcinfo@cdfa.ca.gov / info@oda.oregon.gov / noxiousweeds@agr.wa.gov, same as docs/OFFICES.md; body quotes the list row + source link; "Copy draft" copies To/Subject/body; "Open in my email app" is a mailto link; **0 non-GET requests** while using it (nothing sent). | — no break |
| 2d | Shipped zip (public/bad-seed-extension.zip) unpacked into real Chromium, test-only host permission for localhost:3050, page's own script blocked | Popup offers 45 states; OR Scotch broom card = "On Oregon's noxious weed list" + source; Fix my cart → Deerbrush; Report To = info@oda.oregon.gov, body has source + page URL, mailto ok; picking CA in the card re-renders and saves CA; ninebark not listed; mystery vine Can't tell. Butterfly bush card again titled "Orange eye butterflybush". | B5 |
| 2e | Empty paste (`/result?list=`), 200-line paste through the form, keyboard only, axe-core on /, /result, /plant/BUDA2, /extension, /demo-shop, /method at 375 + 1440 | Empty → "I didn't see any plants" + help (the home form also blocks an empty submit). 200 lines → "I checked the first 50." + 50 cards. Keyboard: home → submit → Fix my cart (Enter) → Report (Enter), focus ring 3px solid. axe: **0 violations of any level** on all 12 combos. No page or console errors, no sideways scroll. | — no break |
| 2e footer | Read the footer | "Lists checked: 2026-12-20" in raw ISO while the hero says "Dec 20, 2026". | B8 |
