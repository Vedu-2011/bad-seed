// Wrong answers that go the other way: node scripts/benchmark/live-reader-fix/missed.mjs
// A missed warning is a wrong answer that says "not listed" in a state where the app would warn about the right plant.
// Written after the score, from the saved answers. It runs no reader and scores nothing again. Counts only: no title is printed or saved in the repo.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { HERE, REPO, loadNames, mark } from "./names.mjs";
import { PRIVATE, readJson } from "./pool.mjs";
import { warner } from "./score.mjs";

const outfile = path.join(REPO, ".cache/missed-verdict.mjs"), read = (f) => readJson(path.join(REPO, "public-data/live", f));
await build({ stdin: { contents: 'export { verdictFor } from "./lib/verdict"; export { buildIndex } from "./lib/match";', resolveDir: REPO, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile, logLevel: "error" });
const { verdictFor, buildIndex } = await import(outfile), bundle = read("bundle.json"), index = buildIndex(bundle.taxa, read("names_other.json"));
const states = [...new Set(bundle.entries.map((e) => e.state))].filter((s) => s !== "US"), rung = (plant, state) => verdictFor(plant, state, bundle, index, "2026-12-27").rung;
const names = loadNames(), warns = await warner(), set = readJson(path.join(PRIVATE, "set.json")), saved = readJson(path.join(PRIVATE, "answers.json")), pool = readJson(path.join(PRIVATE, "practice-pool.json"));

function count(rows, answers) {
  const out = { wrong: 0, wrong_plant_warnings: 0, missed_warnings: 0, missed_and_no_warning_anywhere: 0, states_missed_at_most: 0, verdicts_missed: {} };
  rows.forEach((r, i) => {
    if (r.group === "goods" || mark(answers[i], r.key, names) !== "wrong") return;
    const missed = states.filter((s) => !["NL", "CT"].includes(rung(r.key, s)) && rung(answers[i], s) === "NL"), other = warns(answers[i]);
    out.wrong++;
    if (other) out.wrong_plant_warnings++;
    if (!missed.length) return;
    out.missed_warnings++;
    if (!other) out.missed_and_no_warning_anywhere++;
    out.states_missed_at_most = Math.max(out.states_missed_at_most, missed.length);
    for (const v of new Set(missed.map((s) => rung(r.key, s)))) out.verdicts_missed[v] = (out.verdicts_missed[v] ?? 0) + 1;
  });
  return out;
}
const who = ["live_paste", "fixed_paste", "live_extension", "fixed_extension"];
const result = { newest: Object.fromEntries(who.map((k) => [k, count(set, saved[k])])), left: Object.fromEntries(who.map((k) => [k, count(pool, pool.map((r) => r[k].answer))])) };
fs.writeFileSync(path.join(HERE, "missed.json"), `${JSON.stringify(result, null, 1)}\n`);
for (const [name, all] of Object.entries(result)) for (const [k, v] of Object.entries(all)) console.log(name.padEnd(6), k.padEnd(15), JSON.stringify(v));
