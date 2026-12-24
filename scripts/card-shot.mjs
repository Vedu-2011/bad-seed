// The home page's hero picture: a real screenshot of the extension's card on the made-up demo shop.
// Loads the extension from public/bad-seed-extension.zip in Playwright's own Chromium, presses "Check this page", and crops the picture.
// Writes public/clips/card-top.webp (the card from its top edge down to the verdict, used on the home page) and card-top-s.webp (the same picture at the size a laptop shows it, so the browser doesn't blur it), card-full.webp (the whole card), card-wide.webp, card-phone.webp and public/clips/card-shot.json (the words that were on the card).
// Rerun it after the card, the lists or the demo shop change; tests/first-screen.test.ts fails when the picture is out of date.
// usage: PW=<folder with playwright in node_modules> node scripts/card-shot.mjs http://localhost:3063
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
const need = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"));
const { chromium } = need("playwright");
const BASE = process.argv[2];
const PLANT = "scotch-broom", STATE = "CA", SCALE = 3, REASON = "It is on California's", PAD = 16, GAP = 5, LAPTOP_WIDTH = 525; // GAP: the card leaves 6 px between its boxes

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bs-card-"));
const ext = path.join(tmp, "ext");
execFileSync("unzip", ["-q", "public/bad-seed-extension.zip", "-d", ext]);
// A script can't press the toolbar button (that press is what lets the extension read the tab), so this copy may also read BASE.
const manifest = JSON.parse(fs.readFileSync(`${ext}/manifest.json`, "utf8"));
manifest.host_permissions = [`${new URL(BASE).protocol}//${new URL(BASE).hostname}/*`];
fs.writeFileSync(`${ext}/manifest.json`, JSON.stringify(manifest));

const ctx = await chromium.launchPersistentContext(path.join(tmp, "profile"), {
  headless: true, channel: "chromium", viewport: { width: 1440, height: 900 }, deviceScaleFactor: SCALE,
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});
try {
  const list = await ctx.newPage();
  await list.goto("chrome://extensions");
  const id = await list.evaluate(() => new Promise((r) => chrome.developerPrivate.getExtensionsInfo({}, (x) => r(x[0].id))));
  const page = await ctx.newPage();
  await page.route("**/bad-seed-content.js", (r) => r.abort()); // the shop's own copy is off, so the card can only be the extension's
  const failed = [];
  page.on("response", (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url()}`));
  const popup = await ctx.newPage();
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await popup.locator("#state").selectOption(STATE);
  await page.goto(`${BASE}/demo-shop/${PLANT}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  if (failed.length) throw new Error(`The shop page did not load fully, so no picture: ${failed.join(", ")}`);
  await page.bringToFront();
  await popup.evaluate(() => document.getElementById("check").click());
  const card = page.locator("#bad-seed-card");
  await card.waitFor();
  await page.waitForTimeout(500);

  const box = await card.boundingBox();
  const plate = await page.locator("figure img").boundingBox();
  const sources = await card.locator("a", { hasText: /./ }).evaluateAll((as) => as.map((a) => a.parentElement.getBoundingClientRect().bottom));
  const png = await page.screenshot({ type: "png" });
  const crop = (x, y, right, bottom, file, quality = 86) => sharp(png)
    .extract({ left: Math.round(x * SCALE), top: Math.round(y * SCALE), width: Math.round((right - x) * SCALE), height: Math.round((bottom - y) * SCALE) })
    .webp({ quality }).toFile(`public/clips/${file}`);
  // wide: the plant's picture and the card, down to the second list. phone: the card alone, down to the first list.
  const wide = await crop(plate.x - PAD, box.y - PAD, 1440, sources[1] + GAP, "card-wide.webp");
  const phone = await crop(box.x, box.y, box.x + box.width, sources[0] + GAP, "card-phone.webp");
  // full: the whole card, top to bottom, nothing cut (the pilot home page lays it over the plate; its corners are rounded there in CSS).
  const full = await crop(box.x, box.y, box.x + box.width, box.y + box.height, "card-full.webp");
  // top: the same picture cut straight across in the empty gap between the verdict and the reason under it, so no line of text is cut.
  const cut = await card.evaluate((c, words) => {
    const boxes = Array.from(c.children).filter((e) => e.getBoundingClientRect().height > 0);
    const reason = boxes.findIndex((e) => e.textContent.trim().startsWith(words));
    if (reason < 1) return null;
    return { from: boxes[reason - 1].getBoundingClientRect().bottom, to: boxes[reason].getBoundingClientRect().top };
  }, REASON);
  if (!cut || cut.to <= cut.from) throw new Error("No empty gap under the card's verdict, so no clean crop.");
  const top = await crop(box.x, box.y, box.x + box.width, Math.floor(cut.to), "card-top.webp", 95);
  await sharp("public/clips/card-top.webp").resize({ width: LAPTOP_WIDTH }).webp({ quality: 95 }).toFile("public/clips/card-top-s.webp");
  const radius = await card.evaluate((c) => getComputedStyle(c.shadowRoot?.querySelector(".bs-root") ?? c).borderTopLeftRadius);
  const words = await card.evaluate((c) => { const k = c.cloneNode(true); k.querySelectorAll("select, button").forEach((e) => e.remove()); return Array.from(k.children, (e) => e.textContent.replace(/\s+/g, " ").trim()).filter(Boolean); });
  const size = ({ width, height }) => ({ width, height });
  fs.writeFileSync("public/clips/card-shot.json", JSON.stringify({ plant: PLANT, state: STATE, scale: SCALE, top: size(top), wide: size(wide), phone: size(phone), full: { ...size(full), radius: parseFloat(radius) || 0 }, words }, null, 2) + "\n");
  console.log(fs.readFileSync("public/clips/card-shot.json", "utf8"), wide.size, phone.size, "bytes");
} finally {
  await ctx.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
