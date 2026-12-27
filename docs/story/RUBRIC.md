# RUBRIC — CrackleHacks criteria and requirements, line by line (playbook row 3.17)

## Where this comes from (read this first)
- **The LIVE Devpost pages did NOT load for me on Tue Dec 22 2026.** cracklehacks.devpost.com, /rules and /details/dates all
  returned HTTP 403 (Cloudflare "Just a moment...") to curl, WebFetch, headless Playwright and the Chrome DevTools browser.
  The Wayback Machine has no copy.
- So the lines below come from `docs/RULES.md` (read live, logged in, Dec 17 2026) and `docs/AUTOPLAN.md` section 1 (read live,
  logged in, Dec 19 2026). They are summaries, not the page's exact words.
- **What DID load:** Devpost's public API (`devpost.com/api/hackathons?search=cracklehacks`, HTTP 200) on Dec 22. It says:
  "CrackleHacks", org "Hyperlattice", "Online", "Dec 20 - 30, 2026", registrations_count 97, prize_amount "$335",
  prizes_counts cash 3, themes "Education", "Gaming", "Web".
- **Two things changed or don't match** and need a person in a logged-in browser (planner, or Vedhanth):
  1. Prizes: the API says $335 and 3 cash prizes; RULES.md (Dec 17) says 1st = $20 Amazon card + 10 honorable mentions +
     Best Use of Graphify. The prize list may have been updated.
  2. Registrations: 97 now (55 on Dec 19).
  3. The API's "themes" tags (Education, Gaming, Web) are Devpost's category tags, not the event theme. RULES.md says the
     theme is Plants. Check that the theme text is still "Plants".
- Until someone re-reads the page, the write-up follows RULES.md. Re-check this file 3 days before the deadline (Sun Dec 27).
- **Dec 23 2:15 AM PT: the planner re-read the live page.** Criteria unchanged (4 x 25%). $335 is Devpost's value label; real
  prizes: 1st = $20 Amazon card per team; 10 Honourable Mentions = free .xyz domain (not cash); Best Use of Graphify = 1 month
  Graphify Pro + swag. The write-up's line 1 aims at 1st Place Overall and doesn't claim Graphify (ck6 080).

## Requirements (submission)
| # | Requirement (RULES.md / AUTOPLAN) | Where Bad Seed meets it | Status |
|---|---|---|---|
| R1 | Theme: Plants, "incorporates plants in a meaningful or creative way" | Line 1 of DEVPOST.md says plants; the whole app is about which plants you buy and plant | OK |
| R2 | Developed during the event (Dec 20–30); earlier projects disqualified | Repo history starts Dec 20 2026 after 8:15 AM PT; DEVPOST "How I built it" says what existed before (planning docs only, no code) | OK, say it plainly |
| R3 | High school, solo or team ≤4 | solo | OK (Vedhanth) |
| R4 | Name | Bad Seed | OK |
| R5 | Description: purpose, inspiration, function, theme link | DEVPOST.md: The problem, What the warning card says, theme named in line 1 | OK |
| R6 | Accessible (public) source repo | https://github.com/Vedu-2011/bad-seed (public since Dec 22) | OK |
| R7 | Demo video ~2–3 min | VIDEO.md script, 2:30 planned | TO DO (recording after next is merged to main) |
| R8 | Images | ck2 060 gallery + thumbnail | TO DO (ck2) |
| R9 | Tech list ("Built with") | `docs/story/DEVPOST-FIELDS.md` "Built with" (it goes in Devpost's own box) | OK |
| R10 | Credit every third-party resource | DEVPOST.md "How I built it", "How AI helped" and "Sources", and the tags in DEVPOST-FIELDS.md: Claude Code, Codex, USDA PLANTS, every list kind, papers, libraries | OK. README.md has "Sources" (all 85 lists linked) and "Built with" |
| R11 | Any language / API / hardware | Next.js, TypeScript, Chrome extension (MV3) | OK |
| R12 | AI use | No limit seen on Dec 17/19. DEVPOST says how AI helped build it and that no AI runs in the app | OK |

## Judging: 4 criteria x 25% (each /10)
| Criterion (RULES.md / AUTOPLAN words) | What the judge should see | Where in the write-up / video | Fit |
|---|---|---|---|
| Creativity & Innovation | Buy-side check on the shop page itself; same plant, different state, different answer; words change with the kind of list ("banned from sale" vs "advice, not a law") | DEVPOST "What the warning card says"; VIDEO 0:00–0:43 | Strong |
| Technical Implementation | Name reader that turns shop titles into one USDA plant, 85 lists in one data model, 13 states with a quoted sale-ban line; the shop audit's name reader 67 / 15 / 18 of 100 on held-out titles vs exact-name baseline 12 / 0 / 88, sealed set 88 / 0 / 12; the app's own reader 15 / 1 / 84 on 100 real shop titles (one run, AI-written answers) and 64 / 14 / 22 on the same made-up titles, not a clean test; more than 550 tests; the same verdict code in the site and the extension | DEVPOST "How I built it" + results table; VIDEO 1:23–1:40 | Strong. Weak spot: the app's own reader says "Can't tell" on most real shop titles, and it got 14 wrong on set 1 (the write-up says both) |
| Impact & Sustainability (real-world use, environmental benefit, theme, long-term impact) | Native swaps from USDA (Fix my cart), report draft to the state office, shop audit 6 of 74, expert advice changed the app (tree of heaven note, cultivar rule) | DEVPOST "What the warning card says", Experts, Honest limits, What's next; VIDEO 0:43–1:16, 1:40–2:00 | Strong |
| Design & Presentation (usability, visuals, how well you explain problem/solution/tech/impact) | One card, plain words, Try-it box, designed gallery, produced video | Try-it box, gallery (ck2), video | Depends on ck2 gallery + the recorded video |

## Optional prize: Best Use of Graphify
Not used in the build (SPEC section 9 said "only if day-3 core is green"; no Graphify work exists in the repo on next @ 98f671e).
The write-up does not mention Graphify. If the prize list changed (see above), the planner decides.

## Citations opened for the write-up (Dec 22 2026)
- Beaury EM, Patrick M, Bradley BA. "Invaders for sale: the ongoing spread of invasive species by the plant trade industry."
  Frontiers in Ecology and the Environment 19(10): 550–556 (2021). https://doi.org/10.1002/fee.2392
  (DOI resolves; Wiley blocks bots, abstract read through Crossref). Abstract, exact words: "we found that 61% of 1285 plant
  species identified as invasive in the US remain available through the plant trade, including 50% of state‐regulated species
  and 20% of federal noxious weeds."
  "1,330" is NOT in the abstract. It is in the ESA press release https://esa.org/?p=43430 ("1,330 nurseries, garden centers and
  online retailers are still offering hundreds of invasive plant species"). The write-up cites 1,330 to the press release.
- Huebner C. "Native perennials' germination and growth response to decomposing tree of heaven (Ailanthus altissima) stems."
  Invasive Plant Science and Management 19: e3 (published online Dec 12 2025). https://doi.org/10.1017/inp.2025.10034
  (loads, HTTP 200). Abstract, exact words: "soil under decomposing A. altissima wood is likely to negatively impact germination
  and growth of some newly seeded species for at least 18 mo." EXPERTS.md calls it "the 2025 study": it was published online
  Dec 12 2025, in volume 19.
