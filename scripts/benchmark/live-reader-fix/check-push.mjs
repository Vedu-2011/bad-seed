// Run before every push: node scripts/benchmark/live-reader-fix/check-push.mjs [from]
// Looks for shop names, web addresses, listing links, shop titles, sealed titles, salts, private files and API keys in everything the push would add. Counts only.
// --where also says in which files a hit is, still without printing the hit.
import fs from "node:fs";
import path from "node:path";
import { git } from "./names.mjs";
import { DATA, PRIVATE, PhraseFinder, plain, readJson, site } from "./pool.mjs";

const args = process.argv.slice(2).filter((a) => a !== "--where"), from = args[0] ?? "origin/reader-fix", squash = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const folders = ["titles-fresh-200", "titles-sealed-ai", "titles-reader-2", path.basename(PRIVATE), "titles-confirm-first"].map((d) => path.join(DATA, d)).filter((d) => fs.existsSync(path.join(d, "set.json")));
const newShops = readJson(path.join(DATA, "titles-confirm-first/shops/shops.json")), surveyed = Object.keys(readJson(path.join(DATA, "titles-confirm-first/shops/terms/survey.json")));
const sellers = readJson(path.join(DATA, "research/terms/sellers.json")), pool = readJson(path.join(DATA, "titles-test/pool.json")), sealed = folders.flatMap((d) => readJson(path.join(d, "set.json")));
const forms = (host) => { const h = host.replace(/^www\./, ""); return [h, h.replace(/\.[a-z]+$/, "")]; };
const shops = [...new Set([...sellers.flatMap((s) => [s.name, ...forms(s.host ?? "")]), ...pool.flatMap((r) => forms(r.host)), ...[...newShops, ...surveyed].flatMap(forms)].filter(Boolean).map(squash).filter((n) => n.length >= 5))];
const slugs = new Set([...pool, ...sealed].map((r) => decodeURIComponent(site(r.url).split("/").pop())).filter((s) => s.split("-").length > 3)), salts = folders.map((d) => fs.readFileSync(path.join(d, "salt.txt"), "utf8").trim());
const asWords = (n) => new RegExp(`(?<![a-z0-9])${[...n].join("[^a-z0-9]*")}(?![a-z0-9])`, "i"), shopWords = shops.map((n) => [n, asWords(n)]);

const files = git(["diff", "--name-only", `${from}...HEAD`]).split("\n").filter(Boolean), mine = new Set(folders.flatMap((d) => fs.readdirSync(d)));
const total = {};
for (const file of ["(commit messages)", ...files]) {
  const text = file.startsWith("(") ? git(["log", "--format=%an %s%n%b", `${from}..HEAD`]) : git(["log", "-p", "-m", "--no-color", "--format=", `${from}..HEAD`, "--", file]).split("\n").filter((l) => l.startsWith("+")).join("\n");
  const before = file.startsWith("(") ? "" : (() => { try { return git(["show", `${from}:${file}`]); } catch { return ""; } })(), flat = ` ${plain(before)} `;
  const titles = (rows, words) => { const f = new PhraseFinder(rows.map((r) => plain(r.title)).filter((t) => t.split(" ").length >= words)); f.read(text); return [...f.hits].filter((t) => !flat.includes(` ${t} `)).length; };
  const links = new Set(text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)+/g) ?? []);
  const hits = {
    shop_names: shopWords.filter(([, re]) => re.test(text) && !re.test(before)).length, links: [...slugs].filter((s) => links.has(s)).length, pool_titles: titles(pool, 4), sealed_titles: titles(sealed, 2),
    salt: salts.filter((s) => text.includes(s)).length, private_files: mine.has(path.basename(file)) && !file.endsWith("README.md") ? 1 : 0,
    keys: (text.match(/sk-ant-[A-Za-z0-9_-]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}/g) ?? []).length,
  };
  for (const [k, v] of Object.entries(hits)) total[k] = (total[k] ?? 0) + v;
  if (process.argv.includes("--where") && Object.values(hits).some(Boolean)) console.log(file, hits);
}
console.log(`looked for ${shops.length} shop names, ${slugs.size} links, ${pool.length} old shop titles and ${sealed.length} sealed titles in ${files.length} files. Hits:`, total);
process.exit(Object.values(total).some(Boolean) ? 1 : 0);
