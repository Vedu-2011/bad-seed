// Scores the readers people really use (the paste box and the extension) and writes the result the /method page shows.
// Run from the repo root, after committing the reader:
//   node scripts/score-app-reader.mjs scripts/benchmark/dev.csv public/benchmark/app-dev.json
//   node scripts/score-app-reader.mjs <path to heldout.csv> public/benchmark/app-heldout.json
// Prints totals only, never a title, so a test set can be scored without anyone reading it.
import crypto from "node:crypto";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const [dataset, out] = process.argv.slice(2);
if (!dataset || !out) throw new Error("Usage: node scripts/score-app-reader.mjs <titles.csv> <result.json>");

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const READER = ["lib", "public-data/live/bundle.json", "public-data/live/names_other.json", "public-data/live/shop_names.json", "scripts/ext-names.mjs", "scripts/benchmark/app-names.mjs", "scripts/benchmark/score.py"];
if (git("status", "--porcelain", "--", ...READER)) throw new Error("Commit the reader first, so the score names the exact code it ran on.");

// Building the extension's name table takes a while on a busy computer, so the limit is 10 minutes. It only stops a run that hangs.
const run = (reader) => {
  const { dataset: name, dataset_sha256, ...score } = JSON.parse(execFileSync("python3", ["-B", "scripts/benchmark/score.py", dataset, "--timeout", "600", "--", "node", reader], { encoding: "utf8" }));
  return { name, dataset_sha256, score };
};
const paste = run("scripts/benchmark/app-names.mjs");
const ext = run("scripts/ext-names.mjs");
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

const result = {
  dataset: paste.name,
  dataset_sha256: paste.dataset_sha256,
  paste_box: paste.score,
  extension: ext.score,
  reader_commit: git("log", "-1", "--format=%H", "--", ...READER),
  input_sha256: Object.fromEntries(["public-data/live/bundle.json", "public-data/live/names_other.json", "public-data/live/shop_names.json", "scripts/benchmark/score.py"].map((f) => [f, sha(f)])),
  completed_at_utc: new Date().toISOString(),
};
fs.writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
for (const k of ["paste_box", "extension"]) console.log(`${result.dataset} ${k}: ${result[k].right} right, ${result[k].wrong} wrong, ${result[k].cant_tell} can't tell`);
