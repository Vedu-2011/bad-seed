// Screenshots of the home page at chosen scroll depths, plus how well the headline fills the width.
// usage: PW=<folder with playwright in node_modules> node scripts/look.mjs <url> <outdir> <width> <height> <"all" | y,y,y in screens> [reduced]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const need = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"));
const { chromium } = need("playwright");
const [url, out, w, h, stops = "0", reduced] = process.argv.slice(2);
const W = Number(w), H = Number(h);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: W, height: H }, hasTouch: W < 700, isMobile: W < 700, reducedMotion: reduced ? "reduce" : "no-preference" });
page.on("pageerror", (e) => console.log("PAGE ERROR", String(e)));
page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 400)); });
await page.goto(url, { waitUntil: "load" });
await page.waitForTimeout(3600);
const fit = await page.evaluate(() => {
  const hero = document.querySelector(".hm-hero"); const s = getComputedStyle(hero);
  return { inner: hero.clientWidth - parseFloat(s.paddingLeft) * 2, lines: [...hero.querySelectorAll("[data-line],.hm-num")].map((e) => Math.round(e.getBoundingClientRect().width)).filter(Boolean),
    heroH: hero.offsetHeight, pageH: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth - innerWidth, live: document.documentElement.className };
});
console.log(W, JSON.stringify(fit));
const list = stops === "all" ? Array.from({ length: Math.ceil(fit.pageH / H) }, (_, i) => i) : stops.split(",").map(Number);
let y = 0;
for (const s of list) {
  const to = Math.min(s * H, fit.pageH - H);
  while (y < to) { const d = Math.min(H * 0.25, to - y); if (W < 700) await page.evaluate((v) => window.scrollBy(0, v), d); else await page.mouse.wheel(0, d); y += d; await page.waitForTimeout(40); }
  await page.waitForTimeout(s ? 900 : 0);
  await page.screenshot({ path: path.join(out, `${W}-${String(s).padStart(4, "0")}.jpg`), quality: 80, type: "jpeg" });
}
await browser.close();
