# Second reading of the other 122 Minnesota and California rows

Dec 23 2026. Everything here was read by AI (Claude). No botanist or other person has checked it.

**Result: one of 122 rows had a clearly wrong answer about shipping (0.8%, 95% range 0.1% to 4.5%). Four more had the
wrong code for the kind of shipping text, with the right answer. No fix changes which rows count.**

The fixes below are not in `listings.csv` yet.

## What was done

`listings.csv` has 136 rows for Minnesota and California. The first check compared 14 random ones with the saved pages.
This pass covers the other 122. 12 of them are counted rows, which the first check also looked at, but with the first
answers in view.

- Six AI readers split the rows. Each got the saved listing page, the shop's saved shipping pages and the state's list
  entry. They were told not to look for the first answers, and the files they were given did not contain them.
- They answered: which plant, how well it matches the entry, the price, whether it can be ordered, whether it ships to
  the state, and what kind of shipping text says so.
- A script compared the two sets of answers. Each difference was then settled against the saved page.
- Nothing was loaded from any shop for this.

## What came back

96 of 122 rows were the same on every field compared (79%, 95% range 71% to 85%). 26 differed. After rereading the pages:

| Rows | What differed | Which is right |
|---|---|---|
| MN-036 | Whether it ships to Minnesota | **First answer wrong.** The page's table of states leaves Minnesota out, but its description says the plant is not sent there. Should be `no`, `excludes_state`. |
| MN-069, MN-104, MN-105 | Kind of shipping text | First code wrong: `none` should be `restriction_list_only`, as in this shop's Washington rows. Still `cant_tell`. |
| CA-017 | Kind of shipping text | First code wrong: `all_lower_48` should be `excluded_states_listed`, because the page bars one state (Washington). Still `yes` for California. |
| CA-003 | Whether it ships to California | Judgment call, first answer kept. This bag is marked as free shipping, but the page's line about where shipping is free names smaller bags. If it counted, California would have one more row and the same 3 plants. |
| CA-007, CA-008, CA-009 | Kind of shipping text; price on two | Judgment call, first answer kept. The shop's zone table covers every lower-48 state. The first price leaves out larger sizes that are on back order. |
| MN-005, MN-007, MN-010, MN-061, MN-078, MN-079, MN-080 | `unclear` or `no` for ordering | Judgment call, first answer kept. The page's data says out of stock, but the page takes requests and says the shop will advise. |
| MN-010, MN-071 | How exact the match is | Judgment call, first answer kept. One is a subspecies and one a variety that the list entry doesn't name. MN-010 is also in the row above. |
| The other 9 | Two true kinds of shipping text, how a genus entry is coded, or whether a trade name goes in the name field | Not errors. |

One saved page (MN-069) holds only an error message, so both readings of that row rest on the web address and the
shop's product feed.

## The same mistake in other rows

MN-036 was missed because the limit was in the description, not the table. So a script searched the saved pages of the
152 rows in `listings.csv` marked as shipping to their state, for sentences that name the state next to words about
limits. It found three more wrong rows, all in Washington:

- WA-101 and WA-103: the page says the plant is not shipped to Oregon or Washington.
- WA-128: the page says sale to Washington is prohibited.

All three should be `no`, `excludes_state`.

The script also turned up CA-021, one of the 122. Both readers said `yes`, because California isn't in the page's table
of states it doesn't ship to. But the page also says California has limits on this plant, without saying whether the shop
sends it there. I'd change it to `restriction_unclear`, which means `cant_tell`. That is a judgment call, so it isn't in
the 1 of 122 above.

None of these four rows is counted. The search can miss a limit that is worded another way.

## What this can't show

- Both readers are AI, so they can make the same mistake, and agreement is not proof.
- It uses the pages as saved, so it says nothing about what the shops sell today.
- It can't find listings the first search missed.
- The 122 are not a random sample of all rows. They are every Minnesota and California row outside the first check's
  random 14.
