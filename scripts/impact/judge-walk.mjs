import { createRequire } from "node:module"; import fs from "node:fs";
const { chromium } = createRequire("/Users/mellamputivedhanth/Hackathons/GenHacks/package.json")("playwright");
const BASE = "http://localhost:3172", out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const pages = { home: "/", result: "/result?state=CA&list=Scotch%20broom", shop: "/demo-shop/scotch-broom", extension: "/extension", audit: "/audit",
  shops: "/demo-shop", data: "/data", canttell: "/result?state=CA&list=Mystery%20vine%0ABarberry", clean: "/result?state=CA&list=California%20poppy", empty: "/result?state=CA&list=", missing: "/nope", plant: "/plant/CYSC4" };
const b = await chromium.launch(); const links = new Map();
for (const [w, h] of [[375, 812], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, reducedMotion: "reduce" });
  await ctx.addInitScript(() => { try { Object.defineProperty(window, "speechSynthesis", { value: { speak() {}, cancel() {}, getVoices: () => [] } }); } catch {} });
  for (const [name, url] of Object.entries(pages)) {
    const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 200)));
    const t = Date.now(); const r = await p.goto(BASE + url, { waitUntil: "load", timeout: 60000 }); await p.waitForTimeout(2500);
    const info = await p.evaluate(() => ({ text: document.body.innerText, sideways: document.documentElement.scrollWidth > innerWidth + 1,
      links: [...document.querySelectorAll("a[href]")].map((a) => [a.innerText.trim().slice(0, 60), a.href]) }));
    fs.writeFileSync(`${out}/${name}-${w}.txt`, info.text);
    await p.screenshot({ path: `${out}/${name}-${w}.jpg`, type: "jpeg", quality: 60, fullPage: false });
    console.log(name, w, r.status(), Date.now() - t + "ms", info.sideways ? "SIDEWAYS" : "", errs.length ? "ERR " + errs.join(" | ") : "");
    for (const [txt, href] of info.links) if (!links.has(href)) links.set(href, [name, txt]);
    await p.close();
  }
  await ctx.close();
}
await b.close();
fs.writeFileSync(`${out}/links.json`, JSON.stringify([...links], null, 1));
for (const [href, [from, txt]] of links) if (href.startsWith(BASE)) { const r = await fetch(href, { redirect: "manual" }); if (r.status >= 400 || r.status === 0) console.log("DEAD", r.status, href, "from", from, txt); }
console.log("internal links", [...links.keys()].filter((h) => h.startsWith(BASE)).length, "external", [...links.keys()].filter((h) => h.startsWith("http") && !h.startsWith(BASE)).length);
