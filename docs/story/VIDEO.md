# Bad Seed — demo video script + shot list (v4, ck6 600, Wed Dec 23 2026)

- Length: **2:30** (target line lengths, gaps and pads added up the way `video/plan.mjs` does it; `video/narration.json` still has the
  old 2:37 opening). Event asks about 2–3 min; job asks 2:00–2:45.
- The video opens on the demo shop, live, with 457 on the picture (same number and words as the tagline). **By 0:03 the Bad Seed card
  flags tree of heaven in the same shot.** There is no number card before it any more. Retell test: by 0:30 a stranger can say
  "a Chrome extension that tells you if a plant on a shop page is banned or invasive in your state."
- Voice: Vedhanth's own voice only (no AI voices, his standing rule, Dec 22 2026). Until he records, the video is
  captions + a quiet music bed. His lines, one per row with times: `docs/story/RECORDING-SCRIPT.md`.
  `video/compose.py --voice <his files>` drops them in. "I", never "we".
- Source of truth for the words: `docs/story/RECORDING-SCRIPT.md`, one line per row. The table below groups the same lines by scene.
  `video/narration.json` (`say`, `cap` = burned-in caption, `sec` = target length) has to be changed to match it.
- Clips: all nine were re-recorded Wed Dec 23 (ck6 085) from a local production build of `next` @ b1bd488, port 3057, at 1920x1080,
  because the demo shop pages, the cards and `/audit` had changed. The old set is in `clips/old-6e3fd8f/`. `s4-advice` was recorded again (ck3 610), because the butterfly bush card now says "watch list" (ck7 040), and `s2-flag` with it: the next render uses `s2-flag-v2.mp4` and `s4-advice-v2.mp4`. If line 1 changes length, `s2-flag` has to be recorded once more to fit it. The final video has not
  been rendered again yet, so the last mp4 still shows old numbers. S1 (the number card) is gone, and
  its 457 goes on top of the S2 clip.
- **Before the final render, `video/` needs the new opening and captions.** The exact steps are in RECORDING-SCRIPT.md, "For the planner".
- Before the final render: S6 shows the page link `http://localhost:3057/...` in the report draft. Once the site is live, run
  `BASE=https://bad-seed.vercel.app node video/record.mjs s6-report` so it shows the real address.
- Palette and fonts: the site's own (field #0C2A1B, paper #F1EBD2, gold #F2C230, flag #FF5A36; Bricolage Grotesque +
  Hanken Grotesk from public/design/fonts). Cards are HyperFrames compositions in `video/cards/`.
- How the extension shows up: the demo shop pages load the same `content.js` the extension injects (`public/bad-seed-content.js`
  is copied from `extension/dist/content.js` by `npm run ext:build`). Playwright can't click Chrome's toolbar button, so the
  card on the shop page is that file running on the page; the popup in S10 is the real popup page from the built,
  loaded extension (`extension/dist`). In S2 the click on the demo list is a normal page load, as on a real shop
  (content.js runs once per page load).

