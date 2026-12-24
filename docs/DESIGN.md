# DESIGN — Bad Seed

## Home page, "the middle" pilot (Dec 24 2026, branch `pilot-middle`, waiting for Vedhanth's yes) — wins over everything below if he picks it
Between live (too much motion) and winner-pattern (too plain). One 12-column grid, five type sizes, a hero and four sections, and one motion:
the list check (each answer lands in turn). No Lenis, three.js, parallax, pinned scroll, glow or blur.
Full plan, section by section: `docs/design/PILOT-MIDDLE.md` (round 3 at the top).
**Order and fields:** hero (deep green) → the one tool, `#check` (cream) → law or advice (leaf green) → a native swap (sage, the only light green
band) → 6 of 74 and the close (deep green). No two neighbors share a color.
**Headline:** the promise "Know before you plant.", with 457 right under it. The number is computed from the data.
**Hero product:** a made-up shop page (it says "Demo shop" and "sample price") with a three-line answer sheet: name, verdict, source.
The lines come from the data. Clicking opens the whole card in a `<dialog>` (`HeroCard`).
**Drawings:** `public/clips/plates-cut/` holds cut-outs with no paper behind them, made by `scripts/cut-plates.py`.
The originals in `public/clips/plates/` are untouched. western-azalea = Wikimedia Commons `File:Flore_des_serres_v14_105a.jpg`
(Flore des Serres, vol. 14, Louis van Houtte, public domain); the page credits it.
**Audit line:** "6 of 74" and its sentence are read from `AUDIT`, never typed in.
**The sum and the 76 note** live at `/method#count`. The page links there from the source chip.
**Not used any more:** `components/design/PacketShelf.tsx` (kept, nothing imports it).

## Home page, winner pattern (Dec 24 2026, branch `winner-pattern`, waiting for Vedhanth's yes) — this section wins over everything below
Vedhanth, Dec 24: too many effects on every site. The rules are in `_coord/design/OVERNIGHT-WINNER-PATTERN.md`.
**First screen:** the menu, the two-tone headline (number in gold, computed from the data), one sentence, one gold button, the real card's picture.
"Try a sample garden" swaps the picture for the sample garden's four real answers (`homeData().sample`, made at build time by the same
`checkList` the full page uses). Without scripts the button is a plain link to the full check. The gold button is the only gold one on that screen.
**One scroll down, all still:** one plant of your own; what the number means plus one real record; the extension card and the native swap;
eight packets in a plain grid; the full list form (`#check`).
**The one thing that moves:** the four answers arrive one by one (180 ms fade each). Off for reduced motion.
**Gone:** three.js pod and seed, GSAP, Lenis, the gold sheet, the pinned scene, the sideways packet row, the sliding word, glows, blur, big shadows,
the menu that hid on scroll. The old code is in git history (last commit with it: `10ba0c5` on `first-screen`). `public/clips/pod.webp` stays because
`docs/gallery/make3.mjs` uses it. `seed.webp` is no longer used by any page.
Files: `app/page.tsx`, `app/home.css`, `app/home-data.ts`, `components/design/HeroTry.tsx`. `tests/first-screen.test.ts` keeps the effects out.
`public/clips/plates-small/` holds 400 px copies of the packet drawings for phones (sharp, webp quality 74).
The plate sources, card picture and check scripts listed in the next section still hold. Its timelines, 3D and motion rules do not.

## Home page, round 5 (Dec 23 2026, branch `redesign-hero`), replaced by the section above
**First screen (Dec 23, branch `first-screen`, waiting for Vedhanth's yes):** the menu, the two-tone headline (number in gold, computed from
the data), one sentence that says what the app does and for whom, one button ("Try a sample garden", which opens the normal check with
`SAMPLE_GARDEN` filled in), and a real screenshot of the extension's card with one line under it. Nothing else.
**One scroll down:** the pod and the one-line plant input ("Got a plant in mind?").
**Then, on scroll:** (1) what the number means, words filling in, plus one real record; (2) one pinned scene with the app's three steps:
shop page, the real result card, native swaps; (3) eight real answers as seed packets with 1885 plates (Thomé, public domain);
(4) "Check before you plant." with the full list form (`#check`).
**The story object:** the cracked bad seed. It rolls out of the pod, rolls in beside the record, gets thrown out in the pinned scene and a gold
seed takes its place.

| What | Where |
|---|---|
| Page, styles, data for it | `app/page.tsx`, `app/home.css`, `app/home-data.ts` |
| Timelines (GSAP, ScrollTrigger, SplitText, Lenis) | `lib/motion/home.ts`; shared state in `lib/motion/podState.ts` |
| 3D pod (plain three.js, drawn in code) | `components/three/*`; canvas in `components/motion/PodStage.tsx` |
| Still pictures of the pod | `public/clips/pod.webp`, `seed.webp`, made by `scripts/pod-still.mjs` (rerun it after changing `pod.ts`) |
| Card picture on the first screen | `public/clips/card-wide.webp`, `card-phone.webp`, `card-shot.json`, made by `scripts/card-shot.mjs` from the real extension; `tests/first-screen.test.ts` fails when its words are out of date |
| Checks | `scripts/look.mjs` (screenshots), `scripts/axe-gate.mjs` (axe at 375 and 1440), `scripts/study-gpu.mjs` (video) |

