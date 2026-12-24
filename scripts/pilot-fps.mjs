// Frames per second while the home page scrolls, at 2x pixels (like a Retina laptop), with the GPU on.
// Runs on a blank page first (the most this headless browser gives on this machine), then the home page as is, then with the CPU slowed 4x.
// usage: PW=<folder with playwright in node_modules> node scripts/pilot-fps.mjs [http://localhost:3072] [seconds=8]
import { createRequire } from "node:module";
import path from "node:path";
const { chromium } = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"))("playwright");
const base = process.argv[2] ?? "http://localhost:3072", SECONDS = Number(process.argv[3] ?? 8);
// Headless on a busy Mac caps the frame rate far below 60 even on a blank page, so it also reports the page's own work per frame:
// main-thread time (style + layout + script, from the browser's counters) and long animation frames (over 50 ms).
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
const run = async (slow) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.speechSynthesis = { speak() {}, cancel() {}, getVoices() { return []; } }; });
  const cdp = await ctx.newCDPSession(page);
  if (slow) await cdp.send("Emulation.setCPUThrottlingRate", { rate: slow });
  await page.goto(base, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await cdp.send("Performance.enable");
  const m0 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  await page.evaluate(() => { window.__loaf = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 50) window.__loaf++; }).observe({ type: "long-animation-frame" }); });
  // scroll from inside the page, one step per frame, so Playwright's own round trips don't count as dropped frames
  const f = await page.evaluate((ms) => new Promise((done) => {
    const total = document.documentElement.scrollHeight - innerHeight, f = []; let t0;
    const tick = (t) => { t0 ??= t; f.push(t); scrollTo(0, Math.min(total, (total * (t - t0)) / ms)); if (t - t0 < ms) requestAnimationFrame(tick); else done(f); };
    requestAnimationFrame(tick);
  }), SECONDS * 1000);
  const gaps = f.slice(1).map((t, i) => t - f[i]).sort((a, b) => a - b);
  const fps = (gaps.length / ((f.at(-1) - f[0]) / 1000));
  const p95 = gaps[Math.floor(gaps.length * 0.95)], long = gaps.filter((g) => g > 33).length;
  const m1 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const ms = (k) => (m1[k] - m0[k]) * 1000, work = ms("RecalcStyleDuration") + ms("LayoutDuration") + ms("ScriptDuration");
  const longFrames = await page.evaluate(() => window.__loaf);
  await ctx.close();
  return { cpu: slow ? `${slow}x slower` : "as is", fps: Number(fps.toFixed(1)), p95FrameMs: Number(p95.toFixed(1)), framesOver33ms: long, frames: gaps.length,
    styleLayoutScriptMs: Math.round(work), perFrameMs: Number((work / gaps.length).toFixed(2)), layouts: m1.LayoutCount - m0.LayoutCount, longAnimationFrames: longFrames };
};
const blank = async () => { const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); await p.goto("about:blank");
  const fps = await p.evaluate(() => new Promise((r) => { const f = []; const t = (x) => { f.push(x); if (f.length < 240) requestAnimationFrame(t); else r(239000 / (f.at(-1) - f[0])); }; requestAnimationFrame(t); }));
  await p.close(); return { page: "about:blank (what this headless browser can do at all)", fps: Number(fps.toFixed(1)) }; };
const out = [await blank(), await run(0), await run(4)];
await browser.close();
console.log(JSON.stringify(out, null, 1));
