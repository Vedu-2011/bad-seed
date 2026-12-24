# Data fixes from the source audit

From [SOURCE-AUDIT.md](SOURCE-AUDIT.md), Dec 23, 2026. The most important ones are first.
**All 14 are applied** (job ck7 030, Dec 23, 2026); what was done is in the table below. The text under it is the audit as it was written, so
"the app says" means before the fixes. A fresh reviewer checked this list, and I changed it after that review.

## What was done

The added rows and changes are in `data/audit-fixes.json`. `scripts/audit-fixes.mjs` applies them, and `tests/audit-fixes.test.ts` checks the answers.

| Fix | Done | How |
|---|---|---|
| 1 | Yes | All 135 rows are in, plus the three extra names (WA *H. hibernica*, AK *C. pubescens*, GA *Sinapis arvensis*). Plants with no USDA page got their own entry |
| 2 | Yes, for today's list | The 20 plants that are listed today are in, read from the rule in force now. The 41 that start January 1, 2027 are left out, and the card says so. **On January 1: add those 41** and take *Celastrus loeseneri* off |
| 3 | Yes | Dudaim melon has its own entry. "Cantaloupe" says "Depends on the variety" |
| 4 | Yes | Satsuma (var. *unshu*) stays on the list. "Tangerine" says "Depends on the variety" |
| 5 | Yes | Ribbon grass has its own entry. "Reed canary grass" says "Depends on the variety" in Oregon and Wisconsin |
| 6 | Yes | OH, PA and MN name subsp. *australis* now; CA says only subsp. *altissimus* is listed |
| 7 | Yes | Virginia's row is on wavyleaf basketgrass (`OPHIU2`) |
| 8 | Yes | Both West Virginia rows carry the variety |
| 9 | Yes | A limit line names the variety |
| 10 | Yes | The exceptions are limits now |
| 11 | Yes | Dropped *Diervilla* and *Senna lindheimeriana*. The burning bush row is on *Euonymus alatus* now, because that's where the page's own link goes. A note says the page's names disagree |
| 12 | Yes | The rows show the names the pages print. The three cordgrasses say they're my reading of "four species" |
| 13 | Yes | Idaho's date is March 15, 2022 |
| 14 | Yes | The Texas quote links to the rule's text on Cornell's site |

## Fix before the freeze

