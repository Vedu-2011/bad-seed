// The state menus and the Back button in Chromium, WebKit (Safari's engine, not Safari itself) and Firefox. No windows, no sound, nothing sent.
// usage: BASE=http://localhost:3055 TOOLS=<folder with playwright-core and its browsers> node e2e/three-browsers.mjs
import { createRequire } from "node:module";
import { join } from "node:path";
const { BASE = "http://localhost:3055", TOOLS = "." } = process.env;
const pw = createRequire(join(TOOLS, "package.json"))("playwright-core");
const TALL_ENOUGH = 44, BACK_TRIES = 3;
let bad = 0;
const check = (ok, ...words) => { if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", ...words); };
const line = (page) => page.innerText("#check-form [aria-live]");

async function run(name) {
  const browser = await pw[name].launch({ headless: true });
  try {
    for (const width of [375, 1440]) {
      const page = await (await browser.newContext({ viewport: { width, height: 850 } })).newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      const at = `${name} ${width}`;
      await page.goto(`${BASE}/#my-list`);
      const california = await line(page);
      check((await page.locator("#state").boundingBox()).height >= TALL_ENOUGH, at, "home state menu is tall enough to tap");
      for (let i = 1; i <= BACK_TRIES; i++) {
        await page.fill("#list", "Scotch broom\nMade up plant");
        await page.selectOption("#state", "OR");
        await page.waitForFunction((was) => document.querySelector("#check-form [aria-live]").innerText !== was, california);
        const oregon = await line(page);
        await page.click("#check-btn");
        await page.waitForURL("**/result?**");
        if (i === 1) check((await page.locator("#recheck-state").boundingBox()).height >= TALL_ENOUGH, at, "answer page state menu is tall enough to tap");
        await page.goBack({ waitUntil: "load" });
        await page.waitForTimeout(500);
        const state = await page.inputValue("#state"), shown = await line(page);
        check(shown === (state === "OR" ? oregon : california), at, `Back ${i}: menu says ${state}, count is "${shown.slice(0, 24)}"`);
        await page.selectOption("#state", "CA");
      }
      for (const img of await page.locator(".hm-plant img").all()) {
        await img.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        check(await img.evaluate((el) => el.decode().then(() => el.naturalWidth > 0, () => false)), at, "picture loads on scroll");
      }
      check(errors.length === 0, at, "no console errors", errors.join(" | "));
    }
  } finally { await browser.close(); }
}
const queue = ["chromium", "webkit", "firefox"];
await Promise.all([1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
console.log(`${bad} problems`);
process.exit(bad ? 1 : 0);
