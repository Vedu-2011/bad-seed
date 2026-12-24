> Old plan; [RECORDING-SCRIPT.md](../story/RECORDING-SCRIPT.md) is current.
# CrackleHacks — screen-by-screen spec (ia8, job 030, written Dec 19 2026, docs only)
Read with: PLAN.md (the idea), PREP.md (design direction), COPY.md (every word on screen, by id), TESTCASES.md (40 inputs with
expected answers). The app name is NOT locked (NAMES.md top pick: "Bad Seed"). This spec writes **[App]** wherever the name goes.
Nothing here is code. ck1 builds the screens, ck2 the data, ck3 the audit and name resolver (PLAN.md lanes).

> **Job 040 update (ia8, Dec 19 2026 — winner gate rows 1.2 + 1.5, `_coord/winner-study/gates/CrackleHacks.md`):**
> - **The main form is now a Chrome extension** (section 1A). While you shop, it flags listed plants on the product page and shows the swap.
> - **The web app is the backup**: paste a list (S1–S5) plus `/method` (S7) and the audit (S6). Both use the SAME data files and the
>   SAME verdict function (section 2), so their answers can never disagree.
> - **Two actions finish the job** (section 3A): **"Fix my cart"** builds a swapped native cart with links where to buy each plant.
>   **"Report this listing"** drafts a note to the state agriculture office's official address and quotes the list row. The user
>   sends it; the app never sends anything.
> - New sections: 1A extension · 3A actions · 5 judge path (rewritten, extension first) · 8 presentation plan (P rows) ·
>   9 optional Graphify prize · 7 open questions (new items 5–9). Sections 2, 3, 4 and 6 still apply to both forms.

## 0. Rules this spec follows (from ck-rules.md + CLAUDE.md)
- Words follow the list kind. The verdict ladder (section 2) is the single source for every label.
- AI only proposes a scientific name. Code decides the match and the verdict. No match = "Can't tell".
- Every number on screen comes from a data file at build time, with source and year next to it. No typed statistics.
- Design: 375 px first, readable at 1920 px on a projector. Warm paper background, deep green + one accent, big type.
  **No gray hairline borders** anywhere: separate things with space, tinted backgrounds and soft shadows.
  Verdicts are always words (plus an icon shape); color is never the only signal.
- Plain human wording. "I", not "we", in all copy. Friendly errors, never a stack trace or a blank screen.

## 1A. Main form — the Chrome extension (job 040)

**One line:** you open a plant's page at an online shop, and a small card on the page tells you if that plant is listed in your
state. If it is, the card shows what to plant instead, plus the two action buttons.

### How it works (AI proposes, code decides — same rule as the web app)
1. **Find the plant name on the page.** The extension uses only generic signals, no per-shop code: schema.org `Product` JSON-LD
   `name` → `og:title` → the page's first `h1`. It strips sizes, pot sizes, prices and pack counts ("3 Gal.", "#2 container",
   "Pack of 3") using the same cleaner the paste box uses. No real shop names go in code or test fixtures (CLAUDE.md rule 8).
   Tests use made-up shop pages.
2. **Match it on the device.** The extension bundles `names.json`, `listings.json` and `lists.json` (section 4) and runs the
   same exact-match + verdict function the web app uses. **Your browsing never leaves your computer for the basic check.**
3. **No exact match?** The card shows "Can't tell" and a button "Ask [App] to read this name". Only on that click does the
   extension send the cleaned plant name (never the URL or the page) to the web app's name API. The API returns a proposal, and
   code then checks it against `names.json` as usual.
4. **State:** picked once in the popup (the same 50 + DC list as S2) and saved with `chrome.storage.local`. No location lookup.

