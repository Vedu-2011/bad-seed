// ZIP=extension/dist/bad-seed-<version>.zip BASE=<site> node e2e/store-check.mjs <outdir>
// The check to run before the Chrome Web Store. It loads the UNTOUCHED zip in a brand-new Chromium profile and presses the real
// toolbar button (Chrome's own Extensions.triggerAction), so activeTab is granted the way it is for a person. The older
// zip-install.mjs had to add a host permission to a copy; this one changes nothing.
// ABLATE=1 is the other half: it removes one permission at a time from a copy and says what stops working.
// HEADED=1 shows the window. It then skips the copy buttons, which would write to this computer's clipboard.
// Needs Playwright (not a dependency of the app): PLAYWRIGHT=<folder with node_modules> if it isn't found.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(process.env.PLAYWRIGHT ? path.resolve(process.env.PLAYWRIGHT, "x.js") : import.meta.url);
const { chromium } = require("playwright");
const BASE = process.env.BASE ?? "https://bad-seed.vercel.app";
const headed = process.env.HEADED === "1";
const zip = path.resolve(process.env.ZIP ?? "public/bad-seed-extension.zip");
const out = path.resolve(process.argv[2] ?? "store-check-out");
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bs-store-"));

const rows = [];
const ok = (pass, what, saw = "") => { rows.push({ pass: !!pass, what, saw }); console.log(pass ? "ok  " : "FAIL", what, saw ? `| ${saw}` : ""); };
const plain = (t) => t.replace(/\s+/g, " ").replace(/’/g, "'").trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const unzipped = path.join(tmp, "unzipped");
execFileSync("unzip", ["-q", zip, "-d", unzipped]);

