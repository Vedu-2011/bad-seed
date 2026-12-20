# CrackleHacks — 40 test inputs with expected answers (ia8, job 030, checked Dec 19 2026)

Purpose: the verdict code (SPEC.md section 2) must give these answers. ck2/ck3 turn this table into vitest cases on day 1.
Codes = the verdict ladder: **BAN** banned from sale · **LAW** on a noxious weed (law) list · **VAR** depends on variety ·
**REG** allowed with rules · **ADV** on an invasive list (advice, not a law) · **NL** not on any list checked · **CT** can't tell.
The first code in a cell is the **headline**; anything after "+" must also appear in the plant detail (S4).

## How every cell was traced
- `Lnn` = the line number in `docs/prep/STATE-LISTS-VERIFIED.csv` (header = line 1). That row gives the list URL and printed date.
- On Dec 19 2026 I downloaded each list from the `direct_list_url` in that row (curl; nothing logged in), turned it to text and
  searched for the accepted name **and** its synonyms (e.g. *Fallopia japonica*, *Pueraria lobata*, *Sapium sebiferum*,
  *Eichhornia*), plus genus-wide entries ("*Tamarix* spp.", "*Eichhornia* spp."). Each hit was read in context to get the class.
- **NL** means: searched in that state's checked lists, no hit. PDF-to-text can drop words, so ck2 must re-check NL cells against its
  own parsed data; any difference = a parser bug or my mistake, report it.
- **UNV** = not verified; the expected answer is a best guess and must not be used as a passing test until someone checks it.

| State | Lists checked (CSV line) | Law text about selling that I read |
|---|---|---|
| FED | L2 eCFR 7 CFR 360.200 (APHIS PDF L3 returned an HTML error page to curl on Dec 19; eCFR used) | not read → LAW, never BAN |
| CA | L5 CDFA Weed Pest Ratings + CCR 4500 (as of Jun 22 2021) · L4 Cal-IPC (paf-csv `Rating` column) | not read → LAW. "x" in the PDF = on CCR 4500. CDFA rating without "x" = LAW\* (COPY V-2b) |
| TX | L22 + L21: both are the same TDA figure for 4 TAC §19.300(a) ("Noxious plants" and "Invasive plants" sections) | §19.300(b): "a person commits an offense … if the person sells, distributes or imports into the state the plants listed" — read on law.cornell.edu (a copy, not the official SOS page) → BAN |
| NY | L12 6 NYCRR Part 575 list PDF (dated Sep 10 2014; later changes not checked) | Same PDF, FAQ: Prohibited = "no person shall sell, import, purchase, transport, introduce or propagate"; Regulated = "legal to possess, sell, buy, propagate and transport" but not to release → Prohibited = BAN, Regulated = REG |
| OH | L14 OAC 901:5-30-01 invasive plants (eff. Feb 13 2023) · L16 OAC 901:5-37-01 prohibited noxious weeds (eff. Feb 16 2025) · L15 OIPC assessed list | 901:5-30-01(B): "no person shall sell, offer for sale, propagate, distribute, import …" → BAN. 901:5-37-01 sale text not read → LAW. OIPC → ADV |
| WA | L24 2026 WA State Noxious Weed List (Class A/B/C) · L23 WISC priority page NOT checked | not read (sale bans are on the WA quarantine list, WAC 16-752, not in the CSV) → LAW |
| FL | L7 FDACS rule 5B-57.007 Noxious Weed List (Word file) · L6 FISC 2026 Category I/II (PDF says "not a regulatory list") | 5B-57.007 (1) noxious list: sale text not read → LAW. Its part (2) "Prohibited Aquatic Plants" (hygro, ambulia, waterlettuce) is in the same file. Part (3): the status "also applies to any synonyms" (so *Sapium*/*Triadica* and *Eichhornia*/*Pontederia* matches are right) |
| PA | L20 PDA noxious weed list page · L19 PISC 2021 list | Page: noxious weeds "cannot be sold, transported, planted, or otherwise propagated in Pennsylvania" and the Federal list is included "by default as Class C" → BAN |

## The 40 inputs

