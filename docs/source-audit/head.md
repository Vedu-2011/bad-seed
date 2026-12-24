# Source audit: all 85 lists, checked against their sources

Checked Dec 23, 2026 (job 020, lane ck7). I changed no data. Every fix is in [SOURCE-AUDIT-FIXES.md](SOURCE-AUDIT-FIXES.md).
**Update, same day (job 030):** all 14 fixes are in the data now. The numbers below are from before them.

## The result

| What I checked | Result |
|---|---|
| Lists covered | 85 of 85 (6,150 rows, 48 states + DC + the federal list) |
| Links | 100 of 100 load (HTTP 200) |
| Lists with no failed row in the sample | 82 of 85. 3 fail |
| Rows compared with the source | 420 (5 per list; three lists have only 3 or 4 rows) |
| Rows that pass | 408. 17 of them are named by reference (see below) |
| Rows that fail | 3 |
| Rows I can't check | 9 |
| Rows that never reached the app | at least 135, in 43 lists |
| Dates | 48 the same, 33 lists print no date and our data says so, 3 have an older or unrelated date worth a note, 1 needs a fix |

**The sample does not catch missing plants.** It only tests rows we have. So I also compared the import with the app's data:

- **At least 135 rows in 43 lists were read from the source but never reached the app** (48 of them are on law lists). Example: West Virginia's law names 15 plants, and 4 are missing. That is fix 1.
- **Wisconsin also left plants out on purpose.** 61 of its 186 plants are missing. 20 of those were already on the list before 2027, and Japanese barberry is one of them. That is fix 2.

This only finds plants the import read. I didn't count plants the import itself may have missed on the other lists.

**A pass is about the row, not the whole list.** Some lists that pass here still have a fix from the wider look. The last column gives the fix number.

## Rows that fail

All three have the same cause: the list names one subspecies or variety, and our row covers the whole species with no note.

{{FAILS}}

## Rows I can't check

{{CANTS}}

## Every list

"Missing" = rows read from the source that have no row in the app (Wisconsin has 58 more, see fix 2).
"Date check": *same* = the source shows the date in our data. *none* = the source prints no list date, and our data says "not printed".
"By reference" = the state's page doesn't print the plant. It takes in the federal list (7 CFR 360.200), and I found the plant there.

{{TABLE}}

## How I checked

1. **Links.** I opened every source link once on Dec 23, 2026, at most one request every 2 seconds per site, and followed robots.txt. The files are kept outside git in `_data/cracklehacks/source-audit/raw/`.
2. **Sample.** Seed `20261223`. For each list, Python's `random.Random("20261223|<state>|<list name>")` picks 5 rows from the rows sorted by plant code, printed name and link. The script is `docs/source-audit/sample.py`.
3. **Reading.** I compared each sampled row with the source text: plant name, scientific name, and status words (class, tier, rank or ban words). Where the text came out jumbled, I looked at a picture of the page.
4. **Wider look.** A script searched each source for the printed line of all 6,150 rows. It found 5,569 exactly. Most of the rest are the by-reference rows, line breaks, or letters that PDF text drops. The ones that are real problems are in the fix list.
5. **Missing rows.** `dropped.py` compares the import with the app's data, and `dropped-app.mjs` asks the app about each missing one.
6. **What the app says.** For the doubtful rows I ran the app's own verdict code on the current data.

Not done: the app's tests and build (this job had no app work), and a full plant-by-plant count of each source page (only Wisconsin got one).

A fresh reviewer downloaded the sources again for 10 random rows and agreed with all 10. The reviewer also found the West Virginia gap, which led to the missing-rows check.

Each row's result is in `docs/source-audit/results.json`. To rebuild this page: `python3 -I docs/source-audit/build.py`.
