// For each title on stdin, prints whether the paste box shows two readings and asks which one you mean ("asks"), and how many list items it makes of the title ("items").
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const out = path.resolve(".cache/page-asks.mjs");
await build({
  stdin: { contents: 'export { buildIndex, nameCheckFor } from "./lib/match"; export { listItems } from "./lib/clean";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
});
const { buildIndex, nameCheckFor, listItems } = await import(out);
const read = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const shop = fs.existsSync("public-data/live/shop_names.json") ? read("shop_names.json") : undefined; // the reader before Dec 23 2026 has none
const check = nameCheckFor(buildIndex(read("bundle.json").taxa, read("names_other.json"), undefined, shop));
for (const input of fs.readFileSync(0, "utf8").replace(/\n$/, "").split("\n")) {
  const items = listItems(input, 50, check);
  console.log(JSON.stringify({ asks: items.some((i) => i.readings !== undefined), items: items.length }));
}
