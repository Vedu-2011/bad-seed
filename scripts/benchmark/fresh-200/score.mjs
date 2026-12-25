// Runs readers on the titles and counts right, other variety, wrong and "Can't tell". baselines.mjs and score_after.mjs both use it, so every reader is marked the same way.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { groupMaker } from "./key.mjs";
import { HERE, mark, readAnswer } from "./names.mjs";

export const MARKS = ["right", "variety", "wrong", "cant_tell"];
const Z = 1.959963984540054, ROUNDS = 10_000, TRIES = 6, READER_TIMEOUT_MS = 600_000;
const share = (x) => Math.round(x * 10_000) / 10_000;

export function wilson(k, n) {
  if (!n) return null;
  const p = k / n, d = 1 + (Z * Z) / n, mid = (p + (Z * Z) / (2 * n)) / d, half = (Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n))) / d;
  return [share(Math.max(0, mid - half)), share(Math.min(1, mid + half))];
}

/** A small random number maker with a fixed start, so the ranges are the same every time. */
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Redraws whole shops, because titles from one shop are alike. items: [{shop, hit}] */
export function byShop(items) {
  const shops = Object.values(Object.groupBy(items, (x) => x.shop)).map((l) => [l.filter((x) => x.hit).length, l.length]);
  if (!shops.length) return null;
  const next = random(1), draws = [];
  for (let i = 0; i < ROUNDS; i++) {
    let hits = 0, all = 0;
    for (let j = 0; j < shops.length; j++) { const [h, n] = shops[Math.floor(next() * shops.length)]; hits += h; all += n; }
    draws.push(hits / all);
  }
  draws.sort((a, b) => a - b);
  return [share(draws[Math.floor(ROUNDS * 0.025)]), share(draws[Math.floor(ROUNDS * 0.975)])];
}

const NOT_A_SPECIES = ["sp", "spp", "species", "l", "hybrid", "hybrids", "cultivar", "cultivars"];
const isGenusOnly = (answer, names) => readAnswer(answer, names).species.split(" ").filter((w) => !NOT_A_SPECIES.includes(w)).length < 2;

function count(rows, marks, answers, names) {
  const at = MARKS.map((m) => [m, marks.filter((x) => x === m).length]), n = rows.length, wrong = answers.filter((a, i) => marks[i] === "wrong");
  return {
    ...Object.fromEntries(at), total: n,
    of_wrong: { genus_only: wrong.filter((a) => isGenusOnly(a, names)).length, not_in_the_usda_list: wrong.filter((a) => !isGenusOnly(a, names) && readAnswer(a, names).accepted.length === 0).length },
    range_95_by_title: Object.fromEntries(at.map(([m, k]) => [m, wilson(k, n)])),
    range_95_by_shop: Object.fromEntries(MARKS.map((m) => [m, byShop(rows.map((r, i) => ({ shop: r.shop, hit: marks[i] === m })))])),
  };
}

const SEED_ONLY = /weed seed in seed sold for planting/i; // as in lib/copy.ts
/** Is the plant on a list that isn't only about weed seeds in seed for sale? The app shows no verdict for a plant that is only on those. */
export function verdictList(names) {
  const entries = names.bundle.entries.filter((e) => !(e.limits ?? []).some((l) => SEED_ONLY.test(l)));
  const groupOf = groupMaker({ ...names, bundle: { ...names.bundle, entries } });
  return (key) => groupOf(key) !== "not_listed"; // "unclear" means a row with exceptions, and the app shows a verdict for those too
}

/** The groups of the set, each with its counts. In "goods" the right answer is "Can't tell". The two "app_verdict" groups were added after the draw and the first scores. */
export const GROUPS = {
  plants: (r) => r.group !== "goods", listed: (r) => r.group === "listed", not_listed: (r) => r.group === "not_listed", goods: (r) => r.group === "goods",
  plants_never_run_by_my_readers: (r) => r.group !== "goods" && !r.seen_by_builders,
  plants_without_the_scientific_name_in_the_title: (r) => r.group !== "goods" && !r.latin_in_title,
  app_verdict_listed: (r, onList) => r.key !== null && onList(r.key), app_verdict_not_listed: (r, onList) => r.key !== null && !onList(r.key),
};
export function table(rows, answers, names) {
  if (rows.length !== answers.length) throw new Error("A title has no answer");
  const marks = rows.map((r, i) => mark(answers[i], r.key, names)), onList = verdictList(names);
  const result = Object.fromEntries(Object.entries(GROUPS).map(([g, keep]) => {
    const ids = rows.flatMap((r, i) => (keep(r, onList) ? [i] : []));
    return [g, count(ids.map((i) => rows[i]), ids.map((i) => marks[i]), ids.map((i) => answers[i]), names)];
  }));
  for (const [g, c] of Object.entries(result)) if (MARKS.reduce((sum, m) => sum + c[m], 0) !== c.total) throw new Error(`${g} doesn't add up`);
  return { marks, result };
}

/** Null when a line isn't JSON. Node's own error would print the line, and the line can hold a title. */
function readLines(lines) {
  try { return lines.map((l) => JSON.parse(l)); } catch { return null; }
}

/** Runs one reader over all titles from the repo folder `cwd`. Only a crash or a missing answer is tried again, never a poor one. */
export async function runReader([command, ...args], titles, cwd) {
  let why = "";
  for (let n = 1; n <= TRIES; n++) {
    const { code, out } = await new Promise((done) => {
      const child = spawn(command, args, { cwd, timeout: READER_TIMEOUT_MS, stdio: ["pipe", "pipe", "ignore"] }), parts = [];
      child.stdout.on("data", (d) => parts.push(d));
      child.on("error", () => done({ code: -1, out: "" }));
      child.on("close", (code) => done({ code, out: Buffer.concat(parts).toString("utf8") }));
      child.stdin.on("error", () => {});
      child.stdin.end(titles.map((t) => `${t}\n`).join(""));
    });
    const lines = out.split("\n").filter(Boolean);
    const answers = code === 0 && lines.length === titles.length ? readLines(lines) : null;
    if (answers) return answers;
    why = `exit ${code}, ${lines.length} lines for ${titles.length} titles`;
  }
  throw new Error(`${path.basename(args.find((a) => /\.(mjs|py)$/.test(a)) ?? command)} gave no usable answers: ${why}. If this checkout has no node_modules, run npm ci there first`);
}
export function namesFrom(lines, titles) {
  if (lines.some((l, i) => l.input !== titles[i] || !(l.accepted_name === null || typeof l.accepted_name === "string"))) throw new Error("A reader's answers don't line up with the titles");
  return lines.map((l) => l.accepted_name);
}

/** The app's two readers in a checkout: the paste box (a title it asks about or splits counts as "Can't tell") and the extension with the title only. */
export function appReaders(dir) {
  const own = path.join(dir, "scripts/benchmark/shop-titles/page-asks.mjs"), asks = fs.existsSync(own) ? own : path.join(HERE, "page-asks.mjs");
  return {
    paste_box: async (titles) => {
      const [lines, page] = await Promise.all([runReader(["node", "scripts/benchmark/app-names.mjs"], titles, dir), runReader(["node", asks], titles, dir)]);
      return { answers: namesFrom(lines, titles).map((a, i) => (page[i].asks || page[i].items > 1 ? null : a)), asked: page.map((p) => p.asks), split: page.map((p) => !p.asks && p.items > 1) };
    },
    extension_title_only: async (titles) => ({ answers: namesFrom(await runReader(["node", "scripts/ext-names.mjs"], titles, dir), titles) }),
  };
}
