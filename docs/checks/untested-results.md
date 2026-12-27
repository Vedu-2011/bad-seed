# Results: the things my own pages said I didn't test

Run December 27, 2026, on the version that is live (commit `1b6f9b6`). The [plan](untested-plan.md), with every pass mark, was committed first. This file is made by `scripts/checks/results.py` from the files in `runs/`. Claude wrote and ran all of it. **No person has checked it.** Nothing used a paid AI call, and nothing was read from the internet.

I found 47 lines that admit a gap. The tests that ran touch 15 of them.

| Test | Result | Pass mark | |
|---|---|---|---|
| T1. Count the 6 unread listings again | The files aren't on this computer | exactly 6 | **NOT RUN** |
| T2 A. Are the 200 answers real plant names? | 200 of 200 | all | **PASS** |
| T2 B. Do the answers agree with the common name in the title? | **54 of 64** it could check (84.4%) | 90% | **FAIL** |
| T2 C. Are the "listed" answers on a list, and the others not? | 173 of 200 | all | **FAIL** |
| T2 D. The same check as B, on the AI's answers for the 100 earlier titles | 22 of 26 it could check (84.6%) | 90% | **FAIL** |
| T3. The paste box on set 2 | 65 right, 0 wrong, 35 can't tell, of 100 | 45 right, at most 10% wrong | **PASS** |
| T3. The extension on set 2 | 57 right, 0 wrong, 43 can't tell, of 100 | 45 right, at most 10% wrong | **PASS** |
| T4. State notes I missed in the second shop check | 0 missed, on 146 pages | 0 missed | **PASS** |
| T5. The extension on whole shop pages | 51 of 192 right (26.6%), 0 wrong | half right, at most 5% wrong | **FAIL** |
| T6. State answers against another table | 242 of 277 agree (87.4%) | 95% | **FAIL** |
| T7. A sheet for a person | 25 of the 192 listings, seed 20261227 | none until it's filled in | **WAITING** |

## T1. The 6 unread listings: not run
The first check's files moved to my other computer on December 24. The recount needs these from its `_data/cracklehacks/audit/` folder: `out/listings_raw.jsonl`, `out/law_listed_checked.jsonl`, `out/audit-public.json`, `FACTS.md`, and the `resolver/`, `crawl/` and `cache/` folders. I didn't guess. The page still says 6. Even with the files, the 6 pages may never have been saved, so this can recount them but maybe not read them.

## T2. The answer key for the 200 titles
**B is the main check.** Code found a common name of two or more words in 64 of the 200 titles, and 54 point to the same plant as my answer. The other 136 titles can't be checked this way. That's under my 90% mark. All 10 that disagree:

| Title | My answer | Common name found | What USDA or a state list says that is | How far off |
|---|---|---|---|---|
| f049 | *Ipomoea alba* | morning glory | *Ipomoea jaegeri*, *Ipomoea purpurea* | same genus |
| f056 | *Thuja occidentalis* | white cedar | *Melia azedarach*, *Tabebuia heterophylla* | another genus |
| f064 | *Centaurea cyanus* | bachelor button | *Cyanus segetum* | another genus |
| f119 | *Ipomoea nil* | morning glory | *Ipomoea jaegeri*, *Ipomoea purpurea* | same genus |
| f142 | *Quercus agrifolia* | live oak | *Quercus virginiana* | same genus |
| f152 | *Ilex crenata* | drop of gold | *Prosartes hookeri* | another genus |
| f185 | *Liatris spicata* | blazing star | *Liatris aestivalis*, *Liatris boykinii*, *Liatris fallacior*, *Liatris frostii*, *Liatris gladewitzii*, *Liatris ridgwayi*, *Liatris steelei*, *Liatris weaveri* | same genus |
| f188 | *Ipomoea nil* | morning glory | *Ipomoea jaegeri*, *Ipomoea purpurea* | same genus |
| f218 | *Lonicera periclymenum* | honeysuckle vine | *Lonicera japonica* | same genus |
| f221 | *Centaurea cyanus* | bachelor button | *Cyanus segetum* | another genus |

I'm not calling any of these a mistake or not, because that takes a botanist. Two things to know. *Cyanus segetum* is a newer name for *Centaurea cyanus*, so f064 and f221 are the same plant. And one common name is often used for several plants. With one-word common names, which didn't count, 33 agree and 44 don't.

