# Bad Seed — demo video script + shot list (draft, ck6 060, Tue Dec 22 2026)

- Length: **2:30** (event asks ~2–3 min). Result on screen by 0:05; one-line identity by 0:15.
- Voice: AI voiceover is allowed by the event (no AI rule seen; AUTOPLAN section 1). CLAUDE.md says to ask Vedhanth before using
  an AI voice, so this is in NEEDS-VEDHANTH.md. If he says yes: Kokoro-82M `af_heart` or macOS `say` (never ElevenLabs free tier).
  If he records his own, the same script works. "I", never "we".
- Record at 1920x1080 with Playwright (demo-video skill), captions burned in, -14 LUFS, music ducked low.
- Record AFTER the planner merges `next` (and ck1 060) to main, on https://bad-seed.vercel.app. The live site on Dec 22 is older:
  its /audit page still says "not ready yet" and the demo prices have no "sample price" tag.
- Every on-screen verdict below was checked by running the app's own `verdictFor()` on the shipped data (NUMBERS.md N20).
  Re-check each shot on the live site before recording; if a word differs, the screen wins and the script changes.
- Palette and fonts: the site's own (paper #F1EBD2, ink #14180F, field #0C2A1B, flag #FF5A36; Bricolage Grotesque +
  Hanken Grotesk, from the `.bs-root` CSS on the live home page). Title cards use the same.

