// Scores the finished reader on the sealed titles, one time:
//   node scripts/benchmark/fresh-200/score_after.mjs --reader READER_CHECKOUT --check   every check, and a trial on dev.csv and the shop titles that are not sealed.
//   node scripts/benchmark/fresh-200/score_after.mjs --reader READER_CHECKOUT           the one run. --resume finishes a run that stopped before it gave a score.
// It stops if a title, an answer, this code or the USDA names changed, or if a run was already started. It prints counts only.
// The misses code can't explain go to after-other.json in the private folder, for a person to read after the score is saved.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { rowHash } from "./draw.mjs";
import { HERE, NAMES_COMMIT, REPO, git, loadNames, sha256, speciesOf } from "./names.mjs";
import { DATA, PRIVATE, PhraseFinder, parseCsv, plain, repoTexts } from "./pool.mjs";
import { APP_VERDICT_SHA256, MARKS, appReaders, table, withAppVerdict } from "./score.mjs";

export const PINNED = ["names.mjs", "pool.mjs", "draw.mjs", "key.mjs", "score.mjs", "score_after.mjs", "page-asks.mjs"];
const READER_PATHS = ["lib", "extension", "public-data", "scripts", "package.json", "package-lock.json", ":(exclude)scripts/benchmark/fresh-200"];
const READER_CODE = ["lib", "extension", "public-data", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs"];
const FLAGS = ["--reader", "--check", "--resume"], RESULT = "public/benchmark/fresh-200-after.json", STARTED = "AFTER-STARTED.json";
const MOST_WORDS_IN_A_NAME = 6;
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const readDev = () => parseCsv(fs.readFileSync(path.join(HERE, "../dev.csv"), "utf8")).map((r) => r.input);
/** Shop titles outside the sealed set, to see that the reader gets through them all. */
const unsealedTitles = (sealed) => {
  const taken = new Set(sealed.map(plain));
  return [...new Set(readJson(path.join(DATA, "titles-test/pool.json")).map((r) => r.title))].filter((t) => !taken.has(plain(t)));
};
export const pins = () => Object.fromEntries(PINNED.map((f) => [f, sha256(fs.readFileSync(path.join(HERE, f)))]));

const noX = (s) => plain(s).split(" ").filter((w) => w !== "x").join(" "); // "Abelia x grandiflora" and "Abelia × grandiflora" are one name
/** Sorts a miss by what code can see in the title. Order: not in the app's names, the plant's own clear name is there, only a shared name is there, other. */
export function missSorter(names, readerNames) {
  const means = new Map();
  for (const p of names.plants) for (const n of [p.name, ...p.synonyms, ...p.common]) {
    const k = noX(n);
    if (k) means.set(k, (means.get(k) ?? new Set()).add(speciesOf(p.name)));
  }
  return (row) => {
    if (row.key === null) return "named_a_plant_for_something_else";
    if (!readerNames.has(row.key)) return "plant_not_in_the_apps_names";
    const words = noX(row.title).split(" "), found = [];
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j <= Math.min(words.length, i + MOST_WORDS_IN_A_NAME); j++) found.push(means.get(words.slice(i, j).join(" ")));
    const own = found.filter((s) => s?.has(speciesOf(row.key)));
    if (own.some((s) => s.size === 1)) return "clear_name_with_other_words_around_it";
    return own.length ? "everyday_name_shared_by_several_plants" : "other";
  };
}

/** Everything that can fail is checked here, before the run is marked as started. */
async function prepare({ manifest, pinned, folder, out, reader, resume, trialTitles = unsealedTitles, verdictHash = APP_VERDICT_SHA256 }) {
  if (fs.existsSync(out)) throw new Error("The finished reader was already scored");
  const set = fs.readFileSync(path.join(folder, "set.json")), salt = fs.readFileSync(path.join(folder, "salt.txt"), "utf8");
  if (sha256(set) !== manifest.private_files_sha256["set.json"]) throw new Error("set.json is not the file that was sealed");
  const rows = withAppVerdict(JSON.parse(set), folder, verdictHash);
  if (rows.length !== manifest.rows.length || rows.some((r, i) => r.id !== manifest.rows[i].id || rowHash(r, salt) !== manifest.rows[i].title_answer_group_hmac_sha256)) throw new Error("A title or answer is not the one that was sealed");
  const now = pins(), changed = PINNED.filter((f) => now[f] !== pinned[f]);
  if (changed.length) throw new Error(`Changed after it was pinned: ${changed.join(", ")}`);
  for (const f of ["bundle.json", "names_other.json"]) if (sha256(git(["show", `${NAMES_COMMIT}:public-data/live/${f}`])) !== manifest.names[f]) throw new Error(`${f} is not the sealed one`);
  if (git(["status", "--porcelain", "--", ...READER_PATHS], reader)) throw new Error("Commit the reader before the run");
  const commit = git(["rev-parse", "HEAD"], reader), started = path.join(folder, STARTED), app = appReaders(reader);
  if (fs.existsSync(started) !== Boolean(resume)) throw new Error(resume ? "There is no stopped run to finish" : "A run was already started. If it stopped partway, use --resume");
  const tries = resume ? readJson(started).tries : [];
  if (resume && readJson(started).finished_at_utc) throw new Error("The finished reader was already scored");
  if (!resume && fs.readdirSync(folder).some((f) => f.startsWith("after-"))) throw new Error("There are saved answers but no started run. Look at the private folder first");
  const live = path.join(reader, "public-data/live"), dev = readDev(), more = trialTitles(rows.map((r) => r.title));
  const readerNames = new Set([...readJson(path.join(live, "bundle.json")).taxa.map((t) => t.accepted_name), ...readJson(path.join(live, "names_other.json")).map((r) => r[1])]);
  const finder = new PhraseFinder(rows.map((r) => plain(r.title)));
  for (const text of repoTexts([commit], reader)) finder.read(text);
  for (const ask of Object.values(app)) {
    if ((await ask(dev)).answers.every((a) => a === null)) throw new Error("The reader names no plant on dev.csv");
    await ask(more);
  }
  return { rows, commit, started, tries, app, set, readerNames, found: finder.hits.size, tried: dev.length + more.length };
}

