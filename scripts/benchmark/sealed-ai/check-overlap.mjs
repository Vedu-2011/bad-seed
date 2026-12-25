// Proves no sealed title was used before, and that every keyed hash still matches: node scripts/benchmark/sealed-ai/check-overlap.mjs
// Prints counts only.
import fs from "node:fs";
import path from "node:path";
import { rowHash } from "../fresh-200/draw.mjs";
import { sha256 } from "../fresh-200/names.mjs";
import { PhraseFinder, plain, repoTexts, site, usedBefore } from "../fresh-200/pool.mjs";
import { HERE } from "./draw.mjs";
import { PRIVATE, freshRows, gist } from "./pool.mjs";

const manifest = JSON.parse(fs.readFileSync(path.join(HERE, "manifest.json"), "utf8")), file = fs.readFileSync(path.join(PRIVATE, "set.json"));
const rows = JSON.parse(file), salt = fs.readFileSync(path.join(PRIVATE, "salt.txt"), "utf8"), { sets, urls } = usedBefore(), fresh = freshRows();
const freshTitles = new Set(fresh.map((r) => plain(r.title))), freshGists = new Set(fresh.map((r) => gist(r.title)).filter(Boolean)), freshPages = new Set(fresh.map((r) => site(r.url)));
const count = (test) => rows.filter(test).length;
const finder = new PhraseFinder(rows.map((r) => plain(r.title)));
for (const text of repoTexts()) finder.read(text);
const shared = {
  ...Object.fromEntries(Object.entries(sets).map(([name, titles]) => [name, count((r) => titles.has(plain(r.title)))])),
  "pages used before": count((r) => urls.has(site(r.url))),
  "the fresh 200": count((r) => freshTitles.has(plain(r.title))), "the fresh 200, another size": count((r) => freshGists.has(gist(r.title))), "the fresh 200's pages": count((r) => freshPages.has(site(r.url))),
  "tests, code and docs on every branch": finder.hits.size,
};
const badHashes = rows.filter((r, i) => manifest.rows[i]?.id !== r.id || manifest.rows[i].title_answer_group_hmac_sha256 !== rowHash(r, salt)).length + Math.abs(manifest.rows.length - rows.length);
const fileMatches = sha256(file) === manifest.private_files_sha256["set.json"];
console.log({ titles: rows.length, "different titles": new Set(rows.map((r) => plain(r.title))).size, "titles shared with": shared,
  "one-word titles, not looked for in code": count((r) => !plain(r.title).includes(" ")), "hashes that don't match": badHashes, "sealed file matches": fileMatches });
process.exit(badHashes || !fileMatches || Object.values(shared).some(Boolean) ? 1 : 0);