### What the user sees
| # | Piece | What it shows | Empty / error state |
|---|---|---|---|
| X1 | **Page card** (content script, bottom-right; on narrow windows it becomes a bottom bar) | Plant name as read ("I read this as *Euonymus alatus*") · verdict chip (section 2 ladder, same words as COPY V-*) · one-line reason + source · buttons **Native swaps**, **Fix my cart**, **Report this listing** (each only when its rule in 3A allows). A "×" hides it for that page. | No plant name found → no card at all (never a blank card). NL → a small, quiet chip that collapses after 4 s. CT → COPY X-6. |
| X2 | **Toolbar badge** | Count of flagged plants on this tab, e.g. "1". The badge is red only for BAN/LAW; other rungs show no badge. The color always comes with the number. | No flags → no badge. |
| X3 | **Popup** (click the toolbar icon) | State picker · "Plants on pages you opened today" list (COPY X-8; every plant page this browser session, flagged or not: name, rung, shop domain, time) · "Fix my cart" for the whole list · links "Check a list instead" (web app `/`) and "How it works" (`/method`). | No state yet → state picker first (COPY E-6). No plant pages yet → COPY X-9. |
| X4 | **Swap panel** (opens from X1) | 3–5 native swaps for this state (S5 rules: code picks the plants, AI only writes the one-line why, marked "written with AI"). | COPY W-4. |
| X5 | **Install / about page** on the web app: `/extension` | What it does in 3 steps, a screenshot, "Add to Chrome" (store link if approved, otherwise the zip + 4-step "Load unpacked" guide), and the privacy line (COPY X-12). | — |
| X6 | **Demo shop** on the web app: `/demo-shop` | A clearly fake, made-up shop page ("Demo Garden Shop — not a real store") with 6 product pages built from TESTCASES plants. Judges who don't want to install anything see the same card there. It runs the SAME content-script code bundled as a normal script. | — |

### Permissions and privacy (judges are tech execs, so show this on `/extension`)
- Manifest V3. Permissions: `storage`, `activeTab`, `scripting`. Host access is **optional and asked per shop**: the first time
  on a shop, the popup asks "Check plant pages on {domain}?" No blanket `<all_urls>` at install.
- It reads only the page the user already opened, in their own browser. It does not crawl, open other pages, click, add to cart
  or store page content. The session list (X3) keeps plant name + domain + time only, in `chrome.storage.session` on the device, so it is cleared when the browser closes.
- **Shop Terms (my private shop-terms notes):** several shops ban robots and scrapers. An extension that reads the one page the person is viewing
  is not a crawler, but this is a judgment call → open question 5. The extension must never auto-browse or automate a shop page.
- Store review can take days. Ship the zip on day 1 and submit to the Chrome Web Store as unlisted on day 2 (open question 6).
  The demo never depends on store approval: the X6 demo shop and the unpacked zip are always the fallback.

### Where it lives (for ck lanes)
`extension/` folder in the same repo (Vite or plain TS build → `extension/dist`, zipped by a script). Shared logic (cleaner,
matcher, verdict function, copy strings) lives in one shared folder used by both the web app and the extension. Never copy logic
between them. Tests: the TESTCASES table runs against the shared verdict function once. The page-name cases (TESTCASES section
"Extension") run against the name finder with saved made-up HTML fixtures.

## 1. Screens and routes (proposal; ck1 may rename routes, not remove screens)

| # | Screen | Route | Job in one line |
|---|---|---|---|
| S1 | Check (paste + state) | `/` | Paste a plant list, pick a state, press Check |
| S2 | State picker | part of `/` (sheet on phone, dropdown on desktop) + `/states` coverage page | Choose a state; see which lists I have for it |
| S3 | Results | `/check` (state + list in the URL or saved in the page) | One card per plant, verdict in words, source for each |
| S4 | Plant detail | expands inside S3 (and `/plant/[symbol]?state=XX` for sharing) | Every list that names this plant in this state, with the line it is on |
| S5 | Native swaps | panel inside S4 + `/swaps?state=XX&for=[symbol]` | Native plants for this state that do the same job |
| S6 | Shop audit | `/audit` | How many listings at online plant shops are on a ban list somewhere they ship |
| S7 | About / Method | `/method` | How it works, every list with its date, test score, limits, sources, expert feedback |
| S8 | Not found / error | `not-found`, `error` | Friendly way back |
| S9 | Fixed cart (job 040) | `/cart?state=XX&p=[symbols]` (also opened from the extension) | The swapped native cart with where-to-buy links (3A) |
| S10 | Report draft (job 040) | sheet inside S3/S4 + extension X1 | The drafted note to the state office, ready to send (3A) |
| X5/X6 | Extension page + demo shop | `/extension`, `/demo-shop` | Install the extension, or try it on a fake shop |

Top bar on every page: [App] wordmark (left) · "Get the extension" (primary pill) · "Check plants" · "Shop audit" · "How it works"
(right; on phone, a menu button). Job 040: S1's first screen gets a one-line extension strip above the paste box (COPY H-0) so a
judge sees the main form in 5 seconds.
Footer: "Lists checked on <date from data>" · link to /method#sources · "Not legal advice" line (COPY F-3).

## 2. The verdict ladder (one place; S3, S4, S6 and tests all use it)

