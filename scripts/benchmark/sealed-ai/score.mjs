// The one scored run on the sealed titles: node scripts/benchmark/sealed-ai/score.mjs --title-reading CHECKOUT [--check]
// --check does every check and runs the code-only readers on the 5 example titles of dev.csv, without touching the sealed titles or the AI.
// It stops if anything is not committed and pushed, if a sealed file changed, or if a score is already saved. A run that stops before the score goes on from its saved answers.
import fs from "node:fs";
import path from "node:path";
import { HERE as FRESH, git, loadNames, sha256, REPO } from "../fresh-200/names.mjs";
import { DATA, parseCsv } from "../fresh-200/pool.mjs";
import { appReaders, table } from "../fresh-200/score.mjs";
import { askAll, mustBePushed, plainAnswer, plainParams, readLines, shipped, speed, spent } from "./ai.mjs";
import { HERE } from "./draw.mjs";
import { freshRows, PRIVATE } from "./pool.mjs";

const TITLE_READING = "80aebe3", RESULT = path.join(HERE, "result.json"), STARTED = path.join(PRIVATE, "SCORE-STARTED.json");
/** The reader that is live today. My branch may add the AI next to it, but may not change it before the score. lib/check.ts calls the reader for the site; --check shows its answers stay the same. */
const LIVE_READER = ["lib", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs", ":(exclude)lib/ai-reader", ":(exclude)lib/check.ts"];
const flag = process.argv.indexOf("--title-reading"), titleReading = flag > 0 ? path.resolve(process.argv[flag + 1]) : null, check = process.argv.includes("--check");
if (!titleReading) throw new Error("Give the title-reading checkout");
if (fs.existsSync(RESULT)) throw new Error("These titles were already scored");
mustBePushed();
if (git(["diff", "--name-only", "origin/next", "HEAD", "--", ...LIVE_READER])) throw new Error("The live reader is not the one on next");
if (git(["status", "--porcelain", "--", "lib", "extension", "public-data", "scripts"], titleReading) || git(["diff", "--name-only", TITLE_READING, "HEAD", "--", "lib", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs"], titleReading)) throw new Error("The title-reading checkout is not the scored reader");
const set = fs.readFileSync(path.join(PRIVATE, "set.json")), manifest = JSON.parse(fs.readFileSync(path.join(HERE, "manifest.json"), "utf8"));
if (sha256(set) !== manifest.private_files_sha256["set.json"]) throw new Error("The sealed titles changed");

const app = await shipped(), names = loadNames(), live = appReaders(REPO), next = appReaders(titleReading);
if (check) {
  const trial = parseCsv(fs.readFileSync(path.join(FRESH, "../dev.csv"), "utf8")).slice(0, 5).map((r) => r.input);
  for (const reader of [live, next]) for (const run of Object.values(reader)) if ((await run(trial)).answers.length !== trial.length) throw new Error("A reader lost a title");
  // On the dev titles my branch without the AI must give the saved answers of the live reader, one by one.
  const dev = freshRows().map((r) => r.title), saved = (f) => JSON.parse(fs.readFileSync(path.join(DATA, "titles-fresh-200", f), "utf8")).answers;
  for (const [run, f] of [[live.paste_box, "answers-live_paste_box.json"], [live.extension_title_only, "answers-live_extension_title_only.json"]]) if (JSON.stringify((await run(dev)).answers) !== JSON.stringify(saved(f))) throw new Error(`The live reader changed: ${f}`);
  console.log("every check passed; nothing sealed was read by a reader or sent anywhere");
  process.exit(0);
}
const commit = git(["rev-parse", "HEAD"]);
if (fs.existsSync(STARTED)) { if (JSON.parse(fs.readFileSync(STARTED, "utf8")).commit !== commit) throw new Error("A run was started from another commit"); }
else fs.writeFileSync(STARTED, JSON.stringify({ commit, at: new Date().toISOString() }), { mode: 0o600 });

const rows = JSON.parse(set), titles = rows.map((r) => r.title);
const readers = {}, code = { live_paste: live.paste_box, live_extension: live.extension_title_only, title_reading_paste: next.paste_box, title_reading_extension: next.extension_title_only };
for (const [k, run] of Object.entries(code)) readers[k] = (await run(titles)).answers;
const aiSaved = await askAll(rows, app.askParams, "sealed-ai.jsonl", "sealed ai reader");
const opus = await askAll(rows, plainParams("claude-opus-5-6"), "sealed-plain-opus.jsonl", "sealed plain opus");
const haiku = await askAll(rows, plainParams("claude-haiku-5-5"), "sealed-plain-haiku.jsonl", "sealed plain haiku");
const plants = aiSaved.map((s, i) => app.decide(app.readReply(s.message), titles[i], app.index).taxon), ai = plants.map((p) => p?.accepted_name ?? null);
const pasteNames = titles.map((t, i) => app.pasteNames(t, plants[i]));
const behind = (k) => readers[k].map((a, i) => a ?? (k !== "live_paste" || pasteNames[i] ? ai[i] : null)); // the site only lets the AI fill the parts of a line it couldn't read
Object.assign(readers, {
  ai_paste: behind("live_paste"), ai_extension: behind("live_extension"), ai_behind_title_reading_paste: behind("title_reading_paste"), ai_behind_title_reading_extension: behind("title_reading_extension"),
  plain_opus: opus.map((s) => plainAnswer(s.message)), plain_haiku: haiku.map((s) => plainAnswer(s.message)),
});
fs.writeFileSync(path.join(PRIVATE, "sealed-answers.json"), JSON.stringify(readers), { mode: 0o600 });

const scores = Object.fromEntries(Object.entries(readers).map(([k, answers]) => {
  const { result } = table(rows, answers, names);
  const { app_verdict_listed: _a, app_verdict_not_listed: _b, ...groups } = result;
  return [k, groups];
}));
const wrong230 = (k) => scores[k].plants.wrong + scores[k].goods.wrong;
const keep = Object.fromEntries(["paste", "extension"].map((s) => {
  const mine = scores[`ai_${s}`], rules = {
    wrong_on_plants_no_more_than_plain_claude: mine.plants.wrong <= scores.plain_opus.plants.wrong,
    wrong_on_all_no_more_than_plain_claude: wrong230(`ai_${s}`) <= wrong230("plain_opus"),
    more_right_than_the_live_reader: mine.plants.right > scores[`live_${s}`].plants.right,
    more_right_than_the_title_reading_reader: mine.plants.right > scores[`title_reading_${s}`].plants.right,
  };
  return [s, { ...rules, keep: Object.values(rules).every(Boolean) }];
}));
fs.writeFileSync(RESULT, `${JSON.stringify({ commit, scored_at: new Date().toISOString(), titles: { plants: 200, goods: 30 }, keep, speed_of_the_ai_calls: speed(aiSaved), scores }, null, 1)}\n`);
for (const [k, s] of Object.entries(scores)) console.log(k.padEnd(36), `right ${s.plants.right} · variety ${s.plants.variety} · wrong ${s.plants.wrong} · can't tell ${s.plants.cant_tell} · goods named ${s.goods.wrong}`);
console.log(keep, speed(aiSaved), { usd_so_far: Number(spent().toFixed(3)), calls: readLines(path.join(PRIVATE, "costs.jsonl")).length });
