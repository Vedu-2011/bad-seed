// Proves no title of the second sealed set was used before (as far as this computer can tell) and that every keyed hash matches: node scripts/benchmark/reader-2/check-overlap.mjs
// Prints counts only.
import fs from "node:fs";
import path from "node:path";
import { rowHash } from "../fresh-200/draw.mjs";
import { sha256 } from "../fresh-200/names.mjs";
import { PhraseFinder, plain, repoTexts, site } from "../fresh-200/pool.mjs";
import { gist } from "../sealed-ai/pool.mjs";
import { HERE } from "./draw.mjs";
import { PRIVATE, usedHere } from "./pool.mjs";

const manifest = JSON.parse(fs.readFileSync(path.join(HERE, "manifest.json"), "utf8")), file = fs.readFileSync(path.join(PRIVATE, "set.json")), rows = JSON.parse(file);
const salt = fs.readFileSync(path.join(PRIVATE, "salt.txt"), "utf8"), { sets, urls, gists } = usedHere(), finder = new PhraseFinder(rows.map((r) => plain(r.title))), count = (test) => rows.filter(test).length;
for (const text of repoTexts()) finder.read(text);
const shared = { ...Object.fromEntries(Object.entries(sets).map(([name, titles]) => [name, count((r) => titles.has(plain(r.title)))])),
  "pages used before": count((r) => urls.has(site(r.url))), "a used title in another size": count((r) => gists.has(gist(r.title))), "tests, code and docs on every branch": finder.hits.size };
const badHashes = rows.filter((r, i) => manifest.rows[i]?.id !== r.id || manifest.rows[i].title_answer_group_hmac_sha256 !== rowHash(r, salt)).length + Math.abs(manifest.rows.length - rows.length);
const fileMatches = sha256(file) === manifest.private_files_sha256["set.json"];
console.log({ titles: rows.length, "different titles": new Set(rows.map((r) => plain(r.title))).size, "titles shared with": shared, "hashes that don't match": badHashes, "sealed file matches": fileMatches });
process.exit(badHashes || !fileMatches || Object.values(shared).some(Boolean) ? 1 : 0);
