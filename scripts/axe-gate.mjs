// Accessibility gate: axe on every page at 375 and 1440, plus the home page at several scroll depths and with reduced motion.
// usage: PW=<folder with playwright and @axe-core/playwright in node_modules> node scripts/axe-gate.mjs [http://localhost:3119]
import { createRequire } from "node:module";
import path from "node:path";
const need = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"));
const { chromium } = need("playwright");
const { AxeBuilder } = need("@axe-core/playwright");
const base = process.argv[2] ?? "http://localhost:3119";
const PAGES = ["/", "/method", "/extension", "/demo-shop", "/demo-shop/scotch-broom", "/audit", "/data", "/result?state=CA&list=Scotch+broom%0AFennel", "/plant/CYSC4"];
const DEPTHS = [0, 0.8, 1.5, 3, 4.2, 5.2, 6.5, 8, 20]; // screens
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
let bad = 0, scans = 0;
const scan = async (page, name) => {
  scans++;
  const found = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => ["serious", "critical"].includes(v.impact));
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 0) { bad++; console.log("FAIL", name, "sideways scroll", over); }
  for (const v of found) { bad++; console.log("FAIL", name, v.id, v.nodes.slice(0, 3).map((n) => `${n.target} | ${n.any[0]?.message ?? ""}`).join("\n   ")); }
};
const visit = async (w, h, url, reduced) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const tag = `${w}${reduced ? " reduced" : ""} ${url}`;
  page.on("pageerror", (e) => { bad++; console.log("FAIL", tag, "page error", String(e)); });
  page.on("console", (m) => { if (m.type() === "error") { bad++; console.log("FAIL", tag, "console", m.text().slice(0, 200)); } });
  const res = await page.goto(base + url, { waitUntil: "load" });
  if (res.status() !== 200) { bad++; console.log("FAIL", tag, "status", res.status()); }
  await page.waitForTimeout(400);
  if (url === "/") for (const d of DEPTHS) { await page.evaluate((y) => window.scrollTo(0, y), d * h); await page.waitForTimeout(150); await scan(page, `${tag} at ${d}`); }
  else await scan(page, tag);
  if (url === "/") { // the sample garden, checked line by line, after one tap on the button
    await page.evaluate(() => scrollTo(0, 0)); const b = page.locator(".hm-go .btn"); await (w < 700 ? b.tap() : b.click());
    await page.waitForTimeout(2400); await scan(page, `${tag} list check`);
    await page.evaluate(() => scrollTo(0, 0)); const sheet = page.locator(".hm-sheet"); await (w < 700 ? sheet.tap() : sheet.click()); // the whole card, open over the page
    await page.getByRole("dialog").waitFor(); await page.waitForTimeout(400); await scan(page, `${tag} whole card`);
  }
  await ctx.close();
};
await Promise.all([[375, 812], [1440, 900]].flatMap(([w, h]) => [visit(w, h, "/", true), ...PAGES.map((p) => visit(w, h, p, false))]));
// The picture must never cover the headline, the sentence or the button, or be cut off by the first screen, on any common window.
for (const [w, h] of [[375, 667], [844, 390], [932, 430], [768, 1024], [900, 700], [1024, 700], [1280, 640], [1280, 720], [1280, 800], [1366, 768], [1440, 780], [1440, 900], [1536, 730], [1920, 1080]]) {
  const p = await browser.newPage({ viewport: { width: w, height: h } }); await p.goto(base, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready);
  const hits = () => p.evaluate(() => { const box = (e) => e.getBoundingClientRect(), fig = box(document.querySelector(".hm-shot")), sheet = box(document.querySelector(".hm-sheet")), hero = box(document.querySelector(".hm-hero"));
    const shot = { left: Math.min(fig.left, sheet.left), right: Math.max(fig.right, sheet.right), top: Math.min(fig.top, sheet.top), bottom: Math.max(fig.bottom, sheet.bottom) }; // the answer sheet hangs out of the panel
    const ink = (e) => { const g = document.createRange(); g.selectNodeContents(e); return e.matches(".btn") ? box(e) : box(g); }; // the words themselves, not the empty rest of their line
    const over = [...document.querySelectorAll(".hm-hero h1 > span,.hm-num,.hm-count > span,.hm-hero .hm-lead,.hm-go .btn,.hm-go .hm-own")].filter((e) => { const r = ink(e); return r.width && r.left < shot.right && r.right > shot.left && r.top < shot.bottom && r.bottom > shot.top; }).map((e) => e.textContent.slice(0, 30));
    return [...over, ...(shot.bottom > hero.bottom ? ["cut off at the bottom"] : [])]; });
  await p.waitForTimeout(700); const over = await hits(); scans++;
  if (over.length) { bad++; console.log("FAIL", `${w}x${h}`, "picture over:", over); }
  await p.close();
}
await browser.close();
console.log(`${scans} scans, ${bad} problems`);
process.exit(bad ? 1 : 0);
