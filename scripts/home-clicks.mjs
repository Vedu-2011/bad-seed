// Clicks the home page the way a visitor does, at 375 and 1440, and with JavaScript off. Fails if anything is dead.
// usage: PW=<folder with playwright in node_modules> node scripts/home-clicks.mjs <url>
import { createRequire } from "node:module";
import path from "node:path";
const { chromium } = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"))("playwright");
const base = process.argv[2].replace(/\/$/, "");
const browser = await chromium.launch();
const bad = [];
let done = 0;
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
  const NOT_YET = /noxious weed list|Not on any list|Not listed|Advice list|Banned from sale/i, YES = "Yes, check it";
  const shop = p.locator(".hm-shop"), press = (name, root = p) => root.getByRole("button", { name, exact: true }).first().click();
  await check("opens with four questions, no answer, and the box closed", async () => (await rows.count()) === 4 && (await rows.getByText("Is this the plant?").count()) === 4 && !NOT_YET.test(await p.locator("#sample").innerText()) && !NOT_YET.test(await shop.innerText()) && !(await box.isVisible()));
  if (js) {
    await check("the shop page asks first, then answers for California", async () => { await press("Check this page", shop); await shop.getByText("Is this the plant?").waitFor(); if (NOT_YET.test(await shop.innerText())) return false; await press(YES, shop); await shop.getByText("On California's noxious weed list").waitFor(); });
    await check("changing the state answers for Pennsylvania", async () => { await shop.locator("select").selectOption("PA"); await shop.getByText("Banned from sale in Pennsylvania").waitFor(); return !(await shop.innerText()).includes("California's"); });
    await check("Start over asks again", async () => { await press("Start over", shop); await shop.getByText("Is this the plant?").waitFor(); return !NOT_YET.test(await shop.innerText()); });
    await check("Pick another finds a typed plant and answers for it", async () => { await press("Pick another", shop); await shop.getByLabel("Type the plant's name").fill("scotch broom"); await shop.locator("li button", { hasText: "Cytisus scoparius" }).first().waitFor(); if (NOT_YET.test(await shop.innerText())) return false; await shop.locator("select").selectOption("CA"); await shop.locator("li button", { hasText: "Cytisus scoparius" }).first().click(); await shop.getByText("Your pick: Cytisus scoparius").waitFor(); await shop.getByText("On California's noxious weed list").waitFor(); });
    await check("a typed name that isn't a plant gets no answer", async () => { await press("Start over", shop); await press("Pick another", shop); await shop.getByLabel("Type the plant's name").fill("zzqx"); await press("Check this name", shop); await p.waitForTimeout(400); return !NOT_YET.test(await shop.innerText()) && (await shop.getByText(/Plant confirmed|Your pick/).count()) === 0; });
    await check("one yes answers one row", async () => { await press("Yes, Scotch broom is the plant"); await rows.first().getByText("Law list").waitFor(); return (await rows.getByText("Is this the plant?").count()) === 3 && (await p.locator("#sample .hm-tag").count()) === 1; });
    await check("a picked state change keeps the typed name", async () => { await shop.getByLabel("Type the plant's name").fill("scotch broom"); await shop.locator("select").selectOption("PA"); const kept = await shop.getByLabel("Type the plant's name").inputValue(); await shop.locator("select").selectOption("CA"); return kept === "scotch broom"; });
    await check("yes to all four answers the rest", async () => { await press("Say yes to all four"); await rows.nth(3).getByText("Not listed").waitFor(); return (await p.locator("#sample .hm-tag").allInnerTexts()).join() === "Law list,Advice list,Not listed,Not listed"; });
    await check("the tray says which plant a seed is, and finds one by name", async () => { await p.locator(".hm-find").fill("Cape-ivy"); await p.locator(".hm-tell", { hasText: "Delairea odorata" }).waitFor(); });
    await check("the tray finds other names, watch-list plants and the other kind of list, and never says a plant isn't listed", async () => {
      const find = p.locator(".hm-find"), tell = p.locator(".hm-tell"), chip = (name) => p.locator(".hm-chip", { hasText: name }).click();
      for (const [typed, want] of [["castor  bean", "Ricinus communis"], ["pampasgrass", "Cortaderia"], ["butterfly bush", "Only on a watch list"], ["zzqx", "I can't find that name here."]]) { await find.fill(typed); await tell.getByText(want, { exact: false }).first().waitFor(); }
      await chip("Law list"); await find.fill("english ivy"); await tell.getByText("On an advice list").waitFor(); await tell.getByText("Hedera helix").waitFor();
      await find.fill(""); await chip("All "); return !/not on a/i.test(await tell.innerText());
    });
    await check("a tapped low seed shows its plant on screen", async () => { await p.locator(".hm-tray span").last().scrollIntoViewIfNeeded(); await p.locator(".hm-tray span").last().click(); await p.waitForTimeout(300); const box = await p.locator(".hm-tell").boundingBox(); return !!box && box.y >= -1 && box.y < p.viewportSize().height && !/Which plant/.test(await p.locator(".hm-tell").innerText()); });
    await check("Fix my cart swaps, and Put it back undoes it", async () => { await press("Fix my cart"); await p.locator(".hm-swap.is-done").waitFor(); await press("Put it back"); await p.waitForTimeout(200); return (await p.locator(".hm-swap.is-done").count()) === 0; });
  } else {
    const RESULT = /noxious weed list|Not on any list|advice, not a law|Banned from sale|Fix my cart|Report this listing/i;
    await check("the shop page button asks on the answer page", async () => { await press("Check this page", shop); await p.waitForURL(/\/result\?/); const t = await p.locator("main").innerText(); return /tree of heaven/i.test(t) && t.includes("Is this the plant?") && !RESULT.test(t); });
    await home();
    await check("a yes on one row answers that one only", async () => { await press("Yes, Scotch broom is the plant"); await p.waitForURL(/\/result\?/); const t = await p.locator("main").innerText(); return t.includes("On California's noxious weed list") && (t.match(/You said this is/g) ?? []).length === 1 && (await p.getByRole("button", { name: YES }).count()) === 3; });
    await home();
  }
  await check("own list opens the box", async () => { await link("Check my own list").click(); await box.waitFor(); await p.waitForTimeout(900); return !(await rows.first().isVisible()) && (await inView(box)); });
  if (js) await check("the cursor is in the box", () => box.evaluate((e) => document.activeElement === e));
  if (js) await check("own list scrolls back to the box on a second click", async () => { await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200); await link("Paste your own plants").evaluate((e) => e.click()); await p.waitForTimeout(1200); return inView(box); });
  await check("a half-typed list stays open when a menu link is used", async () => { await box.fill("Scotch"); for (const to of ["Check a list", "How it decides"]) { await p.locator(".hm-links a", { hasText: to }).evaluate((e) => e.click()); await p.waitForTimeout(200); if (!(await box.isVisible())) return false; } await link("Back to the four plants").click(); await rows.first().waitFor(); const swapped = !(await box.isVisible()); await home(); await link("Check my own list").click(); await box.fill(""); return swapped; });
  await check("Back closes the box", async () => { await p.goBack(); await rows.first().waitFor(); return !(await box.isVisible()); });
  await check("an empty box is not sent", async () => { await link("Check my own list").click(); await p.getByRole("button", { name: "Check my plants" }).click(); await p.waitForTimeout(300); return new URL(p.url()).pathname === "/"; });
  await check("a typed list gets real answers", async () => { await box.fill("Scotch broom\nCalifornia poppy"); await p.getByRole("button", { name: "Check my plants" }).click(); await p.waitForURL(/\/result\?/); if (await p.getByText("On California's noxious weed list").count()) return false; await p.getByRole("button", { name: "Yes, check it" }).first().click(); await p.getByText("On California's noxious weed list").first().waitFor(); });
  await check("Back from the answers still shows the page", async () => { await p.goBack({ waitUntil: "load" }); await p.goBack({ waitUntil: "load" }); await p.locator("h1").waitFor(); });
  await home();
  for (const from of ["/result", "/method", "/plant/CYSC4", "/no-such-page"]) await check(`paste box from ${from}`, async () => { await p.goto(base + from, { waitUntil: "load" }); await p.locator('a[href="/#my-list"]').first().click(); await box.waitFor(); });
  await home();
  await check("extension link", async () => { await link("Get the Chrome extension").click(); await p.waitForURL(/\/extension/); });
  await ctx.close();
}
const phone = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true };
await Promise.all([run("phone", phone), run("laptop", { viewport: { width: 1440, height: 900 } }), run("no JavaScript", { ...phone, javaScriptEnabled: false })]);
await browser.close();
const real = bad.filter((b) => !/console .*404/.test(b)); // the wrong-address stop answers 404 on purpose
console.log(`${done} checks passed, ${real.length} problems`);
real.forEach((b) => console.log(" -", b));
process.exit(real.length ? 1 : 0);
