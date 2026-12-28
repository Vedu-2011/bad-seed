// BASE=<url> node walk.mjs <outdir> [phone|laptop]   The 60-second judge walk with real taps and clicks. Never sends anything.
import { chromium } from "playwright"; import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import os from "node:os";
const BASE = process.env.BASE, out = path.resolve(process.argv[2]), only = process.argv[3]; const X = JSON.parse(fs.readFileSync(new URL("expected.json", import.meta.url)));
fs.mkdirSync(out, { recursive: true }); const n = (x) => x.toLocaleString("en-US");
const VIEWS = { phone: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, laptop: { viewport: { width: 1440, height: 900 } } };
const all = {};
for (const [view, opt] of Object.entries(VIEWS)) { if (only && only !== view) continue;
  const b = await chromium.launch({ args: view === "laptop" && !process.env.NO_CHIP ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : [] }); const vid = path.join(out, "video-" + view); fs.rmSync(vid, { recursive: true, force: true });
  const ctx = await b.newContext({ ...opt, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"], recordVideo: { dir: vid, size: opt.viewport } });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); const errs = [], sent = []; let step = "home";
  p.on("console", (m) => { if (["error", "warning"].includes(m.type())) errs.push(`${step}: ${m.type()} ${m.text()}`); }); p.on("pageerror", (e) => errs.push(`${step}: PAGE ${e}`));
  p.on("response", (r) => r.status() >= 400 && errs.push(`${step}: ${r.status()} ${r.url()}`)); p.on("requestfailed", (r) => r.url() !== BASE + "/result" /* the wake-up call, dropped when the page moves on */ && errs.push(`${step}: failed ${r.url()} ${r.failure()?.errorText}`)); p.on("request", (r) => r.method() !== "GET" && sent.push(`${step}: ${r.method()} ${r.url()}`));
  const phone = view === "phone"; const tap = (l) => (phone ? l.tap() : l.click());
  const steps = [], bad = []; const t00 = Date.now(); let i = 0;
  // One step: do it, wait for the thing the judge is waiting for, time it, then look the page over.
  async function go(name, act, ready, look = true) { step = name; const t = Date.now(); let ok = true, why = "";
    try { await act(); await ready(); } catch (e) { ok = false; why = String(e).split("\n")[0]; }
    const ms = Date.now() - t; steps.push({ name, ms, ok, why }); if (!ok) console.log(view, name, why); if (!ok) bad.push(`${name}: DEAD ${why}`); else if (ms > 2000) bad.push(`${name}: STALL ${ms} ms`);
    if (look) { const a = Date.now(); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${view}-${String(++i).padStart(2, "0")}-${name}.png`, timeout: 20000 }).catch((e) => console.log(view, name, "picture failed", String(e).split("\n")[0])); await check(name); spent += Date.now() - a; } }
  let spent = 0;
  async function check(name) { const r = await p.evaluate(() => { const vis = (e) => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && c.visibility !== "hidden" && c.display !== "none" && !e.closest('[aria-hidden="true"]') && !(e.closest("details:not([open])") && !e.closest("summary")); };
      const o = { side: document.documentElement.scrollWidth - document.documentElement.clientWidth, small: [], cut: [], anchors: [], links: [] };
      for (const e of document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary")) { if (!vis(e)) continue; const b = e.getBoundingClientRect(); const inl = getComputedStyle(e).display === "inline";
        // the whole hit area of an inline link is every line box
        const h = inl ? Math.min(...[...e.getClientRects()].map((q) => q.height)) : b.height; if (h < 24 || b.width < 24) o.small.push(`${e.tagName} "${(e.textContent || e.name).trim().slice(0, 40)}" ${Math.round(b.width)}x${Math.round(h)}${inl ? " inline" : ""}`);
        if (e.tagName === "A") { const u = new URL(e.href); if (u.origin === location.origin && u.pathname === location.pathname && u.hash && !document.getElementById(u.hash.slice(1))) o.anchors.push(e.getAttribute("href")); o.links.push(e.href); } }
      for (const e of document.querySelectorAll("main *,header *,footer *,#bad-seed-card *")) { if (!vis(e) || !e.childNodes.length || ![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue; const c = getComputedStyle(e), b = e.getBoundingClientRect();
        if (c.clip !== "auto") continue; if ((["hidden", "clip"].includes(c.overflowX) && e.scrollWidth > e.clientWidth + 1) || (["hidden", "clip"].includes(c.overflowY) && e.scrollHeight > e.clientHeight + 2)) o.cut.push(`${e.tagName} "${e.textContent.trim().slice(0, 40)}"`); else if ((b.right > innerWidth + 1 || b.left < -1) && !e.closest("[data-row-view],[data-bgword]")) o.cut.push(`off screen ${e.tagName} "${e.textContent.trim().slice(0, 40)}" ${Math.round(b.left)}-${Math.round(b.right)}`); }
      return o; });
    if (r.side > 0) bad.push(`${name}: SIDEWAYS ${r.side}px`); for (const s of new Set(r.small)) bad.push(`${name}: SMALL ${s}`); for (const s of new Set(r.cut)) bad.push(`${name}: CUT ${s}`); for (const s of r.anchors) bad.push(`${name}: ANCHOR ${s}`); for (const l of r.links) links.add(l); }
  const links = new Set(); const has = async (name, txt) => { const body = (await p.locator("body").innerText()).replace(/\s+/g, " ").replace(/[‘’]/g, "'"); if (!body.toLowerCase().includes(txt.replace(/[‘’]/g, "'").toLowerCase())) bad.push(`${name}: NUMBER missing "${txt}"`); };
  // Nothing is answered before a yes: the question is there, and no answer, swap or draft is.
  const asked = async (box) => { await see(box.getByText("Is this the plant?").first()); const t = await box.innerText(); if (/noxious weed list|Not on any list|advice, not a law|Banned from sale|Fix my cart|Report this listing/i.test(t)) throw new Error("answered before a yes"); };
  const see = (l) => l.waitFor({ state: "visible", timeout: 6000 }); const url = (r) => p.waitForURL(r, { timeout: 6000, waitUntil: "load" });
  const nav = async (path, text) => { await p.evaluate(() => scrollTo(0, 0)); await tap(p.locator(`header a[href="${path}"]`)); };

  await go("home", () => p.goto(BASE + "/", { waitUntil: "load" }), () => see(p.getByRole("link", { name: "Paste your own plants" })));
  const intro = Date.now(); await p.waitForFunction((v) => document.querySelector(".hm-fact b")?.textContent === v, n(X.ca.plants), { timeout: 8000 }).catch(() => bad.push("home: NUMBER headline never settles on " + X.ca.plants)); steps.push({ name: "headline settled", ms: Date.now() - intro, ok: true }); await p.screenshot({ path: `${out}/${view}-01-home-settled.png` });
  const shop = p.locator(".hm-shop"), row = p.locator("#sample .hm-rows li");
  await go("shop-asks", () => tap(shop.getByRole("button", { name: "Check this page" })), () => asked(shop));
  await go("shop-yes", () => tap(shop.getByRole("button", { name: "Yes, check it" })), () => see(shop.getByText("On California's noxious weed list")));
  await go("shop-other-state", () => shop.locator("select").selectOption("PA"), () => see(shop.getByText("Banned from sale in Pennsylvania")));
  await go("four-ask", () => row.first().scrollIntoViewIfNeeded(), async () => { if ((await row.getByText("Is this the plant?").count()) !== 4 || (await p.locator("#sample .hm-tag").count())) throw new Error("a row answered before a yes"); });
  await go("four-yes", () => tap(p.getByRole("button", { name: "Say yes to all four" })), async () => { await see(row.last().getByText("Not listed")); const said = (await row.allInnerTexts()).join(" | "); for (const t of ["Law list", "Advice list", "Not listed"]) if (!said.includes(t)) throw new Error(`no "${t}" row in: ${said}`); });
  await go("the-sum", () => p.goto(BASE + "/method#count", { waitUntil: "load" }), () => see(p.getByRole("heading", { name: `Where the ${n(X.ca.plants)} comes from` })));
  for (const t of [`${n(X.own)} are on California's own lists`, `${n(X.federalOnly)} more count because of the federal list`]) await has("the-sum", t);
  await go("home-again", () => p.goto(BASE + "/", { waitUntil: "load" }), () => see(p.getByRole("link", { name: "Check my own list" })));
  await go("own-list", () => tap(p.getByRole("link", { name: "Check my own list" })), () => see(p.locator("#my-list textarea[name=list]")));
  await go("type-plant", async () => { const f = p.locator("#my-list textarea[name=list]"); await tap(f); await f.fill(""); await p.keyboard.type("Tree of heaven", { delay: 45 }); }, async () => {}, false);
  await go("check-plant", () => tap(p.getByRole("button", { name: "Check my plants" })), async () => { await url(/\/result/); await asked(p.locator("main")); });
  await go("say-yes", () => tap(p.getByRole("button", { name: "Yes, check it" })), () => see(p.getByText("On California's noxious weed list").first()));
  await go("fix-my-cart", () => tap(p.getByRole("button", { name: "Fix my cart" })), () => see(p.getByRole("region", { name: "Your new list" })));
  await go("copy-new-list", () => tap(p.getByRole("button", { name: "Copy new list" })), () => see(p.getByText("Copied.").first()), false);
  await go("report-draft", async () => { const s = p.locator("summary", { hasText: "Report this listing" }).first(); await s.scrollIntoViewIfNeeded(); await tap(s); }, () => see(p.getByRole("button", { name: "Copy draft" }).first()));
  await go("plant-page", async () => tap(p.getByRole("link", { name: "Every list that names this exact plant" }).first()), async () => { await url(/\/plant\//); await see(p.getByText("USDA symbol").first()); });
  await go("method", () => nav("/method"), async () => { await url(/\/method/); await see(p.getByRole("heading", { name: "How I decide" })); });
  for (const t of [`${n(X.rows)} list rows from ${X.lists} lists`, X.methodStates, `Lists checked ${X.checked}`]) await has("method", t);
  await go("data", async () => { const l = p.getByRole("link", { name: "See the plant listing data" }); await l.scrollIntoViewIfNeeded(); await tap(l); }, async () => { await url(/\/data$/); await see(p.getByRole("link", { name: /Download the listings/ })); });
  for (const s of X.research.states) await has("data", s.headline); await has("data", `${X.research.sellers} online plant sellers`); await has("data", n(X.research.read));
  const dl = async (name, file) => { let d; await go("download-" + file, async () => { [d] = await Promise.all([p.waitForEvent("download", { timeout: 6000 }), tap(p.getByRole("link", { name }).first())]); }, async () => { const f = await d.path(); const s = fs.statSync(f).size; if (s < 500) throw new Error("tiny file"); fs.copyFileSync(f, `${out}/${view}-${d.suggestedFilename()}`); }, false); };
  await dl("Download the listings (CSV)", "listings"); await dl("Codebook", "codebook"); await dl("State lists (CSV)", "state-lists"); await dl("Every number (JSON)", "stats");
  await go("extension", () => nav("/extension"), async () => { await url(/\/extension/); await see(p.getByRole("link", { name: /Download the extension/ })); }); await has("extension", X.extStates);
  await dl(/Download the extension/, "zip");
  await go("demo-shop", async () => { const l = p.getByRole("link", { name: /demo shop/i }).first(); await l.scrollIntoViewIfNeeded(); await tap(l); }, async () => { await url(/\/demo-shop$/); await see(p.getByRole("link", { name: /Scotch Broom/ }).first()); });
  await go("demo-card", () => tap(p.getByRole("link", { name: /Scotch Broom/ }).first()), async () => { await url(/scotch-broom/); await asked(p.locator("#bad-seed-card")); });
  const card = p.locator("#bad-seed-card");
  await go("card-yes", () => tap(card.getByRole("button", { name: "Yes, check it" })), () => see(card.getByText("On California's noxious weed list").first()));
  await go("card-fix", async () => { const l = card.getByRole("button", { name: "Fix my cart" }); await l.scrollIntoViewIfNeeded(); await tap(l); }, () => see(card.getByRole("button", { name: "Copy swap" })));
  await go("card-report", async () => { const l = card.getByRole("button", { name: "Report this listing" }); await l.scrollIntoViewIfNeeded(); await tap(l); }, () => see(card.getByRole("button", { name: "Copy draft" })));
  await go("audit", () => nav("/audit"), async () => { await url(/\/audit/); await see(p.getByRole("heading", { level: 1 })); }); await has("audit", X.audit.join(" of "));
  await has("audit", `Lists checked: ${X.checked}`);
  const total = Date.now() - t00 - spent;
  // Every link the walk saw on this site must answer (dead taps).
  const mine = [...new Set([...links].filter((l) => new URL(l).origin === new URL(BASE).origin).map((l) => l.split("#")[0]))];
  await Promise.all([0, 1, 2, 3].map(async () => { while (mine.length) { const l = mine.shift(); const r = await p.request.get(l); if (r.status() !== 200) bad.push(`LINK ${r.status()} ${l}`); } }));
  await ctx.close(); const web = fs.readdirSync(vid)[0]; fs.renameSync(path.join(vid, web), `${out}/${view}-walk.webm`); fs.rmSync(vid, { recursive: true });
  // The menu must sit inside its own bar at every phone width.
  if (view === "phone") { const q = await b.newPage({ viewport: { width: 320, height: 640 } }); await q.goto(BASE + "/method"); await q.evaluate(() => document.fonts.ready);
    for (const w of [320, 340, 351, 355, 359, 360, 375, 390, 430]) { await q.setViewportSize({ width: w, height: 640 }); await q.waitForTimeout(350);
      const over = await q.evaluate(() => { const bar = document.querySelector(".top").getBoundingClientRect(); return Math.round(Math.max(...[...document.querySelectorAll(".top a")].map((x) => x.getBoundingClientRect().right)) - bar.right); });
      if (over > -4) bad.push(`MENU at ${w}px ends ${over}px from the bar's edge`); } }
  await b.close();
  if (bad.length || errs.length || sent.length || steps.some((s) => !s.ok)) process.exitCode = 1;
  all[view] = { base: BASE, total_ms: total, steps, bad, errs, sent, links: links.size, outside: [...links].filter((l) => !l.startsWith(BASE)) };
  console.log(`\n== ${view}: ${(total / 1000).toFixed(1)} s`); for (const s of steps) console.log(`${String(s.ms).padStart(6)} ms ${s.ok ? "ok  " : "FAIL"} ${s.name} ${s.why || ""}`); console.log("PROBLEMS", bad.length); bad.forEach((x) => console.log(" -", x)); console.log("CONSOLE", errs.length, errs.slice(0, 12)); console.log("NON-GET", sent.length, sent);
}
fs.writeFileSync(`${out}/results${only ? "-" + only : ""}.json`, JSON.stringify(all, null, 1));
