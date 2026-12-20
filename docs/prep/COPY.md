# CrackleHacks — all on-page words (ia8, job 030, Dec 19 2026, docs only)

Every string the app shows, by id. SPEC.md says where each goes. {curly} = filled from data at build time; never type a number.
[App] = the name, not locked yet. Voice: plain, short, first person "I" (Vedhanth built it solo). No "we", no hype words
("revolutionary", "seamless", "empower", "unlock"), no exclamation marks on verdicts.

Word rules (from ck-rules.md 3):
- "Banned from sale" / "illegal to sell" ONLY on rung 1 (a law sentence I read says no selling).
- "noxious weed list" = a law list. "invasive plant list" = advice from a council, always with "advice, not a law" nearby.
- Never "safe", "approved", "eco-friendly" or "OK to plant". Never guess: if unsure, say "Can't tell".

## H — Check page (S1)
- H-0 extension strip (job 040, above the paste box): **Shopping online? Get the extension.** It flags banned plants right on the
  shop page.   buttons: Get the extension · Try the demo shop
- H-1 headline: **Is it banned where you live?**
- H-2 subhead: Paste your plant list or cart. I'll check it against your state's official weed and invasive plant lists, and show
  you native plants that do the same job.
- H-3 state label: Your state
- H-4 box placeholder: One plant per line, like:
  burning bush
  Callery pear 'Cleveland Select'
  purple coneflower
- H-5 empty helper: Pick a state and add at least one plant.
- H-6 sample buttons: Try a garden-center cart · Try a nursery wish list · Try tricky names
- H-7 button: Check my plants   (loading: Checking {n} plants…)
- H-8 under button: I check names against official lists. I don't look at photos.
- H-9 step 1: **You paste names.** Common names, cultivars and typos are fine.
- H-10 step 2: **I find the real plant.** Each name is matched to one scientific name from the USDA PLANTS database. If I'm not
  sure, I say so.
- H-11 step 3: **I check your state's lists.** Every answer links to the official list it came from.
- H-12 audit teaser (only if audit data exists): {N} of {M} plant listings I checked at online shops were on a ban list in a state
  they ship to. See the shop audit →

## S — State picker (S2)
- S-1 search placeholder: Type a state
- S-2 coverage tags: Law + invasive list · Law list only · Invasive list only · No lists yet
- S-3 /states title: Which lists I check, state by state
- S-4 /states intro: Some states ban plants by law. Others only publish advice. A few lists I couldn't open at all. Here's exactly
  what I have for each state, and the date printed on each list.
- S-5 blocked list note: I couldn't open this list on {date} (the site blocked my request). I'm not using it until I can read it.
- S-6 no list note: I didn't find a {kind} list for {State}.

## V — Verdict chips (the ladder in SPEC.md section 2)
- V-1 (BAN): Banned from sale in {State}
- V-2 (LAW): On {State}'s noxious weed list
- V-2b (LAW, California CDFA rating without CCR 4500 mark): California rates it a weed pest ({rating})   ← planner to confirm
- V-3 (VAR): Depends on the variety
- V-4 (REG): Allowed in {State}, with rules
- V-5 (ADV): On {State}'s invasive plant list   + small line: advice, not a law
- V-6 (NL): Not on any list I check for {State}
- V-7 (CT): Can't tell
- V-fed (extra chip): On the federal noxious weed list

Short reason lines under chips (R-5 pattern, examples):
- V-1 reason: {State} law says it can't be sold. Source: {citation}, dated {date}.
- V-2 reason: {State} lists it as a noxious weed ({class}). I haven't confirmed whether that list also bans selling it.
- V-3 reason: {State}'s list covers only some varieties: {scope}. Check the tag on your plant.
- V-4 reason: {State} lets stores sell it, but it can't be planted where it could spread into the wild.
- V-5 reason: {Council} rates it "{rating}". That's expert advice, not a law.
- V-6 reason: It's not on any of the {k} lists I have for {State}. That doesn't make it native or harmless.
- V-7 reason: see R-7.

## R — Results (S3)
- R-1 summary (build from counts; drop any zero clause):
  {a} of {n} plants are banned from sale in {State}. {b} more are on {State}'s noxious weed list. {c} are on {State}'s invasive plant
  list. I couldn't tell for {d}.
  All-clear version: None of your {n} plants are on the lists I check for {State}.
- R-2 buttons: Change state · Edit list · Copy results · Print · Sort: as typed / worst first
- R-3 count pill pattern: {count} banned · {count} on the noxious list · {count} varies by variety · {count} allowed with rules ·
  {count} on the invasive list · {count} not listed · {count} can't tell
