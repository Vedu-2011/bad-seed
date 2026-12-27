// Proves no sealed title was used before, and that every keyed hash still matches: node scripts/benchmark/fresh-200/check-overlap.mjs
// Prints counts only.
import fs from "node:fs";
import path from "node:path";
import { rowHash } from "./draw.mjs";
import { HERE, sha256 } from "./names.mjs";
import { PRIVATE, PhraseFinder, plain, repoTexts, site, usedBefore } from "./pool.mjs";

const manifest = JSON.parse(fs.readFileSync(path.join(HERE, "manifest.json"), "utf8")), file = fs.readFileSync(path.join(PRIVATE, "set.json"));
const rows = JSON.parse(file), salt = fs.readFileSync(path.join(PRIVATE, "salt.txt"), "utf8"), { sets, urls } = usedBefore();
const shared = Object.fromEntries(Object.entries(sets).map(([name, titles]) => [name, rows.filter((r) => titles.has(plain(r.title))).length]));
shared["pages used before"] = rows.filter((r) => urls.has(site(r.url))).length;
const finder = new PhraseFinder(rows.map((r) => plain(r.title)));
for (const text of repoTexts()) finder.read(text);
shared["tests, code and docs on every branch"] = finder.hits.size;
const oneWord = rows.filter((r) => !plain(r.title).includes(" ")).length;
const badHashes = rows.filter((r, i) => manifest.rows[i]?.id !== r.id || manifest.rows[i].title_answer_group_hmac_sha256 !== rowHash(r, salt)).length + Math.abs(manifest.rows.length - rows.length);
const fileMatches = sha256(file) === manifest.private_files_sha256["set.json"];
console.log({ titles: rows.length, "different titles": new Set(rows.map((r) => plain(r.title))).size, "titles shared with": shared, "one-word titles, not looked for in code": oneWord, "hashes that don't match": badHashes, "sealed file matches": fileMatches });
process.exit(badHashes || !fileMatches || Object.values(shared).some(Boolean) ? 1 : 0);
