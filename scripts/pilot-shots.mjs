// Full-page screenshots of the home page at 375x812 and 1440x900, for design review.
// usage: PW=<folder with playwright in node_modules> node scripts/pilot-shots.mjs <base url> <out dir> [path]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const need = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"));
const { chromium } = need("playwright");
const [BASE, OUT, PAGE = "/"] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const [w, h, dpr] of [[375, 812, 2], [1440, 900, 1]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 500, hasTouch: w < 500 });
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.speechSynthesis && (window.speechSynthesis.speak = () => {}); });
    await page.goto(BASE + PAGE, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${w}-first.png` });
    // scroll through so in-view motion plays, then back up
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += h * 0.6) { await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(250); }
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${w}-full.png`, fullPage: true });
    await ctx.close();
  }
} finally { await browser.close(); }
console.log("shots in", OUT);