**C** missed on 27 titles, all marked "listed". I looked at why after seeing the result, so it doesn't change the FAIL. On 23, a state lists the whole genus, and my check only looked for the species. On 4, the list prints another name or spelling:

| Title | My answer | State | Printed on the list as |
|---|---|---|---|
| f006 | *Cornus kousa* | DE | *Benthamidia japonica* |
| f164 | *Cornus kousa* | DE | *Benthamidia japonica* |
| f167 | *Eremochloa ophiuroides* | NC | *Eremochloa ophiuriodes* |
| f213 | *Eremochloa ophiuroides* | NC | *Eremochloa ophiuriodes* |

None are left without a reason. The check used the December copy of the state lists, a little older than the app's.

**D** agrees on 22 of 26. The other 63 of its 89 plant titles can't be checked this way. I only counted these. That set stays closed, so there are no rows.

## T3. Set 2, once
The sealed files matched their saved hashes, and none of the 100 titles were already in this repo's code or tests. The 10 titles that name no single plant all got "Can't tell", which is right. So on the 90 that do, the paste box missed 25 and the extension missed 33. The script only saved counts, and nobody looked at a title. These are made-up titles. Real ones are much harder: see the scores on `/method`. Set 2 is now used up for these two readers.

## T4. The search for missed state notes
Code searched 146 saved pages, and 41 had something to read: 121 different lines. Claude read all of them. None keeps the plant out of a state. They are: 8 New York label note, 1 customer review, 28 shop tag or link, 2 state list that is switched off, 36 another plant's name, 20 general delivery text, 24 where the plant grows, 2 where the seed came from. The New York notes, on 4 pages, say the state makes the shop label that seed as invasive. They don't say it won't ship. So the 11 of 192 doesn't change.

The closest call is one page. Its code holds a list of states that is switched off. Its text says the largest trees go to California customers only, and that packages ship nationwide. I read that as no limit.

- **A change to the method.** At first the search skipped a state's name if it came right after another one. That could hide a line, so I took it out before reading any. That gave more lines to read, not fewer.
- **How good is the search?** I checked this after the result. On the 46 pages where I already knew of a note, the search finds 45. The one it misses gives a single state code. So I also looked for single codes on the 146 pages. That gave 45 places, some of them maybe in the lines above, and 0 of them limit anything.

## T5. Whole shop pages
The extension's own code read the 192 saved pages, from 10 shops. It named the right plant on 51, a different plant on 0, and said "Can't tell" on 141. The 95% range is 20.8% to 33.2%. If I treat each shop as one group, it's 6.0% to 84.8%. 0 wrong out of 51 could still mean up to 7.0% wrong.

After the result I looked at why. One shop has 118 of the pages, and the extension reads 0 of them. It can't handle how that shop writes its titles and product data. At the other 9 shops it's 51 of 74. That doesn't change the FAIL.

These pages all print a scientific name, and all their plants are on a law list, so this isn't every shop page. The pages' own scripts didn't run.

## T6. State answers
The other table was made on December 19, before the app had its data, by an AI reading the same official lists. It covers 38 plants and 2 entries that name no single plant ("ivy" and a nonsense word), in 7 states. That's 277 answers in all. The plan calls them all plants, which was wrong. They agree on listed, not listed or can't tell on 242, and on the exact words on 240. Without the 2 entries it's 228 of 263 (86.7%), so it fails either way. The app never said "not listed" where the table has a law list. Every one that differs:

