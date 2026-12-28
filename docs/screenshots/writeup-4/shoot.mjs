// The write-up's pictures, from a LOCAL build only: BASE=http://localhost:3055 PW=<folder with playwright> node docs/screenshots/writeup-4/shoot.mjs
import { createRequire } from "node:module"; import path from "node:path";
const BASE = process.env.BASE ?? "http://localhost:3055"; if (!/localhost/.test(BASE)) throw new Error("local build only");
const { chromium } = createRequire(path.join(process.env.PW, "package.json"))("playwright");
const out = import.meta.dirname, card = "#bad-seed-card", b = await chromium.launch();
const open = async (url, width, height) => { const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })).newPage(); await p.goto(BASE + url, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500); return p; };
const must = async (loc, ...words) => { const t = (await loc.innerText()).replace(/\s+/g, " "); for (const w of words) if (!t.includes(w)) throw new Error(`expected "${w}" in "${t}"`); };
const calm = async (p) => { await p.evaluate(() => document.activeElement?.blur()); await p.mouse.move(0, 0); await p.waitForTimeout(400); };
// The app asks first, so every picture of an answer is taken after the yes a shopper would press.
const yes = async (box, times = 1) => { for (let i = 0; i < times; i++) { await box.getByRole("button", { name: "Yes, check it" }).first().click(); await box.getByText("You said this is").nth(i).waitFor(); } };
const jpg = (f) => ({ path: path.join(out, f), type: "jpeg", quality: 88 });

// 1. The question, before any yes: the real card on the made-up shop page, with no answer on it.
{ const p = await open("/demo-shop/tree-of-heaven", 1440, 760); await must(p.locator("body"), "made up, not a real store"); await must(p.locator(card), "Is this the plant?", "Yes, check it", "No, pick another"); if (/noxious|banned/i.test(await p.locator(card).innerText())) throw new Error("the card already shows an answer"); await calm(p); await p.screenshot(jpg("1-question.jpg")); }

// 2. One plant, two states: two real cards, only the state menu changed, set next to each other.
{ const shots = [];
  for (const [code, words] of [["CA", "watch list"], ["OR", "On Oregon's noxious weed list"]]) { const p = await open("/demo-shop/butterfly-bush", 820, 1100); await p.selectOption("#bad-seed-state", code); await yes(p.locator(card)); await p.waitForTimeout(600); await must(p.locator(card), words); await calm(p); await p.addStyleTag({ content: "main,header,footer{visibility:hidden}" }); /* the plant picture behind the card showed along its top edge */ shots.push((await p.locator(card).screenshot()).toString("base64")); }
  const p = await b.newPage({ viewport: { width: 860, height: 400 }, deviceScaleFactor: 2 });
  await p.setContent(`<body style="margin:0;background:#0d2a1d"><main style="display:flex;gap:32px;padding:32px;align-items:flex-start;justify-content:center;width:max-content;font:700 22px system-ui;color:#f4ecd3">${["California", "Oregon"].map((s, i) => `<div><p style="margin:0 0 14px">Your state: ${s}</p><img style="zoom:.5;display:block;border-radius:36px" src="data:image/png;base64,${shots[i]}"></div>`).join("")}</main>`);
  await p.waitForTimeout(400); await p.locator("main").screenshot(jpg("2-two-states.jpg")); }

// 3. Fix my cart on a three-plant list.
{ const p = await open("/result?state=CA&list=" + encodeURIComponent("Butterfly bush\nScotch broom\nCalifornia poppy"), 760, 1000); await yes(p.locator("main"), 3); await p.getByRole("button", { name: "Fix my cart" }).first().click(); await p.waitForTimeout(700); await calm(p);
  const x = p.locator("text=Fix my cart").first().locator("xpath=ancestor::*[self::section or self::article][1]"); await must(x, "California poppy"); await p.addStyleTag({ content: "select{box-shadow:none!important}" }); await p.waitForTimeout(300); /* the state menu above drops its shadow on the box */ await x.screenshot(jpg("3-fix-my-cart.jpg")); }
await b.close();
