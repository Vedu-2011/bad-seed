// The titles this test can draw from. Reads private files by script and never prints a title or a shop.
// The shops are the ones whose robots.txt and Terms I read and kept, whose product files I saved on Dec 23 2026, and that gave no title to any test before this one.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO, git } from "./names.mjs";

export const DATA = path.join(os.homedir(), "Hackathons/_data/cracklehacks");
/** This set's own private folder, outside git. */
export const PRIVATE = path.join(DATA, "titles-live-reader-fix");
const PAGES = path.join(DATA, "research/pages"), EARLIER_SETS = ["titles-fresh-200", "titles-sealed-ai", "titles-reader-2"];
/** Saved shop pages and test files from when the extension and the shop research were built. A title found there may have been seen. */
const BUILD_FILES = ["saved-pages", "ext-tools", "tests", "judge-walk", "mobile-tools", "extension-store", "audit-300/read", "research/recheck", "research/recheck2", "research/recheck3", "research/recheck122"];
const TEXT_FILE = /\.(?:tsx?|mjs|js|json|jsonl|html|md|csv|py|txt|log|sample)$/, MAX_BYTES = 30_000_000;
const REPO_FOLDERS = /^(?:tests|lib|app|components|docs|extension|scripts|prompts|public\/benchmark)\//;
const NAME_LISTS = /^lib\/.*\.json$|^extension\/.*data.*\.json$/; // plain lists of plant names, not titles

export const plain = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const site = (url) => url.replace(/^https?:\/\/(?:www\.)?/, "").split("?")[0].replace(/\/$/, "").toLowerCase();
export const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

const SIZE_WORDS = new Set("a an and the of for x pack packs pk ct count lb lbs oz ounce ounces g gram grams gal gallon gallons inch inches in ft foot feet qt quart quarts pint pints pt cm mm container containers pot pots potted trade each per seed seeds plant plants live".split(" "));
/** The words that are left when sizes, counts and "seeds/plants" are gone, in ABC order. Two sizes of one listing give the same text. */
export const gist = (title) => [...new Set(plain(title).split(" ").filter((w) => w && !/\d/.test(w) && !SIZE_WORDS.has(w)))].sort().join(" ");

function parseCsv(text) {
  const rows = [[]];
  let cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ",") { rows.at(-1).push(cell); cell = ""; }
    else if (c === "\n") { rows.at(-1).push(cell.replace(/\r$/, "")); cell = ""; rows.push([]); }
    else cell += c;
  }
  rows.at(-1).push(cell);
  const [head, ...rest] = rows.filter((r) => r.length > 1 || r[0]);
  return rest.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}
const readCsv = (file) => parseCsv(fs.readFileSync(file, "utf8"));

/** Finds which phrases appear in a text, whole words only. A phrase of one word is skipped: "Dill" is in every plant file. */
export class PhraseFinder {
  constructor(phrases) {
    this.first = new Map();
    this.hits = new Set();
    for (const p of phrases) {
      const words = p.split(" ");
      if (words.length < 2) continue;
      const k = `${words[0]} ${words[1]}`;
      this.first.set(k, [...(this.first.get(k) ?? []), p]);
    }
  }
  read(text) {
    const flat = ` ${plain(text)} `, words = flat.trim().split(" ");
    const pairs = new Set(words.slice(1).map((w, i) => `${words[i]} ${w}`));
    for (const pair of pairs) for (const p of this.first.get(pair) ?? []) if (!this.hits.has(p) && flat.includes(` ${p} `)) this.hits.add(p);
  }
}

/** Every text file in the tests, code and docs at the tip of every branch, on GitHub and here, each different file read once. */
export function repoTexts() {
  const blobs = new Set();
  for (const ref of git(["for-each-ref", "--format=%(refname)", "refs/remotes", "refs/heads"]).split("\n")) for (const line of git(["ls-tree", "-r", ref]).split("\n")) {
    const [meta, file] = line.split("\t");
    if (TEXT_FILE.test(file ?? "") && REPO_FOLDERS.test(file) && !NAME_LISTS.test(file)) blobs.add(meta.split(" ")[2]);
  }
  const all = execFileSync("git", ["cat-file", "--batch"], { cwd: REPO, input: [...blobs].join("\n") + "\n", maxBuffer: 1024 ** 3 }), texts = [];
  for (let at = 0; at < all.length;) {
    const end = all.indexOf(10, at), size = Number(all.toString("utf8", at, end).split(" ")[2]);
    texts.push(all.toString("utf8", end + 1, end + 1 + size));
    at = end + size + 2;
  }
  return texts;
}
export function* buildFiles() {
  for (const folder of BUILD_FILES.map((f) => path.join(DATA, f)).filter((f) => fs.existsSync(f))) for (const f of fs.readdirSync(folder, { recursive: true, withFileTypes: true })) {
    const file = path.join(f.parentPath, f.name);
    if (f.isFile() && TEXT_FILE.test(f.name) && fs.statSync(file).size < MAX_BYTES) yield fs.readFileSync(file, "utf8");
  }
}

