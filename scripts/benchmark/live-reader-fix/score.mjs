// The one scored run on the fresh set: node scripts/benchmark/live-reader-fix/score.mjs [--check]
// --check does every check and runs the readers on the last sealed set, which is a practice set now. It reads nothing sealed.
// It stops if anything is not committed and pushed, if the sealed file changed, if the reader or this code changed after the draw, or if a score is already saved.
// The reader that is live today is scored next to the fixed one, on the same titles, in the same run.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { READER, pushedCommit } from "./draw.mjs";
import { HERE, REPO, git, loadNames, mark, sha256 } from "./names.mjs";
import { DATA, PRIVATE, readJson } from "./pool.mjs";

const FOLDER = "scripts/benchmark/live-reader-fix", MARKS = ["right", "variety", "wrong", "cant_tell"], ON_DATE = "2026-12-27", TRIES = 6;
export const LIVE = "1b6f9b6", LIVE_FOLDER = path.join(REPO, ".cache/live"); // git worktree add --detach .cache/live 1b6f9b6, with this folder's node_modules
export const BAR = { wrong_at_most: 2, wrong_plant_warnings_at_most: 0 };
const Z = 1.959963984540054, round = (x) => Math.round(x * 10_000) / 10_000;
/** The 95% range of a share (Wilson). */
function range(k, n) {
  const p = k / n, d = 1 + (Z * Z) / n, mid = (p + (Z * Z) / (2 * n)) / d, half = (Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n))) / d;
  return [round(Math.max(0, mid - half)), round(Math.min(1, mid + half))];
}

/** Runs one reader over all titles. Only a crash or a missing line is tried again, never a poor answer. No title is ever printed. */
async function run(script, titles, cwd) {
  for (let n = 1; n <= TRIES; n++) {
    const { code, out } = await new Promise((done) => {
      const child = spawn("node", [script], { cwd, stdio: ["pipe", "pipe", "ignore"] }), parts = [];
      child.stdout.on("data", (d) => parts.push(d));
      child.on("error", () => done({ code: -1, out: "" }));
      child.on("close", (c) => done({ code: c, out: Buffer.concat(parts).toString("utf8") }));
      child.stdin.on("error", () => {});
      child.stdin.end(titles.map((t) => `${t}\n`).join(""));
    });
    const lines = out.split("\n").filter(Boolean);
    if (code === 0 && lines.length === titles.length) return lines.map((l) => JSON.parse(l));
  }
  throw new Error(`${path.basename(script)} gave no usable answers`);
}
/** The paste box (a title it asks about or splits counts as "Can't tell") and the extension with the title only, as if the shopper pressed "Check". */
export async function readers(dir, titles) {
  const [paste, page, extension] = await Promise.all([run("scripts/benchmark/app-names.mjs", titles, dir), run(path.join(HERE, "page-asks.mjs"), titles, dir), run("scripts/ext-names.mjs", titles, dir)]);
  if ([paste, extension].some((l) => l.some((x, i) => x.input !== titles[i]))) throw new Error("A reader's answers don't line up with the titles");
  return { paste: paste.map((l, i) => (page[i].asks || page[i].items > 1 ? null : l.accepted_name)), extension: extension.map((l) => l.accepted_name) };
}

