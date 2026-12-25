// How the extension reads made-up shop pages, title first (the way it was) and printed botanical name first (the way it is): node scripts/benchmark/page-names/score.mjs [--save]
// I wrote these pages together with the code, so this shows what the rule does. It is not a fair accuracy test, and it is never added to the sealed titles' score.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { PAGES } from "./pages.mjs";

const HERE = import.meta.dirname, out = path.resolve(".cache/page-names.mjs");
await build({
  stdin: { contents: 'export { buildIndex, matchName, nameOnlyFor } from "./lib/match"; export { readPage, labelledName } from "./lib/pagename"; export { printedNames, readShopPage } from "./extension/src/printed-name";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
});
const app = await import(out), { parse } = createRequire(import.meta.url)("next/dist/compiled/node-html-parser");
const data = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8")), bundle = data("bundle.json");
const index = app.buildIndex(bundle.taxa, app.nameOnlyFor(bundle, data("names_other.json"))), listed = new Set(bundle.entries.map((e) => e.usda_symbol));
const symbolOf = (name) => app.matchName(name, index).usda_symbol;

export function readBoth(html) {
  const doc = parse(html, { comment: false, blockTextElements: { script: true, style: true } }), body = doc.querySelector("body");
  const s = { jsonLd: doc.querySelectorAll('script[type="application/ld+json"]').map((n) => n.textContent), ogTitle: doc.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? null, h1: doc.querySelector("h1")?.textContent ?? null };
  const old = app.readPage({ ...s, labelled: app.labelledName(body) }, index), now = app.readShopPage(s, app.printedNames(body, index), index, listed);
  return { title_first: old && symbolOf(old.name), printed_first: now && !now.clash ? symbolOf(now.name) : null };
}
const wilson = (k, n) => { const z = 1.96, p = k / n, d = 1 + z * z / n, m = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, (m - h) / d), Math.min(1, (m + h) / d)].map((x) => Math.round(x * 100)); };
const result = {};
for (const way of ["title_first", "printed_first"]) for (const kind of ["all", "printed", "elsewhere", "trap"]) {
  const rows = PAGES.filter((p) => kind === "all" || p.kind === kind), t = { pages: rows.length, right: 0, wrong: 0, cant_tell: 0 }, bad = [];
  for (const p of rows) {
    const want = p.want && symbolOf(p.want), got = readBoth(p.html)[way];
    if (p.want && !want) throw new Error(`${p.id}: my data has no ${p.want}`);
    const how = got === want ? "right" : got ? "wrong" : "cant_tell"; // "Can't tell" is the right answer on a trap page, and counts as right there
    t[how]++; if (how !== "right") bad.push(`${p.id}${how === "wrong" ? "!" : ""}`);
  }
  (result[way] ??= {})[kind] = { ...t, right_range: wilson(t.right, t.pages), wrong_range: wilson(t.wrong, t.pages) };
  console.log(way.padEnd(14), kind.padEnd(10), JSON.stringify(t), bad.join(" "));
}
if (process.argv.includes("--save")) fs.writeFileSync(path.join(HERE, "result.json"), `${JSON.stringify(result, null, 1)}\n`);
