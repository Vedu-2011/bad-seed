// Run before every push: node scripts/benchmark/fresh-200/check-push.mjs
// Looks for every shop name, web address, listing link and sealed title in the private folders, in everything the push would add. Prints counts only.
import fs from "node:fs";
import path from "node:path";
import { git } from "./names.mjs";
import { DATA, PRIVATE, plain, site, PhraseFinder } from "./pool.mjs";

const readJson = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const MIN_NAME = 5, MIN_TITLE_WORDS = 4, MIN_SLUG_DASHES = 3, MIN_SEALED_WORDS = 2;
const MY_FILES = /(?:^|\/)(?:set\.json|app-verdict\.json|salt\.txt|pool(?:-\d+)?\.json|plain-claude[^/]*\.jsonl|answers-[^/]*\.json|after-[^/]*\.json(?:\.part)?|AFTER-STARTED\.json)$/;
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
const sealed = fs.existsSync(setFile) ? JSON.parse(fs.readFileSync(setFile, "utf8")) : [], saltFile = path.join(PRIVATE, "salt.txt");
const titles = pool.map((r) => plain(r.title)).filter((t) => t.split(" ").length >= MIN_TITLE_WORDS);
// The sealed titles are looked for even when they are short, and in added lines only: "Red Maple" can stand in an old line next to a change.
const sealedTitles = sealed.map((r) => plain(r.title)).filter((t) => t.split(" ").length >= MIN_SEALED_WORDS), sealedLinks = sealed.map((r) => site(r.url).split("/").slice(1).join("/"));

const from = process.argv[2] ?? "origin/main";
const diff = git(["log", "-p", "--no-color", "-m", "--format=%an %s%n%b", `${from}..HEAD`]).split("\n").filter((l) => !l.startsWith("-"));
const text = diff.join("\n"), flat = diff.map(squash);
const finder = new PhraseFinder(titles);
finder.read(text);
const links = new Set(text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)+/g) ?? []);
const added = diff.filter((l) => !l.startsWith(" ")).join("\n"), sealedFinder = new PhraseFinder(sealedTitles);
sealedFinder.read(added);
const files = [...new Set(git(["log", "-m", "--name-only", "--format=", `${from}..HEAD`]).split("\n").filter(Boolean))];
const numstat = git(["log", "-m", "--numstat", "--format=", `${from}..HEAD`]).split("\n");
const hits = { names: [...names].filter((n) => flat.some((l) => l.includes(n))).length, links: [...slugs].filter((s) => links.has(s)).length, titles: finder.hits.size,
  sealed_titles: sealedFinder.hits.size, sealed_links: sealedLinks.filter((l) => text.toLowerCase().includes(l)).length,
  salt: fs.existsSync(saltFile) && text.includes(fs.readFileSync(saltFile, "utf8").trim()) ? 1 : 0,
  private_files: files.filter((f) => MY_FILES.test(f)).length, files_it_cannot_read: numstat.filter((l) => l.startsWith("-\t-\t")).length };
console.log(`looked for ${names.size} names, ${slugs.size} links, ${titles.length} titles and ${sealedTitles.length} sealed titles in ${diff.length} added or context lines. Hits:`, hits);
process.exit(Object.values(hits).some(Boolean) ? 1 : 0);
