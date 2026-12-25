// Asks the app's own verdict code, once, which sealed plants it calls listed in at least one state: node scripts/benchmark/fresh-200/app-verdict.mjs
// Added after the draw and the first scores, for the app_verdict split. The answer per title goes to the private folder. It prints counts and the file's hash.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { NAMES_COMMIT, REPO, git, loadNames, sha256 } from "./names.mjs";
import { PRIVATE } from "./pool.mjs";

const ON_DATE = "2026-12-25", NOT_LISTED = "NL", bundled = path.join(REPO, ".cache/app-verdict.mjs");
if (git(["diff", "--name-only", NAMES_COMMIT, "--", "lib", "public-data"])) throw new Error("The app here is not the one on main");
await build({ stdin: { contents: 'export { verdictFor } from "./lib/verdict"; export { buildIndex } from "./lib/match";', resolveDir: REPO, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: bundled, logLevel: "error" });
const { verdictFor, buildIndex } = await import(bundled), { bundle } = loadNames();
const index = buildIndex(bundle.taxa, JSON.parse(fs.readFileSync(path.join(REPO, "public-data/live/names_other.json"), "utf8")));
const states = [...new Set(bundle.entries.map((e) => e.state))].filter((s) => s !== "US"); // the federal list is part of every state's answer
const rows = JSON.parse(fs.readFileSync(path.join(PRIVATE, "set.json"), "utf8")).filter((r) => r.key);
const listed = Object.fromEntries(rows.map((r) => [r.id, states.some((s) => verdictFor(r.key, s, bundle, index, ON_DATE).rung !== NOT_LISTED)]));
const text = JSON.stringify(listed);
fs.writeFileSync(path.join(PRIVATE, "app-verdict.json"), text, { mode: 0o600, flag: "wx" });
const count = (group, want) => rows.filter((r) => r.group === group && listed[r.id] === want).length;
console.log({ states: states.length, listed: { app_lists: count("listed", true), app_does_not: count("listed", false) }, not_listed: { app_lists: count("not_listed", true), app_does_not: count("not_listed", false) }, sha256: sha256(text) });
