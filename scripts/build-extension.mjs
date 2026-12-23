import { build } from "esbuild";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

// Live data by default (CK_DATA=sample forces the SAMPLE bundle). The extension gets a compact copy (lib/ext-bundle.ts).
const useLive = process.env.CK_DATA !== "sample" && fs.existsSync("public-data/live/bundle.json");
const dir = useLive ? "public-data/live" : "public-data/sample";
fs.mkdirSync("extension/dist", { recursive: true });

// Compact the data with the same TypeScript code the content script uses to read it.
await build({ entryPoints: ["scripts/ext-data-entry.ts"], bundle: true, platform: "node", format: "esm", outfile: ".cache/ext-data.mjs", logLevel: "error" });
const { compactBundle, DataBundle, isSeedOnly, nameOnlyFor, countStates } = await import(`../.cache/ext-data.mjs?t=${Date.now()}`);
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync(`${dir}/bundle.json`, "utf8")));
const swapsFile = `${dir}/swaps_by_state.json`;
const swaps = fs.existsSync(swapsFile) ? JSON.parse(fs.readFileSync(swapsFile, "utf8")) : {};
const otherFile = `${dir}/names_other.json`;
if (fs.existsSync(otherFile)) bundle.name_only = nameOnlyFor(bundle, JSON.parse(fs.readFileSync(otherFile, "utf8")));
fs.writeFileSync("extension/bundle.json", JSON.stringify(compactBundle(bundle, swaps)));

// Popup picker: states whose own rows can change a verdict; seed-law-only states show as federal-only (codex review 050 P2).
// D.C. is on the picker but is not a state, so the count says so (countStates in lib/states.ts).
const states = [...new Set(bundle.entries.filter((e) => !isSeedOnly(e)).map((e) => e.state))].filter((s) => s !== "US");
const names = JSON.parse(fs.readFileSync("lib/states.json", "utf8"));
states.sort((a, b) => names[a].localeCompare(names[b]));

// Only the big data file is shipped as text (JSON.parse at run time is faster and smaller than a JS object literal).
const dataAsText = {
  name: "data-as-text",
  setup(b) { b.onLoad({ filter: /extension[\\/]bundle\.json$/ }, (args) => ({ contents: fs.readFileSync(args.path, "utf8"), loader: "text" })); },
};
await build({
  entryPoints: { content: "extension/src/content.ts", popup: "extension/src/popup.ts" },
  bundle: true, minify: true, outdir: "extension/dist", format: "iife", target: "chrome110", loader: { ".json": "json" }, plugins: [dataAsText],
  define: { __BS_STATES__: JSON.stringify(states) }, legalComments: "none",
});
fs.copyFileSync("extension/manifest.json", "extension/dist/manifest.json");
fs.copyFileSync("extension/popup.html", "extension/dist/popup.html");
// Icons are drawn from public/design/favicon.svg.
fs.cpSync("extension/icons", "extension/dist/icons", { recursive: true });
// The demo shop runs the same content script as a normal script.
fs.copyFileSync("extension/dist/content.js", "public/bad-seed-content.js");
// One zip for both the Chrome Web Store and /extension. Only the files named here go in, so a stray file in dist can't.
// Fixed times and order: the same code, data and tools give the same bytes, so the sha256 can be checked.
const { version } = JSON.parse(fs.readFileSync("extension/manifest.json", "utf8"));
const files = ["manifest.json", "popup.html", "popup.js", "content.js", "icons/16.png", "icons/48.png", "icons/128.png"];
const storeZip = `extension/dist/bad-seed-${version}.zip`;
for (const f of files) { fs.chmodSync(`extension/dist/${f}`, 0o644); fs.utimesSync(`extension/dist/${f}`, new Date("2026-01-01T00:00:00Z"), new Date("2026-01-01T00:00:00Z")); }
fs.rmSync(storeZip, { force: true });
execFileSync("zip", ["-qXD", `bad-seed-${version}.zip`, ...files], { cwd: "extension/dist", env: { ...process.env, TZ: "UTC" } });
fs.copyFileSync(storeZip, "public/bad-seed-extension.zip");
const kb = (f) => `${(fs.statSync(f).size / 1024).toFixed(0)} KB`;
console.log(`extension built from ${dir}: ${countStates(states)}; data ${kb("extension/bundle.json")}, content.js ${kb("extension/dist/content.js")}, zip ${kb("public/bad-seed-extension.zip")}`);
const bytes = fs.statSync(storeZip).size;
const sha = createHash("sha256").update(fs.readFileSync(storeZip)).digest("hex");
console.log(`${storeZip}: ${bytes} bytes, sha256 ${sha}`);
// The store page names the exact zip to upload, so its row follows the build.
const storeDoc = "docs/EXTENSION-STORE.md";
if (fs.existsSync(storeDoc)) {
  const text = fs.readFileSync(storeDoc, "utf8");
  fs.writeFileSync(storeDoc, text.replace(/^\| [\d.]+ \| [\d,]+ bytes \| `[0-9a-f]{64}` \|$/m, `| ${version} | ${bytes.toLocaleString("en-US")} bytes | \`${sha}\` |`));
}
