// The frozen reader on set 1, the 100 made-up titles behind the site's numbers: node scripts/benchmark/sealed-ai/made-up.mjs [--check]
// Runs once, after the sealed score, on the same reader. Set 1 was used and looked at before, so this is not a clean test. Counts only, never a title.
// --check runs the code-only readers on dev.csv and compares them with the saved practice score. It doesn't touch set 1 or the AI.
import fs from "node:fs";
import path from "node:path";
import { git, loadNames, mark, sha256, REPO } from "../fresh-200/names.mjs";
import { DATA, parseCsv } from "../fresh-200/pool.mjs";
import { appReaders, wilson } from "../fresh-200/score.mjs";
import { askAll, behindRules, mustBePushed, plainAnswer, plainParams, shipped, spent } from "./ai.mjs";
import { HERE } from "./draw.mjs";

const RESULT = path.join(HERE, "made-up-result.json"), SEALED = path.join(HERE, "result.json"), read = (f) => fs.readFileSync(path.join(REPO, f), "utf8");
const published = JSON.parse(read("public/benchmark/app-heldout.json"));
const rowsOf = (text) => parseCsv(text).map((r, i) => ({ id: `made-up-${i}`, title: r.input, key: r.accepted_name.trim() || null }));
const names = loadNames(), live = appReaders(REPO);

/** Counted like the site's own numbers: naming another variety, or any plant where there is none, is wrong. */
function counts(rows, answers) {
  const marks = rows.map((r, i) => mark(answers[i], r.key, names)), of = (...m) => marks.filter((x) => m.includes(x)).length;
  const c = { total: rows.length, right: of("right"), wrong: of("wrong", "variety"), cant_tell: of("cant_tell") };
  return { ...c, range_95: Object.fromEntries(["right", "wrong", "cant_tell"].map((k) => [k, wilson(c[k], c.total)])) };
}
const readers = async (titles) => ({ live_paste: (await live.paste_box(titles)).answers, live_extension: (await live.extension_title_only(titles)).answers });

if (process.argv.includes("--check")) {
  const rows = rowsOf(read("scripts/benchmark/dev.csv")), got = await readers(rows.map((r) => r.title)), want = JSON.parse(read("public/benchmark/app-dev.json"));
  for (const [k, saved] of [["live_paste", want.paste_box], ["live_extension", want.extension]]) {
    const c = counts(rows, got[k]);
    console.log(k, c.right, c.wrong, c.cant_tell, "· saved", saved.right, saved.wrong, saved.cant_tell);
    if (["right", "wrong", "cant_tell"].some((m) => c[m] !== saved[m])) process.exitCode = 1;
  }
} else {
  if (fs.existsSync(RESULT)) throw new Error("Set 1 was already scored");
  if (!fs.existsSync(SEALED)) throw new Error("The sealed titles come first");
  mustBePushed();
  const frozen = JSON.parse(fs.readFileSync(SEALED, "utf8")).commit;
  if (git(["diff", "--name-only", frozen, "HEAD", "--", "lib", "extension/src", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs", "scripts/benchmark/sealed-ai/ai.mjs"])) throw new Error("This is not the reader the sealed titles were scored with");
  const csv = fs.readFileSync(path.join(DATA, "tests/heldout/heldout.csv"));
  if (sha256(csv) !== published.dataset_sha256) throw new Error("Set 1 changed");
  const rows = rowsOf(csv.toString("utf8").replace(/^\uFEFF/, "")), titles = rows.map((r) => r.title), app = await shipped(), rules = await readers(titles);
  const saved = await askAll(rows, app.askParams, "made-up-ai.jsonl", "made-up ai reader"), withAi = behindRules(app, titles, saved), withGuesses = behindRules(app, titles, saved, { guesses: true });
  const opus = await askAll(rows, plainParams("claude-opus-5-6"), "made-up-plain-opus.jsonl", "made-up plain opus");
  const all = { ...rules, ai_paste: withAi(rules.live_paste, "paste"), ai_extension: withAi(rules.live_extension, "extension"),
    ai_paste_every_guess_accepted: withGuesses(rules.live_paste, "paste"), ai_extension_every_guess_accepted: withGuesses(rules.live_extension, "extension"), plain_opus: opus.map((s) => plainAnswer(s.message)) };
  const scores = Object.fromEntries(Object.entries(all).map(([k, a]) => [k, counts(rows, a)]));
  fs.writeFileSync(RESULT, `${JSON.stringify({ commit: git(["rev-parse", "HEAD"]), scored_at: new Date().toISOString(), note: "Set 1 was used and looked at before, so this is not a clean test.", dataset_sha256: published.dataset_sha256, scores }, null, 1)}\n`);
  for (const [k, c] of Object.entries(scores)) console.log(k.padEnd(34), `right ${c.right} · wrong ${c.wrong} · can't tell ${c.cant_tell}`, c.range_95);
  console.log({ usd_so_far: Number(spent().toFixed(3)) });
}
