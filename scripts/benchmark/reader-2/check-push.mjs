// Run before every push: node scripts/benchmark/reader-2/check-push.mjs [from]
// Looks for every shop name, web address, listing link, pool title, sealed title, salt and private file, and for anything shaped like an API key, in everything the push would add. Counts only.
// The shop audit's list is not on this computer, so ../fresh-200/check-push.mjs can't run here. This looks for the names of all 106 shops I read the terms of.
import fs from "node:fs";
import path from "node:path";
import { git } from "../fresh-200/names.mjs";
import { DATA, PRIVATE as FRESH, PhraseFinder, plain, site } from "../fresh-200/pool.mjs";
import { PRIVATE as FIRST_SEALED } from "../sealed-ai/pool.mjs";
import { PRIVATE } from "./pool.mjs";

const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8")), squash = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ""), folders = [FRESH, FIRST_SEALED, PRIVATE].filter((d) => fs.existsSync(path.join(d, "set.json")));
const pool = readJson(path.join(DATA, "titles-test/pool.json")), sellers = readJson(path.join(DATA, "research/terms/sellers.json")), keyed = Object.keys(readJson(path.join(DATA, "research/seller-key.json")));
const forms = (host) => { const h = host.replace(/^www\./, ""); return [h, h.replace(/\.[a-z]+$/, "")]; };
const names = [...new Set([...sellers.flatMap((s) => [s.name, ...forms(s.host ?? "")]), ...pool.flatMap((r) => forms(r.host)), ...keyed].filter(Boolean).map(squash).filter((n) => n.length >= 5))];
const slugs = new Set(pool.map((r) => decodeURIComponent(site(r.url).split("/").pop())).filter((s) => s.split("-").length > 3)), sealed = folders.flatMap((d) => readJson(path.join(d, "set.json"))), salts = folders.map((d) => fs.readFileSync(path.join(d, "salt.txt"), "utf8").trim());

const from = process.argv[2] ?? "origin/reader-2", log = (...args) => git(["log", "-m", ...args, `${from}..HEAD`]);
const lines = log("-p", "--no-color", "--format=%an %s%n%b").split("\n").filter((l) => !l.startsWith("-")), text = lines.join("\n"), added = lines.filter((l) => !l.startsWith(" "));
/** A shop's name as words of its own, with any signs or spaces inside it. Letters that only meet by chance in the middle of other words don't count. */
const asWords = (n) => new RegExp(`(?<![a-z0-9])${[...n].join("[^a-z0-9]*")}(?![a-z0-9])`, "i");
const find = (titles, words) => { const f = new PhraseFinder(titles.map((r) => plain(r.title)).filter((t) => t.split(" ").length >= words)); f.read(added.join("\n")); return [...f.hits]; };
// Some titles are only a plant's everyday name, which my built data already held before this branch. They can't be told from the names list, so they are counted apart.
const old = plain(git(["show", `${from}:public/bad-seed-content.js`])), known = (t) => ` ${old} `.includes(` ${t} `), poolHits = find(pool, 4), sealedHits = find(sealed, 2);
const links = new Set(text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)+/g) ?? []), mine = new Set(folders.flatMap((d) => fs.readdirSync(d))), files = new Set(log("--name-only", "--format=").split("\n").filter(Boolean));
// Four shops are named after a plant, so the built file's plant names match them. Only a match outside that file, or one the file didn't have before, is a hit.
const isBuilt = (l) => l.length > 5000, handLines = added.filter((l) => !isBuilt(l)).join("\n"), builtOld = git(["show", `${from}:public/bad-seed-content.js`]), shops = names.filter((n) => asWords(n).test(added.join("\n")));
const builtBefore = (n) => !asWords(n).test(handLines) && asWords(n).test(builtOld);
const hits = {
  shop_names: shops.filter((n) => !builtBefore(n)).length, links: [...slugs].filter((s) => links.has(s)).length, pool_titles: poolHits.filter((t) => !known(t)).length, sealed_titles: sealedHits.filter((t) => !known(t)).length,
  sealed_links: sealed.filter((r) => text.toLowerCase().includes(site(r.url).split("/").slice(1).join("/"))).length, salt: salts.filter((s) => text.includes(s)).length,
  private_files: [...files].filter((f) => mine.has(path.basename(f)) && !f.endsWith("README.md")).length, keys: (text.match(/sk-ant-[A-Za-z0-9_-]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}/g) ?? []).length,
};
console.log(`looked for ${names.length} shop names, ${slugs.size} links, ${pool.length} pool titles and ${sealed.length} sealed titles in ${lines.length} lines. ${[...poolHits, ...sealedHits].filter(known).length} are plant names my built data already held, and so are ${shops.filter(builtBefore).length} shop names. Hits:`, hits);
process.exit(Object.values(hits).some(Boolean) ? 1 : 0);
