// Makes the practice pool for the next fix, from the titles that were not drawn: node scripts/benchmark/live-reader-fix/practice.mjs
// Run it only after the score. The next fix can be built on this file, so nobody has to look at the sealed titles. Counts only on screen.
import fs from "node:fs";
import path from "node:path";
import { groupMaker, keyMaker } from "./key.mjs";
import { HERE, REPO, git, loadNames, speciesOf } from "./names.mjs";
import { PRIVATE, gist, plain, readJson, site, unseenPool } from "./pool.mjs";
import { LIVE_FOLDER, line, readers, tally, warner } from "./score.mjs";

if (!fs.existsSync(path.join(HERE, "result.json"))) throw new Error("Score the sealed set first");
const sealed = readJson(path.join(PRIVATE, "set.json")), names = loadNames(), { keyFor } = keyMaker(names), groupOf = groupMaker(names);
const seen = new Set(sealed.flatMap((r) => [site(r.url), plain(r.title), `gist ${gist(r.title)}`])), rows = [];
for (const r of unseenPool().rows) {
  const same = [site(r.url), plain(r.title), `gist ${gist(r.title)}`], { key } = same.some((s) => seen.has(s)) ? {} : keyFor(r);
  if (!key) continue;
  same.forEach((s) => seen.add(s));
  const group = groupOf(key);
  if (group !== "unclear") rows.push({ id: `p${String(rows.length + 1).padStart(4, "0")}`, title: r.title, key, group, shop: r.host, url: r.url });
}
const titles = rows.map((r) => r.title), warns = await warner(), fixed = await readers(REPO, titles), live = await readers(LIVE_FOLDER, titles), scores = {};
for (const [who, both] of Object.entries({ fixed, live })) for (const [surface, answers] of Object.entries(both)) {
  const { marks, result } = tally(rows, answers, names, warns);
  rows.forEach((r, i) => { r[`${who}_${surface}`] = { answer: answers[i], mark: marks[i], warns: marks[i] === "wrong" && warns(answers[i]) }; });
  scores[`${who}_${surface}`] = result.plants;
  console.log(who.padEnd(5), surface.padEnd(9), line(result));
}
fs.writeFileSync(path.join(PRIVATE, "practice-pool.json"), JSON.stringify(rows, null, 1), { mode: 0o600 });
fs.writeFileSync(path.join(HERE, "practice-result.json"), `${JSON.stringify({ commit: git(["rev-parse", "HEAD"]), titles: rows.length, plants: new Set(rows.map((r) => speciesOf(r.key))).size, scores }, null, 1)}\n`);
