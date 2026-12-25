// Reads the built site the way a scanner does: robots.txt, the sitemap, every page's tags, and every link inside the site (with its #part).
// usage: node e2e/site-links.mjs [http://localhost:3119]   (start the production build first; nothing outside the site is opened)
const LIVE = "https://bad-seed.vercel.app";
const base = process.argv[2] ?? "http://localhost:3119";
const AT_ONCE = 4;
const SLOW_MS = 2000;
const START = ["/result", "/result?state=CA&list=Scotch+broom%0AEnglish+ivy%0AFennel", "/result?state=ZZ&list=ivy", "/design/cards.html"];

let bad = 0;
const fail = (...words) => { bad++; console.log("FAIL", ...words); };
const text = (s) => s.replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
const all = (html, re) => [...html.matchAll(re)].map((m) => text(m[1]));

const robots = await (await fetch(`${base}/robots.txt`)).text();
if (!robots.includes(`Sitemap: ${LIVE}/sitemap.xml`)) fail("robots.txt does not name the sitemap");
if (/disallow:\s*\S/i.test(robots)) fail("robots.txt lists an address to stay out of");
const listed = all(await (await fetch(`${base}/sitemap.xml`)).text(), /<loc>([^<]+)<\/loc>/g);
if (!listed.length) fail("the sitemap is empty");
for (const u of listed) if (!u.startsWith(`${LIVE}/`)) fail("sitemap address is not the live site:", u);

const seen = new Map(); // address without its #part -> { ids }
const wanted = []; // links with a #part, checked at the end
const queue = [...listed.map((u) => u.slice(LIVE.length)), ...START].map((to) => ({ to, from: "start" }));
let pages = 0, slowest = [0, ""];

function checkTags(address, html) {
  const path = address.split("?")[0];
  const canonicals = all(html, /<link[^>]*rel="canonical"[^>]*href="([^"]*)"/g);
  // Next.js writes the home page's address without its last slash; both are the same address.
  if (canonicals.length !== 1 || new URL(canonicals[0]).href !== `${LIVE}${path}`) fail(address, "canonical", canonicals);
  if (all(html, /<title>([^<]+)<\/title>/g).length !== 1) fail(address, "needs one title");
  if (all(html, /<meta[^>]*name="description"[^>]*content="([^"]+)"/g).length !== 1) fail(address, "needs one description");
  for (const tag of ["title", "description", "url", "type", "image"]) if (all(html, new RegExp(`<meta[^>]*property="og:${tag}"[^>]*content="([^"]+)"`, "g")).length !== 1) fail(address, `needs one og:${tag}`);
}

async function visit({ to, from }) {
  const start = performance.now();
  const res = await fetch(base + to, { redirect: "manual" });
  const body = await res.text();
  const ms = performance.now() - start;
  if (ms > slowest[0]) slowest = [ms, to];
  if (ms > SLOW_MS) fail(to, `took ${Math.round(ms)} ms`);
  if (res.status !== 200) return fail(to, "status", res.status, "linked from", from);
  if (!res.headers.get("content-type")?.includes("text/html")) return;
  pages++;
  seen.get(to).ids = new Set(all(body, /\sid="([^"]+)"/g));
  checkTags(to, body);
  for (const href of [...all(body, /<(?:a|link)\b[^>]*\shref="([^"]+)"/g), ...all(body, /<(?:img|script)\b[^>]*\ssrc="([^"]+)"/g), ...all(body, /<meta[^>]*property="og:image"[^>]*content="([^"]+)"/g)]) {
    const url = new URL(href.replace(LIVE, base), base + to);
    if (url.origin !== new URL(base).origin) continue;
    const next = url.pathname + url.search;
    if (url.hash) wanted.push({ to: next, part: decodeURIComponent(url.hash.slice(1)), from: to });
    queue.push({ to: next, from: to });
  }
}

async function worker() {
  for (let item; (item = queue.shift()); ) {
    if (seen.has(item.to)) continue;
    seen.set(item.to, { ids: null });
    await visit(item);
  }
}
while (queue.length) await Promise.all(Array.from({ length: AT_ONCE }, worker));
for (const { to, part, from } of wanted) if (!seen.get(to)?.ids?.has(part)) fail(`${to}#${part}`, "has no such part, linked from", from);

const wrong = await fetch(`${base}/plant/NOPE`);
if (wrong.status !== 404 || /rel="canonical"/.test(await wrong.text())) fail("a wrong address must be a 404 with no canonical link");
console.log(`${listed.length} in the sitemap, ${pages} pages read, ${seen.size} addresses opened, ${wanted.length} #part links, slowest ${Math.round(slowest[0])} ms (${slowest[1]}), ${bad} problems`);
process.exit(bad ? 1 : 0);