Each plant gets one **headline verdict per state** = the highest rung that applies. The detail (S4) lists every rung that applies.

| Rung | Code (tests) | Chip text (COPY V-*) | When | Icon shape |
|---|---|---|---|---|
| 1 | BAN | "Banned from sale in {State}" | The list's own law text says it may not be sold, and that sentence is in our data (see TESTCASES "Law text read") | octagon |
| 2 | LAW | "On {State}'s noxious weed list" | On a state or federal legal noxious list, but we have not read a sentence that bans its sale | triangle |
| 3 | VAR | "Depends on the variety" | The legal list names only some cultivars, or exempts some (WA English ivy, FL Chinese privet, PA barberry) | split circle |
| 4 | REG | "Allowed in {State}, with rules" | Legal to sell, but regulated (New York "Regulated": can't be planted in the wild) | half-filled square |
| 5 | ADV | "On {State}'s invasive plant list" + small "advice, not a law" | Only on a council / advisory list (Cal-IPC, FISC, OIPC, PISC) | leaf with mark |
| 6 | NL | "Not on any list I check for {State}" | Matched to a real plant, on none of the lists for that state | plain circle |
| 7 | CT | "Can't tell" | Name did not match one accepted plant, or matched more than one | question mark |

Federal list: if the plant is on 7 CFR 360.200, add a second chip "On the federal noxious weed list" in every state.
Never say "illegal" for rungs 4–7. Never say "safe" or "OK to plant" for rung 6 (the plant can still be non-native or weedy).
Lists that a state has but I did not load show as a note under the verdict: "I don't have {list} yet" (COPY R-9).

## 3. Screens in detail

### S1 — Check (`/`)
Shows, top to bottom (phone):
1. Headline + one-line subhead (COPY H-1, H-2).
2. **State picker** (S2), prefilled from the last choice (saved on the device only; no location lookup by default).
3. **Plant list box**, styled like a long paper receipt on a tinted panel (no border line; soft shadow). Placeholder COPY H-4.
   Accepts: one plant per line, commas, a pasted cart (prices, sizes and quantities are ignored), up to 50 lines.
4. Sample buttons (COPY H-6): "Try a garden-center cart", "Try a nursery wish list", "Try tricky names". Each fills the box.
5. Big primary button "Check my plants" (disabled until there is a state and at least one line).
6. Small line under the button: "I check names against official lists. I don't look at photos." (COPY H-8)
7. A short three-step "how it works" strip (COPY H-9..H-11) and a link to /audit with the headline number **only if** the audit
   data file exists (COPY H-12). If no audit file: hide the link (do not show a placeholder number).

Desktop (≥1024 px): box on the left 60%, state picker + samples + button on the right; same order for screen readers.

States:
- Empty: button disabled, helper COPY H-5.
- Too many lines (>50): keep the first 50, note COPY E-2.
- Only junk (prices, blank lines): COPY E-3 inline, no request sent.
- Server or AI down: names still go through the exact-match table; anything that needed AI becomes "Can't tell" with COPY E-5.
  Never a blank page.
- Loading: the button says "Checking 12 plants…"; results stream into S3 card by card (skeleton cards, no spinner-only screen).

### S2 — State picker (+ `/states`)
- Phone: tapping opens a bottom sheet with a search field and all 50 states + DC, alphabetical. Desktop: searchable dropdown.
- Each state row shows a coverage tag (COPY S-2): "Law + invasive list", "Law list only", "Invasive list only", "No lists yet".
  Coverage comes from the data (STATE-LISTS-VERIFIED.csv → ck2 data). States with nothing loaded can still be picked; results then
  show only the federal list and COPY R-10.
- `/states`: one card per state: lists loaded (name, kind word "Law" / "Advice", date printed on the list, link), lists I know
  exist but did not load, and blocked lists (e.g. Arizona, Massachusetts were blocked to my fetcher on Dec 18 — say so plainly).

### S3 — Results (`/check`)
Top: **summary sentence** computed from the cards (COPY R-1), e.g. "3 of 12 plants are banned from sale in Ohio. 2 more are on
Ohio's invasive list." Then a count strip with one tinted pill per rung that has at least one plant (words + number).
Then a button row: "Change state" · "Edit list" · "Copy results" (plain text with sources) · "Print".

**Plant card** (one per input line, in the order typed; option to sort "worst first"):
- What they typed, as typed (small, gray-free muted ink color), then the matched plant: common name + *scientific name* (big).
- If the AI changed the name: "I read this as **Euonymus alatus** (burning bush)." + "Not right?" link (COPY R-4).
- Headline verdict chip (rung from section 2) + federal chip if any.
- One-line reason with the source: e.g. "Ohio rule 901:5-30-01 lists it. The list is dated Feb 13, 2023." (COPY R-5)
- Buttons: "See the sources" (opens S4) · "Native swaps" (opens S5; shown only for rungs 1–5).
- Cultivar typed but list is species-level: note COPY R-6 ("The list covers the whole species, so 'Compactus' counts too").
- Can't tell card: shows the typed text, COPY R-7, up to 3 "Did you mean" buttons (only names from the USDA table, never AI-made),
  and a "Type the scientific name" field.
Empty / edge states:
- All plants rung 6: COPY R-8 (no confetti; explain that "not listed" is not "native").
- State has no lists: COPY R-10 at the top, federal check still runs.
- Duplicate lines: merge, show "×2".

### S4 — Plant detail (expand / `/plant/[symbol]?state=XX`)
- Name block: common names, scientific name, USDA symbol, synonyms the lists use (e.g. "Pennsylvania lists it as *Pueraria lobata*").
- **"Where it is listed in {State}"**: one row per list hit, each on its own tinted panel:
  list name · kind word ("Law" or "Advice") · the class or rating as printed (e.g. "Class B", "Category I", "Cal-IPC: High",
  "Prohibited") · date printed on the list (or "No date printed") · the date I checked it · "Open the official list" link.
  If the law text about selling was read: show it as a short quote (≤ 25 words) with its citation.
- **"Other states"**: compact grid of all states with the headline rung word (this is what the judges will screenshot).
- **"What I'm not sure about"**: anything from TESTCASES "notes" that applies (variety exemptions, old list dates, blocked lists).

### S5 — Native swaps
- Heading COPY W-1 ("Plant this instead in {State}").
- 3–5 cards: common + scientific name, a one-line "why it's a good swap" (AI-written, cached, shown with a small "written with AI"
  tag), and facts from data: growth form, sun, height range, native to {State} per USDA PLANTS.
- Filter is code: same growth habit + sun need, native to the state per USDA PLANTS. AI never picks the plants.
- Empty: COPY W-4 ("I couldn't find a native match for this one in {State}") + link to the state's native plant society if in data.
- Never suggest a plant that is itself on any list for that state (test: swaps for burning bush in PA must not include
  Japanese barberry, Euonymus fortunei, etc.).

### S6 — Shop audit (`/audit`)
Only built from the audit data file; every number below is computed, with "checked on" dates.
1. Headline sentence COPY A-1, e.g. "{N} of {M} plant listings I checked at {K} online shops were on a ban list in at least one state
   they ship to." (numbers from data).
2. "How I checked" (COPY A-3): which shops, how many pages, the date range, robots.txt + Terms respected. **Per my private shop-terms notes only
   one shop was clearly OK to read automatically on Dec 18; 4 of 10 shops' Terms forbid bots.** The page must say which shops
   were read by program, which by hand, and which were skipped because their Terms say no (COPY A-4). Never name a shop as
   "breaking the law": a listing on a ban list is not proof a shop ships it into that state (many shops block by ZIP). Say that (COPY A-6).
3. Table (cards on phone): shop · listings checked · listings on any state ban list · how many of those the shop says it won't
   ship to banned states (only if the shop publishes it).
4. "The plants I saw most" — top 10 plants by number of shops, with their worst rung.
5. Download: CSV + codebook + "how to cite" (PLAN.md research-grade goal). Related work: Beaury et al. 2021; Tavarez et al. (in
   review) — "I am not the first to look at this" (COPY A-8).
Empty state (no audit file yet): the route shows COPY A-9 and is not linked from S1.

### S7 — About / Method (`/method`)
Sections: Why this exists (UMass 2021 study, cited with link) · How a name becomes a verdict (4 steps, diagram allowed) · The verdict
ladder table (section 2, words only) · Every list I use (table from data: state, list, kind, date printed, date checked, link) ·
Lists I couldn't get (blocked / none found, from the CSV) · How well the name reader works (validator score from data: correct /
total on held-out names, with the date) · Limits (COPY M-limits) · What experts told me, and what I changed (EXPERT FEEDBACK RULE;
empty state COPY M-9 until there is feedback; quote by name only with written permission) · Sources + Built with (Claude Code, any
Claude model, libraries).

