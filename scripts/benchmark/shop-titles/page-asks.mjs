// For each title on stdin, prints true if the paste box shows two readings and asks which one you mean, instead of naming one plant (lib/check.ts).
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
const check = nameCheckFor(buildIndex(read("bundle.json").taxa, read("names_other.json")));
for (const input of fs.readFileSync(0, "utf8").replace(/\n$/, "").split("\n")) {
  console.log(JSON.stringify(listItems(input, 50, check).some((i) => i.readings !== undefined)));
}
