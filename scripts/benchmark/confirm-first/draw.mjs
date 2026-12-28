// Draws and seals the set, once: node scripts/benchmark/confirm-first/draw.mjs
// --count says how many titles the rules leave and draws nothing. Counts only on screen, both ways.
// Titles and answers go to a private folder. The repo gets the seed, counts and keyed hashes. The answer key is code, the same as in the last test (live-reader-fix/key.mjs).
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rowHash } from "../live-reader-fix/draw.mjs";
import { ENGLISH_WORDS_FILE, groupMaker, keyMaker } from "../live-reader-fix/key.mjs";
import { NAMES_COMMIT, REPO, git, loadNames, sha256 } from "../live-reader-fix/names.mjs";
import { gist, plain } from "../live-reader-fix/pool.mjs";
import { PRIVATE, unseenPool } from "./pool.mjs";

export const HERE = path.dirname(fileURLToPath(import.meta.url)), FOLDER = "scripts/benchmark/confirm-first";
export const SEED = "bad-seed-confirm-first-20261227", BRANCH = "confirm-first";
const PLANTS = 200, LISTED_MAX = 100, PER_SPECIES = 2;
const NOT_PLANT_TYPE = /gift|\bcards?\b|tool|\bsoil|fertili|\bpots?\b|pottery|planter|\bbooks?\b|bird|feeder|\bdecor\b|décor|decorated|suppl|accessor|\bkits?\b|bundle|non-stock|apparel|merch|balm|salve/i;
/** Everything the answers come from. None of it may change between the draw and the score. */
export const READER = ["lib", "public-data", "extension", "public/bad-seed-content.js", "app/result", "components/verdict", "tests/shop-page.ts"];
const LAST = "scripts/benchmark/live-reader-fix";
export const SEALED_CODE = [...["pool.mjs", "draw.mjs", "score.mjs", "readings.mjs", "render.check.ts", "vitest.config.ts"].map((f) => `${FOLDER}/${f}`), ...["names.mjs", "key.mjs", "pool.mjs"].map((f) => `${LAST}/${f}`)];

const place = (what) => sha256(`${SEED}\n${what}`);
const byPlace = (of) => (a, b) => (place(of(a)) < place(of(b)) ? -1 : 1);

/** Shops take turns, one title each, at most PER_SPECIES a species. `used` is shared, so the cap holds over both groups. */
function takeTurns(rows, n, used) {
  const groups = Object.groupBy([...rows].sort(byPlace((r) => r.url)), (r) => r.host), queues = Object.keys(groups).sort(byPlace(String)).map((k) => groups[k]), taken = [];
  const free = (r) => (used.get(r.species) ?? 0) < PER_SPECIES;
  while (taken.length < n && queues.some((q) => q.some(free))) for (const queue of queues) {
    const at = queue.findIndex(free);
    if (at < 0 || taken.length === n) continue;
    const [r] = queue.splice(at, 1);
    used.set(r.species, (used.get(r.species) ?? 0) + 1);
    taken.push(r);
  }
  return taken;
}

/** Splits the unseen rows into plants on a list and plants on none. A title two listings share, or one in two sizes, is kept once. */
function candidates(rows, names) {
  const { keyFor, printsName } = keyMaker(names), groupOf = groupMaker(names), out = { listed: [], not_listed: [] }, left = {}, seen = new Set();
  const skip = (why) => { left[why] = (left[why] ?? 0) + 1; };
  for (const r of [...rows].sort(byPlace((r) => r.url))) {
    const same = [plain(r.title), `gist ${gist(r.title)}`];
    if (!plain(r.title) || same.some((s) => seen.has(s))) { skip("the same title twice"); continue; }
    same.forEach((s) => seen.add(s));
    if (NOT_PLANT_TYPE.test(r.type)) { skip("maybe not a plant"); continue; }
    const k = keyFor(r);
    if (!k.key) { skip(k.why); continue; }
    const group = groupOf(k.key);
    if (group === "unclear") skip("can't say if it is on a list (genus rows with exceptions, or only a variety listed)");
    else out[group].push({ ...r, group, key: k.key, species: k.species, latin_in_title: printsName(r.title) });
  }
  return { out, left };
}