| # | Input (typed) | Should resolve to | FED | CA | TX | NY | OH | WA | FL | PA |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | purple loosestrife | *Lythrum salicaria* | NL | LAW (L5 CCR 4500) + ADV (L4 High) | BAN (L22 noxious) | BAN (L12 Prohibited) | BAN (L14 #31) + LAW (L16 J) + ADV (L15 Invasive) | LAW (L24 Class B) | LAW (L7 zz) | BAN (L20 Class B) + ADV (L19) |
| 2 | kudzu | *Pueraria montana* var. *lobata* | NL | NL | BAN (L22 + L21) | BAN (L12 Prohibited, as *P. montana*) | BAN (L14 #49) + LAW (L16 Q) + ADV (L15, as *P. lobata*) | LAW (L24 Class A) | LAW (L7 cccc, as *P. montana*) + ADV (L6 Cat I) | BAN (L20 Class A, as *P. lobata*) + ADV (L19) |
| 3 | giant hogweed | *Heracleum mantegazzianum* | LAW (L2) | LAW\* (L5 CDFA "A", no CCR 4500 mark) + ADV (L4 Watch) | NL | BAN (L12 Prohibited) | BAN (L14 #18) + LAW (L16 L) + ADV (L15, tier UNV) | LAW (L24 Class A) | LAW (L7 ii) | BAN (L20 Class A) + ADV (L19) |
| 4 | Japanese knotweed | *Reynoutria japonica* | NL | LAW (L5 "A" + CCR 4500) + ADV (L4 Moderate, as *Fallopia japonica*) | NL | BAN (L12 Prohibited) | BAN (L14 #16, as *Fallopia japonica*) + LAW (L16 R) + ADV (L15 Invasive) | LAW (L24 Class B, as *Fallopia japonica*) | NL | BAN (L20 Class B) + ADV (L19) |
| 5 | tree of heaven | *Ailanthus altissima* | NL | LAW (L5 "C" + CCR 4500) + ADV (L4 Moderate) | NL | NL | BAN (L14 #1) + ADV (L15 Invasive) | LAW (L24 Class C) | NL | BAN (L20 Class B) + ADV (L19) |
| 6 | Brazilian pepper | *Schinus terebinthifolia* | NL | ADV (L4 Moderate) | BAN (L22, as *S. terebinthifolius*) | NL | NL | NL | LAW (L7 mmmm) + ADV (L6 Cat I) | NL |
| 7 | giant reed | *Arundo donax* | NL | LAW (L5 CCR 4500) + ADV (L4 High) | BAN (L22) | NL | NL (L15 rates it "Not currently invasive in Ohio"; show that in detail) | NL | NL | ADV (L19, DCNR rank "Watch") |
| 8 | water hyacinth | *Pontederia crassipes* (syn. *Eichhornia crassipes*) | NL (L2 lists only *Eichhornia azurea*: must NOT match) | ADV (L4 High) | BAN (L22, as *E. crassipes*) | NL | NL (L14 #12 is *E. azurea*: must NOT match) | NL | LAW (L7 dd "*Eichhornia* spp.") + ADV (L6 Cat I) | NL |
| 9 | hydrilla | *Hydrilla verticillata* | LAW (L2) | LAW (L5 "A" + CCR 4500) + ADV (L4 High) | BAN (L22) | BAN (L12 Prohibited) | BAN (L14 #20) | LAW (L24 Class A) | LAW (L7 jj) + ADV (L6 Cat I) | BAN (L20 Class B) + ADV (L19) |
| 10 | tropical soda apple | *Solanum viarum* | LAW (L2) | NL | BAN (L22 + L21) | NL | NL | NL | LAW (L7 qqqq) + ADV (L6 Cat I) | BAN (L20: federal list counts as Class C by default; not printed by name on the page) |
| 11 | Scotch broom | *Cytisus scoparius* | NL | LAW (L5 CCR 4500) + ADV (L4 High) | NL | NL | NL | LAW (L24 Class B) | NL | NL |
| 12 | English ivy | *Hedera helix* | NL | ADV (L4 High) | NL | NL | NL (L15 "Not currently invasive in Ohio") | VAR (L24 Class C: only 'Baltica', 'Pittsburgh', 'Star' and *H. hibernica* 'Hibernica') | NL | ADV (L19) |
| 13 | Japanese barberry | *Berberis thunbergii* | NL | NL | NL | BAN (L12 Prohibited; its 1-year grace period is long over) | ADV (L15 Invasive). L14 lists *Berberis vulgaris* only: must NOT match | NL | NL | VAR (L20 Class B, "Approved exempted varieties") + ADV (L19) |
| 14 | Burning Bush 'Compactus' | *Euonymus alatus* (cultivar dropped for matching; R-6 note) | NL | NL | NL | REG (L12 Regulated) | ADV (L15 Invasive). Not in L14 | NL | NL | BAN (L20 Class B) + ADV (L19) |
| 15 | Norway maple | *Acer platanoides* | NL | NL | NL | REG (L12 Regulated) | ADV (L15; name appears in two tiers on the page: tier UNV) | LAW (L24 Class C) | NL | ADV (L19) |
| 16 | Cleveland Select pear | *Pyrus calleryana* | NL | ADV (L4 Watch) | NL | NL | BAN (L14 #50; exemption in (C)(1) ended Jan 7 2023) + ADV (L15 Invasive) | NL | NL | BAN (L20 Class B) + ADV (L19) |
| 17 | butterfly bush | *Buddleja davidii* | NL | ADV (L4 Watch) | NL | NL | ADV (L15 Potentially invasive) | LAW (L24 Class B) | NL | ADV (L19) |
| 18 | Japanese honeysuckle | *Lonicera japonica* | NL | NL | NL | BAN (L12 Prohibited) | BAN (L14 #27) + ADV (L15 Invasive) | NL | LAW (L7 vv) + ADV (L6 Cat I) | ADV (L19) |
| 19 | Chinese wisteria | *Wisteria sinensis* | NL | NL | NL | NL | NL | NL | ADV (L6 Cat II) | ADV (L19) |
| 20 | Chinese privet | *Ligustrum sinense* | NL | NL | NL | NL | NL | NL | VAR (L7 tt: "except the cultivars Variegatum and Sunshine") + ADV (L6 Cat I) | BAN (L20 Class B) + ADV (L19) |
| 21 | multiflora rose | *Rosa multiflora* | NL | NL | NL | BAN (L12 Prohibited) | BAN (L14 #52) + ADV (L15 Invasive) | NL | NL | BAN (L20 Class B) + ADV (L19) |
| 22 | autumn olive | *Elaeagnus umbellata* | NL | NL | NL | BAN (L12 Prohibited) | BAN (L14 #14) + ADV (L15 Invasive) | NL | ADV (L6 Cat II) | ADV (L19) |
| 23 | heavenly bamboo | *Nandina domestica* (not a bamboo) | NL | NL | NL | NL | NL | NL | ADV (L6 Cat I) | NL |
| 24 | lantana | *Lantana camara* | NL | ADV (L4 Watch) | NL | NL | NL | NL | UNV: L6 lists *Lantana strigocamara*; ADV only if the name table links the two | NL |
| 25 | pampas grass | *Cortaderia selloana* | NL | ADV (L4 High) | NL | NL | NL | LAW (L24 Class C) | NL | NL |
| 26 | fountain grass | *Cenchrus setaceus* (syn. *Pennisetum setaceum*) | NL | ADV (L4 Moderate, as *P. setaceum*) | NL | NL | NL | NL | ADV (L6 Cat II) | NL |
| 27 | Mexican feather grass | *Nassella tenuissima* (syn. *Stipa*/*Jarava tenuissima*) | NL | ADV (L4 Limited) | NL | NL | NL | NL | NL | NL |
| 28 | big periwinkle | *Vinca major* | NL | ADV (L4 Moderate) | NL | NL | NL | NL | NL | ADV (L19) |
| 29 | Chinese tallow tree | *Triadica sebifera* | NL | ADV (L4 Moderate) | BAN (L22 + L21) | NL | NL | NL | LAW (L7 kkkk, as *Sapium sebiferum*) + ADV (L6 Cat I) | NL |
| 30 | mimosa tree | *Albizia julibrissin* | NL | NL | NL | NL | NL | NL | ADV (L6 Cat I) | ADV (L19) |
| 31 | yellow flag iris | *Iris pseudacorus* | NL | LAW\* (L5 CDFA "B", no CCR 4500 mark) + ADV (L4 Limited) | NL | BAN (L12 Prohibited) | BAN (L14 #23) + ADV (L15 Invasive) | LAW (L24 Class C) | NL | ADV (L19) |
| 32 | Russian olive | *Elaeagnus angustifolia* | NL | ADV (L4 Moderate) | NL | NL | BAN (L14 #13) + ADV (L15 Invasive) | LAW (L24 Class C) | NL | ADV (L19) |
| 33 | saltcedar | *Tamarix ramosissima* | NL | LAW (L5 CCR 4500) + ADV (L4 High) | BAN (L22 + L21 "*Tamarix* spp.", genus-wide) | NL | NL | LAW (L24 Class B) | NL | NL |
| 34 | Japanese maple | *Acer palmatum* (must not be confused with #15) | NL | NL | NL | NL | NL | NL | NL | ADV (L19, DCNR rank "Watch") |
| 35 | black-eyed Susan | *Rudbeckia hirta* (native) | NL | NL | NL | NL | NL | NL | NL | NL |
| 36 | purple coneflower | *Echinacea purpurea* (native) | NL | NL | NL | NL | NL | NL | NL | NL |
| 37 | eastern redbud | *Cercis canadensis* (native) | NL | NL | NL | NL | NL | NL | NL | NL |
| 38 | common milkweed | *Asclepias syriaca* (native) | NL | NL (L5 has *A. physocarpa*: must NOT match) | NL | NL | NL | NL | NL (L6 has *A. curassavica*: must NOT match) | NL |
| 39 | ivy | ambiguous (*Hedera helix*, *H. hibernica*, Boston ivy, poison ivy…) | CT | CT | CT | CT | CT | CT | CT | CT |
| 40 | asdfgh 123 | nothing | CT | CT | CT | CT | CT | CT | CT | CT |

Federal chip: #3, #9, #10 must show "On the federal noxious weed list" in **every** state, including the ones above marked NL at
state level (e.g. #3 Texas: headline LAW via federal, state cell NL). Implementation: headline = max(state rung, federal LAW).

## Extra checks (same data, not counted in the 40)
| Input | State | Expected | Why |
|---|---|---|---|
| English ivy 'Baltica' | WA | LAW (L24 Class C) | named cultivar on the list |
| English ivy 'Thorndale' | WA | NL + note "only four varieties are listed" | cultivar not named |
| Chinese privet 'Sunshine' | FL | ADV (L6 Cat I) only, with R-6b exempt note | exempt from 5B-57.007 |
| Pueraria lobata (typed scientific) | any | same as #2 | old name → same plant |
| burnning bush (typo) | PA | same as #14 | typo handling |
| purple fountain grass | any | CT with choices, or resolves to *Pennisetum* ×*advena* 'Rubrum' = NL | different plant from #26 |
| mimosa | FL | CT with choices: *Albizia julibrissin* (ADV, L6 Cat I) vs *Mimosa pigra* "catclaw mimosa" (LAW, L7 fff + L6 Cat I) | one name, two plants, two answers |
| Yellow Groove Bamboo | OH | LAW with condition note "only when it has spread and is not maintained" (L16 S) | conditional listing |

## Not verified / known gaps
- CA kudzu = NL is what the CDFA PDF (as of Jun 22 2021) and the Cal-IPC CSV say; the CDFA list is 5 years old. ck2: look for a newer CDFA list.
- NY list is the 2014 PDF; any later Part 575 changes are not reflected. TX rule text came from a law.cornell.edu copy.
- WA L23 (WISC) was not checked; WA cells may miss those listings. FL's separate aquatic-plant permit rules (outside 5B-57.007) were not checked.
- OIPC tiers were read from where the name sits on the page; #3 and #15 are UNV (page layout unclear).
- #24 FL depends on a synonym decision. The "sale ban" wording for CA, FL, WA, federal waits on reading their rules (SPEC open question 2).
- I did not check any state other than these 7 + federal. Raw list copies are in /tmp/ia8lists/ (temporary, not committed).

## Extension + actions (job 040, ia8, Dec 19 2026)
Expected verdicts below come from the 40-row table above. These rows test the NEW parts only: reading the name from a page, the
Fix-my-cart rules and the Report rules. Fixtures = made-up HTML pages (shop "Demo Garden Shop", domain `demo-shop.test`). Never a
real shop's HTML (CLAUDE.md rule 8).

### E — name found on a page (name finder → cleaner → matcher)
| # | Fixture page | Name finder should return | Then | Expected (state) |
|---|---|---|---|---|
| E1 | JSON-LD Product name "Burning Bush 'Compactus' - 3 Gal. Pot" | Burning Bush 'Compactus' | #14 | PA BAN · OH ADV |
| E2 | No JSON-LD; og:title "Cleveland Select Flowering Pear Tree \| Demo Garden Shop" | Cleveland Select Flowering Pear Tree (site suffix after "\|" removed) | #16 | PA BAN · OH BAN |
| E3 | Only an h1 "Purple Coneflower (Echinacea purpurea) – Pack of 3" | Purple Coneflower (Echinacea purpurea) | #36 (scientific name in brackets wins) | any NL |
| E4 | JSON-LD name "Japanese Barberry 'Crimson Pygmy' #2 Container" | Japanese Barberry 'Crimson Pygmy' | #13 | PA VAR (check the exempt list for 'Crimson Pygmy'; UNV until ck2 reads it) · NY BAN |
| E5 | JSON-LD name "Hand Pruner, Bypass, 8 in." (not a plant) | Hand Pruner | no match | **no card at all** (not CT) |
| E6 | JSON-LD name "English Ivy" | English Ivy | *Hedera helix* (specific name, unlike #39 "ivy") | WA: NL + note "only four varieties are listed" (same as Extra check 'Thorndale'). Never a WA LAW verdict without a named cultivar |
| E7 | Two Product blocks on one page (product + "you may also like") | first main Product only | — | one card, not two |
| E8 | Page with JSON-LD in a broken format | falls back to og:title, no crash | — | card or no card, never an error box |
| E9 | No exact match, user taps "Ask [App] to read this name" | network request body = the cleaned name only (no URL, no page text) | — | test checks the request body |
| E10 | No exact match, AI is down | X-6 stays, plus E-5 text | — | no blank card |

### C — Fix my cart (S9)
| # | Input (state) | Expected |
|---|---|---|
| C1 | Burning bush + Callery pear + purple coneflower (PA) | 2 swap rows + 1 kept row (C-7 NL). Summary "I swapped 2 of your 3 plants…" |
| C2 | Same cart (OH) | Burning bush (ADV) and Callery pear (BAN) both get swaps (rungs 1–5 swap). Coneflower kept |
| C3 | Any swap list for burning bush in PA | must contain no plant that is on ANY PA list (L19, L20) and no federal-list plant (S5 rule) |
| C4 | "asdfgh 123" + kudzu (TX) | kudzu swapped, asdfgh kept with C-7 CT text. Nothing silently dropped |
| C5 | Share link opened in a fresh browser | same rows, same order. Nothing is stored server-side |
| C6 | Swap with no native match in data | row shows W-4, the original stays visible |

### R — Report this listing (S10)
| # | Plant (state) | Expected |
|---|---|---|
| R1 | Burning bush (PA, BAN) | button shown. Draft To: RA-plant@pa.gov. It quotes "PA noxious weed list", "Class B", the list URL and the listing URL |
| R2 | Burning bush (OH, ADV) | **no** report button (advice list). P-10 in the web app detail |
| R3 | Norway maple (NY, REG) | no report button |
| R4 | Purple coneflower (any, NL) | no report button |
| R5 | Callery pear (OH, BAN) | button shown only if the OH row in report-contacts.json is verified. With today's data (postal verified, email UNV) the draft uses the postal address and "Open in my email" is hidden; "Copy text" works |
| R6 | Kudzu (CA, NL at state level) | no report button (nothing to report in CA) |
| R7 | Purple loosestrife (WA, LAW) | button only after ck2 adds a verified WA row. Until then P-9 |
| R8 | Japanese barberry 'Crimson Pygmy' (PA, VAR) | button only if that cultivar is NOT on PA's exempt list (UNV until ck2 reads the exempt list) |
| R9 | Any report | the draft contains the P-5 fairness line, has no name filled in, and the app makes no network request when "Open in my email" is clicked (mailto only) |
| R10 | Web app, shop link "not a link" | P-8 error. Draft not shown until a valid http(s) URL is entered |
