# Bad Seed home page — "the middle" pilot (Dec 24 2026, branch `pilot-middle`)

## Round 3 (job 320, Dec 24 2026): this part wins over rounds 1 and 2 below
Judge scores, composition/polish/clarity: round 2 ended 7/7/7. Round 3: 8/7/7, 8/7/7, 8/7/8, last 8/7.5/7.5. Composition reached the
target of 8. Polish did not (7.5). Two small phone fixes came after the last score and were not scored again.

| # | Section | Field | Why it comes here |
|---|---|---|---|
| 1 | Hero: "Know before you plant.", then 457 and its sentence. The made-up shop page with Scotch broom, and a three-line answer sheet that opens the whole card | deep green | the promise, the number and the product on one screen |
| 2 | The one tool, `#check`: state, paste box, sample answers that arrive one by one | cream | you can use it right away |
| 3 | "Some of those lists are law. Some are advice. I tell you which." One paragraph, three packets (Foxglove, Giant reed, Yellow flag iris), one source chip | leaf green | what the two kinds of answer mean |
| 4 | "Then plant a native one." Butterfly bush struck out, Western azalea, four more natives | sage, the one light band | what to do about it |
| 5 | 74 seeds, "6 of 74", the link to the audit, then "Check before you plant." with one button and two links | deep green | the proof, then the action |

- Scotch broom shows once. The sum (373 + 84 = 457) and the 76 note moved to `/method#count`, word for word.
- The answer sheet reads its three lines from the data. The full card is a real `<dialog>`: Escape and the close button both work.
- On phones and tablets the azalea comes last in its section, so the swap and the other four choices stay together.
- Shots, the 10.5 s video and the judge crops: `_coord/out/pilot-middle/round3/` (kept out of the repo).

## Round 2 (job 310, Dec 24 2026): replaced by round 3 above
Judge scores, composition/polish/clarity: round 1 ended 6/7/7. Round 2: 7/7/7, 7/7/7, final 7/7/7. The target of 8 was not reached.

| # | Section | Field | Why it comes here |
|---|---|---|---|
| 1 | Hero: 457, one sentence, one button. The real card, cut under its verdict, on the made-up shop page; the drawing shows on phones too | deep green | the claim and the proof on one screen |
| 2 | The tool, `#check`: state, paste box, sample answers, with a native swap under each flagged plant. The only form on the page | cream, after the page's one zigzag seam | you can use it right away |
| 3 | "Some are law. Some are advice." Two real examples (Giant reed, English ivy), then 373 + 84 = 457, sources, the 76 note in small type | cream (no change) | you saw both kinds of answer, now what they mean |
| 4 | Eight packets: Foxglove leads, larger, with its one-line reason; seven around it. Phones show 4 and "See all 8". The shop audit line links to /audit | leaf green | real plants people buy |
| 5 | A native swap: Scotch broom struck out, Western azalea in front, five natives as links | leaf green (no change) | what to do about it |
| 6 | "Check before you plant." Link up to the tool, link to the extension, the all-states dates line | deep green | the action |

- Three background changes and one seam in total.
- Both dates are unchanged. "Dec 20, 2026" says it covers California's lists. "Dec 20 to 23, 2026" says it covers every state.
- What the final reviewer still wants, and which rule each one runs into: see the round 2 handoff.
- Shots and the 10 s video: `_coord/out/pilot-middle/round2/` (kept out of the repo, 7 MB).

# Round 1 plan (job 300). The grid, type sizes, depth and polish rules still hold; the section list does not.

Job: `_coord/queue/.../300-bad-seed-pilot-the-middle.md`. Rules: `_coord/design/DESIGN-GUIDE.md` section 0 "THE MIDDLE".
Two failed ends:
- **live (bad-seed.vercel.app):** three.js pod, Lenis, pinned scene, sideways row. Too much motion.
- **winner-pattern:** all still. The plant picture is cropped at the top. The headline runs the full width under a picture that floats
  top right. The button floats at the end of a sentence. Each section picks its own widths. It reads as random.

The fix is mostly order and alignment. Effects come after: a few, each one done well.

