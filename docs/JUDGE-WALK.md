# Judge walk (ck1 job 030, Dec 20 2026)

## Step 1 — how I reached the app
- Preview `bad-seed-qev0kn94k-vedhanth.vercel.app` (commit f56d938): plain `curl` on /, /method, /extension, /demo-shop,
  /result, /plant/BUDA2 and /bad-seed-extension.zip all return **302 to the Vercel login** (sso-api).
- `vercel curl`: **NOT RUN on purpose.** The project has no "Protection Bypass for Automation" secret (read-only check of the
  project: `protectionBypass` is empty, ssoProtection = all_except_custom_domains). The CLI's curl command creates that secret
  when it is missing (vercel 54.11.1, `src/commands/curl/bypass-token.ts` POSTs `/v1/projects/<id>/protection-bypass`).
  That is a change to deployment protection, which this job forbids. Vedhanth decides.
- So the whole walk below ran on `next start -p 3050` of the **same commit** (local build = the preview's code). All 8 routes
  returned 200 locally: /, /method, /extension, /demo-shop, /demo-shop/scotch-broom, /audit, /result?state=CA&list=…, /plant/BUDA2.
- Production alias `bad-seed.vercel.app` returns 200 to anyone (public): it is the old 11:19 AM sample-data build. Left alone.

## Step 2 — the walk
Columns: step · what I did · what happened · fixed in commit.

| Step | What I did | What happened | Fixed in |
|---|---|---|---|
