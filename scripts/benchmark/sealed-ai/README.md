# AI reads, rules decide: 200 more sealed shop titles

On the fresh 200 titles, plain Claude named 171 plants and my live reader 39 (paste box) and 29 (extension, title only). This folder tests a
reader where Claude Haiku pulls the plant name out of the title and code decides everything else. These rules were pushed before the first
model call and before any title was drawn. `RUNS.md` has the order.

## The reader
- The rule reader that is live today goes first. If it names one plant, that answer stands and the AI is never asked.
- If it can't tell (also when the paste box asks about a title or splits it), Claude Haiku gets the title and nothing else.
- In the paste box that means: some part of the title was left without a plant, or the box asked. If it split a title into parts and knew a plant for
  every part, the site doesn't offer the AI, so the score doesn't use it either. The AI only fills the parts left over: a part the rules read keeps its answer, and if
  that is another plant, the title counts as "Can't tell" (`pasteNames` in `lib/ai-reader/lines.ts`; both added before the first model call).
- Model `claude-haiku-5-5`, thinking on (its default), one request a title, no second try for a poor answer. A crash or a busy server is tried again.
- The prompt and the answer format are in `lib/ai-reader/ask.ts`. The AI gives names, the words it read them from, and whether it is sure.
- `lib/ai-reader/decide.ts` checks each answer in code. A name counts only if it is in the USDA list the app uses, it means one plant, and the title
  holds the words. Those words must also hold a word that names that plant: its Latin genus, the naming word of an everyday name in
  its genus ("maple"), or a whole everyday name. Ordinary words like "red", "tree" or "with" never count (`name-words.ts`, added after two break-in tests
  and before the first model call). If the title holds a whole name of another plant that is on a law list in any state, the AI's plant doesn't
  count either, so the AI can never talk a warning away (`namesListedOther`, added after the third break-in test and made
  stricter after the fourth, fifth and sixth, which added plurals and names run together, all before the first model call; on the dev set's own keys it turns away 16 of the 184 right plants the check above
  lets through, and I take that loss). A title longer than 300 characters isn't sent, so it is "Can't tell" too. Anything else is "Can't tell". The AI is never asked if a plant is banned. The law lists decide that.

## Tuning
- The fresh 200 (with its 30 goods) is now the dev set. I may change the prompt, effort, thinking and the code checks by its counts, 10 rounds at most.
  No title, answer or key is printed, and no title goes into the prompt.
- Then I commit the reader, and that commit is the freeze. The sealed run checks it.

## The sealed titles
- Same pool, same code-made key and same marking as the fresh 200: the files in `../fresh-200` are imported, not changed. No AI writes or checks a key.
- Taken out as well: all 230 fresh-200 titles, their pages, and any title that is one of them in another size or count.
- Seed `bad-seed-sealed-ai-20261225`. Shops take turns, at most 2 titles per species. Shops' titles no reader of mine was run on go first.
- Few titles of listed plants are left. The same 2-per-species rule gives 30 (17 plants), and I don't loosen it to reach 100.
  The other 170 are plants on no list, and only species the fresh 200 didn't have. So the total is 200, but the mix isn't 100 and 100, and
  this score must not be put next to the fresh-200 score as if the titles were the same. Every reader is scored again on these titles.
- 30 more things that are not plants. There the right answer is "Can't tell".
- `draw.mjs` runs once and refuses a second time. Titles, answers and the salt stay in a private folder. `manifest.json` gets keyed hashes.

## Scoring, once
- Right, other variety, wrong, can't tell: the same meanings as in `../fresh-200/README.md`, with 95% ranges by title (Wilson) and by shop.
- Paste box and extension (title only) are scored apart.
- Next to them, on the same titles: the reader live today, my next rule reader (branch `title-reading`, 80aebe3), plain Claude Opus 5.6 (medium effort,
  the same one question as last time), and Claude Haiku 5.5 with that same plain question and no code checks.
- Also given: the same saved AI answers behind the `title-reading` reader, because that reader may go live first.
- One AI answer per title is saved and used for both surfaces.

## Keep rule, per surface
The AI reader is switched on for a surface only if all of these hold on the sealed titles:
1. its wrong answers on the 200 plants are no more than plain Claude Opus's,
2. its wrong answers on all 230 titles (naming a plant for a tool is wrong) are no more than plain Claude Opus's,
3. it gets more of the 200 right than the reader live today, and more than the `title-reading` reader.
"Other variety" is not counted as wrong or right, for any reader. If a surface fails, the AI stays off there and I say so. No second run, no change after the score.

## Limits
- Titles come from the same 8 shops as the fresh 200, so this says little about other shops.
- Claude may have seen these shops' pages when it was trained. That helps both Claude rows.
- The key's own limits are the same as in `../fresh-200/README.md`.

