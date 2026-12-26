// The chat with its AI off, by real taps at 375 and 1440: axe, sideways scroll, empty boxes, empty answers, alerts and console errors at every step.
// usage: start the production build with no ANTHROPIC_API_KEY, then PW=<folder with playwright and @axe-core/playwright> node scripts/chat-gate.mjs http://localhost:3057
import { createRequire } from "node:module";
import path from "node:path";
const need = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"));
const { chromium } = need("playwright");
const { AxeBuilder } = need("@axe-core/playwright");
const base = process.argv[2] ?? "http://localhost:3057";
// Each page, then what to type. "*" taps every starter button of that page in turn.
const CHATS = [
  ["/", "*"], ["/plant/CYSC4", "*"], ["/result?state=CA&list=Scotch+broom%0AFennel%0Alavender", "*"], ["/extension", "*"], ["/method", "*"], ["/demo-shop/scotch-broom", "is this banned in california"], ["/privacy", "do you save this chat"],
  ["/", "english ivy, kudzu, purple loosestrife in ohio", "swap the bad ones", "undo that", "write a report"],
  ["/", "asdfgh qwerty", "🌱🌱", "hola, puedo plantar hiedra", "is it safe", "thanks"], ["/", "<b>ivy</b> \"; drop", "what is my list", "ivy", "Oregon"],
];
let bad = 0, scans = 0, answers = 0;
const fail = (...w) => { bad++; console.log("FAIL", ...w); };
const b = await chromium.launch();
async function look(p, tag) {
  await p.waitForTimeout(250); // the panel's own 0.2 s slide
  scans++;
  for (const v of (await new AxeBuilder({ page: p }).analyze()).violations) fail(tag, v.id, v.nodes.slice(0, 2).map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | "));
  const seen = await p.evaluate(() => {
    const log = document.querySelector("[role=log]"), empty = [];
    for (const e of log?.querySelectorAll("div, li, p, form, button") ?? []) { const r = e.getBoundingClientRect(); if (r.height > 0 && !e.textContent.trim() && !e.querySelector("svg, textarea, select, input")) empty.push(e.outerHTML.slice(0, 120)); }
    return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, wide: log ? log.scrollWidth - log.clientWidth : 0, empty, alerts: [...document.querySelectorAll("[role=alert]")].map((e) => e.textContent).filter(Boolean), odd: /undefined|NaN|\[object|Try again/.exec(log?.innerText ?? "")?.[0] };
  });
  if (seen.over > 0 || seen.wide > 0) fail(tag, "sideways scroll", seen.over, seen.wide);
  if (seen.empty.length) fail(tag, "empty box", seen.empty);
  if (seen.alerts.length) fail(tag, "alert", seen.alerts);
  if (seen.odd) fail(tag, "odd words:", seen.odd);
}
async function chat(w, page, steps) {
  const tag = `${w} ${page.slice(0, 24)}`;
  const ctx = await b.newContext({ viewport: { width: w, height: w < 700 ? 812 : 900 }, isMobile: w < 700, hasTouch: w < 700 });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => fail(tag, "page error", String(e)));
  p.on("console", (m) => m.type() === "error" && fail(tag, "console", m.text().slice(0, 200)));
  await p.goto(base + page);
  if (w < 700) await p.getByRole("button", { name: "Hide this message" }).waitFor({ timeout: 5000 }).catch(() => fail(tag, "no greeting"));
  if (page === "/") await p.waitForTimeout(2000); // the home page's own entrance
  await look(p, `${tag} greeting`);
  if (page.startsWith("/demo-shop/") && w < 700) await p.getByRole("button", { name: /close/i }).first().click(); // on a phone the shop card covers the corner until it is closed
  // The button steps aside while it would cover one of the page's own buttons. A visitor scrolls past it, so do I.
  const open = p.getByRole("button", { name: "Open the plant chat" });
  for (let i = 0; i < 12 && (await open.evaluate((e) => getComputedStyle(e).opacity)) !== "1"; i++) { await p.evaluate(() => scrollBy(0, 90)); await p.waitForTimeout(250); }
  await open.click({ timeout: 5000 });
  await p.getByRole("textbox", { name: /Type a plant/ }).waitFor();
  await look(p, `${tag} open`);
  const starters = steps[0] === "*" ? await p.locator("[role=log] button").count() : 0;
  if (steps[0] === "*" && starters < 3) fail(tag, "starters", starters);
  for (let i = 0; i < (starters || steps.length); i++) {
    const answered = p.waitForResponse((r) => r.url().endsWith("/api/help"));
    if (starters) await p.locator("[role=log] button").nth(i).click();
    else { const box = p.getByRole("textbox", { name: /Type a plant/ }); await box.fill(steps[i]); await box.press("Enter"); }
    const res = await answered, got = await res.json();
    answers++;
    if (res.status() !== 200 || !got.text?.trim() || got.mode !== "code") fail(tag, steps[i] ?? i, res.status(), JSON.stringify(got).slice(0, 160));
    await p.locator("[role=log]").getByText(got.text.slice(0, 40)).first().waitFor({ timeout: 4000 }).catch(() => fail(tag, "answer not shown", got.text.slice(0, 60)));
    await look(p, `${tag} answer ${i + 1}`);
    if (starters && i + 1 < starters) { await p.getByRole("button", { name: "Clear" }).click(); await p.locator("[role=log] button").nth(2).waitFor(); }
  }
  const said = await p.getByText("The AI is off right now, so my rules are answering.").count();
  if (said > 1) fail(tag, "the AI-off line shows", said, "times");
  await ctx.close();
}
const jobs = [375, 1440].flatMap((w) => CHATS.map(([page, ...steps]) => () => chat(w, page, steps).catch((e) => fail(w, page, String(e).slice(0, 200)))));
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
await b.close();
console.log(`${answers} answers, ${scans} scans, ${bad} problems`);
process.exit(bad ? 1 : 0);
