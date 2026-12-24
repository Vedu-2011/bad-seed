// Runs the extension's own name reader (lib/pagename.ts readPage, with the extension's smaller name file) in the scorer's format, as if each title were a product page's title.
// Run from the repo root: python3 -B scripts/benchmark/score.py scripts/benchmark/dev.csv -- node scripts/ext-names.mjs
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const out = path.resolve(".cache/ext-names.mjs");
await build({
  stdin: { contents: 'export { buildIndex, matchName, extensionNames } from "./lib/match"; export { readPage } from "./lib/pagename";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
});
const { buildIndex, matchName, extensionNames, readPage } = await import(out);
const read = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const bundle = read("bundle.json");
const names = extensionNames(bundle, read("names_other.json"), read("shop_names.json"));
const index = buildIndex(bundle.taxa, names.name_only, undefined, names.shop_names);

for (const input of fs.readFileSync(0, "utf8").replace(/\n$/, "").split("\n")) {
  const page = readPage({ jsonLd: [], ogTitle: input, h1: input }, index);
  const m = page ? matchName(page.name, index, { shop: !page.disagree }) : { usda_symbol: null, how: "none" };
  const taxon = m.usda_symbol ? index.bySymbol.get(m.usda_symbol) : undefined;
  console.log(JSON.stringify({ input, usda_symbol: taxon?.usda_symbol ?? null, accepted_name: taxon?.accepted_name ?? null, how: m.how || "none" }));
}