async function start(ext, name) {
  const netlog = path.join(tmp, `${name}.netlog.json`);
  const ctx = await chromium.launchPersistentContext(path.join(tmp, `profile-${name}`), {
    headless: !headed, channel: "chromium", viewport: { width: 1280, height: 800 },
    args: [...(ext ? [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--enable-unsafe-extension-debugging"] : []), `--log-net-log=${netlog}`, "--mute-audio"],
  });
  ctx.setDefaultTimeout(15000);
  const page = ctx.pages()[0] ?? await ctx.newPage();
  if (!ext) { await page.route("**/bad-seed-content.js", (r) => r.abort()); return { ctx, page, netlog }; }
  await page.goto("chrome://extensions");
  const [info] = await page.evaluate(() => new Promise((r) => chrome.developerPrivate.getExtensionsInfo({}, r)));
  const cdp = await ctx.browser().newBrowserCDPSession();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("**/bad-seed-content.js", (r) => r.abort()); // the demo shop's own copy is off, so a card can only come from the extension
  return { ctx, page, info, cdp, errors, netlog, popupRequests: [] };
}

/** Press the toolbar button on the open tab and return a handle on the real popup. */
async function press(b) {
  await b.page.bringToFront();
  const { targetInfos } = await b.cdp.send("Target.getTargets", { filter: [{ type: "tab" }] });
  const tab = targetInfos.find((t) => t.url === b.page.url());
  await b.cdp.send("Extensions.triggerAction", { id: b.info.id, targetId: tab.targetId });
  let popup;
  for (let i = 0; i < 50 && !popup; i++) {
    popup = (await b.cdp.send("Target.getTargets")).targetInfos.find((t) => t.url.endsWith("/popup.html"));
    if (!popup) await sleep(100);
  }
  if (!popup) throw new Error("the popup did not open");
  const { sessionId } = await b.cdp.send("Target.attachToTarget", { targetId: popup.targetId, flatten: false });
  let n = 0;
  const waiting = new Map();
  const onMessage = (m) => {
    if (m.sessionId !== sessionId) return;
    const r = JSON.parse(m.message);
    if (r.method === "Network.requestWillBeSent") b.popupRequests.push(r.params.request.url);
    waiting.get(r.id)?.(r);
  };
  b.cdp.on("Target.receivedMessageFromTarget", onMessage);
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++n;
    waiting.set(id, (r) => (r.error ? reject(new Error(r.error.message)) : resolve(r.result)));
    b.cdp.send("Target.sendMessageToTarget", { sessionId, message: JSON.stringify({ id, method, params }) }).catch(reject);
  });
  await send("Network.enable");
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  for (let i = 0; i < 50 && (await run("document.readyState")) !== "complete"; i++) await sleep(50);
  return {
    run,
    async click(selector) { // a real mouse press inside the popup
      const [x, y] = await run(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
      for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    },
    pick: (state) => run(`(() => { const s = document.getElementById("state"); s.value = ${JSON.stringify(state)}; s.dispatchEvent(new Event("change", { bubbles: true })); return s.value; })()`),
    message: async () => { for (let i = 0; i < 60; i++) { const t = await run(`document.getElementById("msg").textContent`); if (t) return t; await sleep(100); } return ""; },
    shot: async (file) => fs.writeFileSync(file, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64")),
    async close() { await run("setTimeout(() => window.close(), 0)").catch(() => {}); await sleep(200); b.cdp.off("Target.receivedMessageFromTarget", onMessage); },
  };
}

const noPlantPage = (page) => page.route("**/no-plant-here", (r) => r.fulfill({ contentType: "text/html", body: "<p>Opening hours</p>" }));

async function check(b, slug, state) {
  await b.page.goto(`${BASE}/demo-shop/${slug}`);
  const before = await b.page.locator("#bad-seed-card").count();
  const popup = await press(b);
  await popup.pick(state);
  await popup.click("#check");
  const card = b.page.locator("#bad-seed-card");
  let text = "";
  try { await card.waitFor({ timeout: 6000 }); text = plain(await card.innerText()); } catch { /* no card */ }
  return { popup, card, before, text, says: await popup.message() };
}

/** Every address the whole browser asked for, from Chrome's own network log. */
function addresses(netlog) {
  const text = fs.readFileSync(netlog, "utf8");
  return [...new Set([...text.matchAll(/"url":"((?:https?|wss?):[^"]+)"/g)].map((m) => m[1]))];
}

// 1. The untouched zip.
const bytes = fs.readFileSync(zip);
console.log(`zip ${path.basename(zip)} ${bytes.length} bytes sha256 ${createHash("sha256").update(bytes).digest("hex")}`);
if (process.env.ABLATE !== "1") {
  const b = await start(unzipped, "untouched");
  const errs = [...(b.info.manifestErrors ?? []), ...(b.info.runtimeErrors ?? [])];
  ok(b.info.state === "ENABLED" && !errs.length && !b.info.installWarnings?.length, "The untouched zip loads in a new profile with no errors or warnings", `Chromium ${b.ctx.browser().version()}, version ${b.info.version}`);
  ok(!b.info.permissions.simplePermissions.length && !b.info.permissions.runtimeHostPermissions?.hosts.length, "Chrome shows no permission warning for it", JSON.stringify(b.info.permissions));

  const LISTINGS = [
    ["scotch-broom", "CA", "On California's noxious weed list"], ["butterfly-bush", "OR", "On Oregon's noxious weed list"], ["butterfly-bush", "CA", "advice, not a law"],
    ["tree-of-heaven", "PA", "Banned from sale in Pennsylvania"], ["english-ivy", "WA", "Depends on the variety"],
    ["pacific-ninebark", "CA", "Not on any list I check"], ["mystery-vine", "CA", "Can't tell"],
  ];
  for (const [slug, state, want] of LISTINGS) {
    const r = await check(b, slug, state);
    ok(r.before === 0 && r.text.toLowerCase().includes(want.toLowerCase()), `${slug}, ${state}: toolbar button, popup, card says "${want}"`, r.text.slice(0, 120) || `no card; popup says: ${r.says}`);
    if (slug === "scotch-broom") {
      ok(/^Checked this page/.test(r.says), "The popup says it checked the page", r.says);
      await r.popup.shot(path.join(out, "popup.png"));
      const links = await r.popup.run(`[...document.querySelectorAll("a")].map((a) => a.href + " " + a.target + " " + a.rel)`);
      ok(links.length === 1 && links[0] === "https://bad-seed.vercel.app/privacy _blank noreferrer", "The popup links to the privacy page", links.join(", "));
    }
    const kept = await r.popup.run("chrome.storage.local.get(null)");
    ok(JSON.stringify(kept) === JSON.stringify({ state }), `${slug}, ${state}: the only thing saved is the state`, JSON.stringify(kept));
    await r.popup.close();
    await b.page.screenshot({ path: path.join(out, `${slug}-${state}.png`) });
  }

  // The report draft, on the page from the toolbar press.
  {
    const r = await check(b, "scotch-broom", "CA");
    await r.popup.close();
    const asked = [];
    const watch = (q) => asked.push(q.url());
    b.page.on("request", watch);
    await r.card.getByRole("button", { name: "Report this listing" }).click();
    const message = r.card.locator("#bad-seed-message");
    const draft = await message.inputValue();
    ok(draft.includes(`${BASE}/demo-shop/scotch-broom`), "The report draft names the page it is about", plain(draft).slice(0, 140));
    ok((await r.card.innerText()).includes("I never send it"), "The draft says I never send it");
    await message.fill(`${draft}\nEdited by me.`);
    const mail = await r.card.getByRole("link", { name: "Open in my email app" }).getAttribute("href");
    ok(mail.startsWith("mailto:") && decodeURIComponent(mail).includes("Edited by me."), "Editing the draft changes the email link", mail.slice(0, 60));
    await b.page.screenshot({ path: path.join(out, "report-draft.png") });
    if (headed) console.log("skip  copy buttons (HEADED=1 would write to this computer's clipboard)");
    else {
      await b.ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(BASE).origin });
      await r.card.getByRole("button", { name: "Copy draft" }).click();
      await r.card.getByText("Copied.").waitFor();
      ok((await b.page.evaluate(() => navigator.clipboard.readText())).includes("Edited by me."), "Copy draft copies the edited draft");
    }
    await r.card.getByRole("button", { name: "Fix my cart" }).click();
    ok(/USDA lists each as native to California/.test(await r.card.innerText()), "Fix my cart names native plants");
    await r.card.locator("#bad-seed-state").selectOption("OR");
    await b.page.waitForTimeout(500);
    const again = await press(b);
    ok(await again.run(`document.getElementById("state").value`) === "OR", "A state picked on the card is remembered in the popup");
    await again.close();
    ok(!asked.length, "Using the card asks the network for nothing", asked.join(", "));
    b.page.off("request", watch);
  }

  // Before a press the extension has no way in, and after leaving the site it has none again.
  await b.page.goto(`${BASE}/demo-shop/scotch-broom`);
  await b.page.waitForTimeout(1000);
  ok(await b.page.locator("#bad-seed-card").count() === 0, "Nothing happens on a page until the button is pressed");
  await b.page.goto("chrome://version");
  { const popup = await press(b); await popup.click("#check"); const says = await popup.message(); ok(/can't read this page/.test(says), "On a page Chrome protects, the popup says it can't read it", says); await popup.close(); }
  await noPlantPage(b.page);
  await b.page.goto(`${BASE}/no-plant-here`);
  { const popup = await press(b); await popup.click("#check"); const says = await popup.message(); ok(/couldn't find a plant name/.test(says), "On a page with no plant name, the popup says so", says); await popup.close(); }

  ok(!b.errors.length, "No errors on any page", b.errors.slice(0, 2).join(" ; "));
  ok(b.popupRequests.every((u) => u.startsWith("chrome-extension://") || u.startsWith("data:")), "The popup asks the network for nothing", b.popupRequests.filter((u) => /^http/.test(u)).join(", "));
  await b.ctx.close();
  // The same pages with no extension at all. Anything the site was asked for only in the first run came from the extension,
  // even if it went to my own site. _rsc is Next.js's cache number, which differs from page to page.
  const plainRun = await start(null, "no-extension");
  for (const slug of [...new Set(LISTINGS.map(([s]) => s))]) { await plainRun.page.goto(`${BASE}/demo-shop/${slug}`); await plainRun.page.waitForTimeout(700); }
  await noPlantPage(plainRun.page);
  await plainRun.page.goto(`${BASE}/no-plant-here`);
  await plainRun.page.waitForTimeout(700);
  await plainRun.ctx.close();
  const own = (log) => [...new Set(addresses(log).map((u) => new URL(u)).filter((u) => u.host === new URL(BASE).host).map((u) => { u.searchParams.delete("_rsc"); return u.pathname + u.search; }))];
  const usual = own(plainRun.netlog);
  const extra = own(b.netlog).filter((u) => !usual.includes(u));
  ok(usual.length > 5 && !extra.length, "The site got no request it doesn't get without the extension", extra.join(", ") || `${usual.length} addresses, all the same`);
  const hosts = [...new Set(addresses(b.netlog).map((u) => new URL(u).host))];
  const others = hosts.filter((h) => h !== new URL(BASE).host);
  fs.writeFileSync(path.join(out, "addresses.txt"), addresses(b.netlog).join("\n") + "\n");
  console.log("hosts in Chrome's own network log:", hosts.join(", "));
  ok(hosts.includes(new URL(BASE).host) && others.every((h) => /(^|\.)(google|googleapis|gvt1|gstatic)\.com$/.test(h)), "The whole browser asked for the demo shop's site and nothing else but Chrome's own housekeeping", others.join(", "));
}

// 2. Which permissions are needed: take one away and see.
if (process.env.ABLATE === "1") {
  const manifest = JSON.parse(fs.readFileSync(path.join(unzipped, "manifest.json"), "utf8"));
  for (const gone of [null, ...manifest.permissions]) {
    const dir = path.join(tmp, `without-${gone ?? "nothing"}`);
    fs.cpSync(unzipped, dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({ ...manifest, permissions: manifest.permissions.filter((p) => p !== gone) }));
    const b = await start(dir, `without-${gone ?? "nothing"}`);
    // What a person would see without it. An error in this script is a fail, never proof.
    const cannotRead = (r) => !r.text && /can't read this page/.test(r.says);
    const expected = { activeTab: cannotRead, scripting: cannotRead, storage: (r) => !r.text && r.says === "" };
    let saw = "", pass = false;
    try { const r = await check(b, "butterfly-bush", "OR"); pass = gone === null ? /On Oregon's noxious weed list/i.test(r.text) : !!expected[gone]?.(r); saw = r.text ? `card: ${r.text.slice(0, 90)}` : `no card; popup says: "${r.says}"`; } catch (e) { saw = `error: ${plain(e.message).slice(0, 160)}`; }
    ok(pass, gone === null ? "Control: all permissions in place, it works" : `Without "${gone}" it stops working`, saw);
    await b.ctx.close();
  }
}

fs.writeFileSync(path.join(out, "results.json"), JSON.stringify(rows, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
const failed = rows.filter((r) => !r.pass).length;
console.log(failed ? `${failed} of ${rows.length} FAILED` : `ALL ${rows.length} OK`);
process.exit(failed ? 1 : 0);
