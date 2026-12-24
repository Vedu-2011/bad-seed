# Where the science text and the shop-check text disagreed (job 800, Dec 24 2026)

Jobs 700 (science) and 701 (shop check) both edited the BioDiscovery write-up, `~/Hackathons/_data/biodiscovery/devpost.md`. I read it top
to bottom and kept the more careful claim each time. No number changed. The old text is `devpost.md.before-800` in the same folder.

| # | Where | It said | The disagreement | Now |
| --- | --- | --- | --- | --- |
| 1 | Section 1, "Why the listing" | "Listed plants are easy to buy" | The shop check found 32 of 74 pages already block every state whose law list names the plant, and 5 of the 6 finds were sold out | "Many listed plants are still for sale" |
| 2 | Section 1, same paragraph | "I did not find a study that checked how often" shops say where they won't ship | Limit 6 counts it on my own 74 pages | "of the 74 I read for section 3, 64 did and 10 did not (limit 6). I did not find a study that checked this." |
| 3 | Section 4, Potential Impact | "a warning can help" | Section 1 says nobody has tested a warning on a shop page | "That is where a warning could help. Nobody has tested that" |
| 4 | Section 4, Potential Impact | "a warning, five native plants" | Section 2 says 11 of 457 plants in California have a swap | "native plants to grow instead when it has a swap (most listed plants don't yet)" |
| 5 | Section 4, Scientific Accuracy | "sales explain establishment, not invasion" | Section 1's wording from the same study is weaker | "past sales helped predict which plants establish, but were a poor predictor of which became invasive" |
| 6 | Section 4, Scientific Accuracy | "Peer-reviewed sources in section 1" | Two of the eight are government pages | "Six peer-reviewed studies and two government pages" |
| 7 | Section 3, limit 6 | "the real count is from 6 to 18" | Its own last line says 6 more listings were never read | "the count on these 74 pages is from 6 to 18" |
| 8 | "What it is", and "New, made Dec 22 and 23" | Swaps promised for every plant; dates stop at Dec 23 | Section 2 on swaps; section 1 says the sources were opened Dec 24 | "when it has a swap"; "Dec 22 to 24" |

The same lines were fixed in this repo: `/method` (the 64 of 74 now comes from `public/data/audit-public.json`), `ECOLOGY-EVIDENCE.md` and
`docs/impact/SHOP-RESULT.md`. `devpost-section1-new.txt` is job 700's record of its own text, so I left it alone.

Not a disagreement: `writeup-science.md` says 5,822 list entries and the write-up says 5,981 rows. The first is the app's file, the second
is the raw list file it was made from. I added a few words there to say so.
