# Third review of the "full scientific name" exception (Dec 27 2026)

**Result: holes found, so the exception was removed (commit 23ad3e4).**

**The rule under test**, at commit b754ec0: every title asks "Is this the plant?" first, except when it prints one plant's full scientific name and nothing else the app can't explain. Then it answered at once.

**How.** The reviewer was a fresh Claude agent that did not write the code and did not see it. It used a local build only: the paste box, and made-up shop pages for the extension card. It tried 3,530 different inputs
(3,302 in the paste box, 305 on the card, some in both), in 30 states, most in only one or two of them.

## Wrong plants answered at once

The cause is the same each time. USDA's table files a real scientific name under another species, so the app read the name as an old name for that plant.

| Typed | State | The answer was for | Checked again by the builder |
|---|---|---|---|
| Melaleuca leucadendra | FL | *Melaleuca quinquenervia*, on the noxious weed list | yes |
| Ficus nitida | FL | *Ficus benjamina*, "not on any list" | yes |
| Purple Fountain Grass Pennisetum setaceum | FL | the listed species. The purple one sold in shops is a hybrid | yes |
| Hedera canariensis | OR | Algerian ivy as a kind of English ivy, *Hedera helix* subsp. *canariensis*, on the noxious weed list | yes, paste box and card |
| Jasminum azoricum | FL | *Jasminum fluminense* | no |
| Datura metel | CA | *Datura inoxia* | no |
| Secale montanum | WA | cereal rye | no |

The reviewer listed more of the same kind. Which plants are really separate species comes from the reviewer's own knowledge, except Melaleuca: GRIN lists *Melaleuca leucadendra* (taxon 23805) and
*Melaleuca quinquenervia* (taxon 105723) as two accepted species.

## What held up

Subspecies and varieties, crosses, author names, quoted variety names, "not", "or" and "vs", two plants on one line, misspellings, and shop pages whose signals disagree. All of these asked first.

## Not tested

Real shop pages, every input in every state, the exact words of each state's list, and names the reviewer didn't think of.

## Still true after the change

The question can still name the wrong species for these names, because it uses the same USDA table. A name typed into the box on the card is answered straight from that table, under "You picked:".
