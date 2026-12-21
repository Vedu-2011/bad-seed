# Codex re-review of 040 (d8a6c46 + 0b97de4)

Full log: ~/Hackathons/_data/cracklehacks/tests/out/codex-rereview-040.txt (771 KB, lines 6757-6779 copied here).

```

codex
All 72 tests passed, but the reviewed commit can miss a real sale ban for a recognized plant name and still ships extension assets that display the legal claims it was meant to remove. The follow-up rebuild fixes the stale assets, not the parsing regression.

Full review comments:

- [P1] Rebuild the extension and demo assets with the verdict fixes — /Users/mellamputi_vedhanth/Hackathons/CrackleHacks/extension/src/content.ts:177-181
  At `d8a6c46`, the download and demo still serve the previous bundles. On the demo’s English ivy page, choosing New Jersey still shows the disputed ban dates and offers “Report this listing,” while `/result` correctly does neither. Regenerate both assets when shared verdict logic changes so the shipped extension and website agree ([docs/SETUP.md:5](docs/SETUP.md#L5)). The follow-up `0b97de4` rebuilt both files.

- [P1] Preserve known comma-bearing names when splitting plant lists — /Users/mellamputi_vedhanth/Hackathons/CrackleHacks/lib/clean.ts:24-26
  Checking `Barberry, Japanese` in Pennsylvania now returns an unlisted hybrid and a “Can’t tell” card instead of the previous sale-ban verdict for *Berberis thunbergii*. The opposite error occurs for `Burning bush, Scotch broom 1 gal.`: the size prevents any split, so burning bush is mistaken for a cultivar of Scotch broom. Preserve recognized full names and distinguish item separators from retail metadata before splitting, as the paste box is meant to accept both commas and cart quantities ([docs/prep/SPEC.md:114–115](docs/prep/SPEC.md#L114-L115)).

- [P2] Exclude seed-only rows from the homepage plant count — /Users/mellamputi_vedhanth/Hackathons/CrackleHacks/app/page.tsx:25-28
  The Georgia headline counts 272 distinct plant symbols, but 28 of them appear only on seed-contamination rows that this commit excludes from live-plant verdicts. The project defines the headline as the plants named by the lists the checker actually uses ([docs/DESIGN.md:38–40](docs/DESIGN.md#L38-L40)). Apply the same seed-only filter before counting both plants and lists.

- [P2] Cite the rows behind cultivar exemptions and seed-law notes — /Users/mellamputi_vedhanth/Hackathons/CrackleHacks/lib/verdict.ts:171-176
  Filtering these rows out of `entries` also removes their source links. A Pennsylvania check for `Frangula alnus 'Fine Line'` links only to the advisory council, not the law that exempts the cultivar; a Georgia check for `Allium cepa` explains the seed rule without linking to it at all. Keep those sources alongside the notes without letting the excluded rows affect verdicts or reports ([docs/prep/SPEC.md:145–150](docs/prep/SPEC.md#L145-L150)).

- [P2] Offer federal-only states in the result picker — /Users/mellamputi_vedhanth/Hackathons/CrackleHacks/app/result/page.tsx:15-17
  The new “Pick your state” screen only offers states with loaded lists. An Arizona shopper who opens a link with a mistyped state code cannot recover from the screen, even though an explicit `state=AZ` works. Populate the picker with all states plus DC and label those with federal-only coverage, as required by [docs/prep/SPEC.md:133–136](docs/prep/SPEC.md#L133-L136).

- [P2] Replace the raw NJ guidance URL with a short link — /Users/mellamputi_vedhanth/Hackathons/CrackleHacks/lib/verdict.ts:43-45
  For New Jersey English ivy, the unbroken URL makes the results page 595 px wide at a 375 px viewport. After rebuilding the extension, its card also scrolls horizontally. Render a short, clickable NJDA label instead to meet the project’s 375 px layout requirement ([docs/prep/SPEC.md:21](docs/prep/SPEC.md#L21)). The follow-up `0b97de4` wraps the web text, but not the extension card.
```