Plate sources (Otto Wilhelm Thomé, Flora von Deutschland, 1885, public domain; Wikimedia Commons `File:Illustration_<name>.jpg`):
scotch-broom = `Cytisus_scoparius0`; foxglove = `Digitalis_purpurea0`; giant-reed = `Arundo_donax0`; yellow-flag-iris = `Iris_pseudacorus0`; english-ivy = `Hedera_helix0`; gorse = `Ulex_europaeus0`; english-holly = `Ilex_aquifolium0`; fennel = `Foeniculum_vulgare (0 or 1)`.
Demo shop pictures (Wikimedia Commons, public domain): butterfly-bush = `File:Addisonia (PLATE 045) (8577484520).jpg` (New York Botanical Garden, 1917);
tree-of-heaven = `File:35 Ailanthus altissima par Pierre-Joseph Redouté.jpeg`. Both are cropped to the plant. pacific-ninebark.svg and mystery-vine.svg were
drawn in code for this site. No shop's pictures are used anywhere.

Rules for the motion:
- Reduced motion loads no GSAP, Lenis or three.js and shows the final state.
- Phones have no load timeline and no 3D; the scripts wait for the first scroll or touch.
- Never animate opacity on text. Use transform, blur, clip-path or fill color.
- The seed never crosses words. Panels in the pinned scene sit at yPercent -50.

---

# Older notes (ck2 job 020, Dec 20 2026). The palette, fonts and extension card still hold; the hero layout, "no GSAP/three" and motion notes do not.

Read first: `_coord/design/VEDHANTH-TASTE.md`, `DESIGN-GUIDE.md` (section 5 slop check, section 6 row "Bad Seed"), `premium-ui`.
Owner of the look: ck2 (branch `design-first-screen`). ck1 owns app logic. Files ck2 may edit: `app/page.tsx`, `app/globals.css`,
`app/layout.tsx`, `extension/popup.html`, `components/design/*`, `public/design/*`, this file.

## The artifact and the one motif
Artifact: the seed packet. Per the Dec 19 update (DESIGN-GUIDE 4.1) the artifact gives ONE small motif and the drawn object, not the page surface.
- Motif: the **crimped top edge** of a packet (a saw-tooth edge, drawn with a CSS mask). It sits on the paste box, the extension card and the popup header.
- Drawn object: a **seed pod** (inline SVG, no library). It is the signature object, big, bleeding off the first screen.
- No paper texture, no dashed boxes, no stamp boxes.

## Palette (CSS variables in `app/globals.css`; each color has ONE job)
| Var | Hex | Job |
|---|---|---|
| `--field-1` | `#0C2A1B` | page background (deepest) |
| `--field-2` | `#123A26` | panels, result cards |
| `--field-3` | `#1A4C33` | raised things, hover |
| `--paper` | `#F1EBD2` | packet paper: the paste box, the page card, the popup. Also body text on the field |
| `--ink` | `#14180F` | text on paper |
| `--gold` | `#F2C230` | the number and the main button on the dark field (on the paper packet the button is dark green). Nothing else |
| `--flag` | `#FF5A36` | ONLY "listed by law" (banned or on a legal noxious list). Never decoration |
| `--advice` | `#F0D27A` | ONLY "advice list, not a law" |
Contrast checked in the browser with axe: paper on field, ink on paper, ink on gold, ink on flag all above 4.5:1.
Three surface levels, no pure black, no purple, no indigo, no gray hairlines (edges are a translucent 1px ring or a thick packet rule).

## Fonts (not used by any other project in DESIGN-GUIDE section 6)
- **Bricolage Grotesque** (display + UI; variable: weight 200–800, width 75–100, optical size). Used HUGE at width 75, weight 800, tight tracking.
- **Hanken Grotesk** (text, 400–800). Tabular figures for every number that is compared.
- Both are OFL fonts, self-hosted as latin woff2 in `public/design/fonts/` (no network at build time, no Google request from a visitor).
- Extension: the popup carries a 1.7 KB subset of Bricolage for the "Bad Seed" wordmark as a data URI. Page cards on shop pages use the system font (a content script cannot load site fonts).

## Three hero ideas
1. **The standing packet.** The first screen is one big packet: number as the variety name, the paste box as the packet window. Rejected: it is the "paper object as the page surface" the Dec 19 round was called 2015 for.
2. **Type-only billboard.** Only a 28vw number and a sentence; the form comes below the fold. Rejected: the action must be on the first screen (rule 3 of this job: paste box and picker on the first screen).
3. **Number over a field, packet below.** (PICK) A dark leaf field. One enormous gold number at the top-left that counts up from the real data and changes when you pick another state. A seed pod bleeds off the right edge. The paste box rises from the bottom as a packet with a crimped top edge: state, list, button, all on the first screen. Chosen because: the number is the headline (real data as the hero), it is not the banned text-left / card-right layout (the number and the form stack and both span the page), the motion is the number itself, and the form is one thing to do.

