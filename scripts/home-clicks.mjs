// Clicks the home page the way a visitor does, at 375 (tall and short) and 1440, and with JavaScript off. Fails if anything is dead.
// usage: PW=<folder with playwright in node_modules> node scripts/home-clicks.mjs <url>
import { createRequire } from "node:module";
import path from "node:path";
const { chromium } = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"))("playwright");
const base = process.argv[2].replace(/\/$/, "");
const browser = await chromium.launch();
const bad = [];
let done = 0;
const PASTE = "Paste your own plants";
async function run(label, options) {
  const ctx = await browser.newContext(options);
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => bad.push(`${label}: page error ${e.message}`));
  p.on("console", (m) => m.type() === "error" && bad.push(`${label}: console ${m.text()}`));
  const check = async (name, fn) => { try { const r = await fn(); if (r === false) throw new Error("false"); done++; } catch (e) { bad.push(`${label}: ${name}: ${String(e).split("\n")[0]}`); } };
  const rows = p.locator("#sample .hm-rows li"), box = p.locator("textarea[name=list]");
  const link = (name) => p.getByRole("link", { name }).first();
  const inView = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; });
  const js = options.javaScriptEnabled !== false;
  const home = () => p.goto(base + "/", { waitUntil: "load" });
  await home();
  await check("opens with four rows and the box closed", async () => (await rows.count()) === 4 && !(await box.isVisible()));
  await check("the answered listing, its source and the paste button are on the first screen", async () => { for (const l of [p.locator(".hm-stamp .hm-chip"), p.locator(".hm-stamp .hm-src"), ...(options.viewport.height < 700 ? [] : [link(PASTE)])]) if (!(await l.evaluate((e) => { const r = e.getBoundingClientRect(); return scrollY === 0 && r.top >= 0 && r.bottom <= innerHeight; }))) return false; });
  await check("the big button opens the box", async () => { await link(PASTE).click(); await box.waitFor(); await p.waitForTimeout(300); const there = !(await rows.first().isVisible()) && (await inView(box)) && (!js || (await box.evaluate((e) => document.activeElement === e))); await home(); return there; });
  await check("own list opens the box", async () => { await link("Check my own list").click(); await box.waitFor(); return !(await rows.first().isVisible()) && (await inView(box)); });
  if (js) await check("the cursor is in the box", () => box.evaluate((e) => document.activeElement === e));
  if (js) await check("own list scrolls back to the box on a second click", async () => { await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200); await link("Check my own list").evaluate((e) => e.click()); await p.waitForTimeout(500); return inView(box); });
  await check("a half-typed list stays open when a menu link is used", async () => { await box.fill("Scotch"); for (const to of ["Check a list", "How it decides"]) { await p.locator(".hm-links a", { hasText: to }).evaluate((e) => e.click()); await p.waitForTimeout(200); if (!(await box.isVisible())) return false; } await box.fill(""); await p.locator(".hm-links a", { hasText: "Check a list" }).evaluate((e) => e.click()); await rows.first().waitFor(); const swapped = !(await box.isVisible()); await home(); await link("Check my own list").click(); await box.fill(""); return swapped; });
  await check("Back closes the box", async () => { await p.goBack(); await rows.first().waitFor(); return !(await box.isVisible()); });
  await check("an empty box is not sent", async () => { await link("Check my own list").click(); await p.getByRole("button", { name: "Check my plants" }).click(); await p.waitForTimeout(300); return new URL(p.url()).pathname === "/"; });
  await check("a typed list gets real answers", async () => { await box.fill("Scotch broom\nCalifornia poppy"); await p.getByRole("button", { name: "Check my plants" }).click(); await p.waitForURL(/\/result\?/); if (await p.getByText("On California's noxious weed list").count()) return false; await p.getByRole("button", { name: "Yes, check it" }).first().click(); await p.getByText("On California's noxious weed list").first().waitFor(); });
  await check("Back from the answers still shows the page", async () => { await p.goBack({ waitUntil: "load" }); await p.goBack({ waitUntil: "load" }); await p.locator("h1").waitFor(); });
  await home();
  await check("full answers", async () => { await link("See the full answers").click(); await p.waitForURL(/\/result\?/); const t = await p.locator("main").innerText(); return ["Scotch broom", "Butterfly bush", "California poppy", "Burning bush"].every((n) => t.toLowerCase().includes(n.toLowerCase())); });
  for (const from of ["/result", "/method", "/plant/CYSC4", "/no-such-page"]) await check(`paste box from ${from}`, async () => { await p.goto(base + from, { waitUntil: "load" }); await p.locator('a[href="/#my-list"]').first().click(); await box.waitFor(); });
  await home();
  await check("demo shop link", async () => { await link("made-up shop page").click(); await p.waitForURL(/tree-of-heaven/); });
  await home();
  await check("extension link", async () => { await link("Get the Chrome extension").click(); await p.waitForURL(/\/extension/); });
  await ctx.close();
}
const phone = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true };
await Promise.all([run("phone", phone), run("laptop", { viewport: { width: 1440, height: 900 } }), run("short phone", { ...phone, viewport: { width: 375, height: 667 } }), run("no JavaScript", { ...phone, javaScriptEnabled: false })]);
await browser.close();
const real = bad.filter((b) => !/console .*404/.test(b)); // the wrong-address stop answers 404 on purpose
console.log(`${done} checks passed, ${real.length} problems`);
real.forEach((b) => console.log(" -", b));
process.exit(real.length ? 1 : 0);