### S8 — Not found / error
COPY E-8 / E-9 with a button back to "Check plants". Never show a stack trace.

## 3A. The two actions (job 040 — gate row 1.2 "acts for the user")

### A1 — "Fix my cart" → S9 `/cart`
**Done when:** one click turns a cart with flagged plants into a new list where each flagged plant is replaced by a native swap
for the user's state. Each swap comes with real links where to buy it, plus Copy / Print / Share buttons.
- **Where the button is:** extension X1 (one plant) and X3 popup (all plant pages opened this session). In the web app, the S3
  results top row ("Fix my cart", shown when at least one plant is rung 1–5).
- **What it builds:** one row per input plant, in order. Rung 1–5 plants get a **swap row**: crossed-out original → the top S5
  swap, with "Other choices" (the next 2 swaps). Rung 6–7 plants stay as they are, marked "kept" (CT gets "check this one yourself").
  The summary line counts swaps (COPY C-2).
- **Seller links (no crawling, links only):** for each swap, up to 3 "Find it" links from `native-sources.json` (section 4):
  1. **The same shop's own search** for the swap's name, only if the extension saw a search form on that shop (it reads the form's
     action URL from the page the user opened; it never opens it by itself). Label: "Search {domain} for it".
  2. **The state's native plant society nursery finder** or the state's own native-plant sellers list (one URL per state, checked
     by hand, with the date checked).
  3. **A national native-plant finder** if ck2 finds a good one with Terms that allow linking. Otherwise leave it out.
  No affiliate links, no prices, no stock claims. Say "may carry it", never "in stock".
