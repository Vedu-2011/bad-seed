# Bad Seed home page — "the middle" pilot (Dec 24 2026, branch `pilot-middle`)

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
One card crosses a seam on purpose: the Scotch broom record sits half in the cream section and half in the packets section.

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
seen an answer and want to know why to trust it.
```
| 1 … 9 (M paragraph with law / advice marks) | 10 11 12 |
|                                             |          |
| ┌ record card, columns 1–12 ─────────────────────────┐ |
| │ plate (1–5)  │ Scotch broom is one of the 457. (M) │ |
| │              │ reason · source link · checked date │ |
└─┴──────────────┴─────────────────────────────────────┴─┘  ← card hangs over the seam into section 4
```

### 4. The real lists: eight pretty plants (deep green)
Proves: real, familiar plants are on these lists. The answers are worked out by the checker.
```
| packet | packet | packet | packet |   4 across = 3 columns each
| packet | packet | packet | packet |   phone: 2 across = 6 columns each
credit line (XS)
```
- Each packet is a link to that plant's full check: it lifts on hover and presses on click.

### 5. Where you shop, and what to plant instead (leaf green)
Proves: it works on a real shop page (the extension), and it hands you a next step (native swaps).
```
| 1 … 5 text            | 6 | 7 … 12  live card (same CSS as the extension) |
| Shopping instead of   |   | ┌ card ───────────┐                           |
| pasting? (L)          |   | │ ▲ noxious weed  │──┐                        |
| sentence · 2 buttons  |   | └─────────────────┘  │ gold swap card overlaps|
| Then plant a native   |   |        ┌─────────────┴─────┐ the card's corner  |
| one. sentence         |   |        │ ~~Scotch broom~~  │                    |
|                       |   |        │ Deerbrush …       │                    |
```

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
3. **Depth:** the hero card lies over the plate. The record card crosses the seam. The swap card overlaps the result card.
4. **One signature motion:** the list check in section 2.

**Not used:** Lenis, pinned or scrubbed scroll, parallax, three.js, particles, glow, blur, sideways galleries, fade-up on every section.

## What changed from live and from winner-pattern
Filled in at the end, in the handoff.
