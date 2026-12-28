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
        check(state === "OR" && shown === oregon, at, `Back ${i}: menu says ${state}, count is "${shown.slice(0, 24)}"`);
        await page.selectOption("#state", "CA");
      }
      // The shop page in the hero: its picture, the question, both answers, another plant. Then the four rows, the tray and the swap.
      await page.goto(`${BASE}/`);
      const shop = page.locator(".hm-shop"), press = (n, root = page) => root.getByRole("button", { name: n, exact: true }).first().click();
      const VERDICT = /noxious weed list|Not on any list|Banned from sale/;
      check(await shop.locator("img").evaluate((el) => el.decode().then(() => el.naturalWidth > 0, () => false)), at, "home: the drawing loads");
      check(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('800 40px "Inter Tight"') && [...document.fonts].some((f) => /Inter Tight/.test(f.family) && f.status === "loaded"))), at, "home: the page's own font loads");
      await press("Check this page", shop);
      await shop.getByText("Is this the plant?").waitFor();
      check(!VERDICT.test(await shop.innerText()), at, "home: asks, and shows no answer yet");
      await shop.getByRole("button", { name: "Yes, check it" }).focus();
      await page.keyboard.press("Enter");
      await shop.getByText("On California's noxious weed list").waitFor();
      await shop.locator("select").selectOption("PA");
      await shop.getByText("Banned from sale in Pennsylvania").waitFor();
      check(!(await shop.innerText()).includes("California's"), at, "home: a yes by keyboard answers, and the state menu changes the answer");
      await press("Start over", shop);
      await press("Pick another", shop);
      await shop.getByLabel("Type the plant's name").fill("ninebark");
      await shop.locator("li button", { hasText: "Physocarpus capitatus" }).click();
      await shop.getByText("Not on any list I check for Pennsylvania").waitFor();
      check(true, at, "home: another plant can be picked and gets its own answer");
      check((await page.locator("#sample .hm-tag").count()) === 0, at, "home: no row answers before a yes");
      await press("Say yes to all four");
      await page.locator("#sample .hm-rows li").last().getByText("Not listed").waitFor();
      check((await page.locator("#sample .hm-tag").count()) === 4, at, "home: four yeses, four answers");
      await page.locator(".hm-find").fill("Cape-ivy");
      await page.locator(".hm-tell", { hasText: "Delairea odorata" }).waitFor();
      await press("Fix my cart");
      await page.locator(".hm-swap.is-done").waitFor();
      check((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) === 0, at, "home: the tray finds a plant, the cart swaps, nothing scrolls sideways");
      // Ask first, on the site and on the shop card: no answer until the yes, and the answer after it.
      for (const [where, url, box] of [["site", "/result?state=CA&list=Scotch+broom", "main"], ["card", "/demo-shop/scotch-broom", "#bad-seed-card"]]) {
        await page.goto(BASE + url);
        const part = page.locator(box), answer = part.getByText("On California's noxious weed list").first();
        await part.getByText("Is this the plant?").waitFor();
        check((await answer.count()) === 0, at, `${where}: asks, and shows no answer yet`);
        await part.getByText("No, pick another").click();
        check(await part.getByLabel("Type the plant's name").isVisible(), at, `${where}: "No, pick another" opens the name box`);
        await part.getByRole("button", { name: "Yes, check it" }).focus();
        await page.keyboard.press("Enter");
        await answer.waitFor();
        check(await part.getByText("You said this is Scotch broom (Cytisus scoparius).").isVisible(), at, `${where}: a yes by keyboard shows the answer and the plant it is for`);
      }
      // Change the state, skip "Check again" and press yes: the answer is for the state in the menu.
      await page.goto(BASE + "/result?state=CA&list=Burning+bush");
      await page.selectOption("#recheck-state", "OH");
      await page.getByRole("button", { name: "Yes, check it" }).click();
      await page.waitForURL(/state=OH/);
      check((await page.locator("h1").innerText()) === "Your plants in Ohio" && !(await page.locator("main").innerText()).includes("for California"), at, "a yes after changing the state answers for the new state");
      await page.goBack({ waitUntil: "load" });
      await page.waitForTimeout(500);
      const menu = await page.inputValue("#recheck-state"), title = await page.locator("h1").innerText();
      console.log(`${at}  note: after Back the menu says ${menu}, the heading "${title}"`);
      check(errors.length === 0, at, "no console errors", errors.join(" | "));
    }
  } finally { await browser.close(); }
}
const queue = ["chromium", "webkit", "firefox"];
await Promise.all([1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
console.log(`${bad} problems`);
process.exit(bad ? 1 : 0);
