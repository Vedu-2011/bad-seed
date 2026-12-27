// Accessibility gate: axe on every page at 375 and 1440, plus the home page at several scroll depths and with reduced motion.
// usage: PW=<folder with playwright and @axe-core/playwright in node_modules> node scripts/axe-gate.mjs [http://localhost:3119]
import { createRequire } from "node:module";
import path from "node:path";
const need = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"));
const { chromium } = need("playwright");
const { AxeBuilder } = need("@axe-core/playwright");
const base = process.argv[2] ?? "http://localhost:3119";
const PAGES = ["/", "/method", "/extension", "/demo-shop", "/demo-shop/scotch-broom", "/audit", "/data", "/result?state=CA&list=Scotch+broom%0AFennel", "/plant/CYSC4", "/privacy", "/result", "/design/cards.html"];
const DEPTHS = [0, 0.8, 1.5, 3, 4.2, 5.2, 6.5, 8, 20]; // screens
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
let bad = 0, scans = 0;
const scan = async (page, name) => {
  scans++;
  const found = (await new AxeBuilder({ page }).analyze()).violations;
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
  await page.waitForTimeout(url === "/" ? 3200 : 400);
  if (url === "/") for (const d of DEPTHS) { await page.evaluate((y) => window.scrollTo(0, y), d * h); await page.waitForTimeout(1300); await scan(page, `${tag} at ${d}`); }
  else await scan(page, tag);
  // Where the page asks first: the question was scanned above; now with "No, pick another" open, and the answer after a yes.
  if (/list=|demo-shop\//.test(url)) {
    await page.getByText("No, pick another").first().click();
    await scan(page, `${tag}, picking another`);
    await page.getByRole("button", { name: "Yes, check it" }).first().click();
    await page.getByText("You said this is").first().waitFor();
    await scan(page, `${tag}, after a yes`);
  }
  await ctx.close();
};
await Promise.all([[375, 812], [1440, 900]].flatMap(([w, h]) => [visit(w, h, "/", true), ...PAGES.map((p) => visit(w, h, p, false))]));
await browser.close();
console.log(`${scans} scans, ${bad} problems`);
process.exit(bad ? 1 : 0);
