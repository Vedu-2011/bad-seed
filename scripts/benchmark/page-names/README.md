# Made-up shop pages: does the printed botanical name help?

55 pages I made up (no real shop, title or price). 20 print the right botanical name, 15 print one somewhere it must not count (a menu,
a review, a related box), and 20 are traps where the page and the title don't agree, print several plants, or sell something else.
On a trap page the right answer is "Can't tell".

`node scripts/benchmark/page-names/score.mjs` reads each page both ways. `result.json` has the counts with 95% ranges.

| | Right | Wrong | Can't tell |
|---|---|---|---|
| Title first (before Dec 25) | 34 of 55 (49 to 73%) | 10 of 55 (10 to 30%) | 11 |
| Printed name first (now) | 44 of 55 (68 to 88%) | 0 of 55 (0 to 7%) | 11 |

A printed name fills in a title I can't read only when it stands in the product's own part of the page, where a shopper can see it. If the page's
heading and its data for search engines name different plants, the answer is "Can't tell". Those rules came after break-in tests on Dec 25. After them
one page that was right before (51 of 55) became "Can't tell", because the checks on a title's other words are stricter now. Later the same day
six more did (50 to 44): a labelled name under "You may also like" or in a box named "related" now makes the answer "Can't tell", unless that part
has the links, pictures or headings of product cards, or the right name is printed in the product's own part. Shops use the same words over a product's own facts, and skipping those hid a real mismatch.

I wrote these pages together with the code, so this shows what the rule does. It is not a fair accuracy test. It says nothing about how often
real shops print a botanical name, and it is never added to the sealed titles' score, which has titles only.
