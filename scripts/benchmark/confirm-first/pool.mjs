// The titles this test can draw from. Reads private files by script and never prints a title or a shop.
// The shops are new: no earlier test, audit or shop research of mine read them. I read their robots.txt and Terms and saved their public product lists on Dec 27 2026.
import fs from "node:fs";
import path from "node:path";
import { DATA, PhraseFinder, buildFiles, gist, plain, readJson, repoTexts, site, usedBefore } from "../live-reader-fix/pool.mjs";

/** This set's own private folder, outside git. shops.json holds the list of shops whose robots.txt and Terms allow this. */
export const PRIVATE = path.join(DATA, "titles-confirm-first");
const PAGES = path.join(PRIVATE, "shops/pages"), LAST = path.join(DATA, "titles-live-reader-fix");
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", times: "×", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", deg: "°", eacute: "é", reg: "®", trade: "™" };
const unescape = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name.toLowerCase()] ?? all);
/** Block tags end a phrase, so words from two lines never join into a name. Tags inside a line (italics) don't. */
const htmlText = (html) => unescape(html.replace(/<\/?(?:p|div|li|ul|ol|br|tr|td|th|h[1-6]|table)\b[^>]*>/gi, " | ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const titleText = (t) => unescape(t.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const names = (list) => (list ?? []).map((t) => (typeof t === "string" ? t : t.name)).join(" | ");

/** The two public kinds of product list: one shop system's products.json and the other's store list. */
const rowsIn = (host, file, data) => file.startsWith("products.json")
  ? data.products.map((p) => ({ host, url: `https://${host}/products/${p.handle}`, title: titleText(p.title), type: unescape(p.product_type ?? ""), body: htmlText(p.body_html ?? ""), tags: names([p.tags ?? []].flat()) }))
  : data.map((p) => ({ host, url: p.permalink.replace(/\/$/, ""), title: titleText(p.name), type: names(p.categories), body: htmlText(`${p.short_description ?? ""}<p>${p.description ?? ""}`), tags: names(p.tags) }));

function savedProducts() {
  const rows = new Map();
  for (const host of readJson(path.join(PRIVATE, "shops/shops.json"))) {
    const folder = path.join(PAGES, host);
    for (const f of fs.readdirSync(folder).filter((f) => /^(?:products\.json_limit_250_page|wp-json_wc_store_v1_products_per_page_100_page)/.test(f) && !f.endsWith(".meta.json"))) {
      if (readJson(path.join(folder, `${f}.meta.json`)).status !== 200) continue;
      for (const r of rowsIn(host, f, readJson(path.join(folder, f)))) rows.set(r.url, r);
    }
  }
  return [...rows.values()];
}

/** The rows nobody used or saw before, and how many each reason took out. */
export function unseenPool() {
  const all = savedProducts(), { titles, gists, urls } = usedBefore(), used = new Set(Object.values(titles).flatMap((s) => [...s]));
  for (const r of ["set.json", "practice-pool.json"].flatMap((f) => readJson(path.join(LAST, f)))) { used.add(plain(r.title)); gists.add(gist(r.title)); if (r.url) urls.add(site(r.url)); }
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
