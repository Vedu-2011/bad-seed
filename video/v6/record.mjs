/** Bad Seed v6 (same scenes as v5): records every screen from a LOCAL build. Adapted from the repo's video/record.mjs. node record.mjs <scene ...> */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

const DATA = join(homedir(), "Hackathons/_data/cracklehacks/video/v6");
const { chromium } = createRequire(join(homedir(), "Hackathons/CodeTheCure/package.json"))("playwright");
const REPO = join(homedir(), "Hackathons/_worktrees/badseed--reader-fix");
const EXT = join(REPO, "extension/dist");
const BASE = process.env.BASE ?? "http://localhost:3055";
const CLIPS = join(DATA, process.env.CLIPS ?? "clips");   // CLIPS=recheck: record again only to compare with the clips in the video
const PLAN = JSON.parse(readFileSync(join(DATA, "plan.json"), "utf8"));
const FPS = 30;
const VIEW = { width: 1280, height: 720 };
const DPR = 2.25;   // 2880x1620 frames, so a 1.5x zoom is still sharp at 1920x1080

// Scenes run SLOW times slower than the clip and the frame times are divided back, so a busy Mac still gets enough
// frames for smooth scrolls. All times in the scenes are clip times.
const SLOW = Number(process.env.SLOW ?? 3);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));   // real time
const sleep = (ms) => wait(ms * SLOW);                        // clip time
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sceneLen = (id) => PLAN.scenes.find((s) => s.id === id)?.length;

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
      transition: "transform ${0.45 * SLOW}s ease-out, opacity ${0.45 * SLOW}s ease-out" });
    document.documentElement.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = "scale(1.8)"; r.style.opacity = "0"; });
    setTimeout(() => r.remove(), ${600 * SLOW});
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
      this.frames.push({ file, t: f.metadata.timestamp, size: `${f.metadata.deviceWidth}x${f.metadata.deviceHeight}` });
      await this.cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    });
    await this.cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 2880, maxHeight: 1620, everyNthFrame: 1 });
    this.t0 = Date.now() / 1000;
  }
  /** Stop and write an mp4 of exactly `len` seconds (last frame held if the actions ended early). */
  async stop(len, vf = "scale=2880:1620:flags=lanczos") {
    const elapsed = (Date.now() / 1000 - this.t0) / SLOW;
    if (elapsed < len) await sleep((len - elapsed) * 1000 + 200);
    await this.cdp.send("Page.stopScreencast");
    await wait(200);
    if (this.frames.length === 0) throw new Error(`${this.name}: no frames captured`);
    // A frame from before a viewport resize has another size, and ffmpeg would squash every later frame to fit it.
    this.frames = this.frames.filter((f) => f.size === this.frames.at(-1).size);
    const t0 = this.frames[0].t;
    const lines = [];
    this.frames.forEach((f, i) => {
      const next = this.frames[i + 1]?.t ?? t0 + len * SLOW;
      const d = Math.max(0.001, (next - f.t) / SLOW);   // real gaps: rounding fast frames up to 1/FPS made the clip run late
      // Without "framerate 1000" ffmpeg reads each jpg as 25 fps and rounds every time to 40 ms.
      lines.push(`file '${f.file}'`, "option framerate 1000", `duration ${d.toFixed(4)}`);
    });
    lines.push(`file '${this.frames.at(-1).file}'`, "option framerate 1000");
    const list = join(this.dir, "list.txt");
    writeFileSync(list, lines.join("\n"));
    const out = join(CLIPS, `${this.name}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list,
      "-vf", `fps=${FPS},${vf},format=yuv420p`, "-t", String(len),
      "-threads", "2", "-c:v", "libx264", "-preset", "medium", "-crf", "16", out]);
    rmSync(this.dir, { recursive: true, force: true });
    console.log(`${this.name}: ${this.frames.length} frames → ${out} (${len.toFixed(2)}s)`);
  }
  /** Moves and scrolls are timed by the clock: on a busy Mac they take fewer steps instead of running late. */
  async moveTo(x, y, ms = 700) {
    const { x: x0, y: y0 } = this.pos;
    const t0 = Date.now();
    for (let k = 0; k < 1; ) {
      k = Math.min(1, (Date.now() - t0) / (ms * SLOW));
      await this.page.mouse.move(x0 + (x - x0) * ease(k), y0 + (y - y0) * ease(k));
      await wait(12);
    }
    this.pos = { x, y };
  }
  /** Wait until `sec` seconds into the clip, so an action lands on its caption. */
  async until(sec) { await wait(Math.max(0, (this.t0 + sec * SLOW) * 1000 - Date.now())); }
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
    await this.page.evaluate(([s, top, ms]) => new Promise((done) => {
      const el = s ? document.querySelector(s) : document.scrollingElement;
      const from = el.scrollTop, t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        el.scrollTop = from + (top - from) * (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
        if (k < 1) requestAnimationFrame(step); else done();
      };
      step();
    }), [selector, top, ms * SLOW]);
  }
  /** Point at the first element in the card whose own text starts with `text`. */
  async toText(text, ms, dx = 150) {
    const b = await this.page.locator("#bad-seed-card").getByText(text).first().boundingBox();
    await this.moveTo(b.x + Math.min(b.width / 2, dx), b.y + b.height * 0.75, ms);
  }
}


const CARD = "#bad-seed-card";
const YES = `${CARD} button:has-text("Yes, check it")`;
const cardTop = (page, text) => page.evaluate(([sel, t]) => {
  const c = document.querySelector(sel);
  const el = [...c.querySelectorAll("*")].find((e) => e.children.length < 3 && e.textContent.trim().startsWith(t));
  return el ? el.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop : null;
}, [CARD, text]);

/** A shop page. yes=true: "Yes, check it" is pressed before the camera starts (it was shown on camera in b-shop). */
async function shop(ctx, name, path, act, { yes = false, base = BASE } = {}) {
  const page = await ctx.newPage();
  await page.addInitScript(CURSOR_JS);
  await page.goto(base + path);
  await page.waitForSelector(CARD, { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  const r = new Recorder(page, name);
  await page.mouse.move(r.pos.x, r.pos.y);
  if (yes) { await page.locator(YES).click(); await page.waitForSelector("text=You said this is"); await page.mouse.move(r.pos.x, r.pos.y); await wait(800); }
  await r.start();
  await act(r, page);
  await r.stop(sceneLen(name));
  await page.close();
}

const SCENES = {
  "b-shop": async (ctx) => {
    const page = await ctx.newPage();
    await page.addInitScript(CURSOR_JS);
    await page.goto(BASE + "/demo-shop/tree-of-heaven");   // warm cache
    await page.waitForSelector(CARD, { timeout: 15000 });
    await page.goto(BASE + "/demo-shop");
    await page.waitForLoadState("networkidle");
    const r = new Recorder(page, "b-shop");
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.start();
    await r.until(5.9);
    await r.click('a:has-text("Tree of Heaven 5 Gal.")', 1000);
    await page.waitForURL("**/demo-shop/tree-of-heaven");
    await page.waitForSelector(YES);
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.until(8.3);
    await r.toText("Is this the plant?", 900);
    await r.until(10.0);
    await r.click(YES, 600);
    await page.waitForSelector("text=You said this is");
    await r.until(12.4);
    await r.toText("Tree of heaven (Ailanthus", 900);
    await r.until(16.4);
    await r.toText("On California's noxious weed list", 900);
    await r.until(20.2);
    await r.moveTo(1040, 262, 700);
    await r.until(21.6);
    await r.moveTo(1040, 352, 700);
    await r.until(23.8);
    await r.click("#bad-seed-state", 900);
    await r.until(25.5);
    await page.selectOption("#bad-seed-state", "PA");
    await r.until(27.4);
    await r.toText("Banned from sale in Pennsylvania", 900);
    await r.until(29.3);
    await r.toText("The state says", 700);
    await r.stop(sceneLen("b-shop"));
    await page.close();
  },
  "c-advice": (ctx) => shop(ctx, "c-advice", "/demo-shop/butterfly-bush", async (r, page) => {
    await r.until(0.5);
    await r.click(YES, 900);
    await page.waitForSelector("text=You said this is");
    await r.until(4.0);
    await r.toText("On California's invasive plant watch list", 1000);
  }),
  "d-fix": (ctx) => shop(ctx, "d-fix", "/demo-shop/tree-of-heaven", async (r, page) => {
    await r.until(0.3);
    await r.click(`${CARD} button:has-text("Fix my cart")`, 900);
    await r.until(2.6);
    const p = await cardTop(page, "Plant one of these");
    await r.scroll(CARD, Math.max(0, p - 250), 1300);
    await r.until(4.6);
    await r.moveTo(1000, 330, 800);
    await r.until(9.0);
    const y = await cardTop(page, "After you cut");
    await r.scroll(CARD, Math.max(0, y - 120), 2000);
    await r.until(12.5);
    await r.toText("Dr. Cynthia Huebner", 900);
    await r.until(17.2);
    await r.toText("The wood from the tree", 800);
  }, { yes: true }),
  // The draft prints the page's own address, so this one page is served as https://bad-seed.vercel.app from the LOCAL build.
  // Every request is answered by localhost; the browser itself can't reach any other host (see --host-resolver-rules).
  "e-report": async (ctx) => {
    await ctx.route("https://bad-seed.vercel.app/**", async (route) => {
      const u = new URL(route.request().url());
      await route.fulfill({ response: await route.fetch({ url: BASE + u.pathname + u.search }) });
    });
    await shop(ctx, "e-report", "/demo-shop/tree-of-heaven", async (r, page) => {
      await r.until(0.3);
      await r.click(`${CARD} button:has-text("Report this listing")`, 900);
      await r.until(2.2);
      const y = await cardTop(page, "Message");
      const s = await page.evaluate((c) => { const t = document.querySelector(c + " textarea"); return t ? [t.value, t.clientHeight, t.scrollHeight] : null; }, CARD);
      console.log("draft:", JSON.stringify(s));
      await r.scroll(CARD, Math.max(0, (y ?? 700) - 90), 1200);
      await r.until(5.2);
      await r.moveToEl(`${CARD} :is(a,button):has-text("Open in my email app")`, 900);   // hover only, never clicked
    }, { yes: true, base: "https://bad-seed.vercel.app" });
  },
  "f-canttell": (ctx) => shop(ctx, "f-canttell", "/demo-shop/mystery-vine", async (r, page) => {
    await r.until(0.6);
    await r.toText("Can't tell", 900, 60);
    await r.until(2.9);
    await r.click(`${CARD} input`, 600);
    await page.keyboard.type("tree of heaven", { delay: 75 * SLOW });
    await r.until(5.2);
    await r.click(`${CARD} button:has-text("Check this name")`, 500);
    await page.waitForSelector("text=You picked");
    await r.until(6.9);
    await r.toText("You picked", 700);
  }),
  "h-audit": async (ctx) => {
    const page = await ctx.newPage();
    await page.addInitScript(CURSOR_JS);
    await page.goto(BASE + "/audit");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => scrollTo(0, 0));
    const r = new Recorder(page, "h-audit");
    const FOLD = 'summary:has-text("What this does and doesn")';
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.start();
    await r.until(0.8);
    await r.moveTo(620, 175, 1000);
    await r.until(3.0);
    const lead = await r.box("h1 ~ p.lead");
    await r.scroll(null, lead.y - 250, 900);
    const now = await r.box("h1 ~ p.lead");
    const line = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("h1 ~ p.lead")).lineHeight));
    const lines = Math.round(now.height / line);
    await r.until(4.6);
    for (let i = 0; i < lines; i++) {
      const y = now.y + line * (i + 0.75), last = i === lines - 1;
      await r.moveTo(now.x + 20, y, 250);
      await r.moveTo(now.x + (last ? 150 : 830), y, last ? 500 : 1500);
    }
    await r.until(12.6);
    await r.click(FOLD, 400);
    await sleep(300);
    const fold = await r.box(FOLD);
    await r.scroll(null, (await page.evaluate(() => scrollY)) + fold.y - 300, 900);
    await r.stop(sceneLen("h-audit"));
    await page.close();
  },
  // The home page and its paste box. Works for any home page that keeps the paste box (#list and its form).
  "x-home": async (ctx) => {
    const page = await ctx.newPage();
    await page.addInitScript(CURSOR_JS);
    await page.goto(BASE + "/result?state=CA&list=Scotch+broom");   // warm
    await page.goto(BASE + "/#my-list");   // the box is already open, below the first screen, so pressing the button makes no jump of its own. Not "networkidle": the page's own warm-up call to /result can stay open
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].filter((i) => i.loading !== "lazy").map((i) => i.decode().catch(() => {}))); }); await wait(2500);
    // The page's own smooth scroll would run in real time (3x too fast in the clip), so the button's scroll is left to the recorder.
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.getElementById("my-list").scrollIntoView = () => {}; document.activeElement?.blur(); scrollTo(0, 0); }); await wait(600);
    const r = new Recorder(page, "x-home");
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.start();
    await r.until(0.9);
    await r.click('a[href="#my-list"]', 800);
    const y = await page.evaluate(() => document.getElementById("list").closest("form").getBoundingClientRect().top + scrollY - 110);
    await r.until(2.1);
    await r.scroll(null, y, 1200);
    await r.click("#list", 600);
    await page.keyboard.type("Scotch broom 1 Gal.\nCalifornia poppy", { delay: 40 * SLOW });
    await r.until(6.4);
    await r.click('form:has(#list) button[type="submit"]', 600);
    await page.waitForURL("**/result?**");
    await page.waitForSelector("text=Is this the plant?");
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.until(8.6);
    const q = await r.box("text=Is this the plant?");
    await r.scroll(null, Math.max(0, q.y + (await page.evaluate(() => scrollY)) - 260), 900);
    const n = await r.box("text=Is this the plant?");
    await r.moveTo(n.x + 140, n.y + 24, 700);
    await r.stop(sceneLen("x-home"));
    await page.close();
  },
  "i-lists": async (ctx) => {
    const page = await ctx.newPage();
    await page.addInitScript(CURSOR_JS);
    await page.goto(BASE + "/extension");
    await page.waitForLoadState("networkidle");
    const top = await page.evaluate(() => {
      const h = [...document.querySelectorAll("h2")].find((e) => e.textContent.trim() === "Privacy");
      return Math.min(h.getBoundingClientRect().top + scrollY - 150, document.documentElement.scrollHeight - innerHeight);
    });
    const r = new Recorder(page, "i-lists");
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.start();
    await r.until(1.2);
    await r.scroll(null, top, 1800);
    await r.until(3.6);
    const note = await r.box('p.note:has-text("Lists: the federal")');
    await r.moveTo(note.x + 60, note.y + 20, 900);
    await r.moveTo(note.x + 660, note.y + 20, 2800);
    await r.stop(sceneLen("i-lists"));
    await page.close();
  },
};

/** The real popup.html from the built extension, drawn at 3x so its text is sharp when shown big. */
async function popup() {
  const profile = join(DATA, "tmp/profile-popup");
  mkdirSync(profile, { recursive: true });
  const ctx = await chromium.launchPersistentContext(profile, { headless: true, channel: "chromium", viewport: { width: 360, height: 400 },
    deviceScaleFactor: 3, args: [...ARGS, "--force-device-scale-factor=3", `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  try {
    const p = await ctx.newPage();
    await p.goto("chrome://extensions"); await wait(1500);
    const id = await p.evaluate(() => new Promise((res) => chrome.management.getAll((a) => res(a.find((x) => x.name === "Bad Seed")?.id ?? null))));
    if (!id) throw new Error("extension did not load");
    const page = await ctx.newPage();
    await page.addInitScript(CURSOR_JS);
    await page.goto(`chrome-extension://${id}/popup.html`);
    await page.waitForLoadState("load"); await wait(500);
    const h = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().bottom));
    const w = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().right));
    console.log("popup", w, h, (await page.innerText("body")).replace(/\s+/g, " ").slice(0, 900));
    await page.setViewportSize({ width: Math.min(360, w), height: Math.min(h, 420) }); await wait(600);
    const r = new Recorder(page, "j-popup");
    r.pos = { x: 300, y: 20 };
    await page.mouse.move(300, 20);
    await r.start();
    await r.until(0.5); await r.moveToEl("select", 900);
    await r.until(3.0); await r.moveToEl('button:has-text("Check this page")', 900);
    await r.until(5.0);
    const n = page.getByText(/sent anywhere|sends nothing|nothing is sent/i).last();
    const b = await n.boundingBox(); if (b) await r.moveTo(b.x + 150, b.y + b.height * 0.8, 900);
    await r.stop(sceneLen("j-popup"), "crop=900:852:0:0");
  } finally { await ctx.close(); }
}

const ARGS = ["--mute-audio", "--hide-scrollbars", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost"];
mkdirSync(CLIPS, { recursive: true });
for (const n of process.argv.slice(2)) {
  if (n === "j-popup") { await popup(); continue; }
  const b = await chromium.launch({ args: [...ARGS, `--force-device-scale-factor=${DPR}`] });
  const ctx = await b.newContext({ viewport: VIEW, deviceScaleFactor: DPR });
  try { await SCENES[n](ctx); } finally { await b.close(); }
}
