import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { rowHash } from "./draw.mjs";
import { HERE, NAMES_COMMIT, REPO, git, loadNames, sha256 } from "./names.mjs";
import { parseCsv } from "./pool.mjs";
import { markdown, missSorter, pins, readArgs, run } from "./score_after.mjs";

const SALT = "a made-up salt", nameHash = (f) => sha256(git(["show", `${NAMES_COMMIT}:public-data/live/${f}`]));
const names = { "bundle.json": nameHash("bundle.json"), "names_other.json": nameHash("names_other.json") };
/** dev.csv dressed up as a sealed set, in its own temp folder. */
function standIn() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "fresh-200-test-"));
  const rows = parseCsv(fs.readFileSync(path.join(HERE, "../dev.csv"), "utf8")).map((r, i) => ({ id: `d${i}`, title: r.input, key: r.accepted_name || null, group: r.accepted_name ? "listed" : "goods", shop: `s${i % 4}`, seen_by_builders: true, latin_in_title: false }));
  const set = JSON.stringify(rows);
  fs.writeFileSync(path.join(folder, "set.json"), set); fs.writeFileSync(path.join(folder, "salt.txt"), SALT);
  const verdicts = JSON.stringify(Object.fromEntries(rows.filter((r) => r.key).map((r, i) => [r.id, i % 2 === 0])));
  fs.writeFileSync(path.join(folder, "app-verdict.json"), verdicts);
  return { rows, options: { folder, out: path.join(folder, "after.json"), reader: REPO, verdictHash: sha256(verdicts), trialTitles: () => ["Lawn rake"], pinned: pins(), manifest: { names, private_files_sha256: { "set.json": sha256(set) }, rows: rows.map((r) => ({ id: r.id, title_answer_group_hmac_sha256: rowHash(r, SALT) })) } } };
}

test("scores a stand-in once, adds up, and refuses a second run", async () => {
  const { options, rows } = standIn();
  assert.deepEqual(Object.keys(await run({ ...options, checkOnly: true })), ["ready", "reader_commit", "titles_in_the_trial"]);
  assert.equal(fs.existsSync(options.out), false);
  const report = await run(options);
  assert.equal(report.readers.paste_box.plants.total + report.readers.paste_box.goods.total, rows.length);
  assert.deepEqual([report.readers.paste_box.app_verdict_listed.total, report.readers.paste_box.app_verdict_not_listed.total], [45, 45]);
  const { right } = report.readers.paste_box.plants;
  assert.ok(right >= 80); // 89 of 90 for the reader on main when this was written
  const misses = Object.values(report.readers.paste_box.misses).flatMap(Object.values).reduce((a, b) => a + b, 0);
  assert.equal(misses, rows.length - right - report.readers.paste_box.goods.cant_tell);
  assert.ok(markdown({}, report.readers).includes(`finished paste box | ${right} |`));
  await assert.rejects(run(options), /already scored/);
  fs.renameSync(options.out, `${options.out}.moved`);
  await assert.rejects(run(options), /already started/);
  await assert.rejects(run({ ...options, resume: true }), /already scored/);
});

test("a run that stopped before a score can be finished, and every try is written down", async () => {
  const { options } = standIn(), started = path.join(options.folder, "AFTER-STARTED.json");
  fs.writeFileSync(started, JSON.stringify({ tries: [{ reader_commit: "an older commit", at_utc: "2026-12-25T00:00:00.000Z" }] }));
  const report = await run({ ...options, resume: true });
  assert.deepEqual(report.tries.map((t) => t.reader_commit), ["an older commit", git(["rev-parse", "HEAD"])]);
  await assert.rejects(run({ ...options, resume: true, out: `${options.out}.again` }), /already scored/);
});

test("old answers without a started run stop it, and a typing mistake never starts it", async () => {
  const { options } = standIn();
  fs.writeFileSync(path.join(options.folder, "after-paste_box-x.json"), "{}");
  await assert.rejects(run(options), /saved answers but no started run/);
  for (const args of [["--reader", ".", "--chek"], ["--reader", ".", "--dry-run"], ["--reader", "--check"], ["--reader", ".", "extra"], []]) assert.throws(() => readArgs(args));
  assert.deepEqual(readArgs(["--reader", "/x", "--check"]), { reader: "/x", checkOnly: true, resume: false });
});

test("stops when a title, an answer, the code or the names changed, before the run is marked as started", async () => {
  const { options, rows } = standIn(), { manifest } = options, badRow = [{ ...manifest.rows[0], title_answer_group_hmac_sha256: "0" }, ...manifest.rows.slice(1)];
  await assert.rejects(run({ ...options, manifest: { ...manifest, private_files_sha256: { "set.json": "0" } } }), /not the file that was sealed/);
  await assert.rejects(run({ ...options, manifest: { ...manifest, rows: badRow } }), /not the one that was sealed/);
  await assert.rejects(run({ ...options, manifest: { ...manifest, names: { ...names, "bundle.json": "0" } } }), /not the sealed one/);
  await assert.rejects(run({ ...options, verdictHash: "0" }), /app-verdict.json is not the file/);
  await assert.rejects(run({ ...options, pinned: { ...options.pinned, "score.mjs": "0" } }), /Changed after it was pinned: score.mjs/);
  await assert.rejects(run({ ...options, resume: true }), /no stopped run/);
  fs.writeFileSync(path.join(options.folder, "set.json"), JSON.stringify([{ ...rows[0], key: "Acer rubrum" }, ...rows.slice(1)]));
  await assert.rejects(run(options), /not the file that was sealed/);
  assert.equal(fs.existsSync(path.join(options.folder, "AFTER-STARTED.json")), false);
});

test("misses are sorted by what the title shows", () => {
  const all = loadNames(), why = missSorter(all, new Set(all.byName.keys())), row = (title, key) => ({ title, key });
  assert.equal(why(row("Autumn Blaze Red Something", "Acer rubrum")), "other");
  assert.equal(why(row("October Glory Acer rubrum 3 gal", "Acer rubrum")), "clear_name_with_other_words_around_it");
  assert.equal(why(row("Glossy Abelia x grandiflora shrub", "Abelia ×grandiflora")), why(row("Glossy Abelia × grandiflora shrub", "Abelia ×grandiflora")));
  assert.equal(why(row("Soil", null)), "named_a_plant_for_something_else");
  assert.equal(missSorter(all, new Set())(row("Acer rubrum", "Acer rubrum")), "plant_not_in_the_apps_names");
});
