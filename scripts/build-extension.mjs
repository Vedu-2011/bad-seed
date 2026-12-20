import { build } from "esbuild";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const live = "public-data/live/bundle.json";
const src = process.env.CK_DATA !== "sample" && fs.existsSync(live) ? live : "public-data/sample/bundle.json";
fs.mkdirSync("extension/dist", { recursive: true });
fs.copyFileSync(src, "extension/bundle.json");
await build({ entryPoints: { content: "extension/src/content.ts", popup: "extension/src/popup.ts" }, bundle: true, outdir: "extension/dist", format: "iife", target: "chrome110", loader: { ".json": "json" } });
fs.copyFileSync("extension/manifest.json", "extension/dist/manifest.json");
fs.copyFileSync("extension/popup.html", "extension/dist/popup.html");
// demo-shop runs the same content script as a normal script
fs.copyFileSync("extension/dist/content.js", "public/bad-seed-content.js");
fs.rmSync("public/bad-seed-extension.zip", { force: true });
execFileSync("zip", ["-qr", "../../public/bad-seed-extension.zip", "."], { cwd: "extension/dist" });
console.log("extension built from", src);
