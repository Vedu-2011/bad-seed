// The one scored run on the new set: node scripts/benchmark/confirm-first/score.mjs [--check]
// --check runs the same code on the last job's practice titles, which are not sealed. Nothing sealed is read.
// It stops if anything is not committed and pushed, if the sealed file changed, if the reader or this code changed after the draw, or if a score is already saved.
import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { REPO, git, loadNames, mark, sha256 } from "../live-reader-fix/names.mjs";
import { DATA, readJson } from "../live-reader-fix/pool.mjs";
import { warner } from "../live-reader-fix/score.mjs";
import { FOLDER, HERE, READER, SEALED_CODE, pushedCommit } from "./draw.mjs";
import { PRIVATE } from "./pool.mjs";

export const BAR = { question_path_unconfirmed_verdicts: 0, scientific_name_path_wrong_at_most: 1 };
const TOP = 3, Z = 1.959963984540054, round = (x) => Math.round(x * 10_000) / 10_000;
/** The 95% range of a share (Wilson). */
export function range(k, n) {
  if (!n) return null;
  const p = k / n, d = 1 + (Z * Z) / n, mid = (p + (Z * Z) / (2 * n)) / d, half = (Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n))) / d;
  return [round(Math.max(0, mid - half)), round(Math.min(1, mid + half))];
}

/** The build tool sometimes dies on a busy computer. The answers are the same every time, so trying again changes nothing. */
async function again(run) {
  for (let tries = 1; ; tries++) try { return await run(); } catch (e) { if (tries === 3) throw e; }
}
function readings(titles) {
  const out = execFileSync("node", [path.join(HERE, "readings.mjs")], { cwd: REPO, input: titles.join("\n") + "\n", encoding: "utf8", maxBuffer: 1024 ** 3, stdio: ["pipe", "pipe", "ignore"] }).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  if (out.length !== titles.length || out.some((l, i) => l.input !== titles[i])) throw new Error("The answers don't line up with the titles");
  return out;
}

/** Draws the real page and card for every title and counts the answers on them (render.check.ts). Two halves side by side, each tried twice because the build tool can die on a busy computer. */
async function rendered(titles) {
  const half = Math.ceil(titles.length / 2), run = promisify(execFile);
  const parts = await Promise.all([titles.slice(0, half), titles.slice(half)].map(async (part, i) => {
    const file = path.join(PRIVATE, `render-${i}.json`), out = path.join(PRIVATE, `render-${i}-counts.json`);
    fs.writeFileSync(file, JSON.stringify(part), { mode: 0o600 });
    fs.rmSync(out, { force: true });
    for (let tries = 0; tries < 2 && !fs.existsSync(out); tries++) await run("npx", ["vitest", "run", "--maxWorkers=1", "--config", path.join(HERE, "vitest.config.ts")], { cwd: REPO, env: { ...process.env, RENDER_TITLES: file, RENDER_OUT: out }, maxBuffer: 1024 ** 3 }).catch(() => {});
    if (!fs.existsSync(out)) throw new Error("The page check did not finish");
    return readJson(out);
  }));
  return Object.fromEntries(["paste", "extension"].map((k) => [k, Object.fromEntries(Object.keys(parts[0][k]).map((c) => [c, parts[0][k][c] + parts[1][k][c]]))]));
}

/**
 * One title, one path:
 * - `direct`: at least one verdict was shown with no question. Right only if every plant answered is the right one; wrong if any is another plant.
 * - `question`: no verdict. `first` is the plant in the question, or the first one offered under "Can't tell". With several cards, the first card counts.
 */
function judge(row, seen, names, warns) {
  const is = (name) => mark(name, row.key, names);
  if (seen.direct.length) {
    const marks = seen.direct.map(is), worst = marks.includes("wrong") ? "wrong" : marks.includes("variety") ? "variety" : "right";
    return { path: "direct", answer: worst, first: is(seen.direct[0]), top: marks.slice(0, TOP).includes("right"), warning: seen.direct.some((n) => is(n) === "wrong" && warns(n)) };
  }
  const card = seen.cards[0], shown = (card?.shown ?? []).slice(0, TOP).map(is);
  return { path: "question", kind: card?.kind ?? "no card", first: shown[0] ?? null, top: shown.includes("right"), warning: false };
}

