// ZIP=extension/dist/bad-seed-<version>.zip BASE=<running build> node e2e/store-pictures.mjs <outdir>
// The five Chrome Web Store pictures (1280x800). Every card is the untouched extension, opened with the real toolbar button on the
// made-up demo shop. Added here: the background, the headline and the crop.
// The card's own shadow and round corners come off so it can be cropped, and the message box is stretched to show the whole draft.
// Needs Playwright (not a dependency of the app): PLAYWRIGHT=<folder with node_modules> if it isn't found.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(process.env.PLAYWRIGHT ? path.resolve(process.env.PLAYWRIGHT, "x.js") : import.meta.url);
const { chromium } = require("playwright");
const BASE = process.env.BASE ?? "http://localhost:3066";
const SITE = "https://bad-seed.vercel.app"; // the address a visitor sees, so the draft names the real page
const out = path.resolve(process.argv[2] ?? "docs/screenshots/store");
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bs-pictures-"));
const ext = path.join(tmp, "ext");
execFileSync("unzip", ["-q", path.resolve(process.env.ZIP ?? "public/bad-seed-extension.zip"), "-d", ext]);

const ctx = await chromium.launchPersistentContext(path.join(tmp, "profile"), {
  headless: true, channel: "chromium", viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2,
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--enable-unsafe-extension-debugging", "--mute-audio"],
});
ctx.setDefaultTimeout(15000);
const page = ctx.pages()[0];
await page.goto("chrome://extensions");
const id = await page.evaluate(() => new Promise((r) => chrome.developerPrivate.getExtensionsInfo({}, (x) => r(x[0].id))));
await page.route(`${SITE}/**`, async (r) => {
  const u = new URL(r.request().url());
  if (u.pathname === "/bad-seed-content.js") return r.abort(); // the demo shop's own copy is off
  await r.fulfill({ response: await r.fetch({ url: BASE + u.pathname + u.search }) });
});
const cdp = await ctx.browser().newBrowserCDPSession();
const card = page.locator("#bad-seed-card");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Press the toolbar button, pick the state and press "Check this page" in the real popup. */
async function check(slug, state, height) {
  await page.setViewportSize({ width: 1280, height });
  await page.goto(`${SITE}/demo-shop/${slug}`);
  const tab = (await cdp.send("Target.getTargets", { filter: [{ type: "tab" }] })).targetInfos.find((t) => t.url === page.url());
  await cdp.send("Extensions.triggerAction", { id, targetId: tab.targetId });
  let popup;
  for (let i = 0; i < 50 && !popup; i++) { await sleep(100); popup = (await cdp.send("Target.getTargets")).targetInfos.find((t) => t.url.endsWith("/popup.html")); }
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId: popup.targetId, flatten: false });
  await sleep(300);
  const expression = `document.getElementById("state").value = "${state}"; document.getElementById("check").click();`;
  await cdp.send("Target.sendMessageToTarget", { sessionId, message: JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression, userGesture: true } }) });
  await card.waitFor();
  await cdp.send("Target.closeTarget", { targetId: popup.targetId }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await sleep(400);
}
const raw = {};
const uri = (b) => `data:image/png;base64,${b.toString("base64")}`;
const shotCard = async (name) => { await card.evaluate((c) => { c.style.boxShadow = "none"; c.style.borderRadius = "0"; }); raw[name] = uri(await card.screenshot()); };
const panelAfter = (label) => card.getByRole("button", { name: label }).locator("xpath=following-sibling::div[1]");

await check("scotch-broom", "CA", 800);
raw.shop = uri(await page.screenshot({ clip: { x: 530, y: 112, width: 750, height: 684 } }));
await check("butterfly-bush", "CA", 1400); await shotCard("ca");
await check("butterfly-bush", "OR", 1400); await shotCard("or");
await check("mystery-vine", "CA", 1400); await shotCard("mystery");
await check("scotch-broom", "CA", 1800);
await card.getByRole("button", { name: "Fix my cart" }).click();
raw.fix = uri(await panelAfter("Fix my cart").screenshot());
await card.getByRole("button", { name: "Fix my cart" }).click();
await card.getByRole("button", { name: "Report this listing" }).click();
await card.locator("#bad-seed-message").evaluate((e) => { e.style.minHeight = `${e.scrollHeight}px`; });
{ // from "Message" down, so no office address is in the picture
  const b = await panelAfter("Report this listing").boundingBox();
  const l = await card.locator('label[for="bad-seed-message"]').boundingBox();
  raw.report = uri(await page.screenshot({ clip: { x: b.x, y: l.y - 6, width: b.width, height: b.y + b.height - l.y + 6 } }));
}
await ctx.close();