- R-4 name read: I read this as **{scientific}** ({common}).   link: Not right?
- R-5 source line: Source: {list name}, {date printed or "no date printed"}. I checked it on {checked date}.
- R-6 cultivar note: The list covers the whole species, so '{cultivar}' counts too.
- R-6b cultivar exempt note: {State} exempts the '{cultivar}' variety. If your tag says '{cultivar}', it isn't on the list.
- R-7 can't tell: I couldn't match "{typed}" to one plant, so I won't guess.   (if several matches:) "{typed}" could be several
  different plants. Which one do you mean?
- R-7b did-you-mean label: Did you mean
- R-7c field: Or type the scientific name
- R-8 all not listed: Good news for this list: nothing is on {State}'s lists. Native plants still help birds and bees more, so take a
  look at the swaps.
- R-9 missing list note: {State} also has a {list name}. I don't have it yet, so this check may miss plants on it.
- R-10 no state lists: I don't have {State}'s own lists yet. I only checked the federal noxious weed list. See which states I cover →
- R-11 copy results header: Plant check for {State}, {date}. Made with [App]. Sources are listed under each plant.

## D — Plant detail (S4)
- D-1 section: Where it's listed in {State}
- D-2 row kind words: Law · Advice
- D-3 printed class line: Listed as "{class as printed}"
- D-4 law quote label: What the law says
- D-5 synonym note: {State} lists it under an older name, *{list name}*. It's the same plant.
- D-6 section: Other states
- D-7 section: What I'm not sure about
- D-8 link: Open the official list

## W — Native swaps (S5)
- W-1 heading: Plant this instead in {State}
- W-2 card facts: Native to {State} · {habit} · {sun} · {height}
- W-3 AI tag on the one-line reason: written with AI, facts from USDA PLANTS
- W-4 empty: I couldn't find a native match for this one in {State} yet.
- W-5 note: Swaps are picked by matching plant type and sun from USDA data. Check with a local nursery for your exact yard.

## A — Shop audit (S6)
- A-1 headline: {N} of {M} plant listings I checked at {K} online shops were on a ban list in at least one state they ship to.
- A-2 date line: Checked {start date} to {end date}.
- A-3 "How I checked": I looked at public product pages only, slowly (one page every few seconds), following each shop's robots.txt
  and Terms of Use. I wrote down the plant name and which states the shop says it ships to. No prices, no logins, no checkout pages.
- A-4 per-shop method tags: Read by program (Terms allow it) · Counted by hand · Skipped: Terms don't allow automated reading
- A-5 table headers: Shop · Listings checked · On a ban list somewhere they ship · Shop says it blocks banned states
- A-6 fairness note: Being on a ban list in a state a shop ships to doesn't prove the shop sends it there. Many shops block orders
  by ZIP code. This count shows how often banned plants are offered, not who broke a law.
- A-7 download: Download the data (CSV) · Codebook · How to cite
- A-8 related work: I'm not the first to study this. Beaury and colleagues (2021) found invasive plants for sale at 1,330 US
  nurseries and online stores, and a study of online plant sales by Tavarez and colleagues is in review. My audit is smaller and
  checks each listing against state law.   ← every figure in A-8 must match the cited page at build time; link both.
- A-9 empty (no audit data yet): The shop audit isn't finished yet. Come back soon, or check your own plants now.

## M — About / Method (S7)
- M-1 title: How [App] works
- M-2 why: Researchers found that most plants known to be invasive in the US were still for sale in nurseries and online. {Source
  link + year}. Laws about which plants can be sold are different in every state, and hard to find. So I built a checker.
  ← no percentage typed here unless it is pulled from a sourced data file.
- M-3 steps: 1. You type names. 2. AI suggests a scientific name. 3. Code looks it up in the USDA PLANTS table; no exact match means
  "Can't tell". 4. Code checks that plant against each list for your state and picks the wording from the kind of list.
- M-4 ladder intro: How I word each answer
- M-5 lists table title: Every list I use
- M-6 blocked lists title: Lists I couldn't use
- M-7 score: On {total} plant names it had never seen, the name reader picked the right plant {correct} times ({pct}%). Tested
  {date}.
- M-limits:
  - Lists change. Each one shows the date printed on it and the date I last checked.
  - Some state lists only name certain varieties. I show that, but read your plant tag.
  - Counties and cities can have their own rules. I don't check those.
  - "Not listed" doesn't mean native. Many weedy plants aren't on any list.
  - This is not legal advice. For a final answer, ask your state's agriculture department.
- M-8 expert section title: What experts told me, and what I changed
- M-9 expert empty state: I've asked invasive-plant researchers and state councils to look at this. Their feedback will go here.
- M-10 sources + built with: Sources · Built with (Claude Code, Claude API {model}, Next.js, …)

