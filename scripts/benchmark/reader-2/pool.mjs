// The titles still unused after the fresh 200 and the first sealed set. Reads private files by script and never prints a title.
// ../fresh-200/pool.mjs can't run on this computer: two of its inputs (the shop audit's list and the build logs of the title-reading reader) are kept on another one. README.md says what that means.
import fs from "node:fs";
import path from "node:path";
import { REPO } from "../fresh-200/names.mjs";
import { DATA, PhraseFinder, parseCsv, plain, repoTexts, site } from "../fresh-200/pool.mjs";
import { PRIVATE as FIRST_SEALED, freshRows, gist } from "../sealed-ai/pool.mjs";

/** This set's own private folder, outside git. */
export const PRIVATE = path.join(DATA, "titles-reader-2");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8")), readCsv = (file) => parseCsv(fs.readFileSync(file, "utf8"));
export const sealedRows = () => readJson(path.join(FIRST_SEALED, "set.json"));

/** Every title and page I used before that is on this computer. */
export function usedHere() {
  const old = readJson(path.join(DATA, "titles-test/titles.json")), research = readCsv(path.join(DATA, "research/listings-private.csv")), not = readCsv(path.join(DATA, "research/not-listings.csv"));
  const sets = {
    "the old 100": [...old.map((r) => r.title), ...readCsv(path.join(DATA, "titles-test/set.csv")).map((r) => r.input)],
    "dev.csv": readCsv(path.join(REPO, "scripts/benchmark/dev.csv")).map((r) => r.input),
    "the research rows": [...research.map((r) => r.listing_title), ...not.map((r) => r.title)],
    "the fresh 200": freshRows().map((r) => r.title), "the first sealed set": sealedRows().map((r) => r.title),
  };
  const urls = [...old, ...not, ...freshRows(), ...sealedRows()].map((r) => r.url).concat(research.map((r) => r.listing_url)).filter(Boolean);
  return {
    sets: Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, new Set(v.map(plain).filter(Boolean))])), urls: new Set(urls.map(site)),
    gists: new Set([...freshRows(), ...sealedRows()].map((r) => gist(r.title)).filter(Boolean)),
  };
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", times: "×", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", deg: "°", eacute: "é" };
const unescape = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name.toLowerCase()] ?? all);
const htmlText = (html) => unescape(html.replace(/<\/?(?:p|div|li|ul|ol|br|tr|td|th|h[1-6]|table)\b[^>]*>/gi, " | ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
/** The whole description and tags from the shops' saved product files. The same code as in ../fresh-200/pool.mjs, which doesn't export it. */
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

export function unseenPool() {
  const pool = readJson(path.join(DATA, "titles-test/pool.json")), built = new Set(readJson(path.join(DATA, "titles-test/pool-050.json")).map((r) => r.url));
  const { sets, urls, gists } = usedHere(), used = new Set(Object.values(sets).flatMap((s) => [...s])), inRepo = new PhraseFinder(pool.map((r) => plain(r.title)));
  for (const text of repoTexts()) inRepo.read(text);
  const out = { all: pool.length, "used before": 0, "a used title in another size": 0, "in the repo": 0 };
  const rows = pool.filter((r) => {
    const t = plain(r.title), why = used.has(t) || urls.has(site(r.url)) ? "used before" : gists.has(gist(r.title)) ? "a used title in another size" : inRepo.hits.has(t) ? "in the repo" : null;
    if (why) out[why]++;
    return !why;
  });
  const full = fullTexts(new Set(rows.map((r) => r.host)));
  if (rows.some((r) => !full.has(r.url))) throw new Error("A pool title has no saved product file");
  return { rows: rows.map((r) => ({ ...r, ...full.get(r.url), seen_by_builders: built.has(r.url) })), counts: { ...out, left: rows.length } };
}