function draw({ listed, not_listed }) {
  const used = new Map(), first = takeTurns(listed, LISTED_MAX, used), all = [...first, ...takeTurns(not_listed, PLANTS - first.length, used)];
  return all.sort(byPlace((r) => `order ${r.url}`)).map((r, i) => ({ id: `c${String(i + 1).padStart(3, "0")}`, title: r.title, key: r.key, group: r.group, shop: r.host, url: r.url, type: r.type, latin_in_title: r.latin_in_title }));
}
const describe = (rows) => Object.fromEntries(["listed", "not_listed"].map((g) => {
  const mine = rows.filter((r) => r.group === g);
  return [g, { titles: mine.length, plants: new Set(mine.map((r) => r.key)).size, shops: new Set(mine.map((r) => r.shop)).size, title_prints_the_scientific_name: mine.filter((r) => r.latin_in_title).length }];
}));

/** Stops unless the reader and the code of this test are committed and pushed. Returns the commit. */
export function pushedCommit() {
  if (git(["status", "--porcelain", "--", FOLDER, LAST, "docs/checks", ...READER])) throw new Error("Commit first");
  const head = git(["rev-parse", "HEAD"]);
  if (git(["ls-remote", "origin", `refs/heads/${BRANCH}`]).split("\t")[0] !== head) throw new Error("Push first");
  return head;
}

function main() {
  const manifestFile = path.join(HERE, "manifest.json"), setFile = path.join(PRIVATE, "set.json"), countOnly = process.argv.includes("--count");
  if (!countOnly && (fs.existsSync(setFile) || fs.existsSync(manifestFile) || git(["log", "--all", "--format=%h", "--", `${FOLDER}/manifest.json`]))) throw new Error("The set was already drawn");
  const rulesCommit = countOnly ? null : pushedCommit(), pool = unseenPool(), { out, left } = candidates(pool.rows, loadNames());
  const couldBe = Object.fromEntries(Object.entries(out).map(([g, r]) => [g, { titles: r.length, plants: new Set(r.map((x) => x.species)).size, shops: new Set(r.map((x) => x.host)).size, title_prints_the_scientific_name: r.filter((x) => x.latin_in_title).length }]));
  const rows = draw(out);
  if (countOnly) return console.log(JSON.stringify({ pool: pool.counts, left_out: left, could_be_drawn: couldBe, would_draw: rows.length }, null, 1));
  if (rows.length !== PLANTS) throw new Error("Not enough plants");
  const salt = randomBytes(32).toString("hex"), write = (name, value) => fs.writeFileSync(path.join(PRIVATE, name), value, { mode: 0o600, flag: "wx" });
  write("salt.txt", salt);
  write("set.json", JSON.stringify(rows, null, 1));
  fs.writeFileSync(manifestFile, JSON.stringify({
    drawn_at_utc: new Date().toISOString(), rules_commit: rulesCommit, rules_committed_at: git(["log", "-1", "--format=%cI", rulesCommit]), seed: SEED,
    pool: pool.counts, left_out: left, could_be_drawn: couldBe, drawn: describe(rows), names_commit: NAMES_COMMIT, english_words_sha256: sha256(fs.readFileSync(ENGLISH_WORDS_FILE)),
    code_sha256: Object.fromEntries(SEALED_CODE.map((f) => [f, sha256(fs.readFileSync(path.join(REPO, f)))])), private_files_sha256: { "set.json": sha256(fs.readFileSync(setFile)) },
    rows: rows.map((r) => ({ id: r.id, title_answer_group_hmac_sha256: rowHash(r, salt) })),
  }, null, 1) + "\n");
  console.log(JSON.stringify(describe(rows), null, 1));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