## E — Errors and edge cases
- E-1 network: I couldn't reach the server. Your list is still here. Try again.
- E-2 too long: I checked the first 50 plants. Split your list to check the rest.
- E-3 only junk: I didn't find any plant names in that. Try one plant per line.
- E-4 AI slow: Still reading the trickier names…
- E-5 AI down: I couldn't read some names right now, so I marked them "Can't tell" instead of guessing.
- E-6 no state: Pick your state first. The answer depends on it.
- E-7 one plant, many names: That name is used for more than one plant. Pick the one you mean.
- E-8 404: That page isn't here. Check your plants →
- E-9 error page: Something broke on my end. Your list wasn't lost. Try again →

## F — Footer
- F-1 Lists checked on {latest checked date}.
- F-2 Made by Vedhanth for CrackleHacks 2026.
- F-3 Not legal advice. Laws and lists change. Each answer links to the official source.

## X — Chrome extension (job 040; SPEC 1A). Chip text and reasons reuse V-* exactly.
- X-1 card title line: I read this as **{scientific}** ({common}).
- X-2 card source line: same as R-5.
- X-3 card buttons: Native swaps · Fix my cart · Report this listing   (close button label for screen readers: Hide for this page)
- X-4 NL quiet chip: Not on {State}'s lists   (collapses after 4 s; reason V-6 on hover/tap)
- X-5 no state yet: Pick your state to start checking plants.
- X-6 can't tell: I couldn't match "{name from page}" to one plant.   button: Ask [App] to read this name
- X-7 asking: Reading the name…   (then same as X-1, or R-7 if still no match)
- X-8 popup title: Plants on pages you opened today
- X-9 popup empty: Open a plant's page at an online shop and I'll check it here.
- X-10 per-shop permission ask: Check plant pages on {domain}? I only read the plant name on the page you're looking at.
  buttons: Yes, on this shop · Not now
- X-11 stale data: My lists are from {date}. Update the extension to get newer lists.
- X-12 privacy line (/extension + store listing): Your browsing stays on your computer. I check plant names against lists stored
  inside the extension. Nothing is sent anywhere unless you tap "Ask [App] to read this name", and then only the plant name.
- X-13 /extension steps: 1. Pick your state. 2. Shop like normal. 3. If a plant is on your state's list, a card tells you, with
  the source and a native swap.
- X-14 load-unpacked guide: 1. Download the zip and unzip it. 2. Open chrome://extensions. 3. Turn on Developer mode (top right).
  4. Click "Load unpacked" and pick the unzipped folder.
- X-15 demo shop banner: Demo Garden Shop — not a real store. It's here so you can see the extension without installing it.

## C — Fix my cart (job 040; SPEC 3A A1, S9)
- C-1 title: Your cart, with native swaps for {State}
- C-2 summary: I swapped {s} of your {n} plants for natives. {k} stay as they are.   (drop zero clauses)
- C-3 swap row: ~~{original}~~ → **{swap common}** (*{swap scientific}*) · {habit} · {sun}
- C-4 other choices: Other choices: {swap2} · {swap3}
- C-5 find-it links: Search {domain} for it · {State} native plant sellers · {national finder name}
- C-6 link note: These shops may carry it. I don't check stock or prices.
- C-7 kept row (NL): Kept: not on {State}'s lists.   (CT): Kept: I couldn't tell what this is, so check it yourself.
- C-8 buttons: Copy list · Print · Share link
- C-9 not-your-real-cart note: This is a new list. I don't change your cart on the shop's site.
- C-10 copy header: Native plant list for {State}, made with [App] on {date}.

## P — Report this listing (job 040; SPEC 3A A2, S10). The template is fixed; code fills {blanks}; AI writes none of it.
- P-1 button: Report this listing
- P-2 sheet title: Tell {State}'s plant office about this listing
- P-3 draft:
  To: {official address}
  Subject: Plant listing that may be on {State}'s {list name}

  Hello,

  I saw this plant for sale online and it appears to be on {State}'s {list name}.

  Plant: {common} ({scientific})
  Listing: {listing URL} (shop: {domain}), seen {date, time, time zone}
  List: {list name}, listed as "{class as printed}". {citation}. Date on the list: {date printed}. {list URL}

  I don't know whether this shop actually ships this plant to {State}. I'm sending this so your office can decide whether to look into it.

  Thank you,
  [Your name (optional)]
- P-4 buttons: Open in my email · Copy text
- P-5 fairness line (shown above the draft, and inside it): A listing isn't proof that a shop ships the plant to {State}. Many shops
  block orders by ZIP code.
- P-6 sender note: You send this from your own email. [App] doesn't send it or keep a copy.
- P-7 where the address came from: Address from {agency}'s own page, checked {date}. {source URL}
- P-8 web app field: Paste the shop link   (error: That doesn't look like a web link. It should start with http.)
- P-9 no verified address: I don't have a checked address for {State}'s plant office yet, so I can't draft this one.
- P-10 not offered (advice list): {State}'s invasive list is advice, not a law, so there's nothing to report here.

