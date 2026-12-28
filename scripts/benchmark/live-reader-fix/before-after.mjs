// The three older sets of 200, with the reader that was live on Dec 27 and with the fix: node scripts/benchmark/live-reader-fix/before-after.mjs
// The fix was built while looking at these titles, so its scores here are practice scores. Counts only: no title is printed or saved in the repo.
import fs from "node:fs";
import path from "node:path";
import { HERE, REPO, git, loadNames, sha256 } from "./names.mjs";
import { DATA, readJson } from "./pool.mjs";
import { LIVE, LIVE_FOLDER, line, readers, tally, warner } from "./score.mjs";

const SETS = { first: "titles-fresh-200", second: "titles-sealed-ai", third: "titles-reader-2" };
if (git(["rev-parse", "--short=7", "HEAD"], LIVE_FOLDER) !== LIVE || git(["status", "--porcelain", "--", "lib", "public-data", "scripts"], LIVE_FOLDER)) throw new Error(`.cache/live is not a clean checkout of ${LIVE}`);
const names = loadNames(), warns = await warner(), sets = {};
const loaded = Object.entries(SETS).map(([set, folder]) => ({ set, file: path.join(DATA, folder, "set.json") })).map((x) => ({ ...x, rows: readJson(x.file) }));
const titles = loaded.flatMap((x) => x.rows.map((r) => r.title));
const [live, fixed] = await Promise.all([readers(LIVE_FOLDER, titles), readers(REPO, titles)]);
let at = 0;
for (const { set, file, rows } of loaded) {
  const scores = {};
  for (const [who, both] of Object.entries({ live, fixed })) for (const [surface, answers] of Object.entries(both)) {
    const { result } = tally(rows, answers.slice(at, at + rows.length), names, warns);
    scores[`${who}_${surface}`] = result;
    console.log(set.padEnd(6), who.padEnd(5), surface.padEnd(9), line(result));
  }
  sets[set] = { set_sha256: sha256(fs.readFileSync(file)), listed: rows.filter((r) => r.group === "listed").length, scores };
  at += rows.length;
}
fs.writeFileSync(path.join(HERE, "before-after.json"), `${JSON.stringify({ live_commit: LIVE, fixed_reader_commit: git(["log", "-1", "--format=%H", "--", "lib/match.ts"]), sets }, null, 1)}\n`);
