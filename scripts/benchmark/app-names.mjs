// Runs the paste box's own name reader (lib/clean.ts splits and cleans the title, lib/match.ts finds the plant) in the scorer's format: one title per line in, one JSON object per line out.
// Run from the repo root: python3 -B scripts/benchmark/score.py scripts/benchmark/dev.csv -- node scripts/benchmark/app-names.mjs
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const out = path.resolve(".cache/app-names.mjs");
await build({
  stdin: { contents: 'export { buildIndex, matchName, nameCheckFor } from "./lib/match"; export { splitList } from "./lib/clean";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
});
const { buildIndex, matchName, nameCheckFor, splitList } = await import(out);
const read = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const index = buildIndex(read("bundle.json").taxa, read("names_other.json"), undefined, read("shop_names.json"));

const check = nameCheckFor(index);

for (const input of fs.readFileSync(0, "utf8").replace(/\n$/, "").split("\n")) {
  // A title the paste box reads as more than one plant has no single answer, so it counts as "Can't tell".
  const items = splitList(input, 50, check);
  const m = items.length === 1 ? matchName(items[0], index) : { usda_symbol: null, how: "none" };
  const taxon = m.usda_symbol ? index.bySymbol.get(m.usda_symbol) : undefined;
  console.log(JSON.stringify({ input, usda_symbol: taxon?.usda_symbol ?? null, accepted_name: taxon?.accepted_name ?? null, how: m.how || "none" }));
}