## The system (one set of rules for the whole page)

**Grid.** One 12-column grid, `.g`, used by every section. Content max width is 1320px. Gutters are fixed: 24px from 768px up, 16px below.
Side margins: 48px on desktop, 20px on phones. On phones every block spans all 12 columns. Nothing is placed by hand, so every left
edge on the page lines up with a column edge.

**Spacing.** 8px steps only: 8 · 16 · 24 · 32 · 48 · 64 · 96 · 128 (`--s1`…`--s8`). Section padding is 128px top and bottom on desktop,
64px on phones. Heading to body is 24px. Body to action is 32px.

**Type: five sizes, no more** (the card inside the product picture keeps the extension's own CSS).
| token | size | used for |
|---|---|---|
| `--t-xl` | clamp(128px, 16.5vw, 248px) | the hero number, nothing else |
| `--t-l`  | clamp(44px, 5.2vw, 80px) | the hero lines and every section heading |
| `--t-m`  | clamp(26px, 2.6vw, 40px) | the "what the number means" paragraph, packet names, card titles, the native swaps |
| `--t-s`  | clamp(18px, 1.35vw, 21px) | lead sentences, buttons, list rows |
| `--t-xs` | 15px / 16px | captions, sources, credits |

Display face: Bricolage Grotesque, condensed (font-stretch 75–80%). Text face: Hanken Grotesk. Same as now.

**Color fields** take turns, so each section has an edge: deep green → leaf green → cream → deep green → leaf green → gold.
The crimped seed-packet edge (Bad Seed's motif) is the seam between fields.

**Depth.** Two shadow levels only: `--lift-1` (resting card) and `--lift-2` (hover, or a card lying across a seam).
(After review 2 no card crosses a seam: the record card and the overlaps were cut. See "Changes after the judge reviews" below.)

**One focal point per screen.** Each section has exactly one big thing: the number, the checked list, the paragraph,
the packets, the card pair, the form.

## Sections, top to bottom

### 1. Hook: the number and the real product (deep green, full screen)
Proves: this is real, it is about your state, and it already works. Comes first because judges decide in the first 10 seconds.
```
| 1   2   3   4   5   6 | 7   8   9  10  11  12 |
| 457                   |  ┌ shop page ────────┐ |
| plants are on a       |  │ plate      ┌────┐ │ |
| noxious or invasive   |  │ (whole)    │card│ │ |
| plant list in         |  │            │full│ │ |
| California.           |  └────────────│    │─┘ |
| one sentence (S)      |               └────┘   |
| [Try a sample garden] |  caption (XS)          |
```
- Text block: columns 1–6, centered on the picture. The headline's line breaks are set by hand, so the lines are close in length and
  nothing wraps around the picture.
- Picture: columns 7–12. The made-up shop page with the whole Thomé plate (not cropped). The extension's real card (a screenshot from
  `scripts/card-shot.mjs`, every line of it) lies over the plate's right edge.
- One gold button, under the sentence and lined up with it, not floating. Without scripts it opens the full check with the sample filled in.
  With scripts it scrolls to section 2 and runs the check there.
- Phone: number, lines, sentence, full-width button. The picture comes next, uncropped.

### 2. Try it: the sample garden, checked line by line (leaf green)
Proves: you paste a list and get an answer for every plant, in list words. The page's one signature motion lives here.
```
| 1 … 5                 | 6 7 | 8 … 12                     |
| Try it with a         |     | ┌ packet ─────────────────┐|
| sample garden. (L)    |     | │ Scotch broom    ▲ noxious│|
| one sentence (S)      |     | │ Butterfly bush  ◆ watch  │|
| Got a plant in mind?  |     | │ California poppy ○ none  │|
| [ plant      ][Check] |     | │ Burning bush    ○ none   │|
|                       |     | │ See sources & swaps →    │|
|                       |     | └─────────────────────────┘|
```
- The answers are the real checker's (`homeData().sample`, made at build time by `checkList`).
- Signature motion: when the packet first comes into view, a scan line goes down the list. Each row gets its chip in turn.
  The row that is on a law list turns red with a short stamp. About 1.4 s, once. Reduced motion: everything shows at once.
- The one-plant form moves here from its own section. It was an orphan.

### 3. How it decides: law or advice (cream)
Proves: it does not just say "bad". It names the list and says if the list is law or advice. Comes after "try it" because now you have
seen an answer and want to know why to trust it. One statement, centered (the only centered section, so the page is not all text-left/card-right).
```
|            373   +   84   =   457   (numbers L-to-XL, words XS under each)      |
|      Some of those lists are [law.] Some are [advice.] I tell you which. …        |
|        California's lists checked <date> · How I got this · Pick your state      |
```
- Phone: one line per term (number left, words right), + and = under the numbers.

### 4. The real lists: eight pretty plants (deep green)
Proves: real, familiar plants are on these lists. The answers are worked out by the checker.
```
| packet | packet | packet | packet |   4 across = 3 columns each
| packet | packet | packet | packet |   phone: one short row each (drawing 112px left, name + list right)
credit line (XS)
```
- Each packet is a link to that plant's full check: it lifts on hover and presses on click.

### 5. What to plant instead, and the extension (leaf green)
Proves: it hands you a next step (native swaps), and it works on a real shop page (the extension).
```
| 1 … 5  Then plant a native one. (L)   | 6 | 7 … 12  gold swap card        |
|        sentence                        |   |   ~~Scotch broom~~ Deerbrush … |
| ┌ dark bar, 1 … 12: Shopping instead of pasting? sentence · [Get the extension] [Try the demo shop] ┐ |
```
- The second copy of the extension card was cut (review 2): the hero already shows the real one.

### 6. Check your whole list (gold, closes the page)
Proves: you can do it now, for any state. Ends on the action.
```
| Check before you plant. (L), columns 1–8          |
| ┌ packet form: state (1–4) · list (5–9) · button (10–12) ┐ |
```
- The honest lines stay where they are: "I match names. I don't read photos." under the button and the footer's "Not legal advice …".

### Footer (deep green), unchanged.

## Polish: a few, done well
1. **Load:** the hero's number, lines, sentence, button and picture come in one after another. 360 ms each, 50 ms apart, all done before 600 ms.
   Only opacity and transform.
2. **Hover and press:** every button lifts its color and presses to 0.97. Every packet and link-card lifts 4px with `--lift-2` and presses to 0.98.
   Text links get a thicker underline in the field's accent.
3. **Depth:** the hero card lies over the shop page and its plate (desktop). Cards rest on `--lift-1`/`--lift-2`; nothing else overlaps.
4. **One signature motion:** the list check in section 2.

**Not used:** Lenis, pinned or scrubbed scroll, parallax, three.js, particles, glow, blur, sideways galleries, fade-up on every section.

## Changes after the judge reviews (fresh Claude reviewer each time, same prompt)
- Review 1 (6/6/7): hero card unreadable → the full card is shown near its real size (56% of the stage on desktop; on phones the shop
  shrinks to its header bar and the card fills the width). Shouty paragraph → the sum 373 + 84 = 457 as numbers. Swap card covering the
  result card → no overlaps. 457 touching the menu on phones → fixed a specificity bug (`.home > section` beat the section paddings).
- Review 2 (6/7/7): two different extension cards → one. Record card repeating the hero → cut (its date and links stay as one line).
  Phone packets 3 screens long → short rows. Zigzag on every card → only on section seams and the sample garden receipt.
- Review 3 (6/7/7): sum section half empty → centered single statement. Section 5 two equal ideas → native swap leads, extension is a bar.
- Review 4 (6/7/7): the target of 8 was not reached. What is left needs a call by Vedhanth (see the handoff): cropping the hero card
  (the job asks for it uncropped), a form on the first screen (the job asks for one button), moving the full paste box up (the e2e demo
  walks use the one-plant box), and the "76 left out" sentence (data wording).

## What changed from live and from winner-pattern
In the handoff: `_coord/handoffs/2026-12-24-*--cracklehacks--claude--pilot-middle.md`.
