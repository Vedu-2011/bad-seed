// What the shopper sees for each title before they press anything, from the app's own code, without a browser.
// One line of JSON per title: for the paste box (checkList, the page's own function) and for the extension (the page's title only, as content.ts reads it).
// `direct` holds the plants answered with no question. `cards` holds what each card shows first: a question, or "Can't tell" with plants to pick from.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const out = path.resolve(".cache/confirm-first-readings.mjs");
await build({
  stdin: { contents: `export { checkList } from "./lib/check"; export { buildIndex, nameOnlyFor } from "./lib/match"; export { readPage, printedNames } from "./lib/pagename";
    export { readName } from "./lib/confirm"; export { verdictFor } from "./lib/verdict";`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", tsconfig: "tsconfig.json",
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
const { checkList, buildIndex, nameOnlyFor, readPage, printedNames, readName, verdictFor } = await import(out);
const STATE = "CA"; // the state changes the lists, never the name that is read
const read = (f) => JSON.parse(fs.readFileSync(path.join("public-data/live", f), "utf8"));
const bundle = read("bundle.json"), index = buildIndex(bundle.taxa, nameOnlyFor(bundle, read("names_other.json")));

const seen = (reading) => reading.kind === "ask" ? { kind: "ask", shown: [reading.best, ...reading.others].map((o) => o.name) } : { kind: "cant", shown: reading.options.map((o) => o.name) };
function paste(title) {
  const { items } = checkList(title, STATE);
  return { direct: items.flatMap((i) => (i.v ? [i.checked.name] : [])), cards: items.flatMap((i) => (i.reading ? [seen(i.reading)] : [])) };
}
function extension(title) {
  const signals = { jsonLd: [], ogTitle: title, h1: title }, page = readPage(signals, index);
  if (!page) return { direct: [], cards: [] };
  const reading = readName(verdictFor(page.name, STATE, bundle, index), index, printedNames(signals));
  // The scored version had a third kind, an answer for a printed scientific name. `after.mjs` still looks for it, so an answer could not hide here.
  return reading.kind === "ask" || reading.kind === "cant" ? { direct: [], cards: [seen(reading)] } : { direct: [reading.option.name], cards: [] };
}
for (const input of fs.readFileSync(0, "utf8").replace(/\n$/, "").split("\n")) console.log(JSON.stringify({ input, paste: paste(input), extension: extension(input) }));