## Script
| Time | Picture (shot) | Voice (his lines grouped by scene; RECORDING-SCRIPT.md has the exact rows) | Rubric |
|---|---|---|---|
| 0:00–0:23 | **S2 live** (S1 is gone). Demo shop list with a gold "457" on it: "plants are listed noxious or invasive in California", source: 4 plant lists, checked Dec 20, 2026. Click "Tree of Heaven 5 Gal." (made-up shop); the page loads. **By 0:03 the Bad Seed card is up next to the 457**: chip "On California's noxious weed list", both list rows with their source. The 457 fades when line 3 starts (0:08). | "457 plants are listed noxious or invasive in California. Online shoppers can still buy some. Bad Seed, my Chrome extension, flagged one on this demo shop. It's tree of heaven. In California, it's on the noxious weed list, which is law. The card shows every list it's on, with the source." | Impact (hook) + Technical |
| 0:23–0:33 | **S3 live.** "Your state" → Pennsylvania. Chip "Banned from sale in Pennsylvania" + the quoted law line. | "Every state has its own rules. I switch to Pennsylvania, and the answer changes: banned from sale, with the state's own words." | Creativity |
| 0:33–0:43 | **S4 live.** "Butterfly Bush #2 container", California: "On California's invasive plant watch list (advice, not a law)". | "It only says banned when I have a line to quote. In California, butterfly bush is on an advice list, not a law, so that's what it says." | Honesty |
| 0:43–1:05 | **S5 live.** Tree of heaven, California → Fix my cart: 5 USDA-native swaps, then Dr. Huebner's note and quote in the card. | "One click fixes my cart. It suggests plants that USDA lists as native to my state, and never one that's on my state's lists. For tree of heaven, Doctor Cynthia Huebner, a USDA Forest Service botanist, told me what to do with the cut wood before planting. Her advice is right in the card." | Impact + experts |
| 1:05–1:16 | **S6 live.** Report this listing → draft to the California Department of Food and Agriculture office; hover "Open in my email app" (not clicked). | "It also drafts a report to the state's plant office, with the list row and the page link. I check it and send it myself. The app never sends anything." | Impact (action) |
| 1:16–1:23 | **S7 live.** "Mystery Vine 2 Gal." → "Can't tell". | "When it can't match a name to exactly one plant, it says can't tell, instead of guessing." | Honesty |
| 1:23–1:40 | **S8 card.** Two bars of 100: shop audit's name reader 67 right · 15 wrong · 18 can't tell vs exact-name matching 12 · 0 · 88. Source line under it. | "Shop titles are messy. I tested the name reader from my shop audit on 100 made-up titles it had never seen. It got 67 right and 15 wrong, and said can't tell on 18. Plain exact-name matching got just 12 right." | Technical (proof) |
| 1:40–2:00 | **S9 live.** `/audit`: the big "6 of 74", the full sentence with its date line, then "What this does and doesn't show" opens. | "Then I read the public pages of 6 real online plant shops. 6 of 74 listings whose pages name a regulated plant leave open a state where that state's sale ban is in force today. I placed no orders, so this shows what the pages allow, not what was delivered." | Impact |
| 2:00–2:21 | **S10 live.** `/extension` scrolled to Privacy ("the federal noxious weed list plus 48 states and Washington, D.C."), then the real popup from the built extension: state picker + privacy line. | "Every answer comes from 85 plant lists for 48 states, Washington, D.C. and the federal government, checked December 20th to 23rd. More than 550 automated tests check the app. Pick your state once, and it runs on your computer. It only reads the page you have open, and nothing is sent anywhere." | Design + trust |
| 2:21–2:30 | **S11 card.** "Bad Seed" + "Know what you're planting before you buy it." + bad-seed.vercel.app + github.com/Vedu-2011/bad-seed. | "Bad Seed. Know what you're planting before you buy it. Try the demo shop at bad seed dot vercel dot app." | CTA |

No shop names on screen: only the app's made-up "Demo Garden Shop"; /audit names no shops. Experts: only Dr. Huebner
(EXPERTS.md + LEDGER: QUOTE YES, name + title, Forest Service approved Dec 22). The UF/IFAS researcher is not named or quoted.

## Claims check (first run on port 3056, next @ 6e3fd8f; the clips were looked at again Dec 23 on port 3057, next @ b1bd488)
| Claim | Checked against | OK? |
|---|---|---|
| 457 plants, California, 4 lists, Dec 20, 2026 | `statsFor()` on bundle.json for CA, rerun Dec 23 (ck7 040, watch-only plants left out; it was 517, then 533 with the 76 watch-list plants); NUMBERS.md "457" note | OK |
| Online shoppers can still buy some of them | `data/research/stats.json`, California: 3 listed plants (joint-vetch, tree of heaven, Scotch broom) for sale with shipping to California, from 2 of 19 sellers, read Dec 23, 2026. All 3 are in the 457, all 3 are on California's noxious weed list, and all 3 were sold as seed | OK, say "some" |
| CA tree of heaven = "On California's noxious weed list", CDFA CCR 4500 + Cal-IPC rows | card text read by Playwright | OK |
| PA = "Banned from sale in Pennsylvania", quoted "cannot be sold, transported, planted, or otherwise propagated in Pennsylvania." | card text read by Playwright | OK |
| CA butterfly bush = advice, not a law | card text (NUMBERS N20) | OK |
| Swaps are USDA-native to the state and never on the state's lists | `lib/actions.ts` `swapsFor` (native_states + listed filter) | OK |
| Huebner note + quote in the card | card text, `lib/swap-notes.ts` | OK |
| Report goes to the CA office; app never sends | card text ("A draft for you to change and send yourself. I never send it.") | OK |
| Mystery Vine = "Can't tell" | card text | OK |
| 67 / 15 / 18 of 100; baseline 12 / 0 / 88 | `public/benchmark/resolver-heldout.json`; `_data/cracklehacks/tests/results/baseline-lists-heldout.json` (N5, N6). Said as the shop-audit name reader, as /method says | OK |
| 6 of 74, 3 of 6 shops | `/audit` page (N1) | OK |
| 85 lists, 48 states + D.C. + federal, Dec 20 to 23 2026 | bundle.json, recounted Dec 23 (ck1 140): 85 distinct state+list; `read_on` is 2026-12-20 for 77 of them and 2026-12-23 for the 8 added later (the site footer prints the newest day); /extension prints "48 states and Washington, D.C." (checked Dec 23 on port 3056) | OK |
| More than 550 automated tests | `npx vitest run` on `headline-watch`: 41 files, 840 tests (Dec 23 2026, ck7 040). NUMBERS N16 | OK |
| Runs on your computer; nothing sent | extension popup privacy line; manifest has no host permissions, no background script | OK |
