// Draws and seals the second test, once: node scripts/benchmark/reader-2/draw.mjs
// It is the next part of the first sealed draw: same code, same seed, same order, from the titles that are left. So nothing about it was mine to pick.
// Counts only on screen. Titles and answers go to a private folder; the repo gets counts and keyed hashes.
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { candidates, describe, rowHash } from "../fresh-200/draw.mjs";
import { ENGLISH_WORDS_FILE } from "../fresh-200/key.mjs";
import { NAMES_COMMIT, git, loadNames, sha256, speciesOf } from "../fresh-200/names.mjs";
import { mustBePushed } from "../sealed-ai/ai.mjs";
import { SEED, draw } from "../sealed-ai/draw.mjs";
import { freshRows } from "../sealed-ai/pool.mjs";
import { PRIVATE, unseenPool } from "./pool.mjs";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
const SEALED_CODE = ["../fresh-200/names.mjs", "../fresh-200/key.mjs", "../fresh-200/pool.mjs", "../fresh-200/draw.mjs", "../sealed-ai/pool.mjs", "../sealed-ai/draw.mjs", "pool.mjs", "draw.mjs"];
const MANIFEST = "scripts/benchmark/reader-2/manifest.json";

function main() {
  const manifestFile = path.join(HERE, "manifest.json"), setFile = path.join(PRIVATE, "set.json");
  if (fs.existsSync(setFile) || fs.existsSync(manifestFile) || git(["log", "--all", "--format=%h", "--", MANIFEST])) throw new Error("The test was already drawn");
  mustBePushed();
  const rulesCommit = git(["rev-parse", "HEAD"]), pool = unseenPool(), { out, left } = candidates(pool.rows, loadNames());
  const rows = draw(out, new Set(freshRows().filter((r) => r.key).map((r) => speciesOf(r.key)))).map((r) => ({ ...r, id: r.id.replace("s", "t") })), salt = randomBytes(32).toString("hex");
  fs.mkdirSync(PRIVATE, { recursive: true, mode: 0o700 });
  const write = (name, value) => fs.writeFileSync(path.join(PRIVATE, name), value, { mode: 0o600, flag: "wx" });
  write("salt.txt", salt);
  write("set.json", JSON.stringify(rows, null, 1));
  const at = (file) => sha256(git(["show", `${NAMES_COMMIT}:${file}`]));
  fs.writeFileSync(manifestFile, JSON.stringify({
    drawn_at_utc: new Date().toISOString(), rules_commit: rulesCommit, rules_committed_at: git(["log", "-1", "--format=%cI", rulesCommit]), seed: SEED,
    pool: pool.counts, left_out: left, could_be_drawn: Object.fromEntries(Object.entries(out).map(([g, r]) => [g, r.length])), drawn: describe(rows),
    names: { commit: NAMES_COMMIT, "bundle.json": at("public-data/live/bundle.json"), "names_other.json": at("public-data/live/names_other.json") },
    english_words_sha256: sha256(fs.readFileSync(ENGLISH_WORDS_FILE)),
    code_sha256: Object.fromEntries(SEALED_CODE.map((f) => [f, sha256(fs.readFileSync(path.join(HERE, f)))])),
    private_files_sha256: { "set.json": sha256(fs.readFileSync(setFile)) },
    rows: rows.map((r) => ({ id: r.id, title_answer_group_hmac_sha256: rowHash(r, salt) })),
  }, null, 1) + "\n");
  console.log(JSON.stringify(describe(rows), null, 1));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
