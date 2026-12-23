# SETUP — Bad Seed (CrackleHacks)
- Lanes: ck1 (claude, app repo, port 3050) · ck2 (data, ~/Hackathons/_data/cracklehacks/data) · ck3 (audit + name resolver, .../audit) ·
  ck4 (codex, lists) · ck5 (codex, tests). Each _data folder is its own local git repo; only ck1 pushes this repo.
- Stack: Next.js (App Router, TS) + plain CSS (small install, disk is tight), zod, vitest, Playwright + axe. Extension: Manifest V3, plain TS built by esbuild into extension/dist.
- Shared logic (cleaner, matcher, verdict, copy) lives in lib/ and is imported by both the site and the extension. Never copied.
- Data switch: CK_DATA=sample forces the SAMPLE bundle; otherwise public-data/live/bundle.json (made by scripts/make-live-bundle.mjs from ck4 lists.json; without --write it only makes a copy to compare) is used.
- Merge gate: typecheck → vitest → next build → Playwright/axe smoke on port 3050 → review (until Sun Dec 27: a fresh Claude subagent reviewer; one Codex review only right before the final merge, per the temporary Codex rule in ~/Hackathons/CLAUDE.md line ~175) → planner merges. Preview deploys from `next` only.
- Disk: this Mac is nearly full. Check `df -h /System/Volumes/Data` before installs/builds (need 3 GB free).
