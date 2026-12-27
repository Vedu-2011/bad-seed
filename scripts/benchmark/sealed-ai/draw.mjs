// Draws and seals the test, once: node scripts/benchmark/sealed-ai/draw.mjs
// Counts only on screen. Titles and answers go to a private folder; the repo gets the seed, counts and keyed hashes.
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { candidates, describe, rowHash } from "../fresh-200/draw.mjs";
import { ENGLISH_WORDS_FILE } from "../fresh-200/key.mjs";
import { NAMES_COMMIT, git, loadNames, sha256, speciesOf } from "../fresh-200/names.mjs";
import { PRIVATE, freshRows, sealedPool } from "./pool.mjs";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SEED = "bad-seed-sealed-ai-20261225", BRANCH = "ai-reader";
export const PLANTS = 200, LISTED_MAX = 100, PER_SPECIES = 2, GOODS = 30;
const SEALED_CODE = ["../fresh-200/names.mjs", "../fresh-200/key.mjs", "../fresh-200/pool.mjs", "../fresh-200/draw.mjs", "pool.mjs", "draw.mjs"];

const place = (what) => sha256(`${SEED}\n${what}`);
const byPlace = (of) => (a, b) => (place(of(a)) < place(of(b)) ? -1 : 1);

/** Queues take turns, one title each, at most `cap` a species. The same rule as fresh-200's takeTurns, which has its own seed built in. */
export function takeTurns(rows, { n, turnOf, cap = Infinity }) {
  const groups = Object.groupBy([...rows].sort(byPlace((r) => r.url)), turnOf), used = new Map(), taken = [];
  const queues = Object.keys(groups).sort(byPlace(String)).map((k) => groups[k].sort((a, b) => a.seen_by_builders - b.seen_by_builders));
  const free = (r) => !r.species || (used.get(r.species) ?? 0) < cap;
  while (taken.length < n && queues.some((q) => q.some(free))) {
    for (const queue of queues) {
      const at = queue.findIndex(free);
      if (at < 0 || taken.length === n) continue;
      const [r] = queue.splice(at, 1);
      used.set(r.species, (used.get(r.species) ?? 0) + 1);
      taken.push(r);
    }
  }
  return taken;
}

export function draw({ listed, not_listed, goods }, freshSpecies) {
  const first = takeTurns(listed, { n: LISTED_MAX, turnOf: (r) => r.host, cap: PER_SPECIES });
  const others = not_listed.filter((r) => !freshSpecies.has(r.species));
  const all = [...first, ...takeTurns(others, { n: PLANTS - first.length, turnOf: (r) => r.host, cap: PER_SPECIES }), ...takeTurns(goods, { n: GOODS, turnOf: (r) => `${r.host} ${r.type}` })];
  return all.sort(byPlace((r) => `order ${r.url}`)).map((r, i) => ({
    id: `s${String(i + 1).padStart(3, "0")}`, title: r.title, key: r.key, group: r.group, shop: r.host, url: r.url, type: r.type,
    seen_by_builders: r.seen_by_builders, latin_in_title: r.latin_in_title,
  }));
}

/** Stops unless this folder and the reader are committed and pushed. Returns the commit. */
export function pushedCommit() {
  if (git(["status", "--porcelain", "--", "scripts/benchmark", "lib", "public-data", "extension/src"])) throw new Error("Commit first");
  const head = git(["rev-parse", "HEAD"]);
  if (git(["ls-remote", "origin", `refs/heads/${BRANCH}`]).split("\t")[0] !== head) throw new Error("Push first");
  return head;
}

function main() {
  const manifestFile = path.join(HERE, "manifest.json"), setFile = path.join(PRIVATE, "set.json");
  if (fs.existsSync(setFile) || fs.existsSync(manifestFile) || git(["log", "--all", "--format=%h", "--", "scripts/benchmark/sealed-ai/manifest.json"])) throw new Error("The test was already drawn");
  const rulesCommit = pushedCommit();
  const pool = sealedPool(), { out, left } = candidates(pool.rows, loadNames());
  const rows = draw(out, new Set(freshRows().filter((r) => r.key).map((r) => speciesOf(r.key)))), salt = randomBytes(32).toString("hex");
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