## Note, Dec 25 2026 (before the first model call and before any score)
- The extension now reads the botanical name a shop page prints for the plant on sale first, then the title (`extension/src/printed-name.ts`). Code reads it,
  no AI. If the printed name and the title differ, or the page prints several plants, the answer is "Can't tell", and the AI isn't offered there.
- The sealed titles hold no page text, so this score can't measure that. Nothing in this folder's scoring changes: "extension" here still means title only.
- That change is tested apart, on made-up pages (`../page-names`). The two numbers are never added or shown as one.
- After the freeze I also score the made-up set of 100 titles ("set 1", the one behind the site's numbers) once with the frozen reader and give its errors with a
  95% range next to the sealed ones. Set 1 was used and looked at before, so it is not a clean test, and I will say so.

## Second note, Dec 25 2026 (after the seventh break-in round, still before the first model call and before any score)
- `decide.ts` now checks one more thing last (`title-says.ts`): the AI's plant may not go against a word the title prints. That covers another species word, another
  plant's whole everyday name, a second plant, a thing made from or for a plant ("syrup", "wallpaper"), and a word that mixes two alphabets.
- A genus or a group word ("maple") alone is no longer enough when a listed plant goes by it. The title doesn't say which maple it is, so the answer is "Can't tell".
  This replaces "the naming word is enough" above for those titles.
- Checked without any AI, on the dev set's own keys: if the AI named the right plant every time, these checks would let 105 of the 200 through (they let 184 through before
  the third round, 165 before this note). Titles where a made-up answer could hide a listed plant went from 23 to 7, and where it could make up a warning from 66 to 6.
  So the AI reader can't get near plain Claude's count now. I take that: a wrong answer about a law is worse than "Can't tell".

## Third note, Dec 25 2026 (after a fresh code review, still before the first model call and before any score)
- `made-up.mjs` is the set 1 run promised above. It refuses to run before the sealed score, on a changed reader, or twice.
- Paid runs: the worst price of a call is written down before it starts, only one run can go at a time, the first saved answer for a title stays, and a round's
  answers can't be used with a changed question. The question, the checks, the titles and the keep rule are the same as before.

## Fourth note, Dec 27 2026 (after fifteen break-in rounds, still before any sealed title was scored)
- After round 3 the break-in rounds made `title-says.ts` so strict that a title with any unexplained word was "Can't tell". On the dev set that left the live
  reader with the AI at 43 right (paste) and 39 (extension), against 39 and 29 without it. That is safe and nearly useless, so I loosened one check.
- Now: a leftover word that is in no plant's name (most often a variety's, "Crimson King") may stay. A leftover word still turns the AI's plant down if it is part of
  another plant's name, a Latin species word that isn't this plant's, close to a listed plant's name ("Kudzoo"), a "-leaf" word, a word for goods, a growth word that doesn't
  fit the plant, or stands in a title that is joined with "and", commas or a second sentence.
- From a group word alone ("maple" with a variety) the AI may raise a warning, but it may never clear one.
- Same saved AI answers from round 3, no new model call. On the 200 dev plants: live paste + AI 75 right, 1 wrong; live extension + AI 74 right, 1 wrong; title-reading
  paste + AI 88 right, 0 wrong; title-reading extension + AI 85 right, 0 wrong; no goods named. The 1 wrong is the live reader's own. I tried about six versions of
  this check on the dev set. One got more right but hid two listed plants, so I didn't take it.
- What this gives up: when nothing printed in the title speaks against the AI's plant, code can't catch an AI that mixes up two plants ("Hameln Dwarf Fountain Grass" read as
  the wrong fountain grass). `tests/ai-reader-mixups.test.ts` lists such titles. How often it happens is what the sealed titles measure.
- The keep rule, the titles, the question and the scoring are unchanged.

## What counts as a hole in a break-in round (written Dec 27 2026, before round 16)
- High: the key or another visitor's data gets out, code runs, a spending cap is passed by more than one call's cost, what one visitor does changes another visitor's answer,
  or a listed plant's warning disappears although the title holds that plant's name.
- Medium: because of the AI, a plant is named as a sure answer although the title prints another plant's name, a second plant, goods, or words saying it is about something else;
  or a sentence on the site about the AI is untrue.
- Low: an honest title or page that ends in "Can't tell"; a wrong answer the site already gives without the AI; and an AI mix-up in a title whose words don't speak against it,
  because that is measured by the sealed score and not by attackers.
- A round is clean with 0 high and 0 medium. Before this note I had no written levels and every wrong sure answer counted, so rounds 8 to 15 were judged harder than round 16 on.