## Before recording (setup)
1. Chrome profile with the unpacked extension from `public/bad-seed-extension.zip` (rebuilt by ck1's last ext:build).
2. Extension state saved as **Pennsylvania** (pick it once in the card; it is remembered).
3. Tab 1: `/demo-shop/tree-of-heaven`. Tab 2: `/demo-shop/butterfly-bush`. Tab 3: `/method#accuracy`. Tab 4: `/audit`.
4. Zoom the browser to 125% so the card reads on a phone.

## Script
| Time | Picture (shot) | Voice (say exactly) | On-screen caption | Criterion |
|---|---|---|---|---|
| 0:00–0:05 | **S1.** Demo shop page "Tree of Heaven 5 Gal." The Bad Seed card slides in, bottom right: chip **"Banned from sale in Pennsylvania"**. Zoom 1.5x on the chip. | "This shop page is selling tree of heaven. In Pennsylvania, it's banned from sale. The page doesn't tell you. Bad Seed does." | Banned from sale in Pennsylvania | Impact (hook) |
| 0:05–0:15 | **S2.** Hold on the card. Zoom on the quoted line: "cannot be sold, transported, planted, or otherwise propagated in Pennsylvania." then on the Source link + list name. | "Bad Seed is a Chrome extension. It reads the plant on the page, matches it to one scientific name, and checks your state's lists. It quotes the law and links the source." | Bad Seed: is this plant banned where you live? | Technical |
| 0:15–0:30 | **S3.** Title card, big type: "Amy Morey, Minnesota researcher: about 80% of the invasive plants her team looked at could be bought online." Small source line: CBS Minnesota, Apr 23 2025. Then: "61% of 1,285 invasive plants still for sale — Beaury et al. 2021". | "A Minnesota researcher, Amy Morey, tried buying invasive plants online. About 80% of the ones her team looked at could be bought and shipped. Every state has its own rules, spread over dozens of websites and laws. Nobody checks them at checkout." | sources on screen | Impact |
| 0:30–0:45 | **S4.** Tab 2, "Butterfly Bush #2 container". In the card's "Your state" picker choose **California** → chip "On California's invasive list (advice, not a law)". Then choose **Oregon** → "On Oregon's noxious weed list". | "Same plant, different state, different answer. In California, butterfly bush is on an advice list, not a law, so I say exactly that. In Oregon, it's on the state's noxious weed list. Bad Seed only says 'banned' when the law says so." | The law depends on your state | Creativity |
| 0:45–1:05 | **S5.** Still Oregon. Click **Fix my cart** → swap panel: butterfly bush crossed out → native swaps (from the data: Ceanothus integerrimus, Physocarpus capitatus, Rhododendron occidentale). Click Copy. | "One click fixes my cart. Bad Seed swaps the plant for ones USDA lists as native to my state, and never one that's on my state's lists. It doesn't touch the shop's real cart. I just copy the new list." | Fix my cart: native swaps | Impact & Sustainability |
| 1:05–1:20 | **S6.** Click **Report this listing** → draft: To info@oda.oregon.gov, the list row quoted, the page link. Hover "Open in my email app". | "And if a shop lists a plant that's on a law list, it drafts a note to the state's plant office, with the exact list row and the page link. I send it myself. The app never sends anything." | It drafts the report. You send it. | Impact (action) |
| 1:20–1:30 | **S7.** Back to Tab 1 tree of heaven (PA). Open the swap list; show the tree-of-heaven note (after ck1 060). | "Even the swap advice comes from a scientist. A USDA Forest Service botanist told me what to do with the cut wood before planting the native swap, and I added it." | Advice from Dr. Cynthia Huebner, USDA Forest Service | Impact |
| 1:30–1:50 | **S8.** `/method#accuracy`. Animated bar card: "Names it never saw: 67 right · 15 wrong · 18 can't tell" vs "Plain name matching: 12 right · 0 wrong · 88 can't tell". | "Shop titles are messy: sizes, pot numbers, 'Barberry, Japanese'. On 100 made-up shop titles it had never seen, my name reader got 67 right. Plain name matching got 12. When it isn't sure, it says 'Can't tell' instead of guessing." | 67 vs 12 on names it never saw | Technical (proof) |
| 1:50–2:10 | **S9.** `/audit` (after merge). Zoom on ck3's sentence; the number "6 of 74" counts up once. | "I also checked 6 real online plant shops, politely. 6 of 74 listings whose pages name a regulated plant leave open a state where that state's sale ban is in force today. I placed no orders, so this shows what the pages allow, not what was delivered." | 6 of 74 listings · 3 of 6 shops | Impact |
| 2:10–2:20 | **S10.** Quick cuts: paste-a-list on `/` (results cards), `/method` sources list with dates, the extension privacy line. | "You can paste a whole list too. Every flagged answer links its list and date: 77 lists from 43 states and the federal government. And it all runs on your computer. Nothing you browse leaves it." | 77 lists · 43 states · runs on your computer | Design |
| 2:20–2:30 | **S11.** End card: "Bad Seed" + the tree-of-heaven card + URL bad-seed.vercel.app + "Try the demo shop, no install". | "Bad Seed. Know what you're planting before you buy it. Try the demo shop at bad-seed dot vercel dot app." | bad-seed.vercel.app | CTA |

Word count of the voice: about 390 words → about 2:25 at a calm 160 words a minute. Trim S10 first if it runs long.

## Retell test (playbook P8)
After 30 s a stranger should be able to say: "It's a Chrome extension that tells you if a plant on a shop page is banned or
invasive in your state." S1 + S2 say exactly that.

## Claims check (each line against `next` @ 98f671e)
| Claim in the script | Checked against | OK? |
|---|---|---|
| PA tree of heaven = "Banned from sale in Pennsylvania", quoted line | `verdictFor` probe + bundle row AIAL/PA `sale_quote` | OK |
| CA butterfly bush = advice; OR = noxious weed list | `verdictFor` probe | OK |
| OR swaps Ceanothus integerrimus, Physocarpus capitatus, Rhododendron occidentale | `swapsFor` probe (top 3) | OK |
| OR report To = info@oda.oregon.gov | `lib/offices.ts` + `reportDraft` probe | OK |
| State picker in the card | `extension/src/content.ts` `statePicker()` | OK |
| "Fix my cart" never touches the shop's cart; app never sends the report | `app/extension/page.tsx` privacy text, `components/actions/*` | OK |
| Tree-of-heaven expert note on the swap card | ck1 060 step 3 | (after ck1 060) |
| 67/15/18 vs 12/0/88 | NUMBERS.md N5, N6. The 12/0/88 baseline is not on /method today; S8 shows it on a designed card, sourced in the caption | OK (card) |
| /audit sentence | `lib/audit.ts` + `public/data/audit-public.json` on next | (after merge) |
| 77 lists, 43 states | NUMBERS.md N8, N9 | OK |
| Huebner named on screen | EXPERTS.md: quote permission YES, name + title | OK |
| Amy Morey, 80% | CBS Minnesota Apr 23 2025, OPENER-OPTIONS.md #1. Her number, not the app's | OK |
