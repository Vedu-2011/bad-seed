// BASE=<url> TOOLS=<folder with playwright> node e2e/name-pick-ext.mjs <out folder>   (run from the repo, after npm run ext:build)
// The "Type the plant's name" box in the real unpacked extension, on the demo shop, with real key presses. As in zip-install.mjs, the loaded
// copy's only change is permission for BASE, because a script can't press the toolbar button.
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
const { chromium } = createRequire(path.resolve(process.env.TOOLS, "x.js"))("playwright");
const BASE = process.env.BASE, out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "ok  " : "FAIL", m); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bs-pick-")), ext = path.join(tmp, "ext"); execFileSync("unzip", ["-q", "public/bad-seed-extension.zip", "-d", ext]);
const mf = JSON.parse(fs.readFileSync(ext + "/manifest.json", "utf8")); ok(JSON.stringify(mf.permissions) === '["storage","activeTab","scripting"]' && !mf.host_permissions, "the shipped zip asks for no new permission");
fs.writeFileSync(ext + "/manifest.json", JSON.stringify({ ...mf, host_permissions: [new URL(BASE).origin.replace(/:\d+$/, "") + "/*"] }));
const ctx = await chromium.launchPersistentContext(path.join(tmp, "profile"), { headless: true, channel: "chromium", viewport: { width: 1280, height: 800 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] }); ctx.setDefaultTimeout(10000);
const page = await ctx.newPage(); await page.goto("chrome://extensions"); const id = await page.evaluate(() => new Promise((r) => chrome.developerPrivate.getExtensionsInfo({}, (x) => r(x[0].id))));
const pop = await ctx.newPage(); await pop.goto(`chrome-extension://${id}/popup.html`);
await page.route("**/bad-seed-content.js", (r) => r.abort()); // the demo shop's own copy is off, so a card can only come from the extension
const sent = []; ctx.on("request", (r) => sent.push(decodeURIComponent(r.url()) + (r.postData() ?? "")));
const inCard = (what, arg = null) => pop.evaluate(async ([w, a]) => { const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
  const [r] = await chrome.scripting.executeScript({ target: { tabId: t.id }, args: [w, a], func: (w2, x) => { const root = chrome.dom.openOrClosedShadowRoot(document.getElementById("bad-seed-card")); const input = root.getElementById("bad-seed-pick");
    if (w2 === "focus") { input.focus(); return input === root.activeElement; } if (w2 === "value") return input?.value ?? null; if (w2 === "at") return root.activeElement?.textContent ?? "";
    if (w2 === "state") { const s = root.getElementById("bad-seed-state"); s.value = x; s.dispatchEvent(new Event("change")); return s.value; } return root.firstElementChild.innerText.replace(/\s+/g, " ").replace(/’/g, "'"); } }); return r.result; }, [what, arg]);
const check = async (slug, state) => { await page.goto(`${BASE}/demo-shop/${slug}`); await pop.locator("#state").selectOption(state); await page.bringToFront(); await pop.evaluate(() => document.getElementById("check").click()); await page.locator("#bad-seed-card").waitFor({ state: "attached" }); await page.waitForTimeout(300); };
const until = async (re) => { for (let i = 0; i < 30; i++) { const t = await inCard("text"); if (re.test(t)) return t; await page.waitForTimeout(100); } return ""; };
const NOTE = /This answer is for the plant you picked, not for what the shop is selling/;

await check("mystery-vine", "NY"); ok(/Can't tell/.test(await inCard("text")) && (await inCard("value")) === "", "the made-up listing: Can't tell, with an empty box");
await page.evaluate(() => { window.shopSaw = []; for (const t of ["keydown", "keypress", "keyup", "input"]) document.addEventListener(t, (e) => window.shopSaw.push(e.key ?? t), true); });
ok(await inCard("focus"), "the box takes the keyboard"); await page.keyboard.type("hawkweed"); ok(await until(/Showing 17 of \d+ plants/), "a shared name lists all 17 plants that have it"); await page.screenshot({ path: `${out}/extension-1-several.png` });
await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); if (!/Hieracium/.test(await inCard("at"))) await page.keyboard.press("Tab"); const chosen = (await inCard("at")).trim(); await page.keyboard.press("Enter");
const got = await until(NOTE); ok(chosen && got && /You picked: Hawkweed/.test(got) && /Can't tell/.test(got), `keyboard pick of “${chosen}” answers for the pick, and the listing stays Can't tell`); ok(/^You picked/.test(await inCard("at")), "the keyboard lands on the answer");
await inCard("focus"); await page.keyboard.press("ControlOrMeta+a"); await page.keyboard.type("burning bush"); await page.keyboard.press("Enter"); ok(/You picked: Burning Bush/.test(await until(/You picked: Burning Bush/)), "a full name answers"); await page.screenshot({ path: `${out}/extension-2-found.png` });
const saw = await page.evaluate(() => window.shopSaw); ok(saw.length > 0 === /could see the keys you press/.test(fs.readFileSync("app/privacy/page.tsx", "utf8")), `a shop page can see keys typed in the card (${saw.length} here), and /privacy says so`);
const saved = JSON.stringify(await pop.evaluate(() => chrome.storage.local.get(null))); ok(!/burning|hawkweed|EUAL|Hierac/i.test(saved), `nothing typed is saved: ${saved}`);
await inCard("state", "NH"); ok(/Banned from sale in New Hampshire/.test(await until(/You picked: Burning Bush.*Banned from sale in New Hampshire/)), "a new state answers for the same plant"); await page.screenshot({ path: `${out}/extension-3-new-state.png` });
await check("english-ivy", "WA"); ok((await inCard("value")) === null && !NOTE.test(await inCard("text")), "the next listing, which it can read, has no box and no old pick");
await check("mystery-vine", "NY"); ok((await inCard("value")) === "" && !NOTE.test(await inCard("text")), "back on the first one, the box is empty again");
ok(!sent.some((u) => /burning|hawkweed|Hierac/i.test(u)), `nothing typed was sent (${sent.length} requests)`);
await ctx.close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log(fails ? `${fails} FAILED` : "ALL OK"); process.exit(fails ? 1 : 0);
