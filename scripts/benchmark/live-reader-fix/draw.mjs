// Draws and seals the set, once: node scripts/benchmark/live-reader-fix/draw.mjs
// --count says how many titles the rules leave and draws nothing. Counts only on screen, both ways.
// Titles and answers go to a private folder. The repo gets the seed, counts and keyed hashes.
import { createHmac, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ENGLISH_WORDS_FILE, groupMaker, keyMaker } from "./key.mjs";
import { HERE, NAMES_COMMIT, git, loadNames, sha256 } from "./names.mjs";
import { PRIVATE, gist, plain, unseenPool } from "./pool.mjs";

export const SEED = "bad-seed-live-reader-fix-20261227", BRANCH = "reader-fix";
const PLANTS = 200, LISTED_MAX = 100, PER_SPECIES = 2, GOODS = 30, FOLDER = "scripts/benchmark/live-reader-fix";
const GOODS_TYPES = new Set(["hardgood", "hardgoods", "gift card", "gift cards", "garden essentials", "backyard birding", "garden décor", "garden tools and supplies", "solar and wind", "gourmet food", "gifts and misc. category"]);
const NOT_PLANT_TYPE = /gift|\bcards?\b|tool|\bsoil|fertili|\bpots?\b|pottery|planter|\bbooks?\b|bird|feeder|\bdecor\b|décor|decorated|suppl|accessor|\bkits?\b|bundle|non-stock/i;
export const READER = ["lib", "public-data", "extension", "scripts/benchmark/app-names.mjs", "scripts/ext-names.mjs"];
const SEALED_CODE = ["names.mjs", "key.mjs", "pool.mjs", "draw.mjs", "score.mjs", "page-asks.mjs"];

const place = (what) => sha256(`${SEED}\n${what}`);
const byPlace = (of) => (a, b) => (place(of(a)) < place(of(b)) ? -1 : 1);

/** Shops take turns, one title each, at most `cap` a species. */
function takeTurns(rows, { n, turnOf, cap = Infinity }) {
  const groups = Object.groupBy([...rows].sort(byPlace((r) => r.url)), turnOf), queues = Object.keys(groups).sort(byPlace(String)).map((k) => groups[k]), used = new Map(), taken = [];
  const free = (r) => !r.species || (used.get(r.species) ?? 0) < cap;
  while (taken.length < n && queues.some((q) => q.some(free))) for (const queue of queues) {
    const at = queue.findIndex(free);
    if (at < 0 || taken.length === n) continue;
    const [r] = queue.splice(at, 1);
    used.set(r.species, (used.get(r.species) ?? 0) + 1);
    taken.push(r);
  }
  return taken;
}

/** Splits the unseen rows into the three groups the rules allow. A title two listings share, or one in two sizes, is kept once. */
function candidates(rows, names) {
  const { keyFor, printsName } = keyMaker(names), groupOf = groupMaker(names), out = { listed: [], not_listed: [], goods: [] }, left = {}, seen = new Set();
  const skip = (why) => { left[why] = (left[why] ?? 0) + 1; };
  for (const r of [...rows].sort(byPlace((r) => r.url))) {
    const same = [plain(r.title), `gist ${gist(r.title)}`];
    if (!plain(r.title) || same.some((s) => seen.has(s))) { skip("the same title twice"); continue; }
    same.forEach((s) => seen.add(s));
    if (GOODS_TYPES.has(r.type.trim().toLowerCase())) {
      if ([r.body, r.tags, r.title, r.url].some(printsName)) skip("goods that print a plant name");
      else out.goods.push({ ...r, group: "goods", key: null, latin_in_title: false });
      continue;
    }
    if (NOT_PLANT_TYPE.test(r.type)) { skip("maybe not a plant, and not in my list of goods"); continue; }
    const k = keyFor(r);
    if (!k.key) { skip(k.why); continue; }
    const group = groupOf(k.key);
    if (group === "unclear") skip("can't say if it is on a list (genus rows with exceptions, or only a variety listed)");
    else out[group].push({ ...r, group, key: k.key, species: k.species, latin_in_title: printsName(r.title) });
  }
  return { out, left };
}

