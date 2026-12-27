// The extension's own page reader on saved shop pages (T5 of docs/checks/untested-plan.md). Paths to saved pages on stdin, one JSON line each out.
// The same signals as extension/src/content.ts and the same data the extension ships. No browser and no network, and a page's own scripts don't run.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import parser from "next/dist/compiled/node-html-parser/index.js";

const { parse } = parser;
const out = path.resolve(".cache/read-pages.mjs");
await build({
  stdin: { contents: 'export { indexFor, matchName, nameOnlyFor } from "./lib/match"; export { labelledName, readPage } from "./lib/pagename"; export { compactBundle, expandBundle } from "./lib/ext-bundle"; export { DataBundle } from "./lib/schema";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
});
const { DataBundle, compactBundle, expandBundle, indexFor, labelledName, matchName, nameOnlyFor, readPage } = await import(out);
const read = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const live = DataBundle.parse(read("bundle.json"));
const index = indexFor(expandBundle(compactBundle({ ...live, name_only: nameOnlyFor(live, read("names_other.json")) }, {})).bundle);

for (const file of fs.readFileSync(0, "utf8").trim().split("\n")) {
  const doc = parse(fs.readFileSync(file, "utf8"), { comment: false, blockTextElements: { script: true, style: true } });
  const page = readPage({
    jsonLd: doc.querySelectorAll('script[type="application/ld+json"]').map((n) => n.textContent),
    ogTitle: doc.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? null,
    h1: doc.querySelector("h1")?.textContent ?? null,
    labelled: labelledName(doc.querySelector("body") ?? doc),
  }, index);
  const m = page ? matchName(page.name, index) : null;
  const taxon = m?.usda_symbol ? index.bySymbol.get(m.usda_symbol) : undefined;
  console.log(JSON.stringify({ card: !!page, from: page?.from ?? null, accepted_name: taxon?.accepted_name ?? null }));
}
