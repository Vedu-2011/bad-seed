# AUTOPLAN — CrackleHacks 2026 (written Sat Dec 19 2026 ~6:30 PM PT by the planner, thread "Auto-plan every new hackathon")
Template: _coord/autoplan/TEMPLATE.md. Details already built: PLAN.md, prep/SPEC.md (screens, extension, actions, presentation),
prep/TESTCASES.md, prep/STATE-LISTS-VERIFIED.csv, prep/SELLERS.md, prep/NAMES.md, prep/JUDGES.md, prep/COPY.md.

## 0. Verdict
LOCKED IDEA (planner, Dec 19 6:30 PM PT, Vedhanth asked the planner to lock confidently): **Bad Seed** — a Chrome extension that
flags plants that are banned or invasive in your state right on the shop page, then fixes your cart with native swaps and drafts
the report to the state plant office. Web app = paste-a-list + demo shop + method + seller audit.
Confidence: HIGH for a top-11 finish (1st + 10 honorable mentions among 55 registrants), good odds for 1st. Why:
1. Open lane. Devpost search Dec 19: every invasive-plant project is photo ID/sighting reports (EcoWatch, InvAIsive Trace, EcoScan,
   119 hits for "invasive plant"); 0 hits for "invasive plants for sale" and 0 for "invasive plant chrome extension". Buy-side +
   state law is new. Plant-theme winners elsewhere were plant-care/ID/crop apps (PlantMD Hack the Blight, Nature's Blueprint).
2. It scores on all four 25% lines: Creativity (extension on real shop pages, state-by-state law), Technical (name resolver +
   USDA/state lists + validator vs exact-match baseline), Impact & Sustainability (61% of 1,285 invasive plants still sold,
   Beaury et al. 2021; native swaps), Design (designed cards, calm UI). The judges are tech execs; an extension demo is tangible.
3. Head start no rival has: verified state lists, seller list, 40+ test cases, spec, copy and ~11 expert emails already done
   (docs only, no code before Sun 8:15 AM — rule kept).
Status: LOCKED. Build starts Sun Dec 20 8:15 AM PT (queue/_paused/CK-START.md).

## 1. The event (read live on cracklehacks.devpost.com, logged in, Dec 19 2026 ~6:15 PM PT)
- Dec 20–30 2026, online, high school only, solo OK, teams ≤4. Must be developed Dec 20–30 (submissions open Sun 8:15 AM PT,
  close Wed Dec 30 2:00 PM PT per RULES.md schedule). Registered: yes. 55 participants (sidebar, Dec 19).
- Theme: Plants — "incorporates plants in a meaningful or creative way". Any tech; credit third-party material.
- Submit: name, description (purpose, inspiration, function, theme link), accessible repo, ~2–3 min demo video, images, tech list.
- Rubric 4 x 25%: Creativity & Innovation · Technical Implementation · Impact & Sustainability (real-world use, environmental
  benefit, theme, long-term impact) · Design & Presentation (usability, visuals, how well you explain problem/solution/tech/impact).
- Prizes: 1st = $20 Amazon card; 10 honorable mentions = free .xyz domain; Best Use of Graphify (1 month Pro + swag) — optional.
- No AI-use limit on the page → AI voiceover allowed by the event, but Vedhanth's rule (Dec 22 2026): no AI voices, his own voice only.

## 2. Judges + organizers
- Judges (Devpost): Dinesh Sinnathamby CIO, Roy Lu CTO, Richard Liu COO, Affan Nadeem CFO — all "@ Hyperlattice".
- Organizer: Devpost org "Hyperlattice"; manager contact is a personal Gmail (Dinesh). Devpost API search: CrackleHacks is
  Hyperlattice's ONLY event (first edition). hyperlattice.com is a for-sale domain (prep/JUDGES.md). Web search Dec 18 + Dec 19:
  no public profiles for the four names tied to Hyperlattice. Read: very likely a small student-run group, first event.
- What this panel rewards (inferred from titles + rubric, not from their work): a demo that obviously works in seconds, clean
  design, a clear "why it matters" number, and visible tech depth (architecture diagram, test score). Don't over-index on ecology
  jargon. Never claim anything about the judges personally.

## 3. Past winners
- No past CrackleHacks (ws6 + Devpost API, Dec 19). Look-alike plant events (Devpost galleries read Dec 19):
  PlantMD Hack the Blight 2025 winners = GeoCrop Guessr game, Plant_Care, Plantbook (plant-disease help); 1st Nature's Blueprint
  Ideathon 2026 (106 reg.) winners = bio-inspired climate/soil/irrigation ideas (PhloSync, Mycora, RootNet AI, Greenlight).
- Field level: beginner-friendly, mostly plant ID / care / farming / games. A shipped extension + real law data + a measured
  score will stand out. Open lane confirmed (1.11).

## 4. Ideas considered → scored (0–2 each, 10 rows, max 20)
| Idea | Score | Why not / why |
|---|---|---|
| **Bad Seed** (buy-side banned/invasive check, extension, fix cart, report) | 18 | Open lane, acts for user, real gov data, research upside (Beaury/Bradley line of work). |
| Plant ID + care app | 8 | 3+ past winners already, crowded (fails 1.11). |
| Native-garden planner | 11 | Flower Power on Devpost already plans gardens; no law hook, weaker number. |
| Crop disease photo doctor | 9 | Many clones (AgriScan, Conuco, CropWise). |
| Urban tree-canopy heat map | 13 | Good data, but shows info, doesn't act; less "plants" for a judge. |

## 5. The locked idea (full spec: prep/SPEC.md; this is the summary)
- Opener: "Researchers found 61% of the invasive plants they looked for still on sale at 1,330 US sellers (Beaury et al. 2021)."
  + a person: a Pennsylvania gardener adding a burning bush (banned in PA) to an online cart. Ask Vedhanth for his own line.
- Action: "Fix my cart" (native cart with find-it links) + "Report this listing" (draft to the state's official .gov address; user sends).
- Form: Chrome extension first (matching on device), web app backup with /demo-shop so judges need no install.
- How: AI proposes the scientific name → code matches USDA PLANTS + synonyms → code checks Federal + state noxious lists and state
  invasive lists (+ neighboring states, Bradley's advice; RISCC database credited) → native swaps by code filter → "can't tell" when
  unsure. Validator: held-out tricky names vs exact-match baseline, score on /method.
- Headline number: seller audit (share of listings at N online sellers that are regulated in at least one state they ship to),
  computed from data, never typed.
- Name: **Bad Seed** (NAMES.md #1; Devpost search Dec 19: no project by that name). Tagline (SPEC P1 option B, 12 words):
  "My extension catches banned plants before you buy, then swaps in natives."

## 6. Presentation plan — prep/SPEC.md section 8 (P1–P7) is the plan. Must-haves: 12 designed cards (card 1 = extension flagging a
plant on a shop page = thumbnail), video hook ≤5 s with the flag on screen, result (validator vs baseline) by 15 s, his own voice (no AI voice),
captions; write-up opens with "plants" + person + number, then Try-it-in-60-seconds box, judge's map, results table,
"What experts told me, and what I changed". Optional Graphify prize only if it does a real job (SPEC section 9).

## 7. Expert outreach plan — target 17 total, 3 waves (LEDGER.md is the record)
- Wave 1 DONE (Dec 17–19, ~11): Beaury (NYBG), Bradley (UMass; replied with RISCC + neighbor-states advice), Cal-IPC, WA weed
  board, Oregon ODA, Renz (Wisconsin, OOO to Dec 27), Enloe (Florida, back Jan 4), UF Wilson + Flory, Cornell. 
- Wave 2 = live link day (~Wed Dec 23), 6 new, ck3 finds official addresses: Penn State Extension invasive-plant specialist;
  PA Dept of Agriculture noxious weed / controlled plant program (demo state); National Plant Board (state plant regulators);
  Mid-Atlantic Invasive Plant Council; one RISCC regional network coordinator (not Bradley again); one researcher on online
  plant trade (find a paper on e-commerce sale of invasive plants; only if a real paper exists). Each gets the link + one question.
- Wave 3 = results (Dec 28): send the audit number + dataset to everyone who replied; thank-you + quote-permission ask.
- Follow-ups per LEDGER rule (10 days, holiday ones Tue Jan 5).

## 8. Research-paper path
- What the build produces: a dated dataset of online plant listings × state regulated lists (which regulated plants are sold
  into states that ban them), plus a name-resolver accuracy test. Bradley + Beaury's work (Beaury et al. 2021; RISCC) is
  the direct line — e-commerce is the gap their nursery study flags.
- Ask (wave 3 + Jan 5 follow-up, to whoever engaged): "Would you be open to advising a short write-up of this audit?" Offer the
  data + codebook + method page.
- Venues to check before naming (author rules not yet read): Journal of Emerging Investigators (student research), a short
  communication/data note in an invasion-ecology journal, RISCC management-challenge style brief. Planner checks rules first.
- After Jan 4 results: draft 4-page write-up (ia9-style lane) → expert comments → submit.

## 9. Build schedule (PT) — PLAN.md schedule stands
Sun Dec 20 8:15 AM start ck1 (lead/extension+site), ck2 (data), ck3 (audit + resolver tests) · Dec 20–23 core end to end + audit
number + G2 · Dec 23 live link + wave 2 emails · Dec 24–26 light rounds (mock judges, fixes) · Mon Dec 28 8 PM freeze ·
Tue Dec 29 video (his own voice), Devpost, repo public (his OK), G3 + P gate · submit target Tue Dec 29 6 PM · hard close Wed Dec 30 2 PM.

## 10. Needs Vedhanth
His own one-line story (a plant his family bought?) · say "public" for the repo before submit · watch the video · submit (or say "submit").