/** Every title and page used before: my old 100, dev.csv, the shop research, the audit of 300, all of the old pool, and the three sets drawn from it. */
export function usedBefore() {
  const at = (f) => path.join(DATA, f), old = readJson(at("titles-test/titles.json")), pool = readJson(at("titles-test/pool.json")), sets = EARLIER_SETS.map((s) => readJson(at(`${s}/set.json`)));
  const research = readCsv(at("research/listings-private.csv")), not = readCsv(at("research/not-listings.csv")), frame = readJson(at("audit-300/frame.json"));
  const titles = {
    "my old 100": [...old.map((r) => r.title), ...readCsv(at("titles-test/set.csv")).map((r) => r.input)], "dev.csv": readCsv(path.join(REPO, "scripts/benchmark/dev.csv")).map((r) => r.input),
    "the shop research": [...research.map((r) => r.listing_title), ...not.map((r) => r.title)], "the audit of 300": frame.flatMap((r) => [r.title, r.handle]),
    "the three earlier sets": sets.flat().map((r) => r.title), "the old pool": pool.map((r) => r.title),
  };
  const urls = [...old, ...pool, ...sets.flat(), ...not, ...frame].map((r) => r.url).concat(research.map((r) => r.listing_url)).filter(Boolean);
  return {
    titles: Object.fromEntries(Object.entries(titles).map(([k, v]) => [k, new Set(v.filter(Boolean).map(plain).filter(Boolean))])),
    gists: new Set([...titles["the three earlier sets"], ...titles["the old pool"], ...titles["my old 100"], ...titles["the shop research"]].map(gist).filter(Boolean)), urls: new Set(urls.map(site)),
  };
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", times: "×", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", deg: "°", eacute: "é", reg: "®", trade: "™" };
const unescape = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name.toLowerCase()] ?? all);
/** Block tags end a phrase, so words from two lines never join into a name. Tags inside a line (italics) don't. */
const htmlText = (html) => unescape(html.replace(/<\/?(?:p|div|li|ul|ol|br|tr|td|th|h[1-6]|table)\b[^>]*>/gi, " | ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const titleText = (t) => unescape(t.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

/** Every saved product of the shops that no earlier test used. */
function savedProducts() {
  const oldHosts = new Set(readJson(path.join(DATA, "titles-test/pool.json")).map((r) => r.host)), rows = new Map();
  for (const { host } of readJson(path.join(DATA, "research/terms/sellers.json")).filter((s) => s.decision === "kept" && !oldHosts.has(s.host))) {
    const folder = path.join(PAGES, host);
    if (!fs.existsSync(folder)) continue;
    for (const f of fs.readdirSync(folder).filter((f) => f.startsWith("products.json_limit_250_page") && !f.endsWith(".meta.json"))) {
      if (readJson(path.join(folder, `${f}.meta.json`)).status !== 200) continue;
      for (const p of readJson(path.join(folder, f)).products) {
        const url = `https://${host}/products/${p.handle}`;
        rows.set(url, { host, url, title: titleText(p.title), type: unescape(p.product_type ?? ""), body: htmlText(p.body_html ?? ""), tags: [p.tags ?? []].flat().join(" | ") });
      }
    }
  }
  return [...rows.values()];
}

/** The rows nobody used or saw before, and how many each reason took out. */
export function unseenPool() {
  const all = savedProducts(), { titles, gists, urls } = usedBefore(), used = new Set(Object.values(titles).flatMap((s) => [...s]));
  const phrases = all.map((r) => plain(r.title)), inRepo = new PhraseFinder(phrases), inBuild = new PhraseFinder(phrases);
  for (const text of repoTexts()) inRepo.read(text);
  for (const text of buildFiles()) inBuild.read(text);
  const out = { all: all.length, "used before": 0, "a used title in another size": 0, "in the repo": 0, "in my saved pages or build files": 0 };
  const rows = all.filter((r) => {
    const t = plain(r.title);
    const why = used.has(t) || urls.has(site(r.url)) ? "used before" : gists.has(gist(r.title)) ? "a used title in another size" : inRepo.hits.has(t) ? "in the repo" : inBuild.hits.has(t) ? "in my saved pages or build files" : null;
    if (why) out[why]++;
    return !why;
  });
  return { rows, counts: { ...out, left: rows.length, shops: new Set(rows.map((r) => r.host)).size } };
}
