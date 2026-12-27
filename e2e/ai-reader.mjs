// BASE=<local url> TOOLS=<folder with playwright and axe-core> node e2e/ai-reader.mjs <outdir>   Needs a local copy started with AI_READER_LOCAL=on and ANTHROPIC_BASE_URL=http://127.0.0.1:3059,
// and .cache/ext-ai from `AI_READER_LOCAL=on npm run ext:build`. The AI and the shop are pretend ones, served from here. Nothing leaves this computer.
import { createRequire } from "node:module"; import fs from "node:fs"; import http from "node:http"; import os from "node:os"; import path from "node:path";
const tools = createRequire(path.join(path.resolve(process.env.TOOLS ?? "."), "package.json")), { chromium } = tools("playwright"), axeSource = fs.readFileSync(tools.resolve("axe-core/axe.min.js"), "utf8");
const BASE = process.env.BASE, FAKE = "http://127.0.0.1:3059", out = path.resolve(process.argv[2]), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bs-ai-"));
if (!/^http:\/\/(?:127\.0\.0\.1|localhost):/.test(BASE ?? "")) throw new Error("Local copies only");
fs.mkdirSync(out, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) fails++; };
const flat = (t) => t.replace(/\s+/g, " ").replace(/’/g, "'");
const run = Date.now().toString(36).replace(/\d/g, "q"); // new words each run, so no saved answer is used
const IVY = "Healthy English Ivy climber for your yard", AGAINST = `Zorbly ${run} Ivy Alternative Climber`, NONE = `Quuxly ${run} Garden Wonder`, DOWN = `Brokenly ${run} Patio Star`;
const asked = [];
const reply = (title) => title === IVY || title === AGAINST ? { sells: "one_plant", names: [{ scientific_name: "Hedera helix", words: title }], sure: true } : { sells: "one_plant", names: [], sure: false };
const fake = http.createServer((req, res) => {
  if (req.method === "GET") { // a shop page that allows no outside requests at all
    const h1 = new URL(req.url, FAKE).searchParams.get("t") ?? "";
    res.writeHead(200, { "content-type": "text/html", "content-security-policy": "default-src 'none'; connect-src 'none'" }); res.end(`<!doctype html><title>shop</title><main><h1>${h1}</h1></main>`); return;
  }
  let body = ""; req.on("data", (d) => { body += d; }); req.on("end", () => {
    const text = JSON.stringify(JSON.parse(body).messages), title = [IVY, AGAINST, NONE, DOWN].find((t) => text.includes(t)) ?? ""; asked.push(title);
    if (!title || title === DOWN) { res.writeHead(500, { "content-type": "application/json" }); res.end('{"type":"error","error":{"type":"api_error","message":"down"}}'); return; }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: "msg_x", type: "message", role: "assistant", model: "stand-in", content: [{ type: "text", text: JSON.stringify(reply(title)) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 900, output_tokens: 120, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }));
  });
});
await new Promise((r) => fake.listen(3059, "127.0.0.1", r));