**1. Plants the state lists name, but the app never got.** At least 135 rows in 43 lists. 48 of them are on law lists, in 22 states.
The import read these rows from the sources. Then the step that ties a printed name to a USDA plant code found no match (short genus names like "C. crispus", misspellings on the state's page, newer names), and the row was left out.
The data notes say so ("not counted in any verdict"), but a visitor isn't told. These are the ones a shopper could meet:

| List | The source prints | The plant (my reading) | The app says today |
|---|---|---|---|
| PA law list (sale ban) | Exotic Lythrum species, including Lythrum salicaria L. | Purple loosestrife, `LYSA2` (and *L. virgatum*, `LYVI3`) | "Can't tell" for "purple loosestrife", advice only for the scientific name |
| ND law list | Saltcedar (Tamarisk spp.) | *Tamarix* | "Not on any list" |
| ME do-not-sell list, NJ law list | Ampelopsis glandulosa | Porcelain berry, `AMBR7` | "Not on any list" |
| NJ law list | Phyllostachys species | Running bamboos | "Not on any list" for golden bamboo |
| NH banned list | Reynoutria ×bohemica (broken letters in our import) | Bohemian knotweed, `POBO10` | "Not on any list" |
| VA law list | Dioscorea polystachya, Chinese yam | Needs a new plant entry | "Not on any list" for "Chinese yam" |
| WV law list, § 5.1 | C. crispus | Curled thistle, `CACR2` | "Not on any list" |
| WV law list, § 5.1 | C. nutans, P. cuspidatum, L. Morrowii | Musk thistle `CANU4`, Japanese knotweed `POCU6`, Morrow's honeysuckle `LOMO2` | "advice, not a law" |
| NE law list | L.virgatum | `LYVI3` | "Not on any list" |
| NE law list | Fallopia sachalinenis | Giant knotweed, `POSA4` | "advice, not a law" |
| MI seed law | Seteria faberii | Giant foxtail, `SEFA` | "Not on any list" |
| NM law list | Alhagi psuedalhagi | Camelthorn, `ALMA12` | "Not on any list" |
| HI law list | Passiflora mollissima | Banana passionfruit, `PATA6` | "Not on any list" |
| ID law list | Centaurea triumfetti (Squarrose Knapweed) | *Centaurea virgata*, `CEVI` | "Not on any list" |
| WA law list | Typha species; two hawkweed groups | Check the page's exceptions first | "Not on any list" for *Typha angustifolia* and mouse-ear hawkweed |

Fix: map each printed name to its plant code and add the row. Where USDA has no code (Chinese yam), add a plant entry. Start with the table above.
All rows, with what the app says for the printed name: `docs/source-audit/dropped.json`. My matching misses a few: also check WA *H. hibernica* (ivy), AK *C. pubescens*, GA *Sinapis arvensis*.
If there is no time: on those lists, say "I couldn't match every plant on this list".

**2. Wisconsin: more plants are missing.** List #81, NR 40. The page has 186 plants. We have 125.
- **20 were on the list before 2027.**
  - 17 say "Not on any list I check for Wisconsin" (Johnsongrass typed as one word says "Can't tell"): Japanese barberry, Amur honeysuckle, moneywort, glossy buckthorn, Amur cork tree, lesser celandine, giant knotweed, Bohemian knotweed, Japanese hops, Dalmatian toadflax, Johnsongrass, lyme grass, reed mannagrass, black swallow-wort, wild chervil, hairy willow herb, Japanese hedgeparsley.
  - 3 are part of fix 1 (no plant code): Chinese yam, graceful cattail, Asian loeseneri bittersweet. They say "Can't tell" by scientific name. "Chinese yam" says it is listed, but only because the Indian yam row carries that name. The bittersweet comes off the list Jan 1, 2027.
- **41 are new on January 1, 2027.** They include Callery pear, Norway maple, Chinese silver grass, border privet, European privet and baby's breath. Many have a 3- or 5-year phase-out, so the words need care.
- Why the 17 are missing: the import kept only plants whose entry had no 2027 change (`DATA-NOTES.md`, L103). That was on purpose.
- What the visitor sees: the "Not on any list" card has a side note that Wisconsin's noxious list is "not fetched yet". That is out of date, because 125 rows of it are loaded.
- Fix for the 17: the newer export already has them (`_data/cracklehacks/lists/out/v2/lists.json`, `effective_until` 2027-01-01), read from the DNR's current page. Add them as "on the law list", with no sale-ban words. **Don't use the exceptions on the 2027 page for today's answer.** The old rule's exceptions still have to be read.
- Fix for the 41: **don't add them before January 1.** Our data has no start date the app understands, so the app would call them listed today. After Jan 1, or with a code change, use the 58 rows dated 2027-01-01 in the same export.
- Also change the "not fetched" note to "I only have part of Wisconsin's list". Do this one even if there is no time for the rest.
- `python3 docs/source-audit/wisconsin.py` prints both groups.

**3. California: ordinary melons read as a noxious weed.** List #6, CDFA CCR 4500, `CUME`.
The list names only *Cucumis melo* var. *dudaim* (dudaim melon). Type "cantaloupe" for California and the app says "On California's noxious weed list".
Fix: give dudaim melon its own plant entry and move this row to it. Take "dudaim melon" and the variety's name off the cantaloupe entry.
I tried that on a copy: "dudaim melon" stays on the list and "cantaloupe" says "Depends on the variety". Adding only `variety_only: true` also fixes cantaloupe, but then dudaim melon says "Depends" too.

**4. South Carolina: every tangerine reads as a noxious weed.** List #67, State Plant Pest List, `CIRE3`.
The list names only *Citrus reticulata* var. *unshu* (satsuma). The app says "On South Carolina's noxious weed list" for "tangerine".
Fix: the same as fix 3, with an entry for var. *unshu*. Tried on a copy: satsuma stays on the list, and tangerine says "Depends on the variety".

**5. Oregon and Wisconsin: reed canary grass reads as listed.** Lists #62 and #81, `PHAR3`.
Both lists name only ribbon grass, *Phalaris arundinacea* var. *picta*. Wisconsin's page even says the rule "does not include the parent type - reed canary grass". The app says it is on both law lists.
Fix: the same as fix 3, with an entry for var. *picta*. Tried on a copy: ribbon grass stays on the list, and reed canary grass says "Depends on the variety".

**6. Common reed: four lists name one subspecies, our rows cover them all.** Code `PHAU7`. Native American common reed is a different subspecies.

| List | The source names |
|---|---|
| #7 CA, CDFA Weed Pest Ratings | subsp. *altissimus* |
| #60 OH, Ohio Invasive Plants Council | subsp. *australis* |
| #63 PA, PISC 2021 | ssp. *australis* |
| #38 MN, MISAC ratings | "spp. australis" |

Fix: OH, PA and MN: move the row to `PHAUA7` (subsp. *australis*), which we already have. For Ohio, also change the printed name to match the source.
CA: add `variety_only: true` and "Only this kind is listed: subspecies altissimus", the same way our Nebraska row (#49) does it.
All four rows are advice lists, so this mostly changes the reason line, not the big answer.

**7. Virginia: basketgrass.** List #75, 2VAC5-317-20, `OPHI`. The rule names "Oplismenus hirtellus spp. undulatifolius" (wavyleaf basketgrass). Our row covers the whole species.
Fix: move the row to `OPHIU2`, the code our Wisconsin row uses. Don't add `variety_only` here, or the listed kind itself says "Depends". "Wavyleaf basketgrass" is also a common name on `OPHI`. Take it off there, but check the NY and PA rows first, because they use `OPHI`.

**8. West Virginia: two rows lack a note that our federal rows have.** List #84, Appendix A. `MIPE2` is listed as var. *pigra* and `PRRE2` as var. *reptans*.
Fix: copy `variety_only` and the limit from the federal rows (#73).

## Smaller fixes

**9. Maryland, `VIPL`.** List #33. The page names *Viburnum plicatum* var. *tomentosum* (doublefile viburnum). Our row covers the species. USDA treats the two as one plant, so this one is a choice. A limit line would be enough.

**10. Exceptions the list prints but our rows don't carry as a limit.** The words are in `listed_as`, but `limits` is empty.
- #33 MD "except turf" or "except turf varieties": `AGCA5`, `AGGI2`, `AGST2`, `CYDAD`, `SCAR7`, `POTR2`.
- #33 MD "exotics only": `CYPER`, `DIGIT2`, `SETAR`.
- #38 MN "nonnative": `NYMPH`.
- #67 SC "Except the following broomrape species" and 13 names: `OROBA`.

For `OROBA`, start the limit with "Not listed: ". The app reads that prefix.

**11. Iowa DNR's page has its own mistakes, and we copied them.** List #22. The page pairs a common name with the wrong plant.

| Page's common name | Page's scientific name | Code | Likely meant |
|---|---|---|---|
| Bush Honeysuckle | *Diervilla* Mill. | `DIERV` | a *Lonicera* |
| Velvet Leaf | *Senna lindheimeriana* | `SELI4` | *Abutilon theophrasti* |
| Winged Burning Bush | *Euonymus occidentalis* | `EUOC8` | *Euonymus alatus* |

"Likely meant" is my reading, not the page's words. Fix: drop the three rows, or add a note that the page's names disagree.

**12. Rows that show a scientific name the page doesn't print.** #42 Montana Species to Watch (all 4 rows) and #79 Washington priority species (10 of 32: `CEMA9`, `CENI2`, `CEJA`, `CEDI3`, `ACRE3`, `CEST8`, `CENI3`, `SPAN5`, `SPDE2`, `SPPA`).
The plants look right. Fix: put the page's common name in `listed_as`. Three Washington cordgrasses (`SPAN5`, `SPDE2`, `SPPA`) aren't named at all: the page only says "four species". Quote that line and say the names are inferred.

**13. Idaho date.** List #23. Our data says "not printed". The section prints (3-15-22). Fix: `as_of` = 2022-03-15.

**14. Texas sale quote.** Lists #71 and #72. The quoted words are real, but they are in 4 TAC § 19.300(b), not on the page we link. Our row says so in words only. Fix: add the link: https://www.law.cornell.edu/regulations/texas/4-Tex-Admin-Code-SS-19-300

## Good to know, no fix needed now

- Michigan adds Callery pear, common and glossy buckthorn, and Japanese barberry on January 1, 2028. Illinois adds Callery pear the same day. These rows are not in our data yet.
- Michigan's page (#35) says selling these species is unlawful. Our rows use the softer "on the law list". That is safe, but it could be stronger with a quote.
- Older dates that could be added: Alaska #1 (last change 10/28/83), Arkansas #4 (page head "Revised: December, 2014").
- Virginia DCR (#76) lists two water chestnuts: *Trapa bispinosa* var. *iinumai* (High) and *Trapa natans* (Low). USDA counts them as one plant, and we show only the first. The state law (#75) names only *Trapa bispinosa*, and our row sits on the same plant.
- West Virginia (#82) really does list the northern purple pitcher plant, *Sarracenia purpurea* var. *purpurea*. That row is right.
- Wisconsin `MYSP2` (#81): the limit text has page-footer words mixed in. The newer export already has it clean.
