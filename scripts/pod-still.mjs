// Makes public/clips/pod.webp and seed.webp: still frames of the 3D seed pod with a see-through background.
// usage: PW=<folder with playwright in node_modules> node scripts/pod-still.mjs
import { createRequire } from "node:module";
import path from "node:path";
import { build } from "esbuild";
import sharp from "sharp";

const need = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"));
const { chromium } = need("playwright");
const js = (await build({ entryPoints: ["scripts/pod-still-entry.ts"], bundle: true, write: false, format: "iife" })).outputFiles[0].text;
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
async function still(name, w, h, slot, pose, loose) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on("pageerror", (e) => console.error(e));
  await page.setContent("<style>body{margin:0;background:transparent}canvas{display:block}</style><canvas></canvas>");
  await page.addScriptTag({ content: js });
  await page.evaluate((a) => window.still(...a), [w, h, slot, pose, loose]);
  const png = await page.locator("canvas").screenshot({ omitBackground: true });
  await sharp(png).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/clips/${name}.webp`);
  await page.close();
}
await still("pod", 1500, 780, 1250); // the slot is 1250 wide: the picture is 120% of it
await still("seed", 420, 420, 380, undefined, true);
await browser.close();
