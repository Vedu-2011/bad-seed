# Order of work

- Dec 25 2026: rules, first prompt and draw code pushed. No model call made, no title drawn.
- Dec 25 2026: drew once from commit 14c74e3: 30 listed, 170 not listed, 30 goods. 0 titles shared with anything used before (`check-overlap.mjs`). Nobody read a title.
- Dec 25 2026, dev round 1 (first prompt, Haiku 5.5, medium effort), of 200 plants: live paste + AI 79 right, 1 wrong; live extension + AI 77 right, 1 wrong; title-reading paste + AI 87 right, 0 wrong; title-reading extension + AI 83 right, 0 wrong. No goods named. Plain Claude: 171 right, 12 wrong, 2 goods named.
- How I pick the round to freeze, written after round 1 and before round 2: add up "right" minus 5 times "wrong or goods named" over the four "+ AI" rows; the highest sum wins, a tie goes to the earlier round. The code checks stay strict. Round 2 changes only what the prompt says about shared everyday names and "sure".
- Dev round 2 (clearer words on shared everyday names and "sure"): live paste + AI 88 right, 2 wrong; live extension + AI 87 right, 2 wrong; title-reading paste + AI 94 right, 1 wrong; title-reading extension + AI 93 right, 1 wrong. No goods named. Sum 332; round 1 was 316.
- Dev round 3 (round 2's prompt, high effort): live paste + AI 88 right, 2 wrong; live extension + AI 88 right, 2 wrong; title-reading paste + AI 95 right, 1 wrong; title-reading extension + AI 94 right, 1 wrong. No goods named. Sum 335, so round 3 is picked. The gap to round 2 (332) is too small to mean much. No more rounds.
- Next: one more break-in round, so any fix it needs is in the reader before the freeze. Then the freeze and the one score.
