# CrackleHacks plan — "Bad Seed" — STATUS: LOCKED Dec 19 2026 6:30 PM PT by the planner (Vedhanth asked for a confident lock; reasons in docs/AUTOPLAN.md)
## One line
Paste a plant list, a shopping cart or a nursery link → it tells you which plants are invasive or legally banned in YOUR state,
with the official source, and offers native plants that do the same job. Plus a real audit: how many invasive plants online
plant shops list for sale.

## Form + actions (job 040, Dec 19 2026 — winner gate 1.2 + 1.5; details in prep/SPEC.md 1A + 3A)
- **Main form = a Chrome extension.** While you shop, it flags plants on the product page that are on your state's lists, with the
  source and a native swap. Matching runs on the device. The web app = paste-a-list backup + `/demo-shop` (try it without
  installing) + `/method` + the audit.
- **Action 1, "Fix my cart":** one click builds a swapped native cart with "find it" links (links only, no crawling, the real
  shop cart is never touched).
- **Action 2, "Report this listing":** drafts a note to the state agriculture office's official address (verified .gov rows only).
  It quotes the list row and the listing link. Only for law lists, never advice lists. The user sends it; the app never does.
- Demo state = Pennsylvania (verified address RA-plant@pa.gov). Presentation plan = SPEC section 8. Optional Graphify prize =
  SPEC section 9.

## Why it matters (sources opened Dec 17 2026)
- UMass Amherst / Frontiers in Ecology and the Environment (Aug 9 2021, Beaury et al.): 1,330 US nurseries, garden centers and online
  retailers checked; 61% of 1,285 plants identified as invasive were still for sale; 20 are illegal to grow or sell nationwide.
  https://www.umass.edu/news/article/invasive-plants-are-still-sale-garden-ornamentals-research-shows
- Follow-up Dec 2023 (UMass): nurseries could speed climate-driven spread of ~80 invasive species (builder re-opens + cites exactly):
  https://www.umass.edu/news/article/study-finds-plant-nurseries-are-exacerbating-climate-driven-spread-80-invasive-species
- Look-alike check (Devpost search "invasive plants nursery", Dec 17): 0 matching projects. Many photo plant-ID apps exist;
  this is different: it checks what you are about to BUY against the law and lists for your state.

## How it works (AI proposes, code decides, validator proves)
1. AI reads messy plant names (common names, cultivars, typos, "Burning Bush 'Compactus'") → proposes a scientific name.
2. Code matches it to USDA PLANTS accepted symbol + synonyms (exact table lookup). No match → "Can't tell".
3. Code checks the official lists for the user's state: Federal Noxious Weed list (USDA APHIS), state noxious weed lists
   (USDA PLANTS state noxious lists + state ag dept pages), plus state invasive-plant council lists (labelled "invasive list",
   not "illegal"). Words follow the kind: "illegal to sell" only when on a legal noxious list.
4. Native swaps: native to that state per USDA PLANTS, same growth form/sun need (code filter), AI only writes the one-line why.
5. Validator: 200 hand-made tricky names with known answers (synonyms, cultivars, look-alike common names) → score shown on /method.
6. Audit: crawl public catalog pages of ~10–20 online plant sellers that ship to many states (robots.txt honored, slow, cached),
   count listings that are on a noxious list in some state they ship to. Headline number computed from data, never typed.

## Judges (4 x 25%) → what each gets
Creativity: buy-side law check, not another plant ID app. Technical: name resolution + legal lists + crawl + validator score.
Impact & Sustainability: invasives cost money + native habitat; one real number from the audit. Design: calm, big type, 375px first.

## Lanes (Claude Code only, Ultra) — ck1 lead/site (port 3050), ck2 data (_data/cracklehacks/data), ck3 audit crawler +
name resolver test (_data/cracklehacks/audit). Repo: https://github.com/Vedu-2011/bad-seed (PUBLIC since Dec 22, 2026; use this link on Devpost).
## Schedule (PT)
- Sun Dec 20 8:15 AM: start (NOT before). Day-1 jobs = queue/_paused/ck1..ck3. Start steps: queue/_paused/CK-START.md.
- Dec 20–23: core working end to end + audit number. Dec 24–26: holidays, light rounds (mock judges, fixes).
- Mon Dec 28: feature freeze 8 PM. Tue Dec 29: video (his own voice only, no AI voices, Vedhanth Dec 22), Devpost, repo public (his OK), merge on "merge".
- Submit target Tue Dec 29 6 PM. Hard deadline Wed Dec 30 2:00 PM PT.
## Vedhanth must do
Tap lock. Say "public" for the repo before submitting. Watch/approve the video. Submit on Devpost himself (or say "submit").

## Experts (after lock)
Planner finds 5–8 experts from official pages (CrackleHacks: invasive-plant researchers e.g. the UMass study authors, state invasive councils; InnovArt: museum provenance researchers, restitution scholars) and drafts emails with parents CC. Nothing is sent without his "send".

## Research-grade goal (Vedhanth, Dec 17 8:20 PM PT)
Build it so the authors of the nursery studies would want to work with him: downloadable audit dataset + codebook + how to cite, /method as a
short paper (resolver accuracy on held-out names, crawl coverage, hand-check rate), /questions page (e.g. which invasives ship into
states that ban them; does e-commerce differ from garden centers), and every email offers the data. Round-2 jobs (after day 1) add this.
