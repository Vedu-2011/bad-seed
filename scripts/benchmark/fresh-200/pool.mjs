// The unused titles. Reads the private pool saved on Dec 23, 2026 by script, and takes out every title used or seen before. It prints counts only.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO, git } from "./names.mjs";

export const DATA = path.join(os.homedir(), "Hackathons/_data/cracklehacks");
export const PRIVATE = path.join(DATA, "titles-fresh-200");
const TEXT_FILE = /\.(?:tsx?|mjs|js|json|html|md|csv|py|txt)$/;
const REPO_FOLDERS = /^(?:tests|lib|app|components|docs|extension|scripts|prompts|public\/benchmark)\//;
const NAME_LISTS = /^lib\/.*\.json$|^extension\/.*data.*\.json$/; // plain lists of plant names, not titles
const SEEN_PREFIX_CHARS = 50; // the reader's build logs cut titles at 55 characters or more

export const plain = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const site = (url) => url.replace(/^https?:\/\/(?:www\.)?/, "").split("?")[0].replace(/\/$/, "").toLowerCase();
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

export function parseCsv(text) {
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

/** Titles and pages of the old 100, the audit, the research rows and dev.csv. */
export function usedBefore() {
  const old = readJson(path.join(DATA, "titles-test/titles.json"));
  const audit = fs.readFileSync(path.join(DATA, "audit/out/listings_raw.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const research = readCsv(path.join(DATA, "research/listings-private.csv")), notListings = readCsv(path.join(DATA, "research/not-listings.csv"));
  const sets = {
    "the old 100": [...old.map((r) => r.title), ...readCsv(path.join(DATA, "titles-test/set.csv")).map((r) => r.input)],
    "dev.csv": readCsv(path.join(REPO, "scripts/benchmark/dev.csv")).map((r) => r.input),
    "the audit": audit.flatMap((r) => [r.title, r.name, r.plant_name, r.listing_title, r.raw_title].filter(Boolean)),
    "the research rows": [...research.map((r) => r.listing_title), ...notListings.map((r) => r.title)],
  };
  const urls = [...old, ...audit, ...notListings].map((r) => r.url).concat(research.map((r) => r.listing_url)).filter(Boolean);
  return { sets: Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, new Set(v.map(plain).filter(Boolean))])), urls: new Set(urls.map(site)) };
}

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

/** The old 100 with the shops' full text and the answers they were given then. Used once, by script, to test the key rule. */
export function oldTitles() {
  const texts = new Map(readJson(path.join(DATA, "titles-test/pool.json")).map((r) => [site(r.url), r])), old = readJson(path.join(DATA, "titles-test/titles.json"));
  const answers = new Map(readCsv(path.join(DATA, "titles-test/set.csv")).map((r) => [r.input, r.accepted_name]));
  const rows = old.map((r) => ({ ...texts.get(site(r.url)), title: r.title, answer: answers.get(r.title) })).filter((r) => r.url);
  const full = fullTexts(new Set(rows.map((r) => r.host)));
  return rows.map((r) => ({ ...r, ...full.get(r.url) }));
}

/** Every text file in the tests, code and docs at the tip of every branch on GitHub, each different file read once. */
export function repoTexts(refs = git(["for-each-ref", "--format=%(refname)", "refs/remotes/origin"]).split("\n"), cwd = REPO) {
  const blobs = new Set();
  for (const ref of refs) for (const line of git(["ls-tree", "-r", ref], cwd).split("\n")) {
    const [meta, file] = line.split("\t");
    if (TEXT_FILE.test(file ?? "") && REPO_FOLDERS.test(file) && !NAME_LISTS.test(file)) blobs.add(meta.split(" ")[2]);
  }
  const all = execFileSync("git", ["cat-file", "--batch"], { cwd, input: [...blobs].join("\n") + "\n", maxBuffer: 1024 ** 3 });
  const texts = [];
  for (let at = 0; at < all.length;) {
    const end = all.indexOf(10, at), size = Number(all.toString("utf8", at, end).split(" ")[2]);
    texts.push(all.toString("utf8", end + 1, end + 1 + size));
    at = end + size + 2;
  }
  return texts;
}

/** Text the reader's builders printed while they worked (job 800). Bundled code holds plant names, not titles, so only the text files count. */
function buildLogs(folder = path.join(DATA, "title-reading-dev")) {
  return fs.readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && !/\.(?:mjs|png)$/.test(f.name))
    .map((f) => fs.readFileSync(path.join(f.parentPath, f.name), "utf8"));
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", times: "×", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", deg: "°", eacute: "é" };
const unescape = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name.toLowerCase()] ?? all);
/** Block tags end a phrase, so words from two lines never join into a name. Tags inside a line (italics) don't. */
const htmlText = (html) => unescape(html.replace(/<\/?(?:p|div|li|ul|ol|br|tr|td|th|h[1-6]|table)\b[^>]*>/gi, " | ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** pool.json cut long descriptions at 3,000 characters and tags at 600. The shops' product files saved the same night have all of it. */
function fullTexts(hosts) {
  const full = new Map();
  for (const host of hosts) {
    const folder = path.join(DATA, "research/pages", host);
    for (const f of fs.readdirSync(folder).filter((f) => f.startsWith("products.json_limit_250_page") && !f.endsWith(".meta.json"))) {
      if (readJson(path.join(folder, `${f}.meta.json`)).status !== 200) continue;
      for (const p of readJson(path.join(folder, f)).products) full.set(`https://${host}/products/${p.handle}`, { body: htmlText(p.body_html ?? ""), tags: [p.tags ?? []].flat().join(" | ") });
    }
  }
  return full;
}

/** The unused rows, and how many each reason took out. seen_by_builders: the row was in the pool the title-reading reader was built on. */
export function unusedPool() {
  const pool = readJson(path.join(DATA, "titles-test/pool.json")), built = new Set(readJson(path.join(DATA, "titles-test/pool-050.json")).map((r) => r.url));
  const used = usedBefore(), usedTitles = new Set(Object.values(used.sets).flatMap((s) => [...s]));
  const inRepo = new PhraseFinder(pool.map((r) => plain(r.title)));
  for (const text of repoTexts()) inRepo.read(text);
  // A title cut short in a log is found by its first 50 characters. Titles of 3 words or fewer count only as a whole field.
  const start = (r) => plain(r.title.slice(0, SEEN_PREFIX_CHARS)).split(" ").slice(0, r.title.length > SEEN_PREFIX_CHARS ? -1 : undefined).join(" ");
  const inLogs = new PhraseFinder(pool.map(start).filter((s) => s.split(" ").length > 3)), fields = new Set();
  for (const text of buildLogs()) {
    inLogs.read(text);
    for (const field of text.split(/[\n|\t"]|  +/)) fields.add(plain(field));
  }
  const out = { all: pool.length, "used before": 0, "in the repo": 0, "printed in a build log": 0 };
  const rows = pool.filter((r) => {
    const t = plain(r.title);
    const why = usedTitles.has(t) || used.urls.has(site(r.url)) ? "used before" : inRepo.hits.has(t) ? "in the repo" : inLogs.hits.has(start(r)) || fields.has(t) ? "printed in a build log" : null;
    if (why) out[why]++;
    return !why;
  });
  const full = fullTexts(new Set(pool.map((r) => r.host)));
  if (rows.some((r) => !full.has(r.url))) throw new Error("A pool title has no saved product file");
  return { rows: rows.map((r) => ({ ...r, ...full.get(r.url), seen_by_builders: built.has(r.url) })), counts: { ...out, left: rows.length } };
}
