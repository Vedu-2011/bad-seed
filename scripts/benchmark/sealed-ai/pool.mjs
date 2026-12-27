// The titles still unused after the fresh 200. Reads private files by script and never prints a title.
import fs from "node:fs";
import path from "node:path";
import { DATA, plain, site, unusedPool } from "../fresh-200/pool.mjs";

/** The new test's own private folder, outside git. */
export const PRIVATE = path.join(DATA, "titles-sealed-ai");
export const FRESH_SET = path.join(DATA, "titles-fresh-200/set.json");

const SIZE_WORDS = new Set("a an and the of for x pack packs pk ct count lb lbs oz ounce ounces g gram grams gal gallon gallons inch inches in ft foot feet qt quart quarts pint pints pt cm mm container containers pot pots potted trade each per seed seeds plant plants live".split(" "));
/** The words that are left when sizes, counts and "seeds/plants" are gone, in ABC order. Two sizes of one listing give the same text. */
export const gist = (title) => [...new Set(plain(title).split(" ").filter((w) => w && !/\d/.test(w) && !SIZE_WORDS.has(w)))].sort().join(" ");

export const freshRows = () => JSON.parse(fs.readFileSync(FRESH_SET, "utf8"));

/** Takes out every row that shares a title, a page or a gist with the fresh 200 (all 230 rows, goods too). */
export function withoutFresh(rows, fresh) {
  const titles = new Set(fresh.map((r) => plain(r.title))), urls = new Set(fresh.map((r) => site(r.url)));
  const gists = new Set(fresh.map((r) => gist(r.title)).filter(Boolean));
  const out = { "in the fresh 200": 0, "a fresh 200 title in another size": 0 };
  const left = rows.filter((r) => {
    const why = titles.has(plain(r.title)) || urls.has(site(r.url)) ? "in the fresh 200" : gists.has(gist(r.title)) ? "a fresh 200 title in another size" : null;
    if (why) out[why]++;
    return !why;
  });
  return { rows: left, counts: out };
}

export function sealedPool() {
  const pool = unusedPool(), after = withoutFresh(pool.rows, freshRows());
  return { rows: after.rows, counts: { ...pool.counts, "left before the fresh 200 came out": pool.counts.left, ...after.counts, left: after.rows.length } };
}
