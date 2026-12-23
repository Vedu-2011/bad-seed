# CrackleHacks — rules for every builder job (read first)
1. Event rule: no code before **Sun Dec 20 2026 8:15 AM PT**. If the clock says earlier, STOP and write a BLOCKED handoff.
   Everything in the repo must be made during Dec 20–30. Do not copy code from other hackathon repos (copying the _kit docs is fine).
2. Only public data. Every number on screen is computed from a data file at build time, with source + year next to it.
   Never type a statistic into UI copy. Cited studies only with a link that was opened.
3. Words follow the list kind: "illegal to sell/grow in <state>" ONLY for federal/state noxious (legal) lists; "on <state>'s invasive
   list" for council/advisory lists. Unknown or unmatched name → "Can't tell", never a guess.
4. AI only proposes a scientific name or writes a short reason. Code decides matches and verdicts. Cache every AI answer.
5. Crawler: honor robots.txt, 1 request/2 s per host, real User-Agent naming the project (no personal email), cache pages, store only
   plant name + URL + price-free listing facts. No logins, no checkout pages.
6. Credit every source and library in README "Sources" + "Built with" (name Claude Code and any Claude API model).
7. CLAUDE.md rules apply: no gray hairline borders, plain human wording, 375px first, "I" not "we", no pkill/killall/pattern kills
   (stop servers by port), planner merges tested work to main (Vedhanth standing OK, Dec 17 7:03 PM); builders never merge or deploy production themselves.
8. Paid API: CAP per job header; cache so reruns cost $0. Disable hooks on nested `claude -p` calls (disableAllHooks).
9. Before the last message: handoff in ~/Hackathons/_coord/handoffs/ with honest PASS / FAIL / NOT RUN per check.

- Commit messages: no Co-Authored-By or Claude-Session trailers (Vedhanth, Dec 21).
- Follow the temporary Codex rule in ~/Hackathons/CLAUDE.md (line ~175). (Codex is nearly out until Sun Dec 27: one Codex review per project, right before its final merge; a fresh Claude subagent reviewer for every other push.)
- Video voice: his own voice only (no AI voices, Vedhanth Dec 22). No Kokoro, macOS say, ElevenLabs or any TTS, even in drafts; captions-only until he records.
- CLEANUP (Vedhanth Dec 22, so runners can keep going all night): When the job ends, delete its own rebuildable files (.next, node_modules in throwaway worktrees, .netlify/deploy, temp renders, caches). Never delete source, data, git history or backups.
