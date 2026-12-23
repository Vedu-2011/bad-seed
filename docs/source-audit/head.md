# Source audit: all 85 lists, checked against their sources

Checked Dec 23, 2026 (job 020, lane ck7). I changed no data. Every fix is in [SOURCE-AUDIT-FIXES.md](SOURCE-AUDIT-FIXES.md).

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
| Dates | 48 the same, 33 lists print no date and our data says so, 3 have an older or unrelated date worth a note, 1 needs a fix |

**The sample does not catch missing plants.** It only tests rows we have. While reading the Wisconsin page I found 61 of its 186 plants missing from our data.
20 of those were already on the list before 2027, and Japanese barberry is one of them. I counted missing plants for Wisconsin only, not for the other 84 lists.

**A pass is about the row, not the whole list.** Some lists that pass here still have a fix from the wider look. The last column gives the fix number.

## Rows that fail

All three have the same cause: the list names one subspecies or variety, and our row covers the whole species with no note.

{{FAILS}}

## Rows I can't check

{{CANTS}}

## Every list

"Date check": *same* = the source shows the date in our data. *none* = the source prints no list date, and our data says "not printed".
"By reference" = the state's page doesn't print the plant. It takes in the federal list (7 CFR 360.200), and I found the plant there.

{{TABLE}}

## How I checked

1. **Links.** I opened every source link once on Dec 23, 2026, at most one request every 2 seconds per site, and followed robots.txt. The files are kept outside git in `_data/cracklehacks/source-audit/raw/`.
2. **Sample.** Seed `20261223`. For each list, Python's `random.Random("20261223|<state>|<list name>")` picks 5 rows from the rows sorted by plant code, printed name and link. The script is `docs/source-audit/sample.py`.
3. **Reading.** I compared each sampled row with the source text: plant name, scientific name, and status words (class, tier, rank or ban words). Where the text came out jumbled, I looked at a picture of the page.
4. **Wider look.** A script searched each source for the printed line of all 6,150 rows. It found 5,569 exactly. Most of the rest are the by-reference rows, line breaks, or letters that PDF text drops. The ones that are real problems are in the fix list.
5. **What the app says.** For the doubtful rows I ran the app's own verdict code on the current data.

Not done: the app's tests and build (this job had no app work), and a count of missing plants for lists other than Wisconsin.

Each row's result is in `docs/source-audit/results.json`. To rebuild this page: `python3 -I docs/source-audit/build.py`.
