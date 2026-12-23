/**
 * Bad Seed video: records every live shot in docs/story/VIDEO.md (v2) as real screen footage.
 *   node video/record.mjs [scene ...]      (server must be up: npx next start -p 3056)
 * Viewport 1280x720 at DPR 1.5 → 1920x1080 frames (a 150% zoom, so text reads on a phone).
 * Frames come from Chrome's own screencast (CDP), each with its timestamp, so the clip plays at real speed.
 * Output: ~/Hackathons/_data/cracklehacks/video/clips/<scene>.mp4 (30 fps, no audio).
 *
 * How the extension shows up: the demo shop pages run public/bad-seed-content.js, which `npm run ext:build`
 * copies from extension/dist/content.js (the exact file the extension injects). Playwright can't click Chrome's
 * toolbar button, so the shop-page card is that file running on the page. The popup in s10 is the real
 * popup.html from the built extension, loaded unpacked in Playwright's Chromium (headless, never Google Chrome).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DATA = join(homedir(), "Hackathons/_data/cracklehacks/video");
const { chromium } = await import(join(DATA, "node/node_modules/playwright-core/index.mjs"));
const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXT = join(REPO, "extension/dist");
const BASE = process.env.BASE ?? "http://localhost:3056";
const CLIPS = join(DATA, "clips");
const PLAN = JSON.parse(readFileSync(join(DATA, "plan.json"), "utf8"));
const FPS = 30;
const VIEW = { width: 1280, height: 720 };
const DPR = 1.5;
const POPUP_ZOOM = 2.6;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sceneLen = (id) => PLAN.scenes.find((s) => s.id === id)?.length ?? 10;

// A drawn cursor: headless Chromium paints none, and a click with no cursor looks like magic.
const CURSOR_JS = `
addEventListener("DOMContentLoaded", () => {
  const c = document.createElement("div");
  c.id = "__vid_cursor";
  c.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M2 2 L2 24 L8 18.5 L12.5 28 L16.5 26.2 L12 17 L20 17 Z" fill="#111" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
  Object.assign(c.style, { position: "fixed", left: "0", top: "0", zIndex: "2147483647", pointerEvents: "none",
    transform: "translate(" + (window.__cx ?? -50) + "px," + (window.__cy ?? -50) + "px)", transition: "none" });
  document.documentElement.appendChild(c);
  // Under CSS zoom (the popup shot) a fixed element's px are zoomed too, so divide the mouse position back.
  const z = () => parseFloat(document.documentElement.style.zoom || "1");
  addEventListener("mousemove", (e) => { c.style.transform = "translate(" + e.clientX / z() + "px," + e.clientY / z() + "px)"; }, true);
  addEventListener("mousedown", (e) => {
    const r = document.createElement("div");
    Object.assign(r.style, { position: "fixed", left: e.clientX - 18 + "px", top: e.clientY - 18 + "px", width: "36px", height: "36px",
      borderRadius: "50%", background: "rgba(242,194,48,.55)", zIndex: "2147483646", pointerEvents: "none",
      transition: "transform .45s ease-out, opacity .45s ease-out" });
    document.documentElement.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = "scale(1.8)"; r.style.opacity = "0"; });
    setTimeout(() => r.remove(), 600);
  }, true);
});`;

class Recorder {
  constructor(page, name) { this.page = page; this.name = name; this.frames = []; this.pos = { x: 640, y: 420 }; }
  async start() {
    this.dir = join(CLIPS, `_frames-${this.name}`);
    rmSync(this.dir, { recursive: true, force: true });
    mkdirSync(this.dir, { recursive: true });
    this.cdp = await this.page.context().newCDPSession(this.page);
    this.cdp.on("Page.screencastFrame", async (f) => {
      const file = join(this.dir, `${String(this.frames.length).padStart(5, "0")}.jpg`);
      writeFileSync(file, Buffer.from(f.data, "base64"));
      this.frames.push({ file, t: f.metadata.timestamp });
      await this.cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    });
    await this.cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
    this.t0 = Date.now() / 1000;
  }
  /** Stop and write an mp4 of exactly `len` seconds (last frame held if the actions ended early). */
  async stop(len, vf = "scale=1920:1080:flags=lanczos") {
    const elapsed = Date.now() / 1000 - this.t0;
    if (elapsed < len) await sleep((len - elapsed) * 1000 + 200);
    await this.cdp.send("Page.stopScreencast");
    await sleep(200);
    if (this.frames.length === 0) throw new Error(`${this.name}: no frames captured`);
    const t0 = this.frames[0].t;
    const lines = [];
    this.frames.forEach((f, i) => {
      const next = this.frames[i + 1]?.t ?? t0 + len;
      const d = Math.max(1 / FPS, next - f.t);
      lines.push(`file '${f.file}'`, `duration ${d.toFixed(4)}`);
    });
    lines.push(`file '${this.frames.at(-1).file}'`);
    const list = join(this.dir, "list.txt");
    writeFileSync(list, lines.join("\n"));
    const out = join(CLIPS, `${this.name}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list,
      "-vf", `fps=${FPS},${vf},format=yuv420p`, "-t", String(len),
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", out]);
    rmSync(this.dir, { recursive: true, force: true });
    console.log(`${this.name}: ${this.frames.length} frames → ${out} (${len.toFixed(2)}s)`);
  }
  async moveTo(x, y, ms = 700) {
    const { x: x0, y: y0 } = this.pos;
    const steps = Math.max(8, Math.round(ms / 16));
    for (let i = 1; i <= steps; i++) {
      const k = ease(i / steps);
      await this.page.mouse.move(x0 + (x - x0) * k, y0 + (y - y0) * k);
      await sleep(ms / steps);
    }
    this.pos = { x, y };
  }
  async box(selector) {
    const b = await this.page.locator(selector).first().boundingBox();
    if (!b) throw new Error(`${this.name}: ${selector} not visible`);
    return b;
  }
  async moveToEl(selector, ms) {
    const b = await this.box(selector);
    await this.moveTo(b.x + Math.min(b.width / 2, 60), b.y + b.height / 2, ms);
  }
  async click(selector, ms = 700) {
    await this.moveToEl(selector, ms);
    await sleep(180);
    await this.page.mouse.down();
    await sleep(90);
    await this.page.mouse.up();
  }
  /** Smoothly scroll an element (or the page when selector is null) to `top` over `ms`. */
  async scroll(selector, top, ms = 1400) {
    const from = await this.page.evaluate((s) => (s ? document.querySelector(s).scrollTop : scrollY), selector);
    const steps = Math.round(ms / 16);
    for (let i = 1; i <= steps; i++) {
      const y = from + (top - from) * ease(i / steps);
      await this.page.evaluate(([s, v]) => (s ? (document.querySelector(s).scrollTop = v) : scrollTo(0, v)), [selector, y]);
      await sleep(ms / steps);
    }
  }
}

const CARD = "#bad-seed-card";
const cardTop = (page, text) => page.evaluate(([sel, t]) => {
  const c = document.querySelector(sel);
  const el = [...c.querySelectorAll("*")].find((e) => e.children.length < 3 && e.textContent.trim().startsWith(t));
  return el ? el.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop : null;
}, [CARD, text]);

/** fromList: start on the demo shop list and click this product link, so the card pops up live on camera. */
async function shopScene(ctx, name, path, act, fromList = null) {
  const page = await ctx.newPage();
  await page.addInitScript(CURSOR_JS);
  await page.goto(BASE + path);                            // warm cache: fonts, bundle, plant data
  await page.waitForSelector(CARD, { timeout: 15000 });
  await page.goto(BASE + "/demo-shop");
  await page.waitForLoadState("networkidle");
  const r = new Recorder(page, name);
  if (fromList) {
    await page.mouse.move(r.pos.x, r.pos.y);
    // The demo list uses Next.js links (no page load), and content.js runs once per page load, like on a real shop.
    // So the click does a normal full page load, which is what a shop's product link does.
    await page.evaluate(() => document.addEventListener("click", (e) => {
      const a = e.target.closest("a"); if (a) { e.preventDefault(); e.stopPropagation(); location.href = a.href; }
    }, true));
    await r.start();
    await sleep(1300);
    await r.click(`a:has-text("${fromList}")`, 1000);
    await page.waitForURL("**" + path);
  } else {
    await r.start();
    await page.goto(BASE + path);
  }
  await page.waitForSelector(CARD, { timeout: 15000 });
  await page.mouse.move(r.pos.x, r.pos.y);
  await act(r, page);
  await r.stop(sceneLen(name));
  await page.close();
}

const SCENES = {
  // 0:10 — the card appears on the demo shop page by itself, then the cursor reads down the list rows.
  "s2-flag": (ctx) => shopScene(ctx, "s2-flag", "/demo-shop/tree-of-heaven", async (r) => {
    await sleep(1800);
    await r.moveTo(1010, 242, 1200);   // the red chip
    await sleep(4200);
    await r.moveTo(1040, 360, 1000);   // CDFA row
    await sleep(3800);
    await r.moveTo(1040, 456, 900);    // Cal-IPC row
  }, "Tree of Heaven 5 Gal."),
  // 0:30 — switch the state to Pennsylvania: the verdict and the quoted law change.
  "s3-state": (ctx) => shopScene(ctx, "s3-state", "/demo-shop/tree-of-heaven", async (r, page) => {
    await sleep(500);
    await r.click("#bad-seed-state", 900);
    await sleep(350);
    await page.selectOption("#bad-seed-state", "PA");
    await sleep(900);
    await r.moveTo(1010, 250, 900);
  }),
  "s4-advice": (ctx) => shopScene(ctx, "s4-advice", "/demo-shop/butterfly-bush", async (r) => {
    await sleep(2200);
    await r.moveTo(1010, 250, 1100);
  }),
  // 0:50 — Fix my cart, then scroll the card down to Dr. Huebner's note and quote.
  "s5-fix": (ctx) => shopScene(ctx, "s5-fix", "/demo-shop/tree-of-heaven", async (r, page) => {
    await sleep(700);
    await r.click(`${CARD} button:has-text("Fix my cart")`, 900);
    await sleep(4200);
    await r.moveTo(1000, 640, 800);
    const y = await cardTop(page, "After you cut");
    await r.scroll(CARD, Math.max(0, (y ?? 590) - 120), 2200);
    await sleep(3500);
    await r.moveTo(1060, 470, 900);
  }),
  // 1:12 — Report this listing: the draft to the state's plant office. Hover "Open in my email app", never click it.
  "s6-report": (ctx) => shopScene(ctx, "s6-report", "/demo-shop/tree-of-heaven", async (r, page) => {
    await sleep(400);
    await r.click(`${CARD} button:has-text("Report this listing")`, 900);
    await sleep(2500);
    const btn = page.locator(`${CARD} :is(a,button):has-text("Open in my email app")`).first();
    await btn.scrollIntoViewIfNeeded().catch(() => {});
    const y = await cardTop(page, "Open in my email app");
    if (y != null) await r.scroll(CARD, Math.max(0, y - 420), 1800);
    await sleep(600);
    await r.moveToEl(`${CARD} :is(a,button):has-text("Open in my email app")`, 900);
  }),
  "s7-canttell": (ctx) => shopScene(ctx, "s7-canttell", "/demo-shop/mystery-vine", async (r) => {
    await sleep(1800);
    await r.moveTo(1010, 250, 1000);
  }),
  // 1:47 — the shop audit sentence and its source line.
  "s9-audit": async (ctx) => {
    const page = await ctx.newPage();
    await page.addInitScript(CURSOR_JS);
    await page.goto(BASE + "/audit");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => scrollTo(0, 0));
    const r = new Recorder(page, "s9-audit");
    await r.start();
    await page.mouse.move(r.pos.x, r.pos.y);
    await sleep(800);
    await r.moveTo(260, 228, 1000);
    for (const y of [228, 262, 297, 331]) { await r.moveTo(1000, y, 2600); await r.moveTo(270, y + 34, 500); }
    await r.moveTo(520, 395, 900);      // source line
    await sleep(2500);
    await r.scroll(null, 330, 1800);    // what this does and doesn't show
    await r.stop(sceneLen("s9-audit"));
    await page.close();
  },
  // 2:07 — first half: the /extension page, down to Privacy and "the federal noxious weed list plus 43 states".
  // (Not /method: its Sources line counts 45 states, because KY and LA have seed-law rows only; NUMBERS N9 says 43.)
  "s10-ext": async (ctx) => {
    const page = await ctx.newPage();
    await page.addInitScript(CURSOR_JS);
    await page.goto(BASE + "/extension");
    await page.waitForLoadState("networkidle");
    const top = await page.evaluate(() => {
      const h = [...document.querySelectorAll("h2")].find((e) => e.textContent.trim() === "Privacy");
      return Math.min(h.getBoundingClientRect().top + scrollY - 150, document.documentElement.scrollHeight - innerHeight);
    });
    const r = new Recorder(page, "s10-ext");
    await r.start();
    await page.mouse.move(r.pos.x, r.pos.y);
    await sleep(1500);
    await r.scroll(null, top, 2000);
    await sleep(500);
    await r.moveTo(560, 455, 1000);
    await sleep(1800);
    await r.moveTo(900, 505, 1400);
    await r.stop(10.3);
    await page.close();
  },
  "s10-popup": async (ctx) => {
    const id = await extensionId(ctx);
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 360, height: 600 });
    await page.addInitScript(CURSOR_JS);
    await page.goto(`chrome-extension://${id}/popup.html`);
    await page.waitForLoadState("load");
    // CSS zoom keeps the popup text sharp when it is shown big over the shop page.
    await page.setViewportSize({ width: 200, height: 200 });
    const size = await page.evaluate((z) => { document.documentElement.style.zoom = String(z);
      const d = document.documentElement; return { w: d.scrollWidth, h: d.scrollHeight, z }; }, POPUP_ZOOM);
    await page.setViewportSize({ width: Math.min(1200, size.w), height: Math.min(1000, size.h) });
    writeFileSync(join(CLIPS, "s10-popup.json"), JSON.stringify(size));
    const r = new Recorder(page, "s10-popup");
    r.pos = { x: size.w - 30, y: 20 };
    await r.start();
    await page.mouse.move(r.pos.x, r.pos.y);
    // Fixed points in the zoomed popup (CSS zoom makes element boxes and mouse coordinates disagree), measured at zoom 1.35.
    const k = POPUP_ZOOM / 1.35;
    await sleep(900);
    await r.moveTo(180 * k, 140 * k, 1100);     // the state picker
    await sleep(2200);
    await r.moveTo(220 * k, 198 * k, 900);      // "Check this page" (hover only)
    await sleep(1300);
    await r.moveTo(160 * k, 276 * k, 1000);     // the privacy line
    await r.stop(10.8, "scale=trunc(iw/2)*2:trunc(ih/2)*2");
    await page.close();
  },
};