| Plant typed | State | The table | The app | Differs on |
|---|---|---|---|---|
| purple loosestrife | CA | on a law list | can't tell | listed or not |
| purple loosestrife | TX | banned from sale | can't tell | listed or not |
| purple loosestrife | NY | banned from sale | can't tell | listed or not |
| purple loosestrife | OH | banned from sale | can't tell | listed or not |
| purple loosestrife | WA | on a law list | can't tell | listed or not |
| purple loosestrife | FL | on a law list | can't tell | listed or not |
| purple loosestrife | PA | banned from sale | can't tell | listed or not |
| Japanese barberry | PA | depends on the variety | banned from sale | words |
| Chinese wisteria | CA | not listed | can't tell | listed or not |
| Chinese wisteria | TX | not listed | can't tell | listed or not |
| Chinese wisteria | NY | not listed | can't tell | listed or not |
| Chinese wisteria | OH | not listed | can't tell | listed or not |
| Chinese wisteria | WA | not listed | can't tell | listed or not |
| Chinese wisteria | FL | advice only | can't tell | listed or not |
| Chinese wisteria | PA | advice only | can't tell | listed or not |
| fountain grass | CA | advice only | can't tell | listed or not |
| fountain grass | TX | not listed | can't tell | listed or not |
| fountain grass | NY | not listed | can't tell | listed or not |
| fountain grass | OH | not listed | can't tell | listed or not |
| fountain grass | WA | not listed | can't tell | listed or not |
| fountain grass | FL | advice only | can't tell | listed or not |
| fountain grass | PA | not listed | can't tell | listed or not |
| Mexican feather grass | CA | advice only | can't tell | listed or not |
| Mexican feather grass | TX | not listed | can't tell | listed or not |
| Mexican feather grass | NY | not listed | can't tell | listed or not |
| Mexican feather grass | OH | not listed | can't tell | listed or not |
| Mexican feather grass | WA | not listed | can't tell | listed or not |
| Mexican feather grass | FL | not listed | can't tell | listed or not |
| Mexican feather grass | PA | not listed | can't tell | listed or not |
| yellow flag iris | CA | on a law list | advice only | words |
| black-eyed Susan | CA | not listed | can't tell | listed or not |
| black-eyed Susan | TX | not listed | can't tell | listed or not |
| black-eyed Susan | NY | not listed | can't tell | listed or not |
| black-eyed Susan | OH | not listed | can't tell | listed or not |
| black-eyed Susan | WA | not listed | can't tell | listed or not |
| black-eyed Susan | FL | not listed | can't tell | listed or not |
| black-eyed Susan | PA | not listed | can't tell | listed or not |

On all 35 "listed or not" rows the app said "Can't tell", because 5 common names are shared by several plants: black-eyed Susan, Chinese wisteria, fountain grass, Mexican feather grass, purple loosestrife. Two rows need a person to settle: Japanese barberry in Pennsylvania, where the state exempts some varieties, and yellow flag iris in California, where the table says law list and the app says advice.

After the result I ran it again with those 5 typed as scientific names. Then 270 of 277 agree. What's left:

| Plant | State | The table | The app |
|---|---|---|---|
| Japanese barberry | PA | depends on the variety | banned from sale |
| fountain grass | CA | advice only | can't tell |
| fountain grass | TX | not listed | can't tell |
| fountain grass | NY | not listed | can't tell |
| fountain grass | OH | not listed | can't tell |
| fountain grass | WA | not listed | can't tell |
| fountain grass | FL | advice only | can't tell |
| fountain grass | PA | not listed | can't tell |
| yellow flag iris | CA | on a law list | advice only |

Fountain grass is left because the app doesn't know the name *Cenchrus setaceus*. USDA's list still calls it *Pennisetum setaceum*. That's a gap in the app, and I haven't fixed it here.

## T7. What a person still has to do
`scripts/checks/hand_check.py` picks 25 of the 192 listings with seed 20261227. The sheet names real shops, so it isn't in this repo. Until a person marks it, the second shop check is still "not checked by a person".

