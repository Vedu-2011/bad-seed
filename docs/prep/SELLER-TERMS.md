# Seller Terms of Use — automated access check (ia8, job 020)

Opened: **2026-12-18** (all pages). Sellers = rows 1–10 of SELLERS.md. Only terms/policy pages (and Burpee's agents.md) were fetched;
no catalog page was opened. Quotes are verbatim and under 15 words ("…" = trimmed). Raw copies were saved to /tmp/ia8-verify/D/
(temporary, not committed); I grep-checked the Burpee, Trees.com, Plant Delights and Nature Hills quotes against those copies myself.

**Bottom line: robots.txt said "OK" for most of these, but their Terms say NO for 4 of them.** Only Nature Hills is clearly OK.
SELLERS.md verdicts for Fast Growing Trees, Burpee, Monrovia and Plant Delights are now out of date (I did not edit SELLERS.md).

| # | Seller | Terms URL | Terms date as printed | Verdict | Key quote |
|---|---|---|---|---|---|
| 1 | Fast Growing Trees (live site trees.com) | https://www.trees.com/pages/terms-of-service | none for main terms (sec. 17 Mobile terms: Sep 10 2026) | **NOT OK** | "use data mining, robots or other similar data gathering and extraction tools;" |
| 2 | Nature Hills | https://naturehills.com/policies/terms-of-service | "Effective date: October 30, 2026" | **OK to check product pages slowly** | (no clause on robots, scraping, bots, AI or copying site content) |
| 3 | Home Depot | https://www.homedepot.com/c/Terms_of_Use | unknown | **NOT OK (blocked — terms page 403)** | could not read |
| 4 | Burpee | https://www.burpee.com/policies/terms-of-service | "Last updated: August 18, 2026" | **NOT OK** (agents.md differs, see below) | "Use any robot, spider, or other automatic device … to access the Website" |
| 5 | Gardener's Supply | https://www.gardeners.com/pages/help-terms-of-use | none | **Unclear — ask permission** | "Any other use of materials on this site, including reproduction … is strictly prohibited." |
| 6 | Spring Hill Nurseries | https://springhillnursery.com/policies/terms-of-service | none (page body empty) | **OK to check slowly (weak)** | (no terms text posted) |
| 7 | Breck's | https://www.brecks.com/policies/terms-of-service | none | **OK to check slowly (weak)** | (short summary page, no clause) |
| 8 | Wayside Gardens / Park Seed | https://parkseed.com/policies/terms-of-service (Wayside's terms URL redirects here) | unknown | **NOT OK (blocked — Cloudflare challenge)** | could not read |
| 9 | Monrovia | https://monrovia.com/legal | "Last Update: December 30, 2025" | **NOT OK** | "Using a robot, spider, scraper, or other automated technology to access the Services;" |
| 10 | Plant Delights | https://www.plantdelights.com/policies/terms-of-service | none (only "Copyright 2015") | **NOT OK** | "expressly includes … the practices of 'screen scraping' or 'database scraping'" |

## Details per seller

### 1. Fast Growing Trees → trees.com — NOT OK
fastgrowingtrees.com/policies/terms-of-service redirects to trees.com (404); the trees.com page says "formerly FastGrowingTrees.com", party Fast Growing Trees, LLC.
- "use data mining, robots or other similar data gathering and extraction tools;"
- "access … the Services or any content therein through any automated means"
- "(including use of any script or web crawler, page-scrape, spider, robot, index, …)"
Reason: robots, crawlers, page-scrapes and data mining are banned outright.

### 2. Nature Hills — OK to check product pages slowly
- No line about robots, spiders, scraping, bots, AI or copying site content (grep for robot/scrap/crawl/spider = 0 hits).
- Effective date October 30, 2026. Mobile Terms: "Last updated: April 22, 2026".
Caveat: its robots.txt has named AI-bot groups (GPTBot, ClaudeBot…) not yet read. Read them before any crawl and use an honest bot name.

### 3. Home Depot — NOT OK (blocked)
Terms page returned 403 to curl and to WebFetch. It blocks bots even on its terms page. Skip (SELLERS.md already said avoid).

### 4. Burpee — NOT OK per terms
- "Use any robot, spider, or other automatic device … to access the Website"
- "…for any purpose, including monitoring or copying any of the material on the Website;"
- "permit you to use the Website for your personal, non-commercial use only."
- "Our website is directed to individuals who are over 16 years of age."
- Permission contact named in the terms: custserv@burpee.com (business address printed in their own terms, not a personal one).
agents.md (https://www.burpee.com/agents.md) is Shopify's standard agent page. It says "Read product pages at `/products/{handle}`",
"Agents must identify their requests as agent-initiated." and server requests must use Web Bot Auth. It points to an MCP endpoint
https://www.burpee.com/api/ucp/mcp built for shopping. The terms make no exception for it, so the stricter rule (terms) wins until Burpee says yes in writing.

### 5. Gardener's Supply — Unclear, ask permission
- "Permission is granted to electronically copy … for the sole purpose of placing an order"
- "Any other use of materials on this site, including reproduction … is strictly prohibited."
- "THIS SITE IS INTENDED FOR USERS OVER THE AGE OF 18."
No robot clause, but copying is only allowed for shopping, and the 18+ line matters for a high-school builder.

### 6. Spring Hill — OK to check slowly (weak)
The terms page body is empty; the two privacy pages have nothing relevant. Run by Gardens Alive, Inc. (same company appears to run Breck's and Gardener's Supply's address), so the owner could still object.

### 7. Breck's — OK to check slowly (weak)
Terms page is a short, chatty summary (guarantee, shipping, returns, privacy). No clause on robots or copying. Same owner as Spring Hill.

### 8. Wayside / Park Seed — NOT OK (blocked)
waysidegardens.com terms redirect to parkseed.com, so one page covers both. Cloudflare "Just a moment..." challenge (403) to curl and WebFetch. Not bypassed.

### 9. Monrovia — NOT OK
- "Using a robot, spider, scraper, or other automated technology to access the Services;"
- "Using cheats, automation software (bots), hacks, modifications (mods) or any other unauthorized…"
- "You may not use the Service for any reason or purpose other than those expressly permitted…"
Note: these quotes came through WebFetch only; curl got a 403, so I could not check them against the raw page. Cleanest robots.txt, strictest terms.

### 10. Plant Delights — NOT OK (strict reading)
- "authorizes you to copy material … solely for noncommercial, personal and informational use."
- "The foregoing prohibition expressly includes … the practices of 'screen scraping' or 'database scraping'"
- "…to obtain lists of users, clients or other information."
It allows noncommercial informational copying, so a permission request has a fair chance.

## What this means for the audit (suggestions, not decided)
1. Without written permission, only **Nature Hills** is clean. Spring Hill and Breck's pass only because they post no real terms.
2. Safer audit options for the planner: (a) ask permission by email (non-commercial student study, 1 request per 5–10 s, a few hundred
   product pages, honest bot name + contact, read only plant name + shipping limits, offer to share results), treat no reply as no;
   (b) audit by hand: a person opens N product pages per seller in a normal browser and records names (no automation, so no robots clause);
   (c) re-use published data (Beaury et al. datasets) for the "how common" number and only crawl sellers who say yes.
3. Any email goes out only on Vedhanth's "send", with parents CC, per the outreach rules.
4. Age lines: Gardener's (18+) and Burpee (16+). Vedhanth should not accept either site's terms himself without a parent.

## Not verified
Home Depot and Park Seed/Wayside terms (blocked). Monrovia quotes not cross-checked against raw HTML. Not opened: Nature Hills robots.txt
AI-bot groups, Plant Delights "Image Use Policy", Mobile Terms pages. Terms can change; re-check before any crawl.