async function extensionId(ctx) {
  const p = await ctx.newPage();
  await p.goto("chrome://extensions");
  await sleep(600);
  const id = await p.evaluate(() => new Promise((res) => chrome.management.getAll((a) => res(a.find((x) => x.name === "Bad Seed")?.id ?? null))));
  await p.close();
  if (!id) throw new Error("Bad Seed extension did not load from extension/dist (run npm run ext:build)");
  return id;
}

async function main() {
  mkdirSync(CLIPS, { recursive: true });
  const want = process.argv.slice(2);
  const names = want.length ? want : Object.keys(SCENES);
  const profile = join(DATA, ".chromium-profile");
  rmSync(profile, { recursive: true, force: true });
  // Playwright's own Chromium, headless (never the Google Chrome app), with the built extension loaded.
  const ctx = await chromium.launchPersistentContext(profile, {
    headless: true, channel: "chromium", viewport: VIEW, deviceScaleFactor: DPR,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, "--hide-scrollbars"],
  });
  try {
    for (const n of names) {
      if (!SCENES[n]) throw new Error(`unknown scene ${n}; have: ${Object.keys(SCENES).join(", ")}`);
      await SCENES[n](ctx);
    }
  } finally {
    await ctx.close();
    rmSync(profile, { recursive: true, force: true });
  }
}

await main();