## The number
`N = distinct plants named on the lists the checker uses for the chosen state` (that state's lists plus the federal noxious weed list, because the verdict function applies the federal list in every state). It is computed in `app/page.tsx` at build time from `loadBundle()` (the same data the checker uses, `public-data/live/bundle.json`; the SAMPLE bundle if live is missing, and then the page says SAMPLE). Next to it: the list count, "checked <date>", and a link to `/method#sources`. When ck1 adds more states to `STATES` in `lib/data.ts`, the picker and the number follow. No number is typed into the copy. The shop-audit number is NOT used (ck3 is still checking it).
Words follow the list kind: the sentence says "on a noxious or invasive plant list", never "illegal" and never that a shop breaks a law.

## Motion (all off for `prefers-reduced-motion`)
- The number counts up once on load and again when the state changes (explains: different state, different list). Text only, fixed width, no layout shift.
- Buttons: `scale(0.97)` on press, 120 ms. No `transition: all`. No fade-up on every section, no parallax, no glow.

## Extension look: the seed-packet card (`components/design/`)
Five kinds. Meaning is never color alone: every kind has its own **icon shape + words** (a colored left stripe is banned, so none is used).
| Kind | Words (from `lib/copy.ts`) | Shape | Color job |
|---|---|---|---|
| `ok` | "Not on any list I check for {State}" | plain circle | none (paper) |
| `law` | "Illegal here" / banned or noxious wording | octagon | `--flag` |
| `advice` | "On invasive list here" + "advice, not a law" | leaf with a mark | `--advice` |
| `unsure` | "Can't tell" | question mark in a diamond | none |
| `nostate` | "Pick your state first" | map pin with a dash | none |
Files:
- `components/design/seed-card.ts` — `CARD_CSS` (string), `buildSeedCard(doc, props)` returns a DOM element built with `textContent` only (no innerHTML), and `kindFor(result)` maps the verdict ladder (`lib/schema.ts` `VerdictResult`) to a kind.
- The site variables live at the top of `app/globals.css`. The card kit has its own copy inside `CARD_CSS`.
- `public/design/cards.html` shows all 5 kinds. Rebuild it with `npx esbuild components/design/cards-sheet.ts --bundle --format=iife --outfile=public/design/cards.js`.
- No new dependencies (no GSAP, three or Lenis): `package.json` is ck1's, and the hero needs none.
How ck1 uses it in `extension/src/content.ts` (no change to logic, replace only the card drawing):
```ts
import { buildSeedCard, kindFor, CARD_CSS } from "../../components/design/seed-card";
const host = document.createElement("div"); host.id = "bad-seed-card";          // keep the id
const root = host.attachShadow({ mode: "open" });                                // shop-page CSS cannot leak in
const style = document.createElement("style"); style.textContent = CARD_CSS; root.append(style);
root.append(buildSeedCard(document, { kind: kindFor(v.result), plant: name, headline: RESULT_LABEL[v.result](stateName),
  reason: v.reason, notes: v.entries.map(e => LIST_KIND_WORDS[e.list_kind](...)), sample: bundle.is_sample, onClose: () => host.remove() }));
document.body.append(host);
```
`role="status"` is set on the card by `buildSeedCard`. The popup (`extension/popup.html`) has the same palette inline (a popup cannot import files): keep ids `state`, `check`, `msg`.

## Class names kept (other files use them)
`top mark pill btn sample lead note row card chip chip.bad chip.warn chip.ok chip.na`, and ids `state list check msg sources`. They are restyled, not renamed. `.pill` stays as a class name but is NOT pill-shaped (8px radius).

## Look-check (step 5, Dec 20 2026)
Shots: `~/Hackathons/_coord/design/after/bad-seed/` (home, result, method, audit at 375 / 1440 / 1920; extension, demo-shop and a demo plant at 375 / 1440 / 1920 too). Before shots of the old look: `_coord/design/before/bad-seed/`.
- No horizontal scroll at 375, 1440 or 1920 on all pages. axe-core 4.14: 0 serious or critical on home, result, method, audit (375, 1440, 1920) and extension, demo shop, demo plant (375, 1440).
- Real checks: state picker changes the number (CA 555, OR 244, WA 283, same as a separate Python count of the bundle); "Check my plants" goes to `/result`.
- Subtraction pass (3 things removed): the 1px ring around cards and fields (a hairline in disguise, now a soft shadow and a tint); the packet note cut to 7 words so the first screen stays under 25 words of small text; the oversized pod on phones (it covered the headline).
- Slop grep: no indigo, violet, purple, Inter, border-gray or rounded-full in app, components or the popup.
