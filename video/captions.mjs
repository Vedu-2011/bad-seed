/**
 * Bad Seed video: renders caption and label PNGs (transparent) with the site's own fonts.
 *   node video/captions.mjs <job.json>
 * job.json = { "out": "<dir>", "capX": 212, "capBottom": 115,
 *              "items": [{ "id": "c01", "kind": "cap" | "label" | "panel" | "blank", "text": "..." }] }
 * "panel" = the 457 panel that sits on the opening shot (html in "text", 360x360).
 * "cap" and "blank" = a full 1920x1080 transparent frame (caption box at capX / capBottom), so compose.py can join
 * them into ONE caption track; "label" = just the text. Prints { "<id>": [w, h], ... } (box size) as JSON.
 * Called by video/compose.py (this ffmpeg build has no drawtext/subtitles filter, so captions are PNG overlays).
 * Uses Playwright's own headless Chromium (never the Google Chrome app).
 */
import { readFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DATA = join(homedir(), "Hackathons/_data/cracklehacks/video");
const { chromium } = await import(join(DATA, "node/node_modules/playwright-core/index.mjs"));
const FONTS = join(dirname(fileURLToPath(import.meta.url)), "../public/design/fonts");
// Embedded, because a page made with setContent may not load file:// fonts (it fell back to Helvetica without a warning).
const font = (f) => `data:font/woff2;base64,${readFileSync(join(FONTS, f)).toString("base64")}`;

const CAP_MAX_W = 1118; // px, caption box max width with padding; stays left of the Bad Seed card (x 1356) when CAP_X is 212
const CAP_FONT = 38; // px

const css = `
@font-face { font-family: "Bricolage Grotesque"; src: url("${font("bricolage-latin.woff2")}") format("woff2"); font-weight: 200 800; }
@font-face { font-family: "Hanken Grotesk"; src: url("${font("hanken-latin.woff2")}") format("woff2"); font-weight: 100 900; }
html, body { margin: 0; background: transparent; width: 1920px; height: 1080px; overflow: hidden; }
.cap { position: fixed; display: inline-block; max-width: ${CAP_MAX_W}px; padding: 18px 28px 20px; border-radius: 18px;
  background: rgba(26, 76, 51, 0.94); color: #F1EBD2; font: 600 ${CAP_FONT}px/1.28 "Hanken Grotesk", sans-serif;
  letter-spacing: -0.005em; box-sizing: border-box; }
.label { display: inline-block; color: #F1EBD2; font: 700 64px/1.05 "Bricolage Grotesque", sans-serif; letter-spacing: -0.02em;
  max-width: 760px; }
.panel { box-sizing: border-box; width: 360px; height: 360px; padding: 26px 28px; border-radius: 22px; background: #0C2A1B; color: #F1EBD2; }
.panel .big { color: #F2C230; font: 800 176px/0.86 "Bricolage Grotesque", sans-serif; letter-spacing: -0.01em; }
.panel .line { margin-top: 20px; font: 600 33px/1.12 "Bricolage Grotesque", sans-serif; letter-spacing: -0.015em; }
.panel .src { margin-top: 12px; font: 500 19px/1.25 "Hanken Grotesk", sans-serif; }
.label b { color: #F2C230; font-weight: 800; }
`;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function main() {
  const jobPath = process.argv[2];
  if (!jobPath) throw new Error("usage: node video/captions.mjs <job.json>");
  const job = JSON.parse(readFileSync(jobPath, "utf8"));
  mkdirSync(job.out, { recursive: true });
  const browser = await chromium.launch({ headless: true, channel: "chromium" });
  const sizes = {};
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    for (const item of job.items) {
      const out = join(job.out, `${item.id}.png`);
      if (item.kind === "blank") {
        await page.setContent(`<style>${css}</style>`);
        await page.screenshot({ path: out, omitBackground: true });
        sizes[item.id] = [0, 0];
        continue;
      }
      const isCap = item.kind === "cap";
      const body = isCap ? esc(item.text) : item.text;
      const pos = isCap ? ` style="left:${job.capX}px;bottom:${job.capBottom}px"` : "";
      await page.setContent(`<style>${css}</style><div id="x" class="${item.kind}"${pos}>${body}</div>`);
      const fonts = await page.evaluate(async () => { await document.fonts.ready;
        return [...document.fonts].map((f) => f.status); });
      if (!fonts.includes("loaded") || fonts.includes("error")) throw new Error(`the caption fonts did not load (${fonts})`);
      const el = page.locator("#x");
      const box = await el.boundingBox();
      const lines = Math.round((box.height - 38) / (CAP_FONT * 1.28));
      if (isCap && lines > 3) console.log(`warning: caption ${item.id} wraps to ${lines} lines`);
      if (isCap) await page.screenshot({ path: out, omitBackground: true });
      else await el.screenshot({ path: out, omitBackground: true });
      sizes[item.id] = [Math.round(box.width), Math.round(box.height)];
    }
  } finally {
    await browser.close();
  }
  process.stdout.write(JSON.stringify(sizes));
}

main().catch((e) => {
  console.error(`captions.mjs failed: ${e.message}`);
  process.exit(1);
});
