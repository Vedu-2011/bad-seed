// Run before every push: node scripts/benchmark/fresh-200/check-push.mjs
// Looks for every shop name, web address, listing link and sealed title in the private folders, in everything the push would add. Prints counts only.
import fs from "node:fs";
import path from "node:path";
import { git } from "./names.mjs";
import { DATA, PRIVATE, plain, site, PhraseFinder } from "./pool.mjs";

const readJson = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const MIN_NAME = 5, MIN_TITLE_WORDS = 4, MIN_SLUG_DASHES = 3;
const pool = readJson("titles-test/pool.json");
const audit = fs.readFileSync(path.join(DATA, "audit/out/listings_raw.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const hosts = [...pool, ...audit].map((r) => site(r.url).split("/")[0]);
const sellers = readJson("research/terms/sellers.json");
const list = Array.isArray(sellers) ? sellers : Object.values(sellers).flat();
const keyed = Object.keys(readJson("research/seller-key.json"));
const forms = (host) => { const h = host.replace(/^www\./, ""); return [h, h.replace(/\.[a-z]+$/, "")]; };
const names = new Set([...new Set(hosts)].flatMap(forms).concat(list.flatMap((r) => [r.name, ...forms(r.host ?? "")]), audit.map((r) => r.seller), keyed).filter(Boolean).map(squash).filter((n) => n.length >= MIN_NAME));
const slugs = new Set([...pool, ...audit].map((r) => decodeURIComponent(site(r.url).split("/").pop())).filter((s) => s.split("-").length > MIN_SLUG_DASHES));
const setFile = path.join(PRIVATE, "set.json");
const sealed = fs.existsSync(setFile) ? JSON.parse(fs.readFileSync(setFile, "utf8")).map((r) => r.title) : [];
const titles = [...pool.map((r) => r.title), ...sealed].map(plain).filter((t) => t.split(" ").length >= MIN_TITLE_WORDS);

const from = process.argv[2] ?? "origin/main";
const diff = git(["log", "-p", "--no-color", "--format=%an %s%n%b", `${from}..HEAD`]).split("\n").filter((l) => !l.startsWith("-"));
const text = diff.join("\n"), flat = diff.map(squash);
const finder = new PhraseFinder(titles);
finder.read(text);
const links = new Set(text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)+/g) ?? []);
const hits = { names: [...names].filter((n) => flat.some((l) => l.includes(n))).length, links: [...slugs].filter((s) => links.has(s)).length, titles: finder.hits.size };
console.log(`looked for ${names.size} names, ${slugs.size} links, ${titles.length} titles in ${diff.length} added or context lines. Hits:`, hits);
process.exit(hits.names + hits.links + hits.titles ? 1 : 0);
