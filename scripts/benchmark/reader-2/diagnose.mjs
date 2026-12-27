// Why does the reader say "Can't tell"? Free: it replays the saved dev answers (the fresh 200, tuning round 3) and asks nobody.
//   node scripts/benchmark/reader-2/diagnose.mjs [--write]
// Dev set only, never a sealed set. Counts only, never a title. --write saves the table as diagnosis.json.
import fs from "node:fs";
import path from "node:path";
import { REPO, loadNames, mark } from "../fresh-200/names.mjs";
import { appReaders } from "../fresh-200/score.mjs";
import { behindRules, shipped } from "../sealed-ai/ai.mjs";
import { PRIVATE, freshRows } from "../sealed-ai/pool.mjs";

const rows = freshRows(), names = loadNames(), app = await shipped(), rules = appReaders(REPO), titles = rows.map((r) => r.title);
const lines = fs.readFileSync(path.join(PRIVATE, "dev-round-3.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const byId = new Map(lines.reverse().map((l) => [l.id, l])), saved = rows.map((r) => byId.get(r.id));
const withAi = behindRules(app, titles, saved);
const listed = new Set(names.bundle.entries.map((e) => e.usda_symbol)), symbolOf = (key) => names.byName.get(key)?.symbol;

/** a: no plant name came back · b: a name my plant data doesn't have · c: the AI itself named more than one plant or was not sure · d: one of my own checks stopped it. */
function why(i) {
  const reply = app.readReply(saved[i].message), first = reply?.names?.[0]?.scientific_name;
  const { why: reason, taxon } = app.decide(reply, titles[i]);
  if (!first) return ["a", reply ? "no_name" : "bad_reply"];
  if (!app.usdaPlant(first, app.index)) return ["b", "name_not_in_plant_data"];
  if (reply.sells !== "one_plant") return ["c", `ai_says_${reply.sells}`];
  if (reply.sure !== true || reason === "more_than_one_plant") return ["c", reply.sure ? "ai_names_two_plants" : "ai_not_sure"];
  return ["d", taxon ? "paste_line_has_other_parts" : reason];
}
const table = {};
for (const [surface, run] of [["paste", rules.paste_box], ["extension", rules.extension_title_only]]) {
  const now = withAi((await run(titles)).answers, surface), marks = rows.map((r, i) => mark(now[i], r.key, names));
  const plants = rows.flatMap((r, i) => (r.key === null ? [] : [i])), stuck = plants.filter((i) => marks[i] === "cant_tell");
  const count = (m) => plants.filter((i) => marks[i] === m).length, t = { right: count("right"), variety: count("variety"), wrong: count("wrong"), cant_tell: stuck.length, cause: { a: 0, b: 0, c: 0, d: 0 }, detail: {} };
  for (const i of stuck) {
    const [cause, detail] = why(i), first = app.readReply(saved[i].message)?.names?.[0]?.scientific_name ?? null, worth = mark(first, rows[i].key, names);
    t.cause[cause]++;
    const d = (t.detail[`${cause} ${detail}`] ??= { titles: 0, name_right: 0, name_other_variety: 0, name_wrong: 0, no_name: 0, plant_on_a_list: 0 });
    d.titles++;
    d[{ right: "name_right", variety: "name_other_variety", wrong: "name_wrong", cant_tell: "no_name" }[worth]]++;
    if (listed.has(symbolOf(rows[i].key))) d.plant_on_a_list++;
  }
  t.detail = Object.fromEntries(Object.entries(t.detail).sort((x, y) => y[1].titles - x[1].titles));
  table[surface] = t;
  console.log(surface, { ...t, detail: undefined });
  console.table(t.detail);
}
if (process.argv.includes("--write")) fs.writeFileSync(path.join(REPO, "scripts/benchmark/reader-2/diagnosis.json"), `${JSON.stringify({ set: "fresh 200 (dev), 200 plants, saved answers of tuning round 3", ...table }, null, 1)}\n`);
