# Plan: test the things my own pages say I didn't test

Written December 27, 2026, before any of these tests ran. The code under test is commit `1b6f9b6`, the version that is live.
Results go in `docs/checks/untested-results.md`, good or bad. A bar can't change after this file is committed. If a method has to change, the results file says what changed and why.

**What was already known when I wrote this.** Claude wrote this plan and will run it. It had seen 5 of the 230 fresh title rows (f001, f002, f003, f229, f230) while finding out how the file is laid out. It had seen the published scores on set 1 (64 right, 14 wrong, 22 can't tell for the paste box), the audit reader's published scores on set 2, and the published 11 of 192. It had not counted an agreement, scored set 2, or looked at a set 2 title.

## Every line that admits a gap

"Test" says which test below covers it. "No" means it can't be tested honestly by Monday noon without a person, and why.

| # | Where | What it admits | Test |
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

## The tests

No AI model is called by any script, nothing is fetched from the internet, and nothing costs money. Nothing with a shop's name, an address or a real shop title goes into this repo.

### T1. Count the 6 unread listings again
Look for the first check's files (`listings_raw.jsonl`, `law_listed_checked.jsonl` and the saved pages) on this computer. If they are there, count again the matching listings that the first count passed over, by plant, state and shop.
- **Pass:** the count from the raw files is 6, at 3 shops. **Fail:** any other number. **Not run:** the files aren't here. Then I say which files are needed and don't guess.

### T2. Check the answer key for the 200 fresh titles a second way
The key came from code that read each shop's description, tags and web address, and used names from the app's own data. This check uses other evidence: USDA's own downloaded name list (`plantlst.txt`), the state lists (`lists.json`), and the common name in the title.
- **A. Real names.** Is each of the 200 answers an accepted scientific name in USDA's file? **Pass:** 200 of 200. The app's names come from USDA too, so this can only catch copying mistakes.
- **B. The common name in the title.** Code looks in each title for common names of two or more words, from USDA's file and the state lists. It lowercases, drops accents, marks and a plural "s", and takes the longest match first, with no overlaps. Each common name points to every species that USDA or a state list gives it. A title **agrees** if any name found points to the answer's species, varieties counted as their species and old Latin names turned into USDA's accepted ones. It **disagrees** if names were found and none does. If no name was found, it **can't be checked** this way. **Pass:** at least 90% of the titles it can check agree. **Fail:** less. Every disagreement gets its own row: the title's number, the answer, the common name found, and what it points to. No row is removed or explained away. One-word common names are reported apart and don't count.
- **C. Listed or not.** Code checks that the 100 "listed" answers are on a list in the state file, and the 100 "not listed" ones aren't. **Pass:** 200 of 200.
- **D. The AI's answers on the 100 earlier titles.** The same check as B, counts only. **Pass:** at least 90%.
- The "X of Y agree" I report first is part B.

A disagreement doesn't prove the key is wrong, because shops and lists use one common name for different plants. An agreement doesn't make it right either. No botanist is involved.

### T3. Run the paste box and the extension on set 2, once
Set 2 is 100 sealed made-up titles, 90 that name one plant and 10 that don't. The files must match the hashes written when it was sealed. The app's own readers at `1b6f9b6` run once, through the repo's scorer. The script prints and saves counts only, and I don't look at a title or a miss. First it counts how many set 2 titles already appear word for word in this repo's code and tests, because that would spoil the test.
- **Counted two ways:** exact (the site's usual way), and with a wrong answer that is the same plant under another Latin name, by USDA's own file, counted apart.
- **Pass, for each reader:** at least 45 of the 90 right, counted the exact way, and at most 10% of the plants it names are a different plant. **Fail:** either one missed.
- After this, set 2 is used up for the paste box and the extension. If the reader changes later, a new score on set 2 isn't clean.

### T4. The search that didn't run: missed state notes in the second shop check
The 146 pages I counted as "no state list" are saved. Code searches all of each saved page, the text and the code, for a state's name, or two or more state codes in a row, or one state code after "to", within 200 characters of a word about shipping or selling. Lines that repeat across a shop's pages are read once. Claude then reads every different line found and marks the ones that limit where this plant goes.
- **Pass:** no page has a limit I missed. **Fail:** one or more does.
- If one does, I report it and work out the outcome with the same rules, and I say on `/audit` how the count would change. I don't quietly change the 11 of 192.
- This is AI and code again, not a person.

### T5. Whole shop pages
The 192 pages counted in the second check are saved, and each prints its plant's scientific name. The extension's own code reads each saved page the way it would in a browser (the product data, the page title, the heading and any "Botanical Name" line), using the data the extension ships. The answer it should give is the plant that the shop check found printed on that page. The page's own scripts don't run, so text a shop adds later is missed.
- Right, wrong and "can't tell" are counted, with the same-plant rule from T3. I give the 95% range and a range that redraws whole shops (seed 20261227, 10,000 draws).
- **Pass:** the extension names the right plant on at least half of the pages, and at most 5% of the plants it names are a different plant. **Fail:** either one missed.
- All of these plants are on a law list and all of these pages print a Latin name, so this isn't every shop page. The page reader was built with ten cut-down pages from two shops, and those shops may be in this set. The answer comes from my own shop check, not a person.

### T6. State answers, against a table made another way
On December 19, before the app had its data, a separate job read the lists of 7 states and the federal list for 40 plants and wrote down the answer it expected (`tests/cases.json` in my data folder). It was never run against the app. Now the app's own answer code runs on all of its state cells, with the date set to December 27, 2026.
- **Counted two ways:** (a) listed, not listed or can't tell; (b) the exact words (banned, on a law list, depends on the variety, allowed with rules, advice, not listed, can't tell).
- **Pass:** at least 95% agree on (a), and there is no cell where the app says "not listed" and the table says it is on a law list. **Fail:** either one missed. Every cell that differs gets its own row. (b) is reported with no bar, because the app says "banned" only when it has a quoted line, and that rule came after the table.
- An AI made that table too, from the same official lists. So this can catch a mistake in one of the two, but not one they share. It covers 7 states and 40 plants, not all of them.

### T7. A sheet for a person to check
25 listings are picked at random from the 192 counted ones: sort the listing numbers, then Python's `random.Random(20261227).sample(ids, 25)`. **The seed is 20261227.** Each row has the plant, the state rule quoted, and the AI's call, with a place to mark right or wrong. The finds that aren't in the 25 go on a second, optional sheet, kept apart, because they matter most and only 11 of the 192 are finds. The sheets name real shops, so they stay out of this repo. Only the picking script is here. There is no pass or fail until a person fills it in.

## What each result does to the pages
Each line above that a test covers gets changed to say what ran and what it showed, pass or fail. The numbers come from `docs/checks/untested-results.json`, and a test fails if a page or the write-up says a different number.