- **The app does not change the shop's real cart.** Automating a shop's cart would mean a bot acting on the shop's site (my private shop-terms notes).
  Fixed cart outputs: **Copy list** (plain text with links), **Print**, **Share link** (`/cart?...` URL, no account, nothing stored).
- **Rules:** a swap must not be on ANY list for that state (S5 rule, tested). If there's no swap for a plant, show COPY W-4 in that row.
  Never remove a plant from the list silently.

### A2 — "Report this listing" → S10 report draft
**Done when:** for a plant on a state LAW list, one click shows a ready-to-send note to that state agriculture office's official
address. The note quotes the exact list row and the listing link. The user sends it from their own email (mailto link +
"Copy text"). The app never sends, stores or forwards it.
- **When it's offered:** only rungs **BAN** and **LAW**, and **VAR** only when the typed or page cultivar is a named listed one.
  **Never** for REG, ADV, NL or CT: an advice list is not a law, so a report would be unfair to the shop.
  Also only if `report-contacts.json` has a **verified** row for that state. Otherwise the button is replaced by COPY P-9.
- **Which state:** the user's chosen state (the place the plant would be shipped to). The note says this plainly.
- **Draft contents (COPY P-3, fixed template, code fills the blanks; AI writes nothing here):**
  To: {official address} · Subject: "Plant listing that may be on {State}'s {list name}" · Body: plant (common + scientific) ·
  listing URL + shop domain + date and time seen · the list row quoted: list name, "Listed as {class as printed}", citation,
  date printed on the list, link · the fairness line (COPY P-5: "I don't know whether this shop actually ships this plant to {State}")
  · a blank "Your name (optional)" line. No personal data is filled in by the app.
- **Web app version:** on S3/S4 cards with BAN/LAW, "Report a listing" opens S10 with a field "Paste the shop link" (required,
  must be an http(s) URL).
