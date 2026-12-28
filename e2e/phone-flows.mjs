// BASE=<url> node e2e/phone-flows.mjs <outdir> [320,375]   Every live flow with real taps at five phone widths and one tablet, measured at each stop.
// BREAK=wide, order, gold or cover breaks the pages on purpose; the check must then fail.
// Needs `playwright` where Node can find it (see e2e/README.md). Never sends anything.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const need = createRequire(process.env.TOOLS ? path.resolve(process.env.TOOLS, "x.js") : import.meta.url);
const { chromium } = need("playwright");
const BASE = process.env.BASE ?? "http://localhost:3061", out = path.resolve(process.argv[2] ?? "phone-flows-out");
const WIDTHS = (process.argv[3] ?? "320,360,375,390,414,820").split(",").map(Number); const SHOTS = [320, 375];
fs.mkdirSync(out, { recursive: true });

// What a stop looks like: sideways scroll, words cut or off the screen, small tap targets, targets that lie on top of each other.
const measure = () => {
  const W = document.documentElement.clientWidth /* not innerWidth: a phone browser widens that to fit content that is too wide */, o = { sideways: document.documentElement.scrollWidth - W, off: [], cut: [], small: [], overlap: [], finger: [], invisible: [] };
  const seen = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== "hidden" && c.clip === "auto" && e.checkVisibility({ opacityProperty: false }) && !e.closest('[aria-hidden="true"]'); };
  const name = (e) => `${e.tagName.toLowerCase()} "${(e.textContent.trim() || e.name || e.id || "").replace(/\s+/g, " ").slice(0, 42)}"`;
  const where = (e) => (e.matches("#bad-seed-size, #bad-seed-size + button") ? "card bar" /* stays put while the card scrolls under it, so a link passing below is not an overlap; the finger check covers what a tap hits */ : e.closest("#bad-seed-card") ? "card" : e.closest("header.top,header.hm-top") ? "menu" : e.closest("footer") ? "footer" : "page");
  for (const e of document.querySelectorAll("body *")) {
    if (["SCRIPT", "STYLE", "OPTION"].includes(e.tagName) || !seen(e)) continue;
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if ((r.right > W + 1 || r.left < -1) && !e.closest("[data-row-view],[data-bgword]")) o.off.push(`${name(e)} ${Math.round(r.left)}..${Math.round(r.right)}`);
    if ((["hidden", "clip"].includes(c.overflowX) && e.scrollWidth > e.clientWidth + 1) || (["hidden", "clip"].includes(c.overflowY) && e.scrollHeight > e.clientHeight + 2)) o.cut.push(name(e));
  }
  const taps = [...document.querySelectorAll("a[href],button,summary,select,textarea,input:not([type=hidden])")].filter(seen);
  const boxes = taps.map((e) => (getComputedStyle(e).display === "inline" ? [...e.getClientRects()] : [e.getBoundingClientRect()]));
  taps.forEach((e, i) => { const h = Math.max(e.offsetHeight * (getComputedStyle(e).display !== "inline"), Math.min(...boxes[i].map((q) => q.height))), w = Math.max(e.offsetWidth, ...boxes[i].map((q) => q.width)); // (offset sizes: a button shrinks a little while it is pressed)
    if (Math.round(h) < 44 || Math.round(w) < 44) o.small.push(`[${where(e)}] ${name(e)} ${Math.round(w)}x${Math.round(h)}`); });
  taps.forEach((a, i) => taps.slice(i + 1).forEach((z, k) => { if (where(a) !== where(z) || a.contains(z)) return; if (boxes[i].some((x) => boxes[i + 1 + k].some((y) => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1))) o.overlap.push(`${name(a)} + ${name(z)}`); }));
  // Words the same color as the button under them, and a one-line box that cuts what it starts with (an email's subject line may run on).
  for (const e of taps) { const c = getComputedStyle(e); if (e.textContent.trim() && c.backgroundColor === c.color) o.invisible.push(name(e)); if (e.tagName === "INPUT" && !e.closest("details,#bad-seed-card") && e.scrollWidth > e.clientWidth + 1) o.cut.push(`box "${e.value}"`); }
  return o;
};
// What a finger really hits: scroll each target into view and count the tallest unbroken run of pixels that lands on it.
// The shop card is a sheet over the bottom of the page: page targets are measured in the strip above it, and only while it is not opened wide.
const fingers = () => { const y0 = scrollY, card = document.getElementById("bad-seed-card"), c0 = card?.scrollTop; const free = card ? card.getBoundingClientRect().top : innerHeight; const bad = [...document.querySelectorAll("main a[href],main button,main summary,footer a[href],#bad-seed-card a[href],#bad-seed-card button")].filter((e) => (e.closest("#bad-seed-card") || free > innerHeight / 2) && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[aria-hidden="true"],[data-row-view]')).flatMap((e) => {
    e.scrollIntoView({ block: "center", behavior: "instant" }); if (card && !card.contains(e)) scrollBy({ top: e.getBoundingClientRect().top - 90, behavior: "instant" }); const all = e.getBoundingClientRect(); let worst = 1e9;
    for (const q of getComputedStyle(e).display === "inline" ? e.getClientRects() : [all]) { if (q.width < 2) continue; const x = q.left + q.width / 2; let best = 0, n = 0; for (let y = Math.max(0, all.top - 2); y < Math.min(innerHeight, all.bottom + 2); y++) { n = e.contains(document.elementFromPoint(x, y)) ? n + 1 : 0; best = Math.max(best, n); } worst = Math.min(worst, best); }
    return worst < 43 ? [`${e.tagName.toLowerCase()} "${(e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 42)}" ${worst}px`] : []; });
  scrollTo({ top: y0, behavior: "instant" }); if (card) card.scrollTop = c0; return bad; };

