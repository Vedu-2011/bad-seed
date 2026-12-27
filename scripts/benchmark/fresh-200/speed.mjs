// Times the paste box's reader on dev.csv, 100 titles x 20 rounds after a warm-up, and adds plain Claude's time and cost from its one run.
// node scripts/benchmark/fresh-200/speed.mjs     saves public/benchmark/fresh-200-speed.json
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "esbuild";
import { HERE, REPO, git } from "./names.mjs";
import { PRIVATE, parseCsv } from "./pool.mjs";
import { readLines } from "./ask-claude.mjs";

const WARM_UP = 3, ROUNDS = 20;
const round = (x, places) => Number(x.toFixed(places));
const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
const spread = (list, places) => { const s = [...list].sort((a, b) => a - b); return { middle: round(at(s, 0.5), places), p95: round(at(s, 0.95), places) }; };

const out = path.join(REPO, ".cache/speed-reader.mjs");
await build({
  stdin: { contents: 'export { buildIndex, matchName, nameCheckFor } from "./lib/match"; export { splitList } from "./lib/clean";', resolveDir: REPO, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
});
const { buildIndex, matchName, nameCheckFor, splitList } = await import(out);
const read = (f) => JSON.parse(fs.readFileSync(path.join(REPO, "public-data/live", f), "utf8"));
const index = buildIndex(read("bundle.json").taxa, read("names_other.json")), check = nameCheckFor(index);
const titles = parseCsv(fs.readFileSync(path.join(HERE, "../dev.csv"), "utf8")).map((r) => r.input), ms = [], loadBefore = os.loadavg()[0];
for (let n = 0; n < WARM_UP + ROUNDS; n++) for (const title of titles) {
  const start = performance.now();
  for (const item of splitList(title, 50, check)) matchName(item, index);
  if (n >= WARM_UP) ms.push(performance.now() - start);
}
const calls = readLines(path.join(PRIVATE, "plain-claude-costs.jsonl")).filter((c) => !c.id.startsWith("dev")), answered = new Set(calls.map((c) => c.id)).size;
const result = {
  measured_at_utc: new Date().toISOString(), commit: git(["rev-parse", "HEAD"]),
  computer: { model: execFileSync("sysctl", ["-n", "hw.model"], { encoding: "utf8" }).trim(), chip: os.cpus()[0].model, cores: os.cpus().length, load_before: round(loadBefore, 1), load_after: round(os.loadavg()[0], 1), node: process.version },
  paste_box_reader: { titles: titles.length, rounds: ROUNDS, warm_up_rounds: WARM_UP, timings: ms.length, ms_per_title: spread(ms, 3), usd_per_title: 0 },
  plain_claude: { titles: answered, seconds_per_title: spread(calls.map((c) => c.seconds), 2), usd_per_title: round(calls.reduce((s, c) => s + c.usd, 0) / answered, 5), usd_total: round(calls.reduce((s, c) => s + c.usd, 0), 4), requests_at_once: 4 },
};
fs.writeFileSync(path.join(REPO, "public/benchmark/fresh-200-speed.json"), JSON.stringify(result, null, 1) + "\n");
console.log(result);