- **Official addresses: `report-contacts.json`**, one row per state: agency, program, email and/or postal address, the official
  .gov page where it is printed, the exact line seen, and the date checked. A row is **verified** only when a person (or ck2) saw
  the address on the agency's own .gov page. Checked by ia8 on Dec 19 2026:
  | State | Address | Where I saw it | Status |
  |---|---|---|---|
  | PA | RA-plant@pa.gov (program mailbox; use the mailbox, don't name the staff member in copy) | pa.gov PDA "Noxious Weeds and Controlled Plants" page, Contact block (https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants) | **verified** (raw HTML read Dec 19) |
  | OH | Ohio Department of Agriculture, Division of Plant Health, 8995 East Main Street, Reynoldsburg, Ohio 43068 (postal) | OAC 901:5-30-02(E)(4), codes.ohio.gov PDF dated 2024-06-10. The rule prints it as the Division's mailing address (in the paragraph about meeting notices, the same rule chapter as the invasive plant list) | **verified address, postal only**. It's not a named "report" address, so prefer the email once ck2 confirms it |
  | OH | plantpest@agri.ohio.gov (email) | Only seen in search snippets of an OSU news post + a National Plant Board summary. agri.ohio.gov pages are JavaScript-only, so curl got an empty shell | **UNV**: ck2 opens agri.ohio.gov in a real browser on Dec 20 |
  | CA, TX, NY, WA, FL + others | — | not checked | ck2 fills these from each agency's own page. Until then the button shows COPY P-9 for that state |
  The 60-second demo uses **PA** (verified email), so the report step works live.

## 4. Data each screen needs (for ck2)
- `lists.json`: one row per list (state, kind LAW/ADV, name, url, date printed, date checked, sale-ban text + citation if read).
- `listings.json`: one row per plant per list (USDA symbol, name as printed on the list, class/rating as printed, cultivar scope
  "all" / "only:<cultivars>" / "except:<cultivars>", condition text e.g. Ohio bamboo "when it has spread").
- `names.json`: USDA PLANTS accepted symbols + synonyms + common names (exact lookup table).
- `natives.json`: per state, native plants with habit + sun (USDA PLANTS), for S5.
- `audit/*.json` + `validator.json`: S6 and S7 numbers.
- `report-contacts.json` (job 040): per state: agency, program, email, postal, source URL (.gov), line seen, date checked, status
  verified/UNV. Only verified rows turn on A2.
- `native-sources.json` (job 040): per state: native plant society nursery finder or state native-plant sellers URL, checked date.
  Plus optional national finder(s). Links only.
- The extension bundles names/listings/lists (+ natives for X4) at build time. The bundle stamps its "lists checked on" date and
  shows it in X3, so a stale extension says so.
The verdict for (plant, state) = pure function of these files. TESTCASES.md is its test table.

## 5. 60-second judge path (the demo) — rewritten for job 040, extension first
Practise with a timer. Each step names the criterion it scores. State = **Pennsylvania** (verified report address, see 3A).
Live demo runs on `/demo-shop` (made-up shop, so no real shop is named on screen) with the unpacked extension installed.
The video may show a real shop page only per open question 7.
| Time | Do | Say (short) | Criterion |
|---|---|---|---|
| 0–5 s | Demo-shop page "Burning Bush 'Compactus' – 3 Gal." is open. The X1 card slides in: **"Banned from sale in Pennsylvania"** | "This plant is banned in Pennsylvania. The shop page doesn't tell you. My extension does." | Impact (hook) |
| 5–15 s | Point at the card: "I read this as *Euonymus alatus*" · source line (PA noxious weed list, Class B, date) | "It reads the plant name on the page, matches it to one scientific name, and checks my state's official list. Every answer links to the law." | Technical |
| 15–25 s | Open popup → switch state to Ohio → same page → chip becomes "On Ohio's invasive plant list — advice, not a law" | "Same plant, different state, different answer. I only say 'banned' when the law says so." | Creativity |
| 25–33 s | Back to PA. Open the Callery pear page ("Cleveland Select") → second flag. Click **Fix my cart** | — | Design |
| 33–43 s | S9 fixed cart: burning bush → native swap, Callery pear → native swap, each with "Find it" links | "One click, and my cart is native plants instead, with where to buy each one." | Impact & Sustainability (action 1) |
| 43–52 s | Back on burning bush → **Report this listing** → S10 draft to RA-plant@pa.gov with the list row quoted → "Open in my email" | "And if a shop lists a banned plant, it drafts the note to the state's plant office for me. I send it, not the app." | Impact (action 2) |
| 52–60 s | `/method`: validator score vs exact-name baseline + audit headline | "On names it never saw, it scores {X}%, versus {Y}% for plain name matching. And {N} of {M} shop listings I checked were on a ban list." | Technical (proof) |
PA facts: TESTCASES #14 (burning bush PA = BAN, L20 Class B; OH = ADV, L15) and #16 (Callery pear PA = BAN L20, OH = BAN L14).
Backup if the extension misbehaves: the X6 demo shop runs the same card as plain page script. Backup if wifi dies: the recorded video.

### 5b. Web-app backup path (old section 5, kept)
Practise with a timer. Each step names the criterion it scores.
| Time | Do | Say (short) | Criterion |
|---|---|---|---|
| 0–8 s | Open `/`, state = Ohio already chosen | "Garden centers still sell plants that their own state bans. I built a checker for what you're about to buy." | Impact |
| 8–15 s | Tap "Try a garden-center cart" (has: Burning Bush 'Compactus', Cleveland Select pear, purple coneflower, Japanese barberry, kudzu) → Check | — | Design |
| 15–28 s | Point at summary + cards: Callery pear "Banned from sale in Ohio" (rule 901:5-30-01; its grace period ended Jan 7 2023); burning bush "On Ohio's invasive list — advice, not a law"; coneflower "Not on any list I check" | "Look: the wording changes with the kind of list. I only say 'banned' when the law says it." | Technical |
| 28–38 s | Switch state to Pennsylvania (same cart) | "Same burning bush: in Pennsylvania it IS banned. The law differs by state, so it has to check yours." | Creativity |
| 38–46 s | Open burning bush → Native swaps | "And here's what to plant instead, native to Pennsylvania." | Impact & Sustainability |
| 46–55 s | Open `/audit` headline | "I also checked online shops: {N} of {M} listings were on a ban list in a state they ship to." (number from the page) | Impact |
| 55–60 s | `/method` validator score | "Every list is linked and dated, and the name reader scores {X}% on names it never saw." | Technical |
Backup if wifi dies: the same flow in the recorded video; the sample carts work offline from cached data.
(Ohio/PA facts in this path are traced in TESTCASES #14, #16.)

## 6. Accessibility + layout checks (ck1 must pass)
- 375 px: no sideways scroll; chips wrap; tap targets ≥ 44 px. 1920 px: max text width ~70 characters; chips readable from 5 m.
- Chips: text contrast ≥ 4.5:1 on their tint; icon shapes differ per rung.
- Keyboard: paste box → state → Check → each card's buttons in order. Results announce "12 plants checked" to screen readers.
- No gray hairline borders (search the CSS for `border` 1px gray before merge).
- Extension (job 040): the X1 card uses Shadow DOM so shop CSS can't break it, and its CSS can't break the shop. It is reachable by
  keyboard (focusable, Esc closes). It never covers the shop's own "Add to cart" button (bottom-right, max 360 px wide, collapsible).
  It works at 1280 px and in a 400 px narrow window (bottom bar). Popup 360×560 px.

## 7. Open questions (also in the handoff and NEEDS-VEDHANTH.md)
1. App name (NAMES.md) — copy uses [App].
2. Ladder rung 1 vs 2: I only call a plant "Banned from sale" where I read the law sentence (TX, NY Prohibited, OH 901:5-30-01,
   PA noxious). CA, FL, WA, federal stay "On the noxious weed list" until ck2 reads their sale rules (CA Food & Ag Code, FL 5B-57,
   WA quarantine WAC 16-752, 7 CFR 360). Planner OK?
3. California CDFA "A/B/C rated" weeds that are NOT marked CCR 4500 (giant hogweed, yellow flag iris): I treat them as rung 2 with
   the words "California rates it a weed pest" (COPY V-2b). Alternative: rung 5. Planner pick.
4. The audit method after my private shop-terms notes (permission emails vs hand count vs only that one shop). S6 copy is written to work with
   any of the three.
5. (job 040) **Shop Terms vs the extension.** Several shops' Terms ban "robots, spiders, scrapers" (my private shop-terms notes). My reading: an
   extension that reads only the one page the person opened, in their own browser, with no crawling, clicking or storing, is a
   reading aid, not a robot. That is a judgment, not legal advice. Safest choice taken in this spec: optional per-shop permission,
   no automation, nothing stored. Planner/Vedhanth OK?
6. (job 040) **Chrome Web Store.** Publishing needs a developer account ($5 one-time fee, Google sign-in, his OK). The spec does
   not depend on it: zip + "Load unpacked" + `/demo-shop`. Ask Vedhanth whether to pay and submit as unlisted on day 2.
7. (job 040) **Real shop in the video hook?** The gate asks for "extension flags a plant on a real shop page". Showing a real shop
   with a banned-plant flag could read as accusing that shop. Safe default in this spec: the hook uses `/demo-shop`. If a real page is
   used: blur the logo and domain, add the fairness line (COPY A-6) on screen, and pick a shop whose Terms don't forbid this.
   Planner pick.
8. (job 040) **Ohio report email** is UNV (agri.ohio.gov is JavaScript-only for curl). PA is verified, and the demo uses PA.
9. (job 040) **Graphify prize** (section 9): do it (about 1–2 h, $0) or skip? My suggestion is to do it only if day-3 core is green.

## 8. Presentation plan (WINNER-PLAYBOOK P rows; G1 says P is planned, built from day 6)
Every number below is a placeholder filled from data at build time, never typed. "I", not "we".
| Row | Plan |
|---|---|
| 1.4 person + number | Opener: "61% of the invasive plants researchers looked for were still on sale (Beaury et al. 2021, 1,285 plants, 1,330 sellers)." + the person: a gardener in Pennsylvania who clicks "Add to cart" on a burning bush that their state bans. Better if Vedhanth has his own line (a plant his family bought): ask him. |
| P1 ★ tagline (≤15 words, verb + number) | Pick one. A: "Flags plants that are banned in your state, right on the shop page." (12) · B: "My extension catches banned plants before you buy, then swaps in natives." (12) · C: "Researchers found 61% of invasive plants still for sale. This flags them while you shop." (15; 61% = of 1,285 invasive plants checked, Beaury 2021; cite it in the write-up). Suggest B for the tagline, C for the first line. |
| P2 ★ gallery (designed cards, same style, big caption, 1 idea each) | 1 hook: X1 card on a shop page, caption "Banned in Pennsylvania. The shop won't tell you." · 2 same plant, Ohio vs PA side by side, "The law depends on your state" · 3 Fix my cart before/after, "One click: a native cart" · 4 Report draft, "It drafts the note to the state plant office" · 5 how it works diagram (page → name → USDA match → state list → words) · 6 proof: validator score vs exact-match baseline bar · 7 shop audit headline · 8 web app paste-a-list · 9 phone view of results · 10 privacy: "Your browsing stays on your computer" · 11 every list dated + linked (`/states`) · 12 expert line (only with permission). Card 1 = thumbnail. |
| P3 ★ video (2–3 min, my own voice or captions only, no AI voices) | 0–5 s hook = 5-step row 1 (card slides in on the shop page). 5–15 s the problem + the 61% number (on-screen caption + source). 15–60 s the 60-second path (section 5). 60–90 s how it works + the "AI proposes, code decides" line + privacy. 90–120 s proof: validator vs baseline, audit number, lists dated. 120–150 s why it matters (native habitat) + call to action ("Install it / try the demo shop at {url}"). Captions on, zoom on every number, music bed low, designed thumbnail = gallery card 1. |
| P4 pictures in the write-up | One per section: hook card (top), Ohio vs PA, Fix my cart, Report draft, diagram, validator chart. |
| P5 write-up scans in 30 s | First line: theme word "plants" + person + number (gate 1.1, 1.4, 1.10). Then a **"Try it in 60 seconds"** box: (1) open `/demo-shop`, no install · (2) or install the zip (4 steps) · (3) or paste a list at `/`. Then a bold first line per section, a results table (validator vs baseline, audit N/M), and a judge's map (Creativity → Ohio vs PA; Technical → resolver + validator; Impact → swaps + report + audit; Design → card + phone). |
| P6 60-second pitch | Section 5 path, said out loud. First sentence = the person + the number. Fallback = the recorded clip. |
| P7 every screen screenshot-worthy | `/demo-shop` and `/` load with real data. No [App] or {placeholders} left (G3 3.11). No gray hairlines. The audit link stays hidden until there's data. |

## 9. Optional prize — "Best Use of Graphify" (checked Dec 19 2026)
- **What Graphify is** (graphify.com/llms-full.txt, read Dec 19): "shared context of codebase for agents and developers". It turns a
  codebase into a typed graph with file:line citations, where every edge is tagged EXTRACTED / INFERRED / AMBIGUOUS. Open-source CLI
  (Apache 2.0, no account) or hosted app. Graphify Labs is listed there as a YC S26 company.
- **Prize rule** (graphify.com/challenge-rules, "Last Updated October 03, 2026"): it must be "meaningful use… judges can see
  Graphify performing a real role… contributes to a decision, feature, workflow, result, or demonstration". "Installing Graphify,
  listing it in a technology stack, mentioning it in a README… is not enough." The work must be done during the event, and what
  existed before must be named.
- **A meaningful use that fits this app (no product change):** run open-source Graphify on the repo and use it as the lanes' code
  map, so an agent asks "where is the verdict decided?" and gets file:line paths. Then show the result on `/method` ("How the code
  fits": the graph path from page-name finder → matcher → verdict function, the same path in the extension and the web app,
  proving both use one function). Ship a short `docs/graphify.md` with the commands and 2 real queries the build used. 10 s in the
  video. Cost $0. Time about 1–2 h. Don't let it touch the core path.
- I could not read the CrackleHacks Devpost prize text (Devpost blocks my fetcher), so any extra Graphify requirement there is unknown.
  Vedhanth or the planner should check the prize box on Devpost (open question 9).

