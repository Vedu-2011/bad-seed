// Draws and seals the test, once: node scripts/benchmark/fresh-200/draw.mjs
// It prints counts only. Titles and answers go to a private folder; the repo gets the seed, counts and keyed hashes.
import { createHmac, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ENGLISH_WORDS_FILE, groupMaker, keyMaker } from "./key.mjs";
import { HERE, NAMES_COMMIT, REPO, git, loadNames, sha256 } from "./names.mjs";
import { PRIVATE, plain, unusedPool } from "./pool.mjs";

export const SEED = "bad-seed-fresh-200-20261225";
export const PER_GROUP = 100, PER_SPECIES = 2, GOODS = 30;
export const GOODS_TYPES = new Set(["apparel", "bird bath", "bird feeder", "birdhouses", "birding accessories", "birding", "books", "fertilizer/lime", "garden tools", "gift card", "gift cards", "hat", "hats", "planters & pottery", "pottery", "seeding trays", "soil", "sourdough starters", "squirrel feeder", "wild birding"]);
export const NOT_PLANT_TYPE = /gift|card|tool|soil|fertili|pot\b|pots|pottery|planter|book|shirt|apparel|hat\b|hats|bird|feeder|tray|mulch|suppl|decor|sticker|glove|sourdough|squirrel|accessor|novelt|merch|kit\b|kits/i;
const SEALED_CODE = ["names.mjs", "key.mjs", "pool.mjs", "draw.mjs"];

const place = (what) => sha256(`${SEED}\n${what}`);
const byPlace = (of) => (a, b) => (place(of(a)) < place(of(b)) ? -1 : 1);

/** One title from each queue in turn, until there are n or none are left. At most `cap` for each capOf value. */
export function takeTurns(rows, { n, turnOf, capOf = () => null, cap = Infinity }) {
  const queues = new Map();
  for (const r of [...rows].sort(byPlace((r) => r.url))) queues.set(turnOf(r), [...(queues.get(turnOf(r)) ?? []), r]);
  // Titles no reader of mine was ever run on go first.
  const order = [...queues.keys()].sort(byPlace(String)).map((k) => queues.get(k).sort((a, b) => a.seen_by_builders - b.seen_by_builders));
  const taken = [], used = new Map();
  while (taken.length < n && order.some((q) => q.length)) {
    for (const queue of order) {
      const at = queue.findIndex((r) => (used.get(capOf(r)) ?? 0) < cap);
      if (at < 0) { queue.length = 0; continue; }
      const [r] = queue.splice(0, at + 1).slice(-1);
      used.set(capOf(r), (used.get(capOf(r)) ?? 0) + 1);
      taken.push(r);
      if (taken.length === n) break;
    }
  }
  return taken;
}

/** Splits the unused rows into the three groups the rules allow. A title two listings share is kept once. */
export function candidates(rows, names) {
  const { keyFor, printsName } = keyMaker(names), groupOf = groupMaker(names);
  const out = { listed: [], not_listed: [], goods: [] }, left = {}, titles = new Set();
  const skip = (why) => { left[why] = (left[why] ?? 0) + 1; };
  for (const row of [...rows].sort(byPlace((r) => r.url))) {
    const r = { ...row, title: row.title.replace(/\s+/g, " ").trim() }, type = r.type.trim().toLowerCase();
    if (!r.title || titles.has(plain(r.title))) { skip("the same title twice"); continue; }
    titles.add(plain(r.title));
    if (GOODS_TYPES.has(type)) {
      if ([r.body, r.tags, r.title, r.url].some(printsName)) skip("goods that print a plant name");
      else out.goods.push({ ...r, group: "goods", key: null, latin_in_title: false });
      continue;
    }
    if (NOT_PLANT_TYPE.test(r.type)) { skip("not a plant, and not in my list of goods"); continue; }
    const k = keyFor(r);
    if (!k.key) { skip(k.why); continue; }
    const group = groupOf(k.key);
    if (group === "unclear") skip("can't say if it is on a list (genus rows with exceptions, or only a variety listed)");
    else out[group].push({ ...r, group, key: k.key, species: k.species, latin_in_title: printsName(r.title) });
  }
  return { out, left };
}

export function draw({ listed, not_listed, goods }) {
  const plants = (rows) => takeTurns(rows, { n: PER_GROUP, turnOf: (r) => r.host, capOf: (r) => r.species, cap: PER_SPECIES });
  const all = [...plants(listed), ...plants(not_listed), ...takeTurns(goods, { n: GOODS, turnOf: (r) => `${r.host} ${r.type}` })];
  return all.sort(byPlace((r) => `order ${r.url}`)).map((r, i) => ({
    id: `f${String(i + 1).padStart(3, "0")}`, title: r.title, key: r.key, group: r.group, shop: r.host, url: r.url, type: r.type,
    seen_by_builders: r.seen_by_builders, latin_in_title: r.latin_in_title,
  }));
}

export const rowHash = (row, salt) => createHmac("sha256", salt).update([row.title, row.key ?? "", row.group].join("\0")).digest("hex");
export const describe = (rows) => Object.fromEntries(["listed", "not_listed", "goods"].map((g) => {
  const mine = rows.filter((r) => r.group === g);
  return [g, { titles: mine.length, plants: new Set(mine.map((r) => r.key).filter(Boolean)).size, shops: new Set(mine.map((r) => r.shop)).size, never_run_by_my_readers: mine.filter((r) => !r.seen_by_builders).length, title_prints_the_scientific_name: mine.filter((r) => r.latin_in_title).length }];
}));

function main() {
  const manifestFile = path.join(HERE, "manifest.json"), setFile = path.join(PRIVATE, "set.json");
  if (fs.existsSync(setFile) || fs.existsSync(manifestFile) || git(["log", "--all", "--format=%h", "--", "scripts/benchmark/fresh-200/manifest.json"])) throw new Error("The test was already drawn");
  if (git(["status", "--porcelain", "--", HERE])) throw new Error("Commit the rules and code before the draw");
  const rulesCommit = git(["rev-parse", "HEAD"]);
  if (git(["ls-remote", "origin", "refs/heads/fresh-200"]).split("\t")[0] !== rulesCommit) throw new Error("Push the rules before the draw");
  const names = loadNames(), pool = unusedPool(), { out, left } = candidates(pool.rows, names), rows = draw(out);
  const salt = randomBytes(32).toString("hex");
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
  console.log(JSON.stringify(describe(rows), null, 1), path.relative(REPO, manifestFile));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
