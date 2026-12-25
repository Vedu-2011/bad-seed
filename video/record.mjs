/**
 * Bad Seed video: records every live shot in docs/story/VIDEO.md (v2) as real screen footage.
 *   BASE=https://bad-seed.vercel.app node video/record.mjs [scene ...]
 * Without BASE it uses a local server (npx next start -p 3056), but then the report draft shows a localhost link.
 * Run node video/plan.mjs first: clip lengths and line starts come from its plan.json.
 * TAG=-v2 writes <scene>-v2.mp4, so a new take never replaces the old clip.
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
const TAG = process.env.TAG ?? "";
const PLAN = JSON.parse(readFileSync(join(DATA, "plan.json"), "utf8"));
const FPS = 30;
const VIEW = { width: 1280, height: 720 };
const DPR = 1.5;
const POPUP_ZOOM = 2.6;

// Scenes run SLOW times slower than the clip and the frame times are divided back, so a busy Mac still gets enough
// frames for smooth scrolls. All times in the scenes are clip times.
const SLOW = Number(process.env.SLOW ?? 3);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));   // real time
const sleep = (ms) => wait(ms * SLOW);                        // clip time
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sceneLen = (id) => PLAN.scenes.find((s) => s.id === id)?.length ?? 10;
/** Seconds into its own scene when spoken line n starts, so the cursor follows his real voice. */
const lineAt = (n) => PLAN.scenes.flatMap((s) => s.lines).find((l) => l.n === n).start;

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
    this.dir = join(CLIPS, `_frames-${this.name}${TAG}`);
    rmSync(this.dir, { recursive: true, force: true });
    mkdirSync(this.dir, { recursive: true });
    this.cdp = await this.page.context().newCDPSession(this.page);
    this.cdp.on("Page.screencastFrame", async (f) => {
      const file = join(this.dir, `${String(this.frames.length).padStart(5, "0")}.jpg`);
      writeFileSync(file, Buffer.from(f.data, "base64"));
      this.frames.push({ file, t: f.metadata.timestamp, size: `${f.metadata.deviceWidth}x${f.metadata.deviceHeight}` });
      await this.cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    });
    await this.cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
    this.t0 = Date.now() / 1000;
  }
  /** Stop and write an mp4 of exactly `len` seconds (last frame held if the actions ended early). */
  async stop(len, vf = "scale=1920:1080:flags=lanczos") {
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
    const out = join(CLIPS, `${this.name}${TAG}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list,
      "-vf", `fps=${FPS},${vf},format=yuv420p`, "-t", String(len),
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", out]);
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
  /** Point at the verdict chip in the card (its height changes with the text, so read it from the page). */
  async toChip(ms) {
    const b = await this.box(`${CARD} > div[style*="inline-block"]`);
    await this.moveTo(b.x + Math.min(b.width / 2, 150), b.y + b.height * 0.7, ms);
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
  const r = new Recorder(page, name);
  if (fromList) {
    await page.goto(BASE + "/demo-shop");
    await page.waitForLoadState("networkidle");
    r.pos = { x: 960, y: 440 };   // on the Tree of Heaven picture: the 457 panel (compose.py) must not hide the cursor
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.start();
    await sleep(1300);
    await r.click(`a:has-text("${fromList}")`, 1000);
    await page.waitForURL("**" + path);
  } else {
    // already on the plant page: starting on the list made it flash for a few frames at every cut
    await page.waitForLoadState("networkidle");
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.start();
  }
  await page.waitForSelector(CARD, { timeout: 15000 });
  await page.mouse.move(r.pos.x, r.pos.y);
  await act(r, page);
  await r.stop(sceneLen(name));
  await page.close();
}

const HOME_LEN = 3.8;   // splice_open.py shows the first 3.6 s

const SCENES = {
  // 0:00 in v4: the live home page under line 1, the cursor going to the red flag. Not in plan.json, because it goes on
  // top of the finished v3 (video/splice_open.py) and the voice and captions stay as they are.
  // 1600 wide, so the headline, the page's own 457 line and the flag card all fit above the caption.
  // The home page keeps a request open, so it never reaches "networkidle".
  "s1-home": async (ctx) => {
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.addInitScript(CURSOR_JS);
    await page.goto(BASE + "/", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => scrollTo(0, 17));   // puts the whole yellow button behind the caption box
    await wait(2000);
    const r = new Recorder(page, "s1-home");
    r.pos = { x: 720, y: 560 };
    await page.mouse.move(r.pos.x, r.pos.y);
    await wait(300);
    await r.start();
    await r.until(1.1);
    await r.moveTo(1205, 393, 1300);   // under the red flag, in the empty part of the card, so no word is covered
    await r.stop(HOME_LEN);
    await page.close();
  },
  // 0:10 — the card appears on the demo shop page by itself, then the cursor reads down the list rows.
  "s2-flag": (ctx) => shopScene(ctx, "s2-flag", "/demo-shop/tree-of-heaven", async (r) => {
    // The points were picked when the card's top sat at y 131; the card grows upward when its words or buttons do.
    const up = 131 - (await r.box(CARD)).y;
    await r.until(lineAt(3) + 0.2);
    await r.moveTo(985, 160 - up, 1000);    // "Bad Seed" at the top of the card
    await r.until(lineAt(4) - 0.1);
    await r.moveTo(1110, 212 - up, 700);    // the plant's name
    await r.until(lineAt(5) + 0.4);
    await r.toChip(800);               // the red chip
    await r.until(lineAt(5) + 2.4);
    await r.moveTo(1040, 360 - up, 900);    // CDFA row
    await r.until(lineAt(6) + 0.8);
    await r.moveTo(1040, 456 - up, 900);    // Cal-IPC row
  }, "Tree of Heaven 5 Gal."),
  // 0:30 — switch the state to Pennsylvania: the verdict and the quoted law change.
  "s3-state": (ctx) => shopScene(ctx, "s3-state", "/demo-shop/tree-of-heaven", async (r, page) => {
    await sleep(500);
    await r.click("#bad-seed-state", 900);
    await r.until(lineAt(8) + 0.9);    // "Pennsylvania"
    await page.selectOption("#bad-seed-state", "PA");
    await r.until(lineAt(8) + 2.4);    // "banned from sale"
    await r.toChip(900);
  }),
  "s4-advice": (ctx) => shopScene(ctx, "s4-advice", "/demo-shop/butterfly-bush", async (r) => {
    await r.until(lineAt(10) + 0.4);
    await r.toChip(1100);
  }),
  // 0:50 — Fix my cart, then scroll the card down to Dr. Huebner's note and quote.
  "s5-fix": (ctx) => shopScene(ctx, "s5-fix", "/demo-shop/tree-of-heaven", async (r, page) => {
    await sleep(500);
    await r.click(`${CARD} button:has-text("Fix my cart")`, 900);
    await r.until(lineAt(13) - 0.7);
    await r.moveTo(1000, 640, 800);
    const y = await cardTop(page, "After you cut");
    await r.scroll(CARD, Math.max(0, (y ?? 590) - 120), 2200);
    await r.until(lineAt(14) - 0.3);
    await r.moveTo(1060, 470, 900);
  }),
  // 1:12 — Report this listing: the draft to the state's plant office. Hover "Open in my email app", never click it.
  "s6-report": (ctx) => shopScene(ctx, "s6-report", "/demo-shop/tree-of-heaven", async (r, page) => {
    await sleep(400);
    await r.click(`${CARD} button:has-text("Report this listing")`, 900);
    await r.until(lineAt(16) - 1.9);
    const btn = page.locator(`${CARD} :is(a,button):has-text("Open in my email app")`).first();
    await btn.scrollIntoViewIfNeeded().catch(() => {});
    const y = await cardTop(page, "Open in my email app");
    if (y != null) await r.scroll(CARD, Math.max(0, y - 420), 1600);
    await r.until(lineAt(16) + 0.5);
    await r.moveToEl(`${CARD} :is(a,button):has-text("Open in my email app")`, 900);
  }),
  "s7-canttell": (ctx) => shopScene(ctx, "s7-canttell", "/demo-shop/mystery-vine", async (r) => {
    await r.until(lineAt(17) + 2.0);   // "it says can't tell"
    await r.toChip(1000);
  }),
  // 1:47 — the shop audit: the "6 of 74" headline, the full sentence, then the "does and doesn't show" fold.
  // Captions cover the bottom left (y > 580), so each part is scrolled up clear of them. Positions come from the page.
  "s9-audit": async (ctx) => {
    const page = await ctx.newPage();
    await page.addInitScript(CURSOR_JS);
    await page.goto(BASE + "/audit");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => scrollTo(0, 0));
    const r = new Recorder(page, "s9-audit");
    const FOLD = 'summary:has-text("What this does and doesn")';
    await r.start();
    await page.mouse.move(r.pos.x, r.pos.y);
    await r.until(0.8);
    await r.moveTo(620, 175, 1000);      // the big "6 of 74"
    await r.until(lineAt(23) - 1);
    const lead = await r.box("h1 ~ p.lead");
    await r.scroll(null, lead.y - 250, 900);
    const now = await r.box("h1 ~ p.lead");
    const line = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("h1 ~ p.lead")).lineHeight));
    const lines = Math.round(now.height / line);
    await r.until(lineAt(23) + 0.1);
    const each = (lineAt(24) - lineAt(23) - 0.6) / lines * 1000 - 300;   // done before line 24 starts
    for (let i = 0; i < lines; i++) {   // read the sentence line by line, the cursor just under the words
      const y = now.y + line * (i + 0.75), last = i === lines - 1;
      await r.moveTo(now.x + 20, y, 300);
      await r.moveTo(now.x + (last ? 150 : 830), y, last ? 500 : each);
    }
    await r.until(lineAt(24) + 0.1);    // line 24: what this does and doesn't show
    await r.click(FOLD, 400);
    await sleep(300);
    const fold = await r.box(FOLD);
    await r.scroll(null, (await page.evaluate(() => scrollY)) + fold.y - 300, 900);
    await r.stop(sceneLen("s9-audit"));
    await page.close();
  },
  // 2:07 — first half: the /extension page, down to Privacy and "the federal noxious weed list plus 48 states and
  // Washington, D.C." That count is countStates(loadStates()) (lib/states.ts), so the page always matches the data;
  // /method prints the same one. If it changes, change caption line 25 in narration.json too (NUMBERS N8, N9).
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
    await sleep(1200);
    await r.scroll(null, top, 1800);
    await sleep(200);
    // Under the first line of the "Lists: ..." note, start to end: that is the sentence caption 25 is about.
    const note = await r.box('p.note:has-text("Lists: the federal")');
    await r.moveTo(note.x + 60, note.y + 20, 1000);
    await r.moveTo(note.x + 660, note.y + 20, 2600);
    await r.stop(lineAt(27));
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
    writeFileSync(join(CLIPS, `s10-popup${TAG}.json`), JSON.stringify(size));
    await sleep(600);                          // let the resize settle before the first frame
    const r = new Recorder(page, "s10-popup");
    r.pos = { x: 290 * POPUP_ZOOM / 1.35, y: 60 * POPUP_ZOOM / 1.35 };  // inside the frame, so the cursor is never cut off
    await r.start();
    await page.mouse.move(r.pos.x, r.pos.y);
    // Fixed points in the zoomed popup (CSS zoom makes element boxes and mouse coordinates disagree), measured at zoom 1.35.
    const k = POPUP_ZOOM / 1.35;
    // The clip starts 0.15 s before line 27 (compose.py cuts to it there).
    const line28 = lineAt(28) - lineAt(27) + 0.15;
    await sleep(300);
    await r.moveTo(180 * k, 172 * k, 900);      // the state picker
    await r.until(line28 - 1);
    await r.moveTo(220 * k, 246 * k, 700);      // "Check this page" (hover only)
    await r.until(line28 + 1.2);
    await r.moveTo(330 * k, 341 * k, 1000);     // the end of the privacy line, "Nothing is sent anywhere."
    await r.stop(sceneLen("s10-proof2") - lineAt(27) + 0.3, "scale=trunc(iw/2)*2:trunc(ih/2)*2");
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
  const profile = join(DATA, `.chromium-profile-${process.pid}`);   // own folder, so two runs can go at once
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
