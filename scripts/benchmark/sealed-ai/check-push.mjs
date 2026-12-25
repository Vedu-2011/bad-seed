// Run before every push, next to ../fresh-200/check-push.mjs (which looks for every shop name and pool title): node scripts/benchmark/sealed-ai/check-push.mjs [from]
// Looks for this set's titles, links, salt and saved files, and for anything shaped like an API key, in everything the push would add. Prints counts only.
import fs from "node:fs";
import path from "node:path";
import { git } from "../fresh-200/names.mjs";
import { PhraseFinder, plain, site } from "../fresh-200/pool.mjs";
import { PRIVATE } from "./pool.mjs";

const from = process.argv[2] ?? "origin/next";
const sealed = JSON.parse(fs.readFileSync(path.join(PRIVATE, "set.json"), "utf8")), salt = fs.readFileSync(path.join(PRIVATE, "salt.txt"), "utf8").trim();
const log = (...args) => git(["log", "-m", ...args, `${from}..HEAD`]);
const text = log("-p", "--no-color", "--format=%an %s%n%b").split("\n").filter((l) => !l.startsWith("-")).join("\n"), added = text.split("\n").filter((l) => !l.startsWith(" ")).join("\n");
const titles = sealed.map((r) => plain(r.title)).filter((t) => t.includes(" ")), finder = new PhraseFinder(titles);
finder.read(added);
const mine = new Set(fs.readdirSync(PRIVATE)), files = [...new Set(log("--name-only", "--format=").split("\n").filter(Boolean))];
const hits = {
  sealed_titles: finder.hits.size, sealed_links: sealed.filter((r) => text.toLowerCase().includes(site(r.url).split("/").slice(1).join("/"))).length,
  salt: text.includes(salt) ? 1 : 0, private_files: files.filter((f) => mine.has(path.basename(f))).length,
  keys: (text.match(/sk-ant-[A-Za-z0-9_-]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}/g) ?? []).length,
};
console.log(`looked for ${titles.length} sealed titles in ${text.split("\n").length} lines. Hits:`, hits);
process.exit(Object.values(hits).some(Boolean) ? 1 : 0);