## Every line, and its test
| # | Where (line numbers at commit `1b6f9b6`) | What it admits | Test |
|---|---|---|---|
| 1 | `app/method/page.tsx:93` | I haven't read Indiana's state rules | No. A person has to read the rules |
| 2 | `app/method/page.tsx:95` | Other states' watch plants aren't split out | No. That's work to build, not a test |
| 3 | `app/method/page.tsx:96` | My lists aren't complete | No. It needs every state's list read again |
| 4 | `app/method/page.tsx:100` | New Jersey's start dates aren't matched to its law | No. A person has to read the law |
| 5 | `app/method/page.tsx:121` | AI wrote the answers for 100 real titles, no botanist checked them | Partly, T2 part D |
| 6 | `app/method/page.tsx:121` | I haven't run those 100 titles again since I added names | No. That set's own rule says it is scored once, and the names were added after its score |
| 7 | `app/method/page.tsx:125` | The practice titles and set 1 are not fair or clean tests | T3 gives a clean one |
| 8 | `app/method/page.tsx:134` | The paste box and the extension never ran on set 2 | T3 |
| 9 | `app/method/page.tsx:145` | The audit reader's set 1 score isn't clean | No. It already has set 2 |
| 10 | `app/method/page.tsx:150` | No test reads a whole shop page | T5 |
| 11 | `app/method/page.tsx:150` | No test checks whether each state's answer is right | Partly, T6 |
| 12 | `app/method/page.tsx:174` | I didn't run the studies | No. They are other people's studies |
| 13 | `app/method/page.tsx:185` | No one has measured if a warning changes what people buy | No. It needs shoppers |
| 14 | `app/method/page.tsx:188` | A plant my first read of a list skipped may be missing | No. It needs every list read again |
| 15 | `app/method/page.tsx:192` | Arizona's and Massachusetts's lists couldn't be read | No. It needs the lists |
| 16 | `app/method/page.tsx:209` | Swaps aren't checked for sun, soil or water | No. That data isn't in the app |
| 17 | `lib/experts.ts:61`, `lib/experts.ts:71` | Two expert ideas aren't built | No. That's work to build |
| 18 | `components/method/CantTellYou.tsx:12` | No botanist checked either answer key | Partly, T2. A botanist is still needed |
| 19 | `components/method/CantTellYou.tsx:13` | It may do worse at other shops | Partly, T5 uses other shops |
| 20 | `components/method/CantTellYou.tsx:14` | The titles aren't a sample of every title | No. It needs a new draw from shops |
| 21 | `components/method/CantTellYou.tsx:15` | Whole pages and state answers weren't tested | T5, and partly T6 |
| 22 | `components/method/CantTellYou.tsx:17` | Parts of a split title can name the wrong plant | No. I didn't write a fair answer key for the parts |
| 23 | `components/method/CantTellYou.tsx:18` | I ordered nothing | No. It needs real orders |
| 24 | `components/method/CantTellYou.tsx:19` | Shops and lists change | No. It is always true |
| 25 | `components/method/CantTellYou.tsx:20` | Buying wasn't measured | No. It needs shoppers |
| 26 | `components/method/ScoreRanges.tsx:39-40` | An earlier draft of the newer reader had run on 119 of the 200 titles | No. It can't be undone |
| 27 | `components/method/ScoreRanges.tsx:69` | Pages I couldn't settle count as "not open" | No for the first check (its pages aren't on this computer). T4 looks at the second check |
| 28 | `app/audit/page.tsx:37` | 6 matching listings were never read | T1 |
| 29 | `lib/audit.ts:74` | 12 pages of the first check couldn't be settled | No. Its pages aren't on this computer |
| 30 | `lib/second-check.ts:87`, `:96` | No person has checked the second shop check | No, but I make a sheet for a person (T7) |
| 31 | `lib/second-check.ts:96` | The second reader saw only the parts my script cut out | Partly, T4 |
| 32 | `lib/second-check.ts:104` | 146 pages say nothing about states, so they count as "no" | T4 |
| 33 | `docs/impact/audit-300/RULES.md:108` | The last search for missed state notes never ran | T4 |
| 34 | `lib/second-check.ts:105` | One find rests on Vermont's proposed text | No. It needs the final rule from the state |
| 35 | `lib/second-check.ts:109` | On some California plants the page doesn't say | T4 |
| 36 | `lib/second-check.ts:90-93` | Whether California's rule covers seed isn't settled | No. It needs the state or a lawyer |
| 37 | `app/data/page.tsx:137` | No botanist checked the rows | No. It needs a botanist |
| 38 | `app/data/page.tsx:143-144` | I bought nothing, and it was one day | No. It needs orders, and it is always true |
| 39 | `docs/story/DEVPOST.md:47` | AI wrote the answer key for 100 titles | Partly, T2 part D |
| 40 | `docs/story/DEVPOST.md:51` | The newer paste box has no clean score | No. Same as 26 |
| 41 | `docs/story/DEVPOST.md:64` | Whether California's rule covers seed isn't settled | No. Same as 36 |
| 42 | `docs/story/DEVPOST.md:106-107` | Two expert ideas aren't built | No. Same as 17 |
| 43 | `docs/story/DEVPOST.md:110` | Buying wasn't measured | No. Same as 13 |
| 44 | `docs/story/DEVPOST.md:111` | No botanist checked the 200-title key | Partly, T2 |
| 45 | `docs/story/DEVPOST.md:112` | I picked the shops, and nobody ordered | No. Same as 23 |
| 46 | `docs/story/DEVPOST.md:113` | Claude read the pages | No. It needs a person |
| 47 | `docs/story/DEVPOST.md:114-115` | Two states' lists are missing, and lists go out of date | No. Same as 15 and 24 |
