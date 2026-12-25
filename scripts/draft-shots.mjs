// Full-page and per-section pictures of one page at 375 and 1440, animations finished, for comparing the home page with the approved draft.
// The app's class names are the draft's with hm- in front, so scripts/draft-diff.py can line the two up.
// usage: PW=<folder with playwright in node_modules> node scripts/draft-shots.mjs <url or file> <out folder> <name>
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const { chromium } = createRequire(path.join(process.env.PW ?? process.cwd(), "package.json"))("playwright");
const [, , target, out, name] = process.argv;
const url = /^https?:/.test(target) ? target : pathToFileURL(path.resolve(target)).href;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const boxes = {};
await Promise.all([[375, 812], [1440, 900]].map(async ([width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url, { waitUntil: "load" }); await page.waitForTimeout(800);
  await page.evaluate(async () => { await document.fonts.ready; for (const i of document.images) i.loading = "eager"; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
  await page.addStyleTag({ content: "nextjs-portal{display:none}" }); // the dev server's own badge
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${out}/${name}-${width}-first.png` });
  await page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: true });
  boxes[width] = await page.evaluate(() => [...document.querySelectorAll([".logo", "h1", "h2", "h3", ".lede", ".fact", ".btn", ".tl", ".panel, .hm-stage", ".shop", ".stamp", ".chip", ".cap", ".eyebrow", ".sub", ".list, .hm-tool", ".row, .hm-rows li", ".v", ".c", ".plant", ".arrow", ".ext", ".note", "footer"].map((g) => g.split(", ").flatMap((c) => (c[0] === "." && !c.startsWith(".hm-") ? [c, c.replace(".", ".hm-")] : [c])).join(", ")).join(", "))].map((e) => {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return { el: `${e.tagName.toLowerCase()}.${String(e.className).split(" ").slice(0, 2).join(".")}`, text: e.textContent.trim().slice(0, 28), x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height), font: `${s.fontFamily.split(",")[0]} ${s.fontSize}/${s.lineHeight} ${s.fontWeight}`, color: s.color };
  }).filter((b) => b.w));
  await page.close();
}));
await browser.close();
fs.writeFileSync(`${out}/${name}-boxes.json`, JSON.stringify(boxes, null, 1));
console.log(Object.entries(boxes).map(([w, b]) => `${w}: ${b.length} boxes`).join("\n"));
