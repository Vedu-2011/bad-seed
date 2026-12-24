# Bad Seed video — lines for Vedhanth to record

30 short lines, about **2:30** in all. Read each line the way you'd say it to a friend. Every number is
from NUMBERS.md, and lines 1 and 2 are the tagline. The times below are where your voice goes. Going a little
faster or slower is fine: `video/compose.py` stretches the picture to fit your real lines.

| # | Starts at | Target (s) | Say this | On screen |
|---|---|---|---|---|
| 1 | 0:00.6 | 4.6 | 457 plants are listed noxious or invasive in California. | The demo shop, live from the first frame, with a gold 457 on it. I click Tree of Heaven 5 Gal. **By 0:03 the Bad Seed card flags it, next to the 457** |
| 2 | 0:05.5 | 2.5 | Online shoppers can still buy some. | Same shot: the 457, and the red chip "On California's noxious weed list" |
| 3 | 0:08.3 | 4.0 | Bad Seed, my Chrome extension, flagged one on this demo shop. | The 457 fades out; the cursor goes to the Bad Seed card |
| 4 | 0:12.6 | 1.5 | It's tree of heaven. | The plant's name at the top of the card |
| 5 | 0:14.4 | 3.9 | In California, it's on the noxious weed list, which is law. | Red chip, then the first list row |
| 6 | 0:18.6 | 4.1 | The card shows every list it's on, with the source. | The two list rows, each with its source |
| 7 | 0:23.6 | 1.9 | Every state has its own rules. | Same page, cursor goes to "Your state" |
| 8 | 0:25.8 | 6.3 | I switch to Pennsylvania, and the answer changes: banned from sale, with the state's own words. | Switch to Pennsylvania: "Banned from sale" + the quoted law |
| 9 | 0:34.0 | 2.6 | It only says banned when I have a line to quote. | Butterfly bush page, card appears |
| 10 | 0:36.9 | 5.5 | In California, butterfly bush is on an advice list, not a law, so that's what it says. | Yellow chip: "On California's invasive plant watch list (advice, not a law)" |
| 11 | 0:43.7 | 1.6 | One click fixes my cart. | Tree of heaven, I click Fix my cart |
| 12 | 0:45.7 | 6.6 | It suggests plants that USDA lists as native to my state, and never one that's on my state's lists. | 5 native swaps (USDA, California) |
| 13 | 0:52.6 | 8.6 | For tree of heaven, Doctor Cynthia Huebner, a USDA Forest Service botanist, told me what to do with the cut wood before planting. | Card scrolls to Dr. Huebner's note |
| 14 | 1:01.5 | 2.1 | Her advice is right in the card. | Her quote in the card |
| 15 | 1:05.1 | 5.6 | It also drafts a report to the state's plant office, with the list row and the page link. | I click Report this listing: a draft to the state office |
| 16 | 1:11.0 | 3.8 | I check it and send it myself. The app never sends anything. | Cursor rests on "Open in my email app" (not clicked) |
| 17 | 1:16.6 | 5.9 | When it can't match a name to exactly one plant, it says can't tell, instead of guessing. | Mystery Vine page: "Can't tell" |
| 18 | 1:24.0 | 1.6 | Shop titles are messy. | Card: "100 made-up shop titles it had never seen" |
| 19 | 1:25.8 | 5.9 | I tested the name reader from my shop audit on 100 made-up titles it had never seen. | Same card, the bars start |
| 20 | 1:32.0 | 3.9 | It got 67 right and 15 wrong, and said can't tell on 18. | Bar: 67 right · 15 wrong · 18 can't tell |
| 21 | 1:36.3 | 3.1 | Plain exact-name matching got just 12 right. | Second bar: exact-name matching, 12 right |
| 22 | 1:40.9 | 4.0 | Then I read the public pages of 6 real online plant shops. | Shop audit page |
| 23 | 1:45.3 | 8.1 | 6 of 74 listings whose pages name a regulated plant leave open a state where that state's sale ban is in force today. | The "6 of 74 listings" sentence |
| 24 | 1:53.7 | 5.5 | I placed no orders, so this shows what the pages allow, not what was delivered. | The source line + "What this does and doesn't show" |
| 25 | 2:00.5 | 7.7 | Every answer comes from 85 plant lists for 48 states, Washington, D.C. and the federal government, checked December 20th to 23rd. | Extension page, scrolls down to Privacy ("federal list plus 48 states and Washington, D.C.") |
| 26 | 2:08.5 | 3.0 | More than 550 automated tests check the app. | Same page |
| 27 | 2:11.8 | 3.6 | Pick your state once, and it runs on your computer. | The real extension popup: "Your state" |
| 28 | 2:15.7 | 4.8 | It only reads the page you have open, and nothing is sent anywhere. | Popup privacy line: "Nothing is sent anywhere" |
| 29 | 2:21.7 | 3.3 | Bad Seed. Know what you're planting before you buy it. | End card: Bad Seed + "Know what you're planting before you buy it" |
| 30 | 2:25.3 | 3.0 | Try the demo shop at bad seed dot vercel dot app. | End card: bad-seed.vercel.app + GitHub link |