/** Does the app show a warning for this plant in at least one state? "Not listed" and "Can't tell" are not warnings. The app's own verdict code says it. */
export async function warner() {
  const outfile = path.join(REPO, ".cache/live-reader-fix-verdict.mjs");
  await build({ stdin: { contents: 'export { verdictFor } from "./lib/verdict"; export { buildIndex } from "./lib/match";', resolveDir: REPO, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile, logLevel: "error" });
  const { verdictFor, buildIndex } = await import(outfile), read = (f) => readJson(path.join(REPO, "public-data/live", f)), bundle = read("bundle.json"), index = buildIndex(bundle.taxa, read("names_other.json"));
  const states = [...new Set(bundle.entries.map((e) => e.state))].filter((s) => s !== "US"), known = new Map(); // the federal list is part of every state's answer
  return (plant) => {
    if (!known.has(plant)) known.set(plant, states.some((s) => !["NL", "CT"].includes(verdictFor(plant, s, bundle, index, ON_DATE).rung)));
    return known.get(plant);
  };
}

export function tally(rows, answers, names, warns) {
  const marks = rows.map((r, i) => mark(answers[i], r.key, names));
  const count = (keep) => {
    const ids = rows.flatMap((r, i) => (keep(r) ? [i] : [])), n = ids.length;
    const at = Object.fromEntries(MARKS.map((m) => [m, ids.filter((i) => marks[i] === m).length])), off = (m) => ids.filter((i) => marks[i] === m && warns(answers[i])).length;
    return { ...at, total: n, wrong_plant_warnings: off("wrong"), other_variety_warnings: off("variety"), range_95: Object.fromEntries(MARKS.map((m) => [m, range(at[m], n)])) };
  };
  return { marks, result: { plants: count((r) => r.group !== "goods"), listed: count((r) => r.group === "listed"), not_listed: count((r) => r.group === "not_listed"), goods: count((r) => r.group === "goods") } };
}
export const line = (s) => `right ${s.plants.right} · variety ${s.plants.variety} · wrong ${s.plants.wrong} · can't tell ${s.plants.cant_tell} · wrong-plant warnings ${s.plants.wrong_plant_warnings} · goods named ${s.goods.wrong}`;

async function main() {
  const RESULT = path.join(HERE, "result.json"), STARTED = path.join(PRIVATE, "SCORE-STARTED.json"), check = process.argv.includes("--check");
  const commit = check ? null : pushedCommit(), names = loadNames();
  if (git(["rev-parse", "--short=7", "HEAD"], LIVE_FOLDER) !== LIVE || git(["status", "--porcelain", "--", "lib", "public-data", "scripts"], LIVE_FOLDER)) throw new Error(`.cache/live is not a clean checkout of ${LIVE}`);
  if (check) {
    const rows = readJson(path.join(DATA, "titles-reader-2/set.json")), warns = await warner();
    for (const [who, dir] of [["live", LIVE_FOLDER], ["fixed", REPO]]) for (const [surface, answers] of Object.entries(await readers(dir, rows.map((r) => r.title)))) console.log("practice", who.padEnd(5), surface.padEnd(9), line(tally(rows, answers, names, warns).result));
    return;
  }
  if (fs.existsSync(RESULT) || fs.existsSync(STARTED) || git(["log", "--all", "--format=%h", "--", `${FOLDER}/result.json`])) throw new Error("This set was already scored");
  const set = fs.readFileSync(path.join(PRIVATE, "set.json")), manifest = readJson(path.join(HERE, "manifest.json"));
  if (sha256(set) !== manifest.private_files_sha256["set.json"]) throw new Error("The sealed titles changed");
  if (git(["diff", "--name-only", manifest.rules_commit, "HEAD", "--", ...READER, FOLDER, `:(exclude)${FOLDER}/manifest.json`])) throw new Error("The reader or this code changed after the draw");
  fs.writeFileSync(STARTED, JSON.stringify({ commit, at: new Date().toISOString() }), { mode: 0o600, flag: "wx" });
  const rows = JSON.parse(set), titles = rows.map((r) => r.title), warns = await warner(), fixed = await readers(REPO, titles), live = await readers(LIVE_FOLDER, titles);
  const answers = { fixed_paste: fixed.paste, fixed_extension: fixed.extension, live_paste: live.paste, live_extension: live.extension };
  fs.writeFileSync(path.join(PRIVATE, "answers.json"), JSON.stringify(answers), { mode: 0o600, flag: "wx" });
  const scores = Object.fromEntries(Object.entries(answers).map(([k, a]) => [k, tally(rows, a, names, warns).result]));
  const passes = (s) => s.plants.wrong <= BAR.wrong_at_most && s.plants.wrong_plant_warnings + s.goods.wrong_plant_warnings <= BAR.wrong_plant_warnings_at_most;
  fs.writeFileSync(RESULT, JSON.stringify({ scored_at: new Date().toISOString(), commit, live_commit: LIVE, plants: rows.filter((r) => r.group !== "goods").length, goods: rows.filter((r) => r.group === "goods").length, bar: BAR,
    passes: { paste: passes(scores.fixed_paste), extension: passes(scores.fixed_extension) }, scores }, null, 1) + "\n");
  for (const [k, s] of Object.entries(scores)) console.log(k.padEnd(16), line(s));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
