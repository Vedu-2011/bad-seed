// A 10-second silent recording: the page opens, scrolls to the end at an even speed, and stops. Made at 375 and 1440.
// usage: PW=<folder with playwright in node_modules> node scripts/scroll-video.mjs <url> <out folder>
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"))("playwright");
const [, , url, out] = process.argv;
const OPEN_MS = 1500, SCROLL_MS = 8000, END_MS = 500;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
await Promise.all([[375, 812], [1440, 900]].map(async ([width, height]) => {
  const size = { width, height };
  const warm = await browser.newPage({ viewport: size }); await warm.goto(url, { waitUntil: "load" }); await warm.close();
  const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: out, size } });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(OPEN_MS);
  const r = await page.evaluate((ms) => new Promise((resolve) => {
    const end = document.documentElement.scrollHeight - innerHeight, t0 = performance.now(); let last = t0, worst = 0, frames = 0;
    requestAnimationFrame(function step(t) { worst = Math.max(worst, t - last); last = t; frames++; const k = Math.min(1, (t - t0) / ms); scrollTo(0, end * k); k < 1 ? requestAnimationFrame(step) : resolve({ frames, worst: Math.round(worst), fps: Math.round(frames / (ms / 1000)) }); });
  }), SCROLL_MS);
  await page.waitForTimeout(END_MS);
  await ctx.close();
  fs.renameSync(await page.video().path(), path.join(out, `scroll-${width}.webm`));
  console.log(width, JSON.stringify(r));
}));
await browser.close();