function draw({ listed, not_listed, goods }) {
  const byShop = (rows, n) => takeTurns(rows, { n, turnOf: (r) => r.host, cap: PER_SPECIES }), first = byShop(listed, LISTED_MAX);
  const all = [...first, ...byShop(not_listed, PLANTS - first.length), ...takeTurns(goods, { n: GOODS, turnOf: (r) => `${r.host} ${r.type}` })];
  return all.sort(byPlace((r) => `order ${r.url}`)).map((r, i) => ({ id: `u${String(i + 1).padStart(3, "0")}`, title: r.title, key: r.key, group: r.group, shop: r.host, url: r.url, type: r.type, latin_in_title: r.latin_in_title }));
}

export const rowHash = (row, salt) => createHmac("sha256", salt).update([row.title, row.key ?? "", row.group].join("\0")).digest("hex");
export const describe = (rows) => Object.fromEntries(["listed", "not_listed", "goods"].map((g) => {
  const mine = rows.filter((r) => r.group === g);
  return [g, { titles: mine.length, plants: new Set(mine.map((r) => r.key).filter(Boolean)).size, shops: new Set(mine.map((r) => r.shop)).size, title_prints_the_scientific_name: mine.filter((r) => r.latin_in_title).length }];
}));

/** Stops unless the reader and this folder are committed and pushed. Returns the commit. */
export function pushedCommit() {
  if (git(["status", "--porcelain", "--", FOLDER, ...READER])) throw new Error("Commit first");
  const head = git(["rev-parse", "HEAD"]);
  if (git(["ls-remote", "origin", `refs/heads/${BRANCH}`]).split("\t")[0] !== head) throw new Error("Push first");
  return head;
}

function main() {
  const manifestFile = path.join(HERE, "manifest.json"), setFile = path.join(PRIVATE, "set.json"), countOnly = process.argv.includes("--count");
  if (!countOnly && (fs.existsSync(setFile) || fs.existsSync(manifestFile) || git(["log", "--all", "--format=%h", "--", `${FOLDER}/manifest.json`]))) throw new Error("The set was already drawn");
  const rulesCommit = countOnly ? null : pushedCommit(), pool = unseenPool(), { out, left } = candidates(pool.rows, loadNames());
  const couldBe = Object.fromEntries(Object.entries(out).map(([g, r]) => [g, { titles: r.length, plants: new Set(r.map((x) => x.species)).size, shops: new Set(r.map((x) => x.host)).size }]));
  if (countOnly) return console.log(JSON.stringify({ pool: pool.counts, left_out: left, could_be_drawn: couldBe }, null, 1));
  const rows = draw(out), salt = randomBytes(32).toString("hex");
  if (rows.filter((r) => r.group !== "goods").length !== PLANTS) throw new Error("Not enough plants");
  fs.mkdirSync(PRIVATE, { recursive: true, mode: 0o700 });
  const write = (name, value) => fs.writeFileSync(path.join(PRIVATE, name), value, { mode: 0o600, flag: "wx" });
  write("salt.txt", salt);
  write("set.json", JSON.stringify(rows, null, 1));
  fs.writeFileSync(manifestFile, JSON.stringify({
    drawn_at_utc: new Date().toISOString(), rules_commit: rulesCommit, rules_committed_at: git(["log", "-1", "--format=%cI", rulesCommit]), seed: SEED,
    pool: pool.counts, left_out: left, could_be_drawn: couldBe, drawn: describe(rows), names_commit: NAMES_COMMIT, english_words_sha256: sha256(fs.readFileSync(ENGLISH_WORDS_FILE)),
    code_sha256: Object.fromEntries(SEALED_CODE.map((f) => [f, sha256(fs.readFileSync(path.join(HERE, f)))])), private_files_sha256: { "set.json": sha256(fs.readFileSync(setFile)) },
    rows: rows.map((r) => ({ id: r.id, title_answer_group_hmac_sha256: rowHash(r, salt) })),
  }, null, 1) + "\n");
  console.log(JSON.stringify(describe(rows), null, 1));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