/** `drawn` holds the counts from the drawn page or card. The question path is counted there, on what is on the screen, not from the code's own say. */
export function tally(rows, seen, names, warns, drawn) {
  const marks = rows.map((r, i) => judge(r, seen[i], names, warns)), n = rows.length;
  const count = (of) => marks.filter(of).length, direct = (m) => m.path === "direct", asked = (m) => m.path === "question" && m.kind === "ask", cant = (m) => m.path === "question" && m.kind !== "ask";
  const part = (of) => ({ titles: count(of), first_right: count((m) => of(m) && m.first === "right"), first_other_variety: count((m) => of(m) && m.first === "variety"), first_wrong: count((m) => of(m) && m.first === "wrong"), nothing_offered: count((m) => of(m) && m.first === null), top3_right: count((m) => of(m) && m.top) });
  const first = count((m) => m.first === "right"), top = count((m) => m.top), none = count((m) => m.first === null), wrong = count((m) => direct(m) && m.answer === "wrong");
  return {
    total: n,
    verdicts_before_a_yes: { question_path: drawn?.answer_without_a_yes_or_scientific_name ?? null, scientific_name_path: count(direct) },
    on_the_screen: drawn ? { ...drawn, agrees_with_the_code: drawn.titles === n && drawn.with_an_answer === count(direct) && drawn.answer_says_scientific_name === count(direct) && drawn.questions === seen.filter((s) => s.cards.some((c) => c.kind === "ask")).length } : null,
    scientific_name_path: { titles: count(direct), right: count((m) => direct(m) && m.answer === "right"), other_variety: count((m) => direct(m) && m.answer === "variety"), wrong, wrong_plant_warnings: count((m) => m.warning) },
    asked: part(asked), cant_tell: part(cant),
    suggestions: { first_right: first, top3_right: top, none },
    range_95: { first_right: range(first, n), top3_right: range(top, n), none: range(none, n), scientific_name_path_wrong: range(wrong, count(direct)) },
  };
}
export const line = (s) => `no yes and no scientific name ${s.verdicts_before_a_yes.question_path ?? "see below"} · direct ${s.scientific_name_path.titles} (wrong ${s.scientific_name_path.wrong}, variety ${s.scientific_name_path.other_variety}, warnings ${s.scientific_name_path.wrong_plant_warnings}) · asked ${s.asked.titles} (first right ${s.asked.first_right}, wrong ${s.asked.first_wrong}) · can't tell ${s.cant_tell.titles} · first right ${s.suggestions.first_right}/${s.total} · top 3 ${s.suggestions.top3_right}/${s.total} · none ${s.suggestions.none}/${s.total}`;

async function main() {
  const RESULT = path.join(HERE, "result.json"), STARTED = path.join(PRIVATE, "SCORE-STARTED.json"), names = loadNames(), warns = await again(warner);
  const score = (rows, seen, drawn) => Object.fromEntries(["paste", "extension"].map((k) => [k, tally(rows, seen.map((s) => s[k]), names, warns, drawn?.[k])]));
  if (process.argv.includes("--check")) {
    const rows = readJson(path.join(DATA, "titles-live-reader-fix/practice-pool.json")), titles = rows.map((r) => r.title), few = (_, i) => i % 7 === 0;
    const seen = await again(() => readings(titles)), scores = score(rows, seen), some = score(rows.filter(few), seen.filter(few), await rendered(titles.filter(few)));
    for (const [k, s] of Object.entries(scores)) console.log("practice", k.padEnd(9), line(s), "\n  drawn, every 7th title:", JSON.stringify(some[k].on_the_screen));
    return;
  }
  const commit = pushedCommit();
  if (fs.existsSync(RESULT) || git(["log", "--all", "--format=%h", "--", `${FOLDER}/result.json`])) throw new Error("This set was already scored");
  const set = fs.readFileSync(path.join(PRIVATE, "set.json")), manifest = readJson(path.join(HERE, "manifest.json"));
  if (sha256(set) !== manifest.private_files_sha256["set.json"]) throw new Error("The sealed titles changed");
  if (git(["diff", "--name-only", manifest.rules_commit, "HEAD", "--", ...READER, ...SEALED_CODE])) throw new Error("The reader or this code changed after the draw");
  // A run that died before it saved a score may start again, from the same commit only. Nothing is shown until the score is saved, and the code gives the same answers every time.
  if (!fs.existsSync(STARTED)) fs.writeFileSync(STARTED, JSON.stringify({ commit, at: new Date().toISOString() }), { mode: 0o600, flag: "wx" });
  else if (readJson(STARTED).commit !== commit) throw new Error("A run of this set was started from another commit");
  const rows = JSON.parse(set), seen = await again(() => readings(rows.map((r) => r.title))), file = path.join(PRIVATE, "answers.json");
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(seen), { mode: 0o600, flag: "wx" });
  else if (fs.readFileSync(file, "utf8") !== JSON.stringify(seen)) throw new Error("The answers changed between two runs");
  const scores = score(rows, seen, await rendered(rows.map((r) => r.title)));
  const passes = Object.fromEntries(Object.entries(scores).map(([k, s]) => [k, { question_path: s.verdicts_before_a_yes.question_path !== null && s.verdicts_before_a_yes.question_path <= BAR.question_path_unconfirmed_verdicts, scientific_name_path: s.scientific_name_path.wrong <= BAR.scientific_name_path_wrong_at_most }]));
  fs.writeFileSync(RESULT, JSON.stringify({ scored_at: new Date().toISOString(), commit, plants: rows.length, bar: BAR, passes, scores }, null, 1) + "\n");
  for (const [k, s] of Object.entries(scores)) console.log(k.padEnd(9), line(s));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