const BREAKS = { wide: "main h1{width:140vw!important;min-width:140vw!important;max-width:none!important}", order: "body{display:flex;flex-direction:column}footer{order:-1}", gold: ".btn,button{color:var(--gold)!important;background:var(--gold)!important}", cover: "main::after{content:'';position:fixed;inset:40% 0 0;z-index:9}" };
const results = [];
async function phone(b, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: w <= 320 ? 568 : 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, acceptDownloads: true, reducedMotion: "reduce" });
  const p = await ctx.newPage(); p.setDefaultTimeout(30000); const errs = [], sent = []; let lost = false; // true only on the wrong-address stop, where the page itself is a 404
  p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && !(lost && /404/.test(m.text())) && errs.push(m.text())); p.on("request", (r) => r.method() !== "GET" && sent.push(r.url()));
  let n = 0;
  async function stop(name, act, ready) {
    const problems = []; try { await act(); await ready(); if (BREAKS[process.env.BREAK]) await p.addStyleTag({ content: BREAKS[process.env.BREAK] }); } catch (e) { problems.push(`DEAD ${String(e).split("\n")[0]}`); }
    await p.waitForTimeout(150); n++;
    if (SHOTS.includes(w)) await p.screenshot({ path: `${out}/${w}-${String(n).padStart(2, "0")}-${name}.png` });
    const m = await p.evaluate(measure); m.finger = await p.evaluate(fingers); const add = (k, v) => v.length && problems.push(`${k}: ${[...new Set(v)].join(" ; ")}`);
    add("INVISIBLE", m.invisible); if (m.sideways > 0) problems.push(`SIDEWAYS ${m.sideways}px`); add("OFF SCREEN", m.off); add("CUT", m.cut); add("SMALL", m.small); add("OVERLAP", m.overlap); add("FINGER", m.finger);
    results.push({ w, name, problems });
  }
  // Tab from the top must go down the page, and every stop must show a ring.
  async function tabs(name) {
    await p.evaluate(() => { scrollTo(0, 0); const s = document.createElement("i"); s.tabIndex = -1; document.body.prepend(s); s.focus({ preventScroll: true }); }); const stops = [];
    for (let i = 0; i < 90; i++) { await p.keyboard.press("Tab"); const s = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); const card = e.closest("#bad-seed-card"); return { id: (e.textContent || e.name || "").trim().slice(0, 30), y: Math.round(card ? r.top + card.scrollTop : r.top + scrollY), zone: card ? 2 : e.closest("header.top,header.hm-top") ? 0 : 1, sticky: !!card && e.matches("#bad-seed-size, #bad-seed-size + button"), ring: c.outlineStyle !== "none" && parseFloat(c.outlineWidth) >= 1 }; }); if (!s) break; if (stops.length > 1 && s.id === stops[0].id && s.zone === stops[0].zone && s.y === stops[0].y) break; stops.push(s); }
    const problems = []; stops.forEach((s, i) => { const q = stops[i - 1]; if (q && (s.zone < q.zone || (s.zone === q.zone && s.zone && !s.sticky && !q.sticky && s.y < q.y - 14))) problems.push(`TAB jumps up: "${q.id}" then "${s.id}"`); if (!s.ring) problems.push(`NO RING "${s.id}"`); });
    if (stops.length < 5) problems.push(`TAB only reached ${stops.length} stops`); results.push({ w, name: `tab order: ${name}`, problems, stops: stops.length });
  }
  const tap = async (l) => { await l.scrollIntoViewIfNeeded(); await l.tap(); }; const see = (l) => l.waitFor({ state: "visible" }); const open = (u) => () => p.goto(BASE + u, { waitUntil: "load" });
  const card = p.locator("#bad-seed-card"), btn = (name, root = p) => root.getByRole("button", { name, exact: true }).first();

  await stop("home", open("/"), () => see(p.getByRole("link", { name: "Paste your own plants" })));
  await tabs("home page");
  const shop = p.locator(".hm-shop");
  await stop("shop-asks", () => tap(btn("Check this page", shop)), () => see(shop.getByText("Is this the plant?")));
  await stop("shop-pick-another", async () => { await tap(btn("Pick another", shop)); await shop.getByLabel("Type the plant's name").fill("ninebark"); }, () => see(shop.locator("li button").first()));
  await tabs("home page, picking another");
  await stop("shop-picked", () => tap(shop.locator("li button", { hasText: "Physocarpus capitatus" })), () => see(shop.getByText("Not on any list I check for California")));
  await stop("shop-yes", async () => { await tap(btn("Start over", shop)); await tap(btn("Yes, check it", shop)); }, () => see(shop.getByText("On California's noxious weed list")));
  await stop("shop-other-state", () => shop.locator("select").selectOption("PA"), () => see(shop.getByText("Banned from sale in Pennsylvania")));
  await stop("four-yes", () => tap(btn("Say yes to all four")), () => see(p.locator("#sample .hm-rows li").last().getByText("Not listed")));
  await stop("seed-found", async () => { await tap(p.locator(".hm-find")); await p.locator(".hm-find").fill("Cape-ivy"); }, () => see(p.locator(".hm-tell", { hasText: "Delairea odorata" })));
  await stop("cart-swapped", () => tap(btn("Fix my cart")), () => see(btn("Put it back")));
  await stop("own-list", () => tap(p.getByRole("link", { name: "Check my own list" })), () => see(btn("Check my plants")));
  await stop("answer", async () => { const f = p.locator("#my-list textarea[name=list]"); await f.tap(); await f.fill("Tree of heaven"); await tap(btn("Check my plants")); await p.waitForURL(/\/result/, { waitUntil: "load" }); }, () => see(p.getByText("Is this the plant?").first()));
  await tabs("the question");
  await stop("pick-another", () => tap(p.locator("summary", { hasText: "No, pick another" })), () => see(p.getByLabel("Type the plant's name")));
  await stop("say-yes", () => tap(btn("Yes, check it")), () => see(p.getByText("On California's noxious weed list").first()));
  await stop("fix-my-cart", () => tap(btn("Fix my cart")), () => see(p.getByRole("region", { name: "Your new list" })));
  await stop("report-draft", () => tap(p.locator("summary", { hasText: "Report this listing" }).first()), () => see(btn("Copy draft")));
  await tabs("answer with the report open");
  await stop("cant-tell", open("/result?state=PA&list=" + encodeURIComponent("Oriental bittersweet\nCalifornia poppy\nBarberry, Japanese")), () => see(p.getByText("You typed: California poppy")));
  await stop("plant-page", open("/plant/CYSC4"), () => see(p.getByText("USDA symbol").first()));
  await stop("demo-shop", open("/demo-shop"), () => see(p.getByRole("link", { name: /Tree of Heaven/ }).first()));
  await stop("card", async () => { await tap(p.getByRole("link", { name: /Tree of Heaven/ }).first()); await p.waitForURL(/tree-of-heaven/, { waitUntil: "load" }); }, () => see(card.getByText("Is this the plant?")));
  await stop("card-pick-another", () => tap(btn("No, pick another", card)), () => see(card.getByLabel("Type the plant's name")));
  await stop("card-yes", () => tap(btn("Yes, check it", card)), () => see(card.getByText("On California's noxious weed list").first()));
  if (w <= 600) await stop("card-open", () => tap(btn("Show more", card)), () => see(btn("Show less", card)));
  await stop("card-other-state", () => card.locator("#bad-seed-state").selectOption("PA"), () => see(card.getByText(/Banned from sale in Pennsylvania/).first()));
  await stop("card-fix", async () => { await card.locator("#bad-seed-state").selectOption("CA"); await tap(btn("Fix my cart", card)); }, () => see(btn("Copy swap", card)));
  await stop("card-report", () => tap(btn("Report this listing", card)), () => see(btn("Copy draft", card)));
  await tabs("shop page with the card open");
  await stop("audit", open("/audit"), () => see(p.getByRole("heading", { level: 1 })));
  await stop("audit-open", async () => { for (const s of await p.locator("main summary").all()) await tap(s); }, async () => {});
  await stop("data", open("/data"), () => see(p.getByRole("link", { name: /Download the listings/ })));
  await stop("method", open("/method"), () => see(p.getByRole("heading", { level: 1 })));
  await stop("extension", open("/extension"), () => see(p.getByRole("link", { name: /Download the extension/ })));
  await stop("download", async () => { const [d] = await Promise.all([p.waitForEvent("download"), tap(p.getByRole("link", { name: /Download the extension/ }))]); const size = fs.statSync(await d.path()).size; if (size < 1e5) throw new Error(`zip is only ${size} bytes`); }, async () => {});
  await tabs("extension page");
  lost = true; await stop("no-such-page", async () => { const r = await p.goto(BASE + "/no-such-page", { waitUntil: "load" }); if (r.status() !== 404) throw new Error(`status ${r.status()}, not 404`); }, () => see(p.getByRole("heading", { level: 1, name: "Nothing is planted here" })));
  results.push({ w, name: "whole walk", problems: [...errs.map((e) => `ERROR ${e}`), ...sent.map((u) => `SENT ${u}`)] }); await ctx.close();
}
const b = await chromium.launch(); const list = [...WIDTHS]; await Promise.all([0, 1, 2].map(async () => { while (list.length) await phone(b, list.shift()); })); await b.close();
results.sort((a, z) => a.w - z.w); fs.writeFileSync(`${out}/phone-flows.json`, JSON.stringify(results, null, 1));
for (const w of WIDTHS) { const rows = results.filter((r) => r.w === w), bad = rows.filter((r) => r.problems.length); console.log(`${w}px: ${rows.length - bad.length} of ${rows.length} stops clean`); }
const byProblem = new Map(); for (const r of results) for (const x of r.problems) for (const one of x.split(" ; ").map((t, i) => (i ? x.split(":")[0] + ": " + t : t))) { const k = `${r.name} | ${one}`; byProblem.set(k, [...(byProblem.get(k) ?? []), r.w]); }
for (const [k, ws] of byProblem) console.log(`  ${ws.join(",")}  ${k.slice(0, 220)}`);
process.exit(results.some((r) => r.problems.length) ? 1 : 0);
