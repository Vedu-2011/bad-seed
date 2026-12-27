// The one scored run on the second sealed set: node scripts/benchmark/reader-2/score.mjs [--check]
// --check does every check and runs the code-only readers on the dev set, without touching the sealed titles or the AI.
// It stops if anything is not committed and pushed, if the sealed file changed, or if a score is already saved. A run that stops before the score goes on from its saved answers.
import fs from "node:fs";
import path from "node:path";
import { REPO, git, loadNames, sha256 } from "../fresh-200/names.mjs";
import { DATA } from "../fresh-200/pool.mjs";
import { appReaders, table } from "../fresh-200/score.mjs";
import { askAll, behindRules, calls, mustBePushed, plainAnswer, plainParams, shipped, speed, spent } from "../sealed-ai/ai.mjs";
import { freshRows } from "../sealed-ai/pool.mjs";
import { HERE } from "./draw.mjs";
import { PRIVATE } from "./pool.mjs";

if (process.argv.slice(2).some((a) => a !== "--check")) throw new Error("The only option is --check");
const RESULT = path.join(HERE, "result.json"), STARTED = path.join(PRIVATE, "SCORE-STARTED.json"), LIVE = "1b6f9b6", MORE_RIGHT_THAN = 100;
/** The reader that is live today. This branch adds the AI next to it and may not change it. lib/check.ts calls the reader for the site; --check shows its answers stay the same. */
const LIVE_READER = ["lib", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs", ":(exclude)lib/ai-reader", ":(exclude)lib/check.ts"];
if (fs.existsSync(RESULT) || git(["log", "--all", "--format=%h", "--", "scripts/benchmark/reader-2/result.json"])) throw new Error("These titles were already scored");
mustBePushed();
if (git(["diff", "--name-only", LIVE, "HEAD", "--", ...LIVE_READER])) throw new Error("The live reader is not the one that is live");
const set = fs.readFileSync(path.join(PRIVATE, "set.json")), manifest = JSON.parse(fs.readFileSync(path.join(HERE, "manifest.json"), "utf8"));
if (sha256(set) !== manifest.private_files_sha256["set.json"]) throw new Error("The sealed titles changed");
if (git(["diff", "--name-only", manifest.rules_commit, "HEAD", "--", "lib", "public-data", "scripts", ":(exclude)scripts/benchmark/reader-2/manifest.json"])) throw new Error("The reader or the scorer changed after the draw");

const app = await shipped(), names = loadNames(), live = appReaders(REPO);
if (process.argv.includes("--check")) {
  const dev = freshRows().map((r) => r.title), saved = (f) => JSON.parse(fs.readFileSync(path.join(DATA, "titles-fresh-200", f), "utf8")).answers;
  for (const [run, f] of [[live.paste_box, "answers-live_paste_box.json"], [live.extension_title_only, "answers-live_extension_title_only.json"]]) if (JSON.stringify((await run(dev)).answers) !== JSON.stringify(saved(f))) throw new Error(`The live reader changed: ${f}`);
  console.log("every check passed; nothing sealed was read by a reader or sent anywhere", { usd_so_far: Number(spent().toFixed(3)) });
  process.exit(0);
}
const commit = git(["rev-parse", "HEAD"]); // a run that goes on from a later commit has the same code: the check against the draw's commit above says so
if (!fs.existsSync(STARTED)) fs.writeFileSync(STARTED, JSON.stringify({ commit, at: new Date().toISOString() }), { mode: 0o600 });

// The answers and their cost are saved next to the first set's, so one money cap counts every call of this job.
const rows = JSON.parse(set), titles = rows.map((r) => r.title);
const rules = { paste: (await live.paste_box(titles)).answers, extension: (await live.extension_title_only(titles)).answers };
const ai = await askAll(rows, app.askParams, "reader-2-ai.jsonl", "reader-2 sealed ai reader");
const plain = await askAll(rows, plainParams("claude-opus-5-6"), "reader-2-plain-opus.jsonl", "reader-2 sealed plain opus");
/** The site stops waiting after 8 seconds and says "Can't tell", so a slower answer counts as none here. */
const inTime = ai.map((s) => (s.seconds * 1000 > app.CALL_MS ? { ...s, message: { ...s.message, stop_reason: "too_slow" } } : s));
const withAi = behindRules(app, titles, inTime);
const readers = {
  live_paste: rules.paste, live_extension: rules.extension, ai_paste: withAi(rules.paste, "paste"), ai_extension: withAi(rules.extension, "extension"),
  plain_claude: plain.map((s) => plainAnswer(s.message)),
};
fs.writeFileSync(path.join(PRIVATE, "sealed-answers.json"), JSON.stringify(readers), { mode: 0o600 });

const scores = Object.fromEntries(Object.entries(readers).map(([k, answers]) => {
  const { app_verdict_listed: _a, app_verdict_not_listed: _b, ...groups } = table(rows, answers, names).result;
  return [k, groups];
}));
const keep = Object.fromEntries(["paste", "extension"].map((s) => {
  const mine = scores[`ai_${s}`].plants, checks = { wrong_at_most_plain_claudes: mine.wrong <= scores.plain_claude.plants.wrong, right_above_100: mine.right > MORE_RIGHT_THAN };
  return [s, { ...checks, keep: Object.values(checks).every(Boolean) }];
}));
fs.writeFileSync(RESULT, `${JSON.stringify({ commit, scored_at: new Date().toISOString(), titles: { plants: titles.length - rows.filter((r) => r.group === "goods").length, goods: rows.filter((r) => r.group === "goods").length }, keep, speed_of_the_ai_calls: speed(ai), scores }, null, 1)}\n`);
for (const [k, s] of Object.entries(scores)) console.log(k.padEnd(16), `right ${s.plants.right} · variety ${s.plants.variety} · wrong ${s.plants.wrong} · can't tell ${s.plants.cant_tell} · goods named ${s.goods.wrong}`);
console.log(keep, speed(ai), { usd_so_far: Number(spent().toFixed(3)), calls: calls() });