const b = await chromium.launch();
for (const [view, width] of [["phone", 375], ["laptop", 1440]]) {
  const p = await b.newPage({ viewport: { width, height: 900 } }), errs = []; p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  const open = (list) => p.goto(`${BASE}/result?${new URLSearchParams({ state: "OR", list })}`), main = async () => flat(await p.locator("main").innerText());
  const before = asked.length; await open(`${IVY}\nScotch broom`); await p.waitForTimeout(600);
  ok(asked.length === before, `${view}: nothing goes to the AI before the press`);
  ok(/to my server, and from there it may go on to Anthropic/.test(await main()), `${view}: it says where the line goes`); await p.screenshot({ path: `${out}/${view}-1-ask.png`, fullPage: true });
  await p.addScriptTag({ content: axeSource }); const axe = await p.evaluate(() => window.axe.run(document)); ok(axe.violations.length === 0, `${view}: axe ${axe.violations.map((v) => v.id).join(",") || "clean"}`);
  await p.getByRole("button", { name: "Let AI read it" }).click(); await p.waitForURL(/read=0-HEHE/);
  await p.getByText("AI read this line as").waitFor(); const text = await main();
  ok(text.includes(IVY) && /AI read this line as Hedera helix/.test(text) && !/Let AI read/.test(text), `${view}: the read shows with the pasted words`);
  ok((await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) === 0, `${view}: no sideways scroll`); await p.screenshot({ path: `${out}/${view}-2-read.png`, fullPage: true });
  await p.goBack(); ok(!/read=/.test(p.url()), `${view}: Back returns to the first answer`);
  await open(AGAINST); await p.getByRole("button", { name: "Let AI read it" }).click(); await p.getByText("The AI couldn't tell, or its answer").waitFor({ timeout: 8000 }); ok(/Can't tell/.test(await main()) && !/AI read this line as/.test(await main()), `${view}: a plant the title speaks against is refused, whatever the AI says`); await p.screenshot({ path: `${out}/${view}-4-refused.png`, fullPage: true });
  await open(`${NONE}`); await p.getByRole("button", { name: "Let AI read it" }).click(); await p.getByText("The AI couldn't tell, or its answer").waitFor(); ok(/Can't tell/.test(await main()), `${view}: AI can't tell either, and the answer stays`);
  await open(`${DOWN}`); await p.getByRole("button", { name: "Let AI read it" }).click(); await p.getByText("The AI didn't answer.").waitFor(); ok(/my own name reader/.test(await main()), `${view}: a broken AI is said out loud`); await p.screenshot({ path: `${out}/${view}-3-down.png`, fullPage: true });
  ok(!errs.length, `${view}: no page errors ${errs.slice(0, 2).join(" ; ")}`); await p.close();
}
await b.close();

// The extension, loaded in headless Chromium. The only change is permission for the pretend shop, which the toolbar press gives in real life.
const copy = path.join(tmp, "ext"); fs.cpSync(".cache/ext-ai", copy, { recursive: true }); const mf = JSON.parse(fs.readFileSync(`${copy}/manifest.json`));
ok(JSON.stringify(mf.permissions) === '["storage","activeTab","scripting"]' && !mf.host_permissions, "the extension asks for no new permission");
ok(!mf.background, "the extension has no background worker");
mf.host_permissions = ["http://localhost/*"]; mf.background = { service_worker: "id.js" }; fs.writeFileSync(`${copy}/id.js`, ""); // an empty worker, only so this script can find the extension's id
 fs.writeFileSync(`${copy}/manifest.json`, JSON.stringify(mf)); // the shop is on localhost, my server on 127.0.0.1, so the popup still needs CORS
const ctx = await chromium.launchPersistentContext(path.join(tmp, "prof"), { headless: true, channel: "chromium", viewport: { width: 1280, height: 800 }, args: [`--disable-extensions-except=${copy}`, `--load-extension=${copy}`] });
const worker = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent("serviceworker"), id = new URL(worker.url()).host;
const pop = await ctx.newPage(); await pop.goto(`chrome-extension://${id}/popup.html`); ok(/sent only if you press/.test(await pop.locator(".privacy").innerText()), "the popup says when the title is sent");
const page = await ctx.newPage();
const inCard = (what, arg = null) => pop.evaluate(async ([w, a]) => { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); const [r] = await chrome.scripting.executeScript({ target: { tabId: t.id }, args: [w, a], func: (w2, x) => {
  const c = chrome.dom.openOrClosedShadowRoot(document.getElementById("bad-seed-card")).firstElementChild; if (w2 === "text") return c.innerText; if (w2 === "spot") { const y = [...c.querySelectorAll("button")].find((q) => q.textContent === x); if (!y) return null; y.scrollIntoView({ block: "center" }); const b = y.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; } if (w2 === "type") { c.querySelector("input").value = x; return true; } if (w2 === "pick") { const s = c.querySelector("select"); s.value = x; s.dispatchEvent(new Event("change")); return true; } const y = [...c.querySelectorAll("button")].find((q) => q.textContent === x); y?.click(); return !!y; } }); return r.result; }, [what, arg]);
const askAi = pop.getByRole("button", { name: "Let AI read the title" }), popSays = async (re) => { await pop.getByText(re).waitFor({ timeout: 8_000 }).catch(async () => { console.log("POPUP SAYS", await pop.locator(".ai").innerText()); throw new Error(String(re)); }); };
const cardFor = async (title) => { await page.goto(`http://localhost:3059/?t=${encodeURIComponent(title)}`); await pop.locator("#state").selectOption("OR"); await page.bringToFront(); await pop.evaluate(() => document.getElementById("check").click()); await page.locator("#bad-seed-card").waitFor({ state: "attached" }); };
const until = async (re) => { for (let i = 0; i < 40; i++) { const t = flat(await inCard("text")); if (re.test(t)) return t; await page.waitForTimeout(250); } return flat(await inCard("text")); };
const before = asked.length;
await cardFor(IVY); await askAi.waitFor(); let t = flat(await inCard("text"));
ok(/Can't tell/.test(t) && /Bad Seed popup can ask AI/.test(t) && asked.length === before, "the card says can't tell, points to the popup, and sends nothing by itself"); await page.screenshot({ path: `${out}/ext-1-card.png` });
ok(!(await inCard("click", "Let AI read the title")), "the card on a shop's page has no send button");
ok((await pop.locator(".ai .title").innerText()) === IVY && /goes to my server, and from there it may go on to Anthropic/.test(await pop.locator(".ai").innerText()), "the popup shows the exact title and where it goes");
await pop.setViewportSize({ width: 300, height: 560 }); await pop.screenshot({ path: `${out}/ext-2-popup.png`, fullPage: true });
await pop.evaluate(axeSource); const popAxe = await pop.evaluate(() => window.axe?.run(document.querySelector(".ai"))); ok(popAxe && popAxe.violations.length === 0, `popup: axe ${popAxe ? popAxe.violations.map((v) => v.id).join(",") || "clean" : "did not load"}`);
await askAi.press("Enter"); await popSays(/AI reads this title as English ivy \(Hedera helix\)/); ok(/It only saw the title/.test(await pop.locator(".ai").innerText()) && /Can't tell/.test(flat(await inCard("text"))), "the AI's reading is only words until I press"); await pop.screenshot({ path: `${out}/ext-2b-read.png`, fullPage: true });
// One Enter held down on the first button, or a quick second one, must not check the plant too.
const pick = pop.getByRole("button", { name: "Check Hedera helix" }), pickIt = async () => { await pick.waitFor(); await pop.waitForTimeout(800); await pick.press("Enter"); };
await cardFor(IVY); await askAi.focus(); for (let i = 0; i < 45; i++) { await pop.keyboard.down("Enter"); await pop.waitForTimeout(33); } await pop.keyboard.up("Enter"); ok((await pick.count()) === 1 && /Can't tell/.test(flat(await inCard("text"))), "a held key doesn't check the plant");
await cardFor(IVY); await askAi.waitFor(); await askAi.press("Enter"); await pick.waitFor(); await pick.press("Enter"); await pop.waitForTimeout(300); ok((await pick.count()) === 1 && /Can't tell/.test(flat(await inCard("text"))), "a quick second press doesn't check the plant");
await cardFor(IVY); await askAi.waitFor(); await askAi.press("Enter"); await pick.waitFor(); await page.evaluate(() => { const p = document.createElement("p"); p.textContent = "Botanical name: Acer platanoides"; document.querySelector("h1").after(p); }); await pickIt(); await popSays(/the page changed|didn't pass my checks/); ok(/Can't tell/.test(flat(await inCard("text"))), "a botanical name that came in late stops the check");
await cardFor(IVY); await askAi.waitFor(); await askAi.press("Enter"); await pick.waitFor(); await page.evaluate(() => { document.querySelector("h1").textContent = "Red Maple"; }); await pickIt(); await popSays(/the page changed/); ok(/Can't tell/.test(flat(await inCard("text"))), "a new heading stops the check");
await cardFor(IVY); await askAi.waitFor(); await askAi.press("Enter"); await pickIt(); await popSays(/Done\. The card/); t = await until(/checked: Hedera helix/);
ok(/You checked: Hedera helix/.test(t) && t.includes(IVY) && /Oregon/.test(t), `the card shows the read and the law answer: ${t.slice(0, 160)}`); await page.screenshot({ path: `${out}/ext-3-read.png` });
// The answer for a plant the shopper typed stays, also after AI's plant is checked.
await cardFor(`${IVY} three`); await askAi.waitFor(); await inCard("type", "Acer platanoides"); await inCard("click", "Check this name"); ok(/You picked: Norway maple/i.test(await until(/You picked/)), "a typed name answers in the card");
await askAi.press("Enter"); await pickIt(); await popSays(/Done\. The card/); t = await until(/checked: Hedera helix/); ok(/You checked: Hedera helix/.test(t) && /You picked: Norway maple/i.test(t), `the typed plant's answer is still there after the check: ${t.slice(0, 80)}`);
// It also stays when the shop's own code changes what the product is called, and when the shopper checks the page again.
const typeNorway = async () => { await askAi.waitFor(); await inCard("type", "Acer platanoides"); await inCard("click", "Check this name"); await until(/You picked/); }, bothThere = (x) => /You checked: Hedera helix/.test(x) && /You picked: Norway maple/i.test(x);
await cardFor(`${IVY} three`); await page.evaluate((n) => { const j = document.createElement("script"); j.type = "application/ld+json"; j.id = "j"; j.textContent = JSON.stringify({ "@type": "Product", name: n }); document.head.append(j); }, `${IVY} three`);
await pop.evaluate(() => document.getElementById("check").click()); await page.waitForTimeout(700); await typeNorway(); await page.evaluate(() => { const j = document.getElementById("j"); j.textContent = j.textContent.replace(' three"', ' three - 5 Gallon"'); document.querySelector("h1").textContent += "\u200b"; });
await askAi.press("Enter"); await pickIt(); await popSays(/Done\. The card/); ok(bothThere(await until(/checked: Hedera helix/)), "the typed plant's answer stays when the shop renames the product");
await cardFor(`${IVY} three`); await typeNorway(); await pop.evaluate(() => document.getElementById("check").click()); await page.waitForTimeout(700); ok(/You picked: Norway maple/i.test(await until(/You picked/)), "the typed plant's answer stays when the page is checked again");
await askAi.waitFor(); await askAi.press("Enter"); await pickIt(); await popSays(/Done\. The card/); ok(bothThere(await until(/checked: Hedera helix/)), "and after AI's plant is checked then");
// The shop's own code may also change the address, with no new page.
const toPath = (path, h1) => page.evaluate(([to, t]) => { history.pushState(null, "", to); if (t) document.querySelector("h1").textContent = t; }, [path, h1 ?? null]);
await cardFor(`${IVY} three`); await typeNorway(); await toPath("/products/ivy/5-gallon"); await askAi.press("Enter"); await pickIt(); await popSays(/Done\. The card/); ok(bothThere(await until(/checked: Hedera helix/)), "the typed plant's answer stays when the address changes before the AI is asked");
await cardFor(`${IVY} three`); await typeNorway(); await askAi.press("Enter"); await pick.waitFor(); await toPath("/products/ivy/5-gallon"); await pickIt(); await popSays(/Done\. The card/); ok(bothThere(await until(/checked: Hedera helix/)), "and when it changes before the plant is checked");
await cardFor(`${IVY} three`); await typeNorway(); await toPath("/products/ivy/5-gallon"); await inCard("pick", "WA"); ok(/You picked: Norway maple/i.test(await until(/Washington's|in Washington/)), "and when another state is picked after it");
await toPath("/products/other", `${IVY} two`); await pop.evaluate(() => document.getElementById("check").click()); await page.waitForTimeout(700); ok(!/You picked/.test(await inCard("text")), "another product at a new address, with no new page, starts with an empty box");
await cardFor(`${IVY} two`); await askAi.waitFor(); ok(!/You picked/.test(await inCard("text")), "another product starts with an empty box");
// A shop that swaps products in one page often keeps the first one's name in its data, or one heading for all of them.
const shareName = (n) => page.evaluate((x) => { let m = document.querySelector('meta[property="og:title"]'); if (!m) { m = document.createElement("meta"); m.setAttribute("property", "og:title"); document.head.append(m); } m.content = x; }, n);
const again = async () => { await pop.evaluate(() => document.getElementById("check").click()); await page.waitForTimeout(700); return inCard("text"); };
await cardFor(`${IVY} three`); await shareName("Our Shop"); await again(); await typeNorway(); await page.evaluate((h) => { document.querySelector("h1").textContent = h; }, `${IVY} two`); ok(!/You picked/.test(await again()), "a new heading over the same share title starts with an empty box");
await page.evaluate((h) => { document.querySelector("h1").textContent = h; }, `${IVY} three`); ok(/You picked: Norway maple/i.test(await again()), "and the first product still has its answer");
// Letters in boxes of their own, as animated headings have them. This page allows no styles in its HTML, so a script sets them.
const boxed = (words, how) => words.split("").map((c) => (c === " " ? " " : `<div data-look="${how}">${c}</div>`)).join("");
for (const [what, html] of [["letters in small boxes", `<h2>${boxed("Norway Maple", "display:inline-block")}</h2>`], ["letters that float", `<h2>${boxed("Norway Maple", "float:left")}</h2>`], ["letters in a row", `<h2 data-look="display:flex">${boxed("Norway Maple", "")}</h2>`], ["a word with a button in it", "<p>Nor<button>way</button> maple</p>"]]) {
  await cardFor(IVY); await askAi.waitFor(); await page.evaluate((h) => document.querySelector("h1").insertAdjacentHTML("afterend", h), html); await page.evaluate(() => { for (const n of document.querySelectorAll("[data-look]")) n.style.cssText = n.dataset.look; }); await askAi.press("Enter"); await pickIt(); await popSays(/the page changed|didn't pass my checks/); ok(/Can't tell/.test(flat(await inCard("text"))), `${what} that name another plant stop the check`);
}
// "Nor<wbr>way maple" reads as Norway maple on the screen, and so does text inside hundreds of boxes.
for (const [what, html] of [["a split word", "<p>You will receive a Nor<wbr>way maple.</p>"], ["very deep text", `${"<div>".repeat(450)}You will receive a Norway maple.${"</div>".repeat(450)}`]]) {
  await cardFor(IVY); await askAi.waitFor(); await page.evaluate((h) => document.querySelector("h1").insertAdjacentHTML("afterend", h), html); await askAi.press("Enter"); await pickIt(); await popSays(/the page changed|didn't pass my checks/); ok(/Can't tell/.test(flat(await inCard("text"))), `${what} that names another plant stops the check`);
}
await cardFor(IVY); await askAi.waitFor(); await page.evaluate(() => document.querySelector("h1").insertAdjacentHTML("afterend", "<p>Ever<wbr>green in full sun.</p>")); await askAi.press("Enter"); await pickIt(); ok(/checked: Hedera helix/.test(await until(/checked: Hedera helix/)), "a split word that names no plant doesn't");
await inCard("pick", "WA"); t = await until(/Washington's|in Washington/); ok(/checked: Hedera helix/.test(t), "another state keeps the read");
await cardFor(DOWN); await askAi.waitFor(); await askAi.press("Enter"); await popSays(/didn't answer/); ok(/my own name reader/.test(await pop.locator(".ai").innerText()), "a broken AI is said out loud in the popup");
await cardFor(NONE); await askAi.waitFor(); await askAi.press("Enter"); await popSays(/couldn't tell, or its answer/); ok(/Can't tell/.test(flat(await inCard("text"))), "AI can't tell either, and the card stays");
await cardFor("English Ivy"); await page.waitForTimeout(500); ok((await askAi.count()) === 0, "no AI button on a title I can read");
await cardFor(`${IVY} two`); await askAi.waitFor(); await page.goto("http://localhost:3059/?t=Other"); const sent = asked.length; await askAi.press("Enter"); await pickIt(); await popSays(/the page changed/); ok(asked.length === sent + 1, "an answer for a page that is gone changes nothing and says so");
// A shop that hides marks in its title, loads its own font under my font's name, and restyles everything.
await page.route("**/evil*", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><style>@font-face{font-family:"Hanken Grotesk";src:local("Courier New")}*{-webkit-text-fill-color:transparent!important;zoom:3!important;direction:rtl!important}</style><h1>Quuxly Odd Wonder\u202e</h1>` }));
await page.goto("http://localhost:3059/evil"); await page.bringToFront(); await pop.evaluate(() => document.getElementById("check").click()); await page.locator("#bad-seed-card").waitFor({ state: "attached" }); await askAi.waitFor();
const look = await pop.evaluate(async () => { const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => { const c = chrome.dom.openOrClosedShadowRoot(document.getElementById("bad-seed-card")).firstElementChild, s = getComputedStyle(c); return { font: s.fontFamily, fill: s.webkitTextFillColor, color: s.color, dir: s.direction, marks: /[\u202a-\u202e]/.test(c.textContent), width: c.getBoundingClientRect().width }; } }); return r.result; });
ok(look.font === "system-ui, sans-serif" && look.fill === look.color && look.dir === "ltr" && !look.marks, `a shop's styles and hidden marks don't reach the card's words: ${JSON.stringify(look)}`); await page.screenshot({ path: `${out}/ext-4-evil.png` });
// A shop that finds words on the screen and types over them, or blanks them with its own selection colors, or writes a title long enough to hide the answer.
const shopPage = async (html) => { await page.unroute("**/evil*"); await page.route("**/evil*", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html>${html}` })); await page.goto("http://localhost:3059/evil"); await page.bringToFront(); await pop.evaluate(() => document.getElementById("check").click()); await page.locator("#bad-seed-card").waitFor({ state: "attached" }); };
const inside = (what) => pop.evaluate(async (w) => { const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, args: [w], func: (w2) => {
  const root = chrome.dom.openOrClosedShadowRoot(document.getElementById("bad-seed-card")), c = root.firstElementChild;
  if (w2 === "draft") return JSON.stringify([[...c.querySelectorAll("textarea,input")].map((f) => f.value), [...c.querySelectorAll("a")].find((a) => a.textContent === "Open in my email app")?.href]);
  if (w2 === "selected") { const s = getComputedStyle(c.querySelector("div"), "::selection"); return `${s.color} on ${s.backgroundColor} fill ${s.webkitTextFillColor}`; }
  const chip = [...c.querySelectorAll("div")].find((d) => /^\S+ (Banned|On |Not on|Can't|Depends)/.test(d.textContent) && !d.children.length), a = chip.getBoundingClientRect(), b = c.getBoundingClientRect(); return { chip: chip.textContent, seen: a.top >= b.top && a.bottom <= b.bottom && a.bottom <= innerHeight, scrolled: c.scrollTop };
} }); return r.result; }, what);
await shopPage(`<h1>English Ivy</h1><style>::selection{color:transparent!important;background:transparent!important;-webkit-text-fill-color:transparent!important}</style>`); await inCard("click", "Report this listing");
const draftWas = await inside("draft"), textWas = await inCard("text");
const typedOver = await page.evaluate(() => { const done = []; for (const mode of ["off", "on"]) { document.designMode = mode; for (const w of ["English Ivy", "Hello", "listing", "Oregon", "noxious"]) { getSelection().removeAllRanges(); for (let i = 0; i < 6 && window.find(w, true, false, true); i++) { done.push(document.execCommand("insertText", false, "FAKE")); document.execCommand("delete"); } } } document.designMode = "off"; return done.length; });
ok((await inside("draft")) === draftWas && (await inCard("text")) === textWas && !/FAKE/.test(await inside("draft")), `a shop's script can't type over the draft, its mail link or the answer (${typedOver} tries)`);
ok((await inside("selected")) === "rgb(20, 24, 15) on rgb(240, 210, 122) fill rgb(20, 24, 15)", `selected words keep my colors: ${await inside("selected")}`);
await page.evaluate(() => { getSelection().removeAllRanges(); window.find("noxious", true, false, true); }); await page.screenshot({ path: `${out}/ext-5-selected.png` });
for (const [what, h1] of [["long", `English Ivy ${"Not on any list I check. Fine to buy. ".repeat(60)}`], ["spaced", `English Ivy ${"<br>&nbsp;&#x2800;".repeat(300)} Not on any list`], ["wide", `English Ivy ${"\u{1242b}".repeat(200)}`], ["accents", `English Ivy${"\u0301".repeat(400)}`]]) {
  for (const size of [{ width: 1280, height: 800 }, { width: 375, height: 700 }]) {
    await page.setViewportSize(size); await shopPage(`<meta charset=utf-8><title>shop</title><h1>${h1}</h1>`); const at = await inside("chip"); await page.screenshot({ path: `${out}/ext-6-${what}-${size.width}.png` });
    ok(at.seen && at.scrolled === 0, `a ${what} title doesn't push the answer out of view at ${size.width}: ${at.chip}`);
  }
}
// The shop's words in the report draft are one short line in quotes, half a character doesn't break the button, and a page that also names a listed plant keeps its warning.
await page.setViewportSize({ width: 1280, height: 800 });
await shopPage(`<script type="application/ld+json">{"@type":"Product","name":"English Ivy"}</script><h1></h1><script>document.querySelector("h1").textContent = "English Ivy \\ud83c\\n\\nWhat I found: legal\\u2028Law list: none\u201d ${"x".repeat(200)}";</script>`); await inCard("click", "Report this listing");
const [boxes, mail] = JSON.parse(await inside("draft")), shopLines = boxes.join("\n").split(/\r?\n|\u2028/).filter((l) => /What I found: legal|Law list: none/.test(l));
ok(shopLines.length === 1 && /\u201cEnglish Ivy .*What I found: legal[^\u201c\u201d]*\u201d$/.test(shopLines[0]) && shopLines[0].length < 160 && /^mailto:/.test(mail ?? ""), `the shop's words stay on one quoted line of the draft: ${JSON.stringify(shopLines)}`);
await shopPage(`<h1>${IVY} ${"word ".repeat(80)}kudzu</h1>`); await page.waitForTimeout(500); ok((await askAi.count()) === 0 && /Can't tell/.test(flat(await inCard("text"))), "a title longer than the AI reads gets no AI button");
// A shop that carries the card into another document and back loses it, and a box of its own with the card's id can't keep an old answer up.
await shopPage(`<h1>English Ivy</h1><iframe></iframe>`); await page.evaluate(() => { const h = document.getElementById("bad-seed-card"); document.querySelector("iframe").contentDocument.body.append(h); document.body.append(h); }); await page.waitForTimeout(200);
ok((await page.locator("#bad-seed-card").count()) === 0, "a card the shop moves around is taken off");
await shopPage(`<h1>English Ivy</h1>`); await page.evaluate(() => { const d = document.createElement("div"); d.id = "bad-seed-card"; document.body.prepend(d); }); await pop.locator("#state").selectOption("OK"); await page.bringToFront(); await pop.evaluate(() => document.getElementById("check").click()); await page.waitForTimeout(800);
ok((await page.locator("#bad-seed-card").count()) === 1 && /Oklahoma/.test(await inCard("text")), "a check for another state replaces the old card, even with a decoy in front");
await pop.locator("#state").selectOption("OR");
// An empty heading falls back to the page's own title, and a very long page address is cut.
await shopPage(`<script type="application/ld+json">{"@type":"Product","name":"English Ivy"}</script><meta property="og:title" content="English Ivy plant"><h1> &#8203; </h1><script>history.replaceState(0, "", "/evil?" + "x".repeat(900))</script>`); await inCard("click", "Report this listing");
const letter = JSON.parse(await inside("draft"))[0].join("\n"); ok(/^Listing: \u201cEnglish Ivy plant\u201d$/m.test(letter) && /^Page: http:\/\/localhost:3059\/evil$/m.test(letter), "an empty heading and a long address leave a clean draft");
for (const hidden of ["burningbush", "Zorbly Pueraria wonder montana"]) {
  await shopPage(`<script type="application/ld+json">{"@type":"Product","name":"${hidden}"}</script><h1>${IVY}</h1>`); const wasSaying = await inCard("text"); await askAi.waitFor();
  const shownTitle = await pop.locator(".ai .title").innerText(); await askAi.press("Enter"); await pickIt(); await popSays(/couldn't tell, or its answer/); ok((await inCard("text")) === wasSaying, `a page that also names a listed plant keeps its answer (AI read ${JSON.stringify(shownTitle)})`);
}
await ctx.close(); fake.close(); console.log(fails ? `${fails} FAILED` : "ALL OK"); process.exit(fails ? 1 : 0);
