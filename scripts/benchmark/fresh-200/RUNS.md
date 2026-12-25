# What ran, in order (Pacific time)
- Dec 25 2026, 7:20 AM: rules and draw code committed, before any draw. The commit that adds this line is the rules commit.
- Dec 25 2026, 7:22 AM: drawn and sealed (100 listed, 100 not listed, 30 goods). A second draw was refused. Rules commit: ca49155.
- Dec 25 2026, 7:22 AM: plain-Claude prompt committed, before any request.
- Dec 25 2026, 7:25 AM: plain Claude answered all 230 titles, one run, $0.56 with the 5 tries on dev.csv.
- Dec 25 2026, 7:26 AM: baselines and the live reader (main ac0a3e6) scored once. Reader timed on dev.csv.
- Dec 25 2026, 7:40 AM: a fresh Claude reviewer read the code. Scoring and check code fixed, baselines counted again from the same saved answers. No title, answer or main count changed, and no reader ran again.
- Dec 25 2026, 8:31 AM: the finished reader (80aebe3) scored once, one try. Counts: `public/benchmark/fresh-200-after.json`. It does not run on these titles again.