export async function run(options) {
  const { folder, out, resume, checkOnly } = options, { rows, commit, started, tries: before, app, set, readerNames, found, tried } = await prepare(options);
  if (checkOnly) return { ready: true, reader_commit: commit, titles_in_the_trial: tried };
  const tries = [...before, { reader_commit: commit, at_utc: new Date().toISOString() }];
  fs.writeFileSync(started, JSON.stringify({ tries }), { mode: 0o600, flag: resume ? "w" : "wx" });
  const titles = rows.map((r) => r.title), names = loadNames();
  const why = missSorter(names, readerNames), readers = {}, other = [];
  for (const [name, ask] of Object.entries(app)) {
    const file = path.join(folder, `after-${name}-${commit.slice(0, 12)}.json`), part = `${file}.part`;
    if (!fs.existsSync(file)) { fs.writeFileSync(part, JSON.stringify(await ask(titles)), { mode: 0o600 }); fs.renameSync(part, file); }
    const got = readJson(file), { marks, result } = table(rows, got.answers, names), misses = {};
    rows.forEach((r, i) => {
      if (marks[i] === (r.key === null ? "cant_tell" : "right")) return;
      const cause = why(r);
      misses[cause] = { ...{ variety: 0, wrong: 0, cant_tell: 0 }, ...misses[cause] };
      misses[cause] = { ...misses[cause], [marks[i]]: misses[cause][marks[i]] + 1 };
      if (cause === "other") other.push({ reader: name, id: r.id, title: r.title, key: r.key, answer: got.answers[i], mark: marks[i] });
    });
    readers[name] = { ...result, ...(got.asked && { asked_which_plant: got.asked.filter(Boolean).length, split_into_several_plants: got.split.filter(Boolean).length }), misses };
  }
  const report = {
    set_sha256: sha256(set), reader_commit: commit, run_started_at_utc: tries[0].at_utc, tries, scored_at_commit: git(["rev-parse", "HEAD"]),
    sealed_titles_found_in_the_readers_code_or_docs: found, goods_note: "In goods the right answer is cant_tell.", readers,
  };
  fs.writeFileSync(out, JSON.stringify(report, null, 1) + "\n", { flag: "wx" });
  fs.writeFileSync(started, JSON.stringify({ tries, finished_at_utc: new Date().toISOString() }), { mode: 0o600 });
  fs.writeFileSync(path.join(folder, "after-other.json"), JSON.stringify(other, null, 1), { mode: 0o600 });
  return report;
}

/** A table for the write-up: every reader on the 200 plants, before and after. */
export function markdown(before, after) {
  const rows = [...Object.entries(before), ...Object.entries(after).map(([n, r]) => [`finished_${n}`, r])], range = (r) => (r ? r.map((x) => Math.round(x * 100)).join("-") + "%" : "");
  return ["| Reader | Right | Other variety | Wrong | Can't tell | Total | Right, 95% range by title | by shop | Goods named as plants |", "|---|---|---|---|---|---|---|---|---|",
    ...rows.map(([n, { plants: p, goods: g }]) => `| ${n.replaceAll("_", " ")} | ${MARKS.map((m) => p[m]).join(" | ")} | ${p.total} | ${range(p.range_95_by_title.right)} | ${range(p.range_95_by_shop.right)} | ${g.total - g.cant_tell} of ${g.total} |`)].join("\n");
}

/** The reader's folder and the flags. Anything else stops here, so a typing mistake in --check can't start the one run. */
export function readArgs(args) {
  const at = args.indexOf("--reader"), folder = args[at + 1];
  if (at < 0 || !folder || folder.startsWith("--")) throw new Error("Say which reader: --reader CHECKOUT_FOLDER");
  const extra = args.filter((a, i) => i !== at + 1 && !FLAGS.includes(a));
  if (extra.length || new Set(args).size !== args.length) throw new Error("Only --reader CHECKOUT_FOLDER, --check and --resume are allowed");
  return { reader: path.resolve(folder), checkOnly: args.includes("--check"), resume: args.includes("--resume") };
}

async function main() {
  const asked = readArgs(process.argv.slice(2));
  if (!git(["diff", "--name-only", NAMES_COMMIT, "HEAD", "--", ...READER_CODE], asked.reader)) throw new Error("That is the old reader, already scored in fresh-200-baselines.json");
  if (git(["log", "--all", "--format=%h", "--", RESULT])) throw new Error("The finished reader was already scored: a result is in git");
  if (git(["status", "--porcelain", "--", HERE])) throw new Error("Commit this folder before the run");
  const report = await run({ manifest: readJson(path.join(HERE, "manifest.json")), pinned: readJson(path.join(HERE, "pins.json")), folder: PRIVATE, out: path.join(REPO, RESULT), ...asked });
  if (!report.readers) { console.log("All checks pass. Nothing was run on the sealed titles.", report); return; }
  console.log(markdown(readJson(path.join(REPO, "public/benchmark/fresh-200-baselines.json")).readers, report.readers));
  for (const [n, r] of Object.entries(report.readers)) console.log(`\nMisses, ${n}:`, r.misses);
  console.log(`\nSaved ${RESULT}. The "other" misses are in after-other.json in the private folder.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
