// T6 of docs/checks/untested-plan.md: the app's own answer code against a table of expected answers made before the app had its data.
// With --latin it runs again and types the scientific name wherever the app couldn't tell a common name apart. I added that after I saw the first result, so it has no bar.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "esbuild";

const LATIN = process.argv.includes("--latin");
const DAY = "2026-12-27";
const data = process.env.CK_DATA_DIR ?? path.join(os.homedir(), "Hackathons/_data/cracklehacks");
const out = path.resolve(".cache/state-answers.mjs");
await build({
  stdin: { contents: 'export { buildIndex } from "./lib/match"; export { verdictFor } from "./lib/verdict"; export { DataBundle } from "./lib/schema";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
});
const { DataBundle, buildIndex, verdictFor } = await import(out);
const read = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const bundle = DataBundle.parse(read("bundle.json"));
const index = buildIndex(bundle.taxa, read("names_other.json"));

const ON_LAW = ["BAN", "LAW", "VAR", "REG"];
const kind = (rung) => (rung === "NL" ? "not listed" : rung === "CT" ? "can't tell" : "listed");
const rows = [];
const typed = [];
const noPlant = { inputs: [], cells: 0, same_kind: 0 }; // things typed that don't name one plant, so "can't tell" is right in every state
let cells = 0, sameKind = 0, sameWords = 0, missedLaw = 0;
const { cases } = JSON.parse(fs.readFileSync(path.join(data, "tests/cases.json"), "utf8"));
for (const c of cases) {
  const unsure = LATIN && c.accepted_name && Object.values(c.expected_by_state).some((x) => x.combined_headline && x.combined_headline !== "CT") && verdictFor(c.input, "CA", bundle, index, DAY).rung === "CT";
  const input = unsure ? c.accepted_name : c.input;
  if (unsure) typed.push(c.input);
  if (!c.accepted_name) noPlant.inputs.push(c.input);
  for (const [state, cell] of Object.entries(c.expected_by_state)) {
    const want = cell.combined_headline;
    if (!want) continue; // the table's federal column. The app adds the federal list to every state
    const v = verdictFor(input, state, bundle, index, DAY);
    cells += 1;
    sameKind += kind(v.rung) === kind(want);
    if (!c.accepted_name) {
      if (want !== "CT") throw new Error(`${c.input} has no plant name but the table answers ${want}`);
      noPlant.cells += 1;
      noPlant.same_kind += v.rung === "CT";
    }
    sameWords += v.rung === want;
    const missed = v.rung === "NL" && ON_LAW.includes(want);
    missedLaw += missed;
    if (v.rung !== want) rows.push({ input: c.input, state, table: want, app: v.rung, differs_on: kind(v.rung) === kind(want) ? "words" : "listed or not", app_missed_a_law_list: missed });
  }
}
const result = { date_used: DAY, ...(LATIN ? { typed_as_scientific_name: typed } : {}), plants: cases.length, states: new Set(cases.flatMap((c) => Object.keys(c.expected_by_state).filter((s) => c.expected_by_state[s].combined_headline))).size,
  cells, same_kind: sameKind, same_words: sameWords, app_missed_a_law_list: missedLaw, names_no_plant: noPlant, ...(LATIN ? {} : { passed: sameKind / cells >= 0.95 && missedLaw === 0 }), rows };
const text = JSON.stringify(result, null, 1) + "\n";
fs.writeFileSync(`docs/checks/runs/state-answers${LATIN ? "-latin" : ""}.json`, text);
console.log(text);
