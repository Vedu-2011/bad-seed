# Data fixes from the source audit

From [SOURCE-AUDIT.md](SOURCE-AUDIT.md), Dec 23, 2026. **Nothing here is applied yet.** The most important ones are first.
"The app says" is what the app's own verdict code gives on today's data.

## Fix before the freeze

**1. California: ordinary melons read as a noxious weed.** List #6, CDFA CCR 4500, plant code `CUME`.
The list names only *Cucumis melo* var. *dudaim* (dudaim melon). Type "cantaloupe" for California and the app says "On California's noxious weed list".
Fix: add `variety_only: true` and the limit "Only this kind is listed: Cucumis melo var. dudaim (dudaim melon)".
I tried that on a copy: "cantaloupe" then says "Depends on the variety". That is better but still odd for a grocery melon, so also think about taking "cantaloupe" off this row's names.

**2. Wisconsin: plants on the law list are missing.** List #81, NR 40. The page has 186 plants. We have 125.
- **20 were on the list before 2027.** For 17 of them the app says "Not on any list I check for Wisconsin", which is wrong. For the other 3 it says "Can't tell".
  - Wrong today (17): Japanese barberry, Amur honeysuckle, moneywort, glossy buckthorn, Amur cork tree, lesser celandine, giant knotweed, Bohemian knotweed, Japanese hops, Dalmatian toadflax, Johnsongrass, lyme grass, reed mannagrass, black swallow-wort, wild chervil, hairy willow herb, Japanese hedgeparsley.
  - "Can't tell" today (3): Chinese yam, graceful cattail, Asian loeseneri bittersweet (this one comes off the list Jan 1, 2027).
- **41 are new on January 1, 2027.** They include Callery pear, Norway maple, Chinese silver grass, border privet, European privet and baby's breath. Many have a 3- or 5-year phase-out, so the words need care.
- Why: the import kept only plants whose entry had no 2027 change (`DATA-NOTES.md`, L103). That was on purpose, but the app doesn't tell the visitor.
- Fix: add the 20 now with their exceptions (some cultivars are exempt, some plants are restricted only in named counties). Add the 41 with a January 1, 2027 start.
- If there is no time: show "I only have part of Wisconsin's list" in place of "Not on any list".
- `python3 docs/source-audit/wisconsin.py` prints both groups.

**3. South Carolina: every tangerine reads as a noxious weed.** List #67, State Plant Pest List, `CIRE3`.
The list names only *Citrus reticulata* var. *unshu*. The app says "On South Carolina's noxious weed list" for "tangerine".
Fix: `variety_only: true` and "Only this kind is listed: Citrus reticulata var. unshu".

**4. Common reed: four lists name one subspecies, our rows cover them all.** Code `PHAU7`. Native American common reed is a different subspecies.

| List | The source names |
|---|---|
| #7 CA, CDFA Weed Pest Ratings | subsp. *altissimus* |
| #60 OH, Ohio Invasive Plants Council | subsp. *australis* |
| #63 PA, PISC 2021 | ssp. *australis* |
| #38 MN, MISAC ratings | "spp. australis" |

Fix: `variety_only: true` and "Only this kind is listed: subspecies …", the same way our Nebraska row (#49) does it. For Ohio, also change the printed name to match the source.

**5. Virginia: basketgrass.** List #75, 2VAC5-317-20, `OPHI`. The rule names "Oplismenus hirtellus spp. undulatifolius" (wavyleaf basketgrass). Our row covers the whole species.
Fix: move the row to the subspecies, as the Wisconsin row does, or add `variety_only` and the limit.

**6. West Virginia: two rows lack a note that our federal rows have.** List #84, Appendix A. `MIPE2` is listed as var. *pigra* and `PRRE2` as var. *reptans*.
Fix: copy `variety_only` and the limit from the federal rows (#73).

## Smaller fixes

**7. Maryland, `VIPL`.** List #33. The page names *Viburnum plicatum* var. *tomentosum* (doublefile viburnum). Our row covers the species. USDA treats the two as one plant, so this one is a choice. A limit line would be enough.

**8. Exceptions the list prints but our rows don't carry as a limit.** The words are in `listed_as`, but `limits` is empty.
- #33 MD "except turf" or "except turf varieties": `AGCA5`, `AGGI2`, `AGST2`, `CYDAD`, `SCAR7`, `POTR2`.
- #33 MD "exotics only": `CYPER`, `DIGIT2`, `SETAR`.
- #38 MN "nonnative": `NYMPH`.
- #67 SC "Except the following broomrape species" and 13 names: `OROBA`.

**9. Iowa DNR's page has its own mistakes, and we copied them.** List #22. The page pairs a common name with the wrong plant.

| Page's common name | Page's scientific name | Code | Likely meant |
|---|---|---|---|
| Bush Honeysuckle | *Diervilla* Mill. | `DIERV` | a *Lonicera* |
| Velvet Leaf | *Senna lindheimeriana* | `SELI4` | *Abutilon theophrasti* |
| Winged Burning Bush | *Euonymus occidentalis* | `EUOC8` | *Euonymus alatus* |

"Likely meant" is my reading, not the page's words. Fix: drop the three rows, or add a note that the page's names disagree.

**10. Rows that show a scientific name the page doesn't print.** #42 Montana Species to Watch (all 4 rows) and #79 Washington priority species (10 of 32: `CEMA9`, `CENI2`, `CEJA`, `CEDI3`, `ACRE3`, `CEST8`, `CENI3`, `SPAN5`, `SPDE2`, `SPPA`).
The plants look right. Fix: put the page's common name in `listed_as`.

**11. Idaho date.** List #23. Our data says "not printed". The section prints (3-15-22). Fix: `as_of` = 2022-03-15.

**12. Texas sale quote.** Lists #71 and #72. The quoted words are real, but they are in 4 TAC § 19.300(b), not on the page we link. Our row says so in words only. Fix: add the link: https://www.law.cornell.edu/regulations/texas/4-Tex-Admin-Code-SS-19-300

## Good to know, no fix needed now

- Michigan adds Callery pear, common and glossy buckthorn, and Japanese barberry on January 1, 2028. Illinois adds Callery pear the same day. These rows are not in our data yet.
- Michigan's page (#35) says selling these species is unlawful. Our rows use the softer "on the law list". That is safe, but it could be stronger with a quote.
- Older dates that could be added: Alaska #1 (last change 10/28/83), Arkansas #4 (page head "Revised: December, 2014").
- Virginia DCR (#76) lists two water chestnuts: *Trapa bispinosa* var. *iinumai* (High) and *Trapa natans* (Low). USDA counts them as one plant, and we show only the first. The state law (#75) names only *Trapa bispinosa*, and our row sits on the same plant.
- West Virginia (#82) really does list the northern purple pitcher plant, *Sarracenia purpurea* var. *purpurea*. That row is right.
