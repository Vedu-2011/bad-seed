import { build } from "esbuild";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

// Live data by default (CK_DATA=sample forces the SAMPLE bundle). The extension gets a compact copy (lib/ext-bundle.ts).
const useLive = process.env.CK_DATA !== "sample" && fs.existsSync("public-data/live/bundle.json");
// A local test build with the AI reader goes to its own folder, so it can never be the one people download.
const localAi = process.env.AI_READER_LOCAL === "on";
const outdir = localAi ? ".cache/ext-ai" : "extension/dist";
const dir = useLive ? "public-data/live" : "public-data/sample";
fs.mkdirSync(outdir, { recursive: true });

// Compact the data with the same TypeScript code the content script uses to read it.
await build({ entryPoints: ["scripts/ext-data-entry.ts"], bundle: true, platform: "node", format: "esm", outfile: ".cache/ext-data.mjs", logLevel: "error" });
const { compactBundle, DataBundle, isSeedOnly, nameOnlyFor, countStates, aiOn, everydayNames } = await import(`../.cache/ext-data.mjs?t=${Date.now()}`);
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync(`${dir}/bundle.json`, "utf8")));
const swapsFile = `${dir}/swaps_by_state.json`;
const swaps = fs.existsSync(swapsFile) ? JSON.parse(fs.readFileSync(swapsFile, "utf8")) : {};
const otherFile = `${dir}/names_other.json`;
if (fs.existsSync(otherFile)) bundle.name_only = nameOnlyFor(bundle, JSON.parse(fs.readFileSync(otherFile, "utf8")));
fs.writeFileSync("extension/bundle.json", JSON.stringify(compactBundle(bundle, swaps)));

// Only the AI's plant is checked against these, so a build without the AI gets none and stays small.
const allNames = !aiOn("extension") || !fs.existsSync(otherFile) ? [] : JSON.parse(fs.readFileSync(otherFile, "utf8")).flatMap((row) => row[3]);
const everyday = everydayNames(allNames).join("\n");

const LIVE_SERVER = "https://bad-seed.vercel.app/api/read-title";
const aiUrl = !aiOn("extension") ? "" : localAi ? (process.env.CK_AI_URL ?? "http://127.0.0.1:3050/api/read-title") : LIVE_SERVER;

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
  bundle: true, minify: true, outdir, format: "iife", target: "chrome110", loader: { ".json": "json" }, plugins: [dataAsText],
  define: { __BS_STATES__: JSON.stringify(states), __BS_AI_URL__: JSON.stringify(aiUrl), __BS_EVERYDAY__: JSON.stringify(everyday) }, legalComments: "none",
});
const NOTHING_SENT = "I only read the page you have open, on your computer. Nothing is sent anywhere.";
const TITLE_SENT = "I only read the page you have open, on your computer. The plant's title is sent only if you press “Let AI read the title”: to my server, and from there it may go on to Anthropic.";
const popup = fs.readFileSync("extension/popup.html", "utf8");
if (!popup.includes(NOTHING_SENT)) throw new Error("popup.html no longer has the sentence about what is sent. Fix it here too.");
fs.writeFileSync(`${outdir}/popup.html`, aiUrl ? popup.replace(NOTHING_SENT, TITLE_SENT) : popup);
fs.copyFileSync("extension/manifest.json", `${outdir}/manifest.json`);
// Icons are drawn from public/design/favicon.svg.
fs.cpSync("extension/icons", `${outdir}/icons`, { recursive: true });
const kb = (f) => `${(fs.statSync(f).size / 1024).toFixed(0)} KB`;
const built = `extension built from ${dir}: ${countStates(states)}; data ${kb("extension/bundle.json")}, content.js ${kb(`${outdir}/content.js`)}`;
if (localAi) { console.log(`${built}, LOCAL TEST BUILD with the AI reader in ${outdir}`); process.exit(0); }
// The demo shop runs the same content script as a normal script.
fs.copyFileSync("extension/dist/content.js", "public/bad-seed-content.js");
fs.rmSync("public/bad-seed-extension.zip", { force: true });
execFileSync("zip", ["-qr", "../../public/bad-seed-extension.zip", "."], { cwd: "extension/dist" });
console.log(`${built}, zip ${kb("public/bad-seed-extension.zip")}`);
