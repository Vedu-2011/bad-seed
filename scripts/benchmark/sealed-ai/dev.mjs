// One tuning round on the dev set (the fresh 200): node scripts/benchmark/sealed-ai/dev.mjs ROUND
// ROUND is a number from 1 to 10. A round's answers are saved, so running it again with changed code checks costs nothing. A changed question needs a new round. Counts only, never a title.
import path from "node:path";
import fs from "node:fs";
import { DATA } from "../fresh-200/pool.mjs";
import { loadNames, mark } from "../fresh-200/names.mjs";
import { askAll, behindRules, shipped, speed, spent } from "./ai.mjs";
import { freshRows } from "./pool.mjs";

const round = Number(process.argv[2]);
if (!Number.isInteger(round) || round < 1 || round > 10) throw new Error("Rounds go from 1 to 10");
const rows = freshRows(), names = loadNames(), app = await shipped();
/** What each round asked, so its saved answers keep fitting when the site's settings move on. Rounds 1 to 3 asked Haiku. Round 4 (reader-2) asked Sonnet the same question. */
const cached = (p) => [{ type: "text", text: p.system[0].text, cache_control: { type: "ephemeral" } }];
const THEN = round < 4 ? { model: "claude-haiku-5-5", effort: "high", system: (p) => p.system[0].text } : round === 4 ? { model: "claude-sonnet-5-6", effort: "medium", system: cached } : null;
const ask = !THEN ? app.askParams : (title) => { const p = app.askParams(title); return { ...p, model: THEN.model, max_tokens: 3000, system: THEN.system(p), output_config: { ...p.output_config, effort: THEN.effort } }; };
const saved = await askAll(rows, ask, `dev-round-${round}.jsonl`, `dev round ${round}`);
const replies = saved.map((s) => app.readReply(s.message));
const decided = replies.map((r, i) => app.decide(r, rows[i].title));
const ai = decided.map((d) => d.taxon?.accepted_name ?? null);
const live = (f) => JSON.parse(fs.readFileSync(path.join(DATA, "titles-fresh-200", f), "utf8")).answers;
const titles = rows.map((r) => r.title), sure = behindRules(app, titles, saved);
const show = (label, answers) => {
  const m = rows.map((r, i) => mark(answers[i], r.key, names)), of = (k, plants) => m.filter((x, i) => x === k && (rows[i].key !== null) === plants).length;
  console.log(label.padEnd(26), `right ${of("right", true)} · variety ${of("variety", true)} · wrong ${of("wrong", true)} · can't tell ${of("cant_tell", true)} · goods named ${of("wrong", false)}`);
};
show("AI alone", ai);
for (const [label, f, surface] of [["live paste", "answers-live_paste_box.json", "paste"], ["live extension", "answers-live_extension_title_only.json", "extension"], ["title-reading paste", "after-paste_box-80aebe329693.json", "title-reading"], ["title-reading ext", "after-extension_title_only-80aebe329693.json", "title-reading"]]) {
  show(label, live(f));
  show(`${label} + AI`, sure(live(f), surface));
}
show("plain Claude", live("answers-plain_claude.json"));
// Why the code said can't tell, and what the AI's first name would have been worth.
const tally = {};
decided.forEach((d, i) => {
  const first = replies[i]?.names?.[0]?.scientific_name ?? null, worth = rows[i].key === null ? "goods" : mark(first, rows[i].key, names);
  const k = `${d.why} / first name ${worth}`; tally[k] = (tally[k] ?? 0) + 1;
});
console.log(Object.fromEntries(Object.entries(tally).sort((a, b) => b[1] - a[1])), speed(saved), { usd_so_far: Number(spent().toFixed(3)) });
