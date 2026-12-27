// Scores the baselines and the reader that is live today, once: node scripts/benchmark/fresh-200/baselines.mjs LISTS_JSON
// Answers go to the private folder; public/benchmark/fresh-200-baselines.json gets counts only.
import fs from "node:fs";
import path from "node:path";
import { rowHash } from "./draw.mjs";
import { HERE, NAMES_COMMIT, REPO, git, loadNames, sha256 } from "./names.mjs";
import { PRIVATE } from "./pool.mjs";
import { appReaders, namesFrom, runReader, table, withAppVerdict } from "./score.mjs";
import { EFFORT, MODEL, PROMPT, readLines } from "./ask-claude.mjs";

const LISTS_SHA256 = "20dbc7bed95085390c3f6f72fa0a6c841ec0f130749400b18e3adcad9fe27e0d"; // the names file baseline.py was scored with before
const READER_PATHS = ["lib", "extension", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs", "scripts/benchmark/baseline.py"];
const OUT = path.join(REPO, "public/benchmark/fresh-200-baselines.json"), lists = path.resolve(process.argv[2] ?? "");

if (fs.existsSync(OUT)) throw new Error("The baselines were already scored");
if (git(["status", "--porcelain", "--", HERE])) throw new Error("Commit this folder before the run");
if (git(["diff", "--name-only", NAMES_COMMIT, "--", ...READER_PATHS])) throw new Error("The reader here is not the one on main");
if (sha256(fs.readFileSync(lists)) !== LISTS_SHA256) throw new Error("Not the baseline's names file");
const manifest = JSON.parse(fs.readFileSync(path.join(HERE, "manifest.json"), "utf8")), set = fs.readFileSync(path.join(PRIVATE, "set.json"));
const rows = withAppVerdict(JSON.parse(set), PRIVATE), salt = fs.readFileSync(path.join(PRIVATE, "salt.txt"), "utf8"), names = loadNames();
if (sha256(set) !== manifest.private_files_sha256["set.json"] || rows.some((r, i) => rowHash(r, salt) !== manifest.rows[i].title_answer_group_hmac_sha256)) throw new Error("The sealed titles changed");

const titles = rows.map((r) => r.title), app = appReaders(REPO), claude = new Map(readLines(path.join(PRIVATE, "plain-claude.jsonl")).map((r) => [r.id, r]));
const python = (...args) => async (t) => ({ answers: namesFrom(await runReader(["python3", "-B", ...args], t, REPO), t) });
const readers = {
  exact_names: python("scripts/benchmark/baseline.py", "--lists", lists),
  exact_names_with_the_apps_names: python("scripts/benchmark/fresh-200/exact_same_names.py"),
  live_paste_box: app.paste_box, live_extension_title_only: app.extension_title_only,
  plain_claude: async () => ({ answers: rows.map((r) => claude.get(r.id).answer) }),
};
const got = Object.fromEntries(await Promise.all(Object.entries(readers).map(async ([name, run]) => {
  const file = path.join(PRIVATE, `answers-${name}.json`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(await run(titles)), { mode: 0o600, flag: "wx" });
  return [name, JSON.parse(fs.readFileSync(file, "utf8"))];
})));
const scored = Object.fromEntries(Object.entries(got).map(([name, g]) => [name, { ...table(rows, g.answers, names).result, ...(g.asked && { asked_which_plant: g.asked.filter(Boolean).length, split_into_several_plants: g.split.filter(Boolean).length }) }]));
fs.writeFileSync(OUT, JSON.stringify({
  set: "200 real shop titles that name a plant and 30 things that are not plants, drawn Dec 25 2026 and kept outside this repo", rules: "scripts/benchmark/fresh-200/README.md",
  scored_at_utc: new Date().toISOString(), live_reader_commit: NAMES_COMMIT, scored_at_commit: git(["rev-parse", "HEAD"]), set_sha256: sha256(set),
  answers_written_by: "Code only, from the scientific name each shop prints in its own text. No AI and no botanist checked them.",
  goods_note: "In goods the right answer is cant_tell.",
  changed_later: "Scored again the same day from the same saved answers, after a code review. New: the two app_verdict groups. Fixed: of_wrong now counts a genus with a variety name in quotes as genus_only. No right, other variety, wrong or can't tell count changed.",
  plain_claude: { model: MODEL, effort: EFFORT, prompt: PROMPT }, readers: scored,
}, null, 1) + "\n");
for (const [name, r] of Object.entries(scored)) for (const g of ["plants", "listed", "not_listed", "plants_never_run_by_my_readers", "goods"]) console.log(name, g, JSON.stringify([r[g].right, r[g].variety, r[g].wrong, r[g].cant_tell, r[g].total]), JSON.stringify(r[g].of_wrong));
