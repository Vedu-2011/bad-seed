// BASE=<url> node phone-pages.mjs <outdir>   /data and /audit at 320, 375, 414 (touch, mobile) and 1440. Pictures + measured checks. Exit 1 on any problem.
import { chromium } from "playwright"; import fs from "node:fs"; import { createRequire } from "node:module";
const axeSrc = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const BASE = process.env.BASE ?? "http://localhost:3061", out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const BREAK = process.env.BREAK; // "wide", "notab" or "cover": breaks the page on purpose, to prove the check notices
const b = await chromium.launch(); const res = [];
const measure = () => {
  const W = document.documentElement.clientWidth; // not innerWidth: a phone browser widens that to fit content that is too wide
  const o = { sideways: document.documentElement.scrollWidth - W, tiny: [], tap: [], shared: [], overlap: [], cut: [], off: [], scrollers: [], tables: document.querySelectorAll("table").length };
  const shown = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== "hidden" && c.clip === "auto" && e.checkVisibility(); };
  const name = (e) => `${e.tagName.toLowerCase()} "${(e.textContent || "").trim().slice(0, 45)}"`;
  for (const e of document.querySelectorAll("body *")) {
    if (["SCRIPT", "STYLE"].includes(e.tagName) || !shown(e)) continue;
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (own && parseFloat(c.fontSize) < 14) o.tiny.push(`${name(e)} ${c.fontSize}`);
    if (r.right > W + 0.5 || r.left < -0.5) o.off.push(`${name(e)} ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (own && ((["hidden", "clip"].includes(c.overflowX) && e.scrollWidth > e.clientWidth + 1) || (["hidden", "clip"].includes(c.overflowY) && e.scrollHeight > e.clientHeight + 2))) o.cut.push(name(e));
    if (["auto", "scroll"].includes(c.overflowX) && e.scrollWidth > e.clientWidth) o.scrollers.push(name(e));
  }
  for (const e of document.querySelectorAll("a,button,summary,select,input")) {
    if (!shown(e)) continue; const c = getComputedStyle(e), r = e.getBoundingClientRect();
    const inline = c.display === "inline"; const h = inline ? Math.min(...[...e.getClientRects()].map((q) => q.height)) : r.height;
    if (Math.round(h) < 44 || Math.round(r.width) < 44) (e.closest("main") ? o.tap : o.shared).push(`${name(e)} ${Math.round(r.width)}x${Math.round(h)}`);
  }
  const boxes = [...document.querySelectorAll("main a, main button, main summary")].filter(shown).map((e) => [e, [...e.getClientRects()]]);
  boxes.forEach(([a, ra], i) => boxes.slice(i + 1).forEach(([z, rz]) => { if (ra.some((x) => rz.some((y) => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1))) o.overlap.push(`${name(a)} + ${name(z)}`); }));
  const m = document.querySelector("main"); o.firstScreen = [...m.children].filter((e) => e.getBoundingClientRect().top < innerHeight).map(name);
  o.trays = [...document.querySelectorAll('main [aria-hidden="true"]')].map((t) => `${t.children.length} seeds, ${Math.round(t.getBoundingClientRect().width)}x${Math.round(t.getBoundingClientRect().height)}`);
  o.pageHeight = document.documentElement.scrollHeight;
  o.sizes = Object.entries([...document.querySelectorAll("main *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).reduce((a, e) => { const f = getComputedStyle(e).fontSize; a[f] = (a[f] ?? 0) + 1; return a; }, {})).map(([k, v]) => `${k}x${v}`).join(" ");
  return o;
};
// What a finger really hits: go down through every line of each link and count the pixels that land on it. A box can be 47px tall with text lying over part of it.
const hits = () => [...document.querySelectorAll("main a, main button, main summary")].filter((e) => e.checkVisibility()).flatMap((e) => {
  e.scrollIntoView({ block: "center", behavior: "instant" }); const all = e.getBoundingClientRect();
  const worst = Math.min(...[...e.getClientRects()].flatMap((q) => [0.1, 0.5, 0.9].map((k) => q.left + q.width * k)).map((x) => { let best = 0, n = 0; for (let y = all.top - 2; y < all.bottom + 2; y++) { n = e.contains(document.elementFromPoint(x, y)) ? n + 1 : 0; best = Math.max(best, n); } return best; }));
  return worst < 44 ? [`"${e.textContent.trim().slice(0, 45)}" only ${worst}px`] : [];
});
const LEAST = { "/data": { links: 9, parts: 0 }, "/audit": { links: 1, parts: 3 } }; // fewer than this means part of the page is gone
async function run(path, w) {
  const phone = w < 700, tag = `${path.slice(1)}-${w}`;
  const ctx = await b.newContext({ viewport: { width: w, height: phone ? 812 : 900 }, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1 });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  const status = (await p.goto(BASE + path, { waitUntil: "load" })).status(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${tag}-first.png` }); await p.screenshot({ path: `${out}/${tag}-full.png`, fullPage: true });
  if (BREAK === "wide") await p.evaluate(() => { document.querySelector("main .note").textContent = "x".repeat(80); });
  if (BREAK === "cover") await p.addStyleTag({ content: "main a { position: static !important; }" });
  const closed = await p.evaluate(measure);
  fs.writeFileSync(`${out}/${tag}.txt`, await p.evaluate(() => document.querySelector("main").textContent)); // the words, to compare two versions
  // open every closed part the way a visitor would: touch on a phone, keyboard on a laptop
  const sums = p.locator("main summary"); let opened = 0;
  for (let i = 0; i < await sums.count(); i++) { const s = sums.nth(i); await s.scrollIntoViewIfNeeded(); if (phone) await s.tap({ timeout: 3000 }).catch(() => {}); /* a blocked tap shows up as a part that did not open */ else { await s.focus(); await p.keyboard.press("Enter"); } if (await s.evaluate((e) => e.parentElement.open)) opened++; }
  const open = await p.evaluate(measure); if (await sums.count()) await p.screenshot({ path: `${out}/${tag}-open.png`, fullPage: true });
  const missed = await p.evaluate(hits), links = await p.locator("main a:visible").count();
  const cls = await p.evaluate(() => window.__cls);
  await p.addScriptTag({ content: axeSrc }); await p.evaluate(() => scrollTo(0, 0));
  const ax = await p.evaluate(async () => { const r = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }); return r.violations.map((v) => `${v.id}[${v.impact}] ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`); });
  // Tab order must follow the page from top to bottom, and each stop must be visible and not under the menu
  await p.reload({ waitUntil: "load" }); await p.evaluate(() => { document.querySelectorAll("details").forEach((d) => (d.open = true)); scrollTo(0, 0); }); if (BREAK === "notab") await p.evaluate(() => document.querySelectorAll("main a, main summary").forEach((e) => (e.tabIndex = -1))); const stops = []; // a fresh page, so Tab starts at the top
  for (let i = 0; i < 60; i++) { await p.keyboard.press("Tab"); const s = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e), h = document.querySelector("header.top").getBoundingClientRect(); const inHead = !!e.closest("header"); return { t: (e.textContent || "").trim().slice(0, 32), y: Math.round(r.top + scrollY), ring: c.outlineStyle !== "none" && parseFloat(c.outlineWidth) >= 2, hidden: !inHead && r.top < h.bottom && r.bottom > h.top && r.left < h.right, inHead }; }); if (!s) break; if (stops.length && s.t === stops[0].t && s.y === stops[0].y) break; stops.push(s); }
  const reach = await p.evaluate(() => [...document.querySelectorAll("a, button, summary, select, input, textarea")].filter((e) => e.checkVisibility() && !e.closest(".sr-only")).length);
  const body = stops.filter((s) => !s.inHead); const order = body.every((s, i) => !i || s.y >= body[i - 1].y - 12);
  const heads = await p.evaluate(() => [...document.querySelectorAll("h1,h2,h3,h4")].map((h) => +h.tagName[1])); const jumps = heads.filter((x, i) => i && x > heads[i - 1] + 1).length;
    const problems = []; const add = (k, v) => v.length && problems.push(`${k}: ${[...new Set(v)].join(" ; ")}`);
  if (status !== 200) problems.push("status " + status);
  for (const [k, m] of [["closed", closed], ["open", open]]) { if (m.sideways > 0) problems.push(`${k} SIDEWAYS ${m.sideways}`); add(k + " TINY", m.tiny); add(k + " TAP<44", m.tap); add(k + " OVERLAP", m.overlap); add(k + " CUT", m.cut); add(k + " OFFSCREEN", m.off); }
  if (stops.length !== reach) problems.push(`TAB reaches ${stops.length} of ${reach}`);
  if (opened !== await sums.count()) problems.push(`only ${opened} of ${await sums.count()} parts opened`);
  if (links < LEAST[path].links || opened < LEAST[path].parts) problems.push(`MISSING: ${links} links, ${opened} parts`);
  add("FINGER<44", missed); add("AXE", ax); add("ERR", errs); add("NO RING", stops.filter((s) => !s.ring).map((s) => s.t)); add("UNDER MENU", stops.filter((s) => s.hidden).map((s) => s.t)); if (!order) problems.push("TAB ORDER"); if (jumps || heads.filter((h) => h === 1).length !== 1) problems.push("HEADINGS"); if (cls > 0.02) problems.push("CLS " + cls);
  res.push({ tag, problems, stops: stops.length, cls: +cls.toFixed(4), closed, open }); await ctx.close();
}
const jobs = ["/data", "/audit"].flatMap((p) => [320, 375, 414, 1440].map((w) => [p, w]));
for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map((j) => run(...j)));
await b.close(); res.sort((x, y) => jobs.findIndex((j) => `${j[0].slice(1)}-${j[1]}` === x.tag) - jobs.findIndex((j) => `${j[0].slice(1)}-${j[1]}` === y.tag));
fs.writeFileSync(`${out}/checks.json`, JSON.stringify(res, null, 1));
for (const r of res) { console.log(`${r.problems.length ? "FAIL" : "PASS"} ${r.tag}  height ${r.closed.pageHeight}  CLS ${r.cls}  tab stops ${r.stops}  trays [${r.closed.trays.join(" | ")}]  sizes ${r.closed.sizes}`); for (const x of r.problems) console.log("   " + x.slice(0, 700)); if (r.open.shared.length) console.log("   (shared menu and footer, not these pages: " + r.open.shared.join(" ; ") + ")"); }
process.exit(res.some((r) => r.problems.length) ? 1 : 0);