const font = (n) => `url(data:font/woff2;base64,${fs.readFileSync(`public/design/fonts/${n}-latin.woff2`).toString("base64")}) format("woff2")`;
const css = `@font-face{font-family:B;src:${font("bricolage")};font-weight:200 800;font-stretch:75% 100%}@font-face{font-family:H;src:${font("hanken")};font-weight:100 900}
*{box-sizing:border-box;margin:0}body{width:1280px;height:800px;overflow:hidden;position:relative;background:#0C2A1B;color:#F1EBD2;font:500 26px/1.38 H}
h1{font:800 84px/.98 B;font-stretch:76%;letter-spacing:-.015em;text-wrap:balance}p{text-wrap:pretty}
.mark{font:800 30px/1 B;font-stretch:75%;display:flex;align-items:center;gap:11px}.mark i{width:24px;height:24px;border-radius:50%;background:#14180F;border:3.5px solid #F1EBD2}
.packet{position:absolute;background:#F1EBD2;color:#14180F}.packet::before{content:"";position:absolute;left:0;right:0;top:-13px;height:14px;background:conic-gradient(from 135deg at 50% 0,#F1EBD2 90deg,transparent 0) 0 0/28px 14px repeat-x}.packet .mark i{border-color:#14180F}
.at{position:absolute}.shot{position:absolute;display:block;border-radius:16px;box-shadow:0 22px 60px rgb(0 0 0/.42)}`;
const mark = `<div class="mark"><i></i>Bad Seed</div>`;
const pages = {
  "1-check-the-page": `<div class="at" style="left:56px;top:56px;width:420px">${mark}<h1 style="margin-top:92px">Check the plant before you buy it.</h1><p style="margin-top:28px">The card shows the list, its date and the source.</p></div><img class="at" style="left:530px;top:58px;width:750px;height:684px" src="${raw.shop}">`,
  "2-your-state-decides": `<div class="at" style="left:56px;top:56px;width:350px">${mark}<h1 style="margin-top:72px;font-size:71px">Butterfly bush: advice in California, law in Oregon.</h1></div><img class="shot" style="left:446px;top:110px;width:380px;box-shadow:none" src="${raw.ca}"><img class="shot" style="left:846px;top:110px;width:380px;box-shadow:none" src="${raw.or}">`,
  "3-swap-it": `<div class="packet" style="left:0;top:470px;width:1280px;height:330px"></div><div class="at" style="left:56px;top:56px;width:480px">${mark}<h1 style="margin-top:88px;font-size:92px">Swap it for a native plant.</h1></div><p class="at" style="left:56px;top:520px;width:420px;color:#14180F">“Fix my cart” names plants USDA lists as native to your state, ready to copy.</p><img class="shot" style="left:560px;top:148px;width:660px" src="${raw.fix}">`,
  "4-report-it": `<img class="shot" style="left:56px;top:56px;height:688px" src="${raw.report}"><div class="at" style="left:600px;top:56px;width:620px">${mark}<h1 style="margin-top:140px;font-size:96px">It writes the report. You send it.</h1><p style="margin-top:30px;width:520px">Change anything you want first. The extension never sends a thing.</p></div>`,
  "5-says-cant-tell": `<div class="packet" style="left:0;top:64px;width:560px;height:736px;padding:44px 56px">${mark}<h1 style="margin-top:92px;font-size:96px">When I can’t tell, I say so.</h1><p style="margin-top:28px;width:430px">No guess when a name fits no plant I know.</p></div><img class="shot" style="left:620px;top:190px;width:600px" src="${raw.mystery}">`,
};
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
for (const [name, html] of Object.entries(pages)) {
  await p.setContent(`<style>${css}</style>${html}`);
  await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await p.screenshot({ path: path.join(out, `${name}.png`) });
}
await b.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log("saved", Object.keys(pages).join(", "), "in", out);