How to say a few words: "457" = "four hundred fifty-seven". "USDA" = "U-S-D-A". "Huebner" = "HEEB-ner".
Line 30: say "bad seed dot vercel dot app".

## Recording tips
- Your phone's voice memo app is fine.
- Find a quiet room. A closet full of clothes, or a parked car, is great.
- Hold the phone 15–20 cm (about a hand's length) from your mouth.
- One take per line is fine. If you trip, record that line again as a new file with the same number (the newest file wins). In one long file, a retake confuses the line count, so redo it as its own file.
- Say the line number first ("seven"), wait a second, then say the line. Leave 1 second of quiet after it.
- Send the files to the planner: one file per line, or one long file with all 30 lines.

## For the planner (how the voice goes in)
**The opening is new (Dec 23, ck6 600). His voice can be recorded now. The picture needs these changes in `video/`, in this order,
before a render.**
1. `video/narration.json`: take out scene `s1-number`. Put lines 1 to 6 above in `s2-flag`, with pads `[0.6, 0.5]`. Lines 7 to 30
   keep their numbers. Set `say`, `cap` and `sec` for lines 1 to 6 (lines 8, 9, 25 and 26 already have the new
   words, ck2 200). Then run `node video/plan.mjs`, because `record.mjs` takes each clip's length from its output.
2. Record `s2-flag` again. In the clip we have, the card is up at about 2.8 seconds, which is right, but it is 19.7 seconds long and the
   cursor moves too early: it would sit on the advice row while he says "which is law". In `video/record.mjs`, `s2-flag`, change the
   three waits to about `sleep(4300)`, `sleep(5500)` and `sleep(3800)`, so the cursor reaches the red chip at about 0:08, the first
   list row at about 0:15 and the second at about 0:19. Start the cursor on the Tree of Heaven picture, so the 457 panel doesn't hide it.
   Then, with the app running (`npx next start -p 3056`): `node video/record.mjs s2-flag`. Record the butterfly bush clip again too, because its
   card now says "On California's invasive plant watch list (advice, not a law)": `node video/record.mjs s4-advice`.
   **Both were recorded again on Dec 23 (ck3 610):** `s2-flag-v2.mp4` and `s4-advice-v2.mp4`, beside the old ones. Point `REC_CLIPS` in
   `video/compose.py` at them. Only if line 1 changes length, run `plan.mjs` and record `s2-flag` once more.
3. `video/compose.py`: drop `s1-number` from `CARD_WINDOWS` (the other two windows stay). Putting a picture on top of a recorded clip is
   new code there, and `video/captions.mjs` needs a new kind of image for it. The picture: gold "457", under it "plants are listed noxious
   or invasive in California", and a small source line, "4 plant lists, checked Dec 20, 2026". It shows from 0:00.3 until line 3
   starts. Use the start of line 3, not a fixed 0:08, so it still fits his real voice.
4. Where it goes (1920x1080): a dark green panel at about x 820 to 1180, y 470 to 830. There it covers only plant pictures. It stays
   clear of the Tree of Heaven link (x 1200 and up), the Bad Seed card (x 1356 and up) and the captions (y 890 and down).
5. After the render, look at the frame at 0:06. The red chip and the 457 must both be in it. At 0:02, check that the first caption
   doesn't cover the Tree of Heaven link.

Line 26 says "more than 550" so it stays true when more tests are merged. The exact count is N16 in NUMBERS.md.

`~/Hackathons/_data/cracklehacks/video/.venv/bin/python video/compose.py --voice <folder of files, or one long file>`
(that venv has numpy) puts each line at its slot, cuts off the spoken line numbers, holds the picture where a line runs
long, ducks the music under the voice and sets the mix to -14 LUFS. The cards (proof bars, end card) keep their
fixed timing; if his lines run very different from the targets, re-time video/cards/index.html and re-render cards.mp4.
