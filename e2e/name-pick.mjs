// BASE=<url> TOOLS=<folder with playwright and axe-core> node e2e/name-pick.mjs <out folder> [375|1440]   (run from the repo)
// The "Type the plant's name" box under a "Can't tell", on the answer page and on the shop card, at 375 (touch) and 1440.
// Checks what each kind of typed text gets, that the card's own answer never changes, and that nothing typed leaves the browser.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const need = createRequire(path.resolve(process.env.TOOLS, "x.js"));
const { chromium } = need("playwright"); const AXE = fs.readFileSync(need.resolve("axe-core/axe.min.js"), "utf8");
const BASE = process.env.BASE, out = path.resolve(process.argv[2]), only = process.argv[3]; fs.mkdirSync(out, { recursive: true });
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? "ok  " : "FAIL", m); };
const NOTE = "This answer is for the plant you picked, not for what the shop is selling.";
const NONE = "I don't have a plant by that name, so I still can't tell.";
const TITLE = "Midnight Sparkle Patio Favorite", TITLE_2 = "Glimmer Cascade Patio Favorite";
const NO_LIST = "AZ"; // no list of its own in the data; if one is added, use another state without one
const shop = (title) => `<!doctype html><html lang="en"><head><title>Shop</title><meta name="viewport" content="width=device-width"></head><body style="margin:0;font:16px sans-serif"><main style="padding:24px"><h1>${title}</h1><p>A test page, not a real shop.</p></main><script src="/bad-seed-content.js"></script></body></html>`;

const browser = await chromium.launch();
async function open(width, url, title) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 812 : 900 }, hasTouch: width < 500, isMobile: width < 500, reducedMotion: "reduce" });
  const page = await ctx.newPage(); const sent = [], errs = [];
  page.on("request", (r) => sent.push(`${r.method()} ${decodeURIComponent(r.url())} ${r.postData() ?? ""}`)); page.on("pageerror", (e) => errs.push(String(e)));
  if (title) await page.route("**/test-shop/*", (r) => r.fulfill({ contentType: "text/html", body: shop(title(r.request().url())) }));
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  return { ctx, page, sent, errs };
}
const flat = async (l) => (await l.innerText()).replace(/\s+/g, " ");

/** The same steps on either surface: `box` is the part of the page that holds the input, the short line and the answer. */
async function steps({ where, page, sent, box, chip, shot, shared, atLeast }) {
  const input = box.getByLabel("Type the plant's name"), say = box.getByRole("status"), choices = box.getByRole("list", { name: "Plants with that name" }).getByRole("button");
  const enter = async (t) => { await input.fill(t); await input.press("Enter"); };
  ok(await input.inputValue() === "" && await choices.count() === 0, `${where}: starts empty, nothing picked`);
  await shot("0-box");
  await box.getByRole("button", { name: "Check this name" }).click(); await say.filter({ hasText: "Type a plant's name first." }).waitFor(); ok(true, `${where}: empty text asks for a name`); await shot("1-empty");
  const mark = sent.length;
  await enter("burning bush"); await box.getByText(NOTE).waitFor(); const found = await flat(box);
  ok(/You picked: Burning ?bush \(?Euonymus alatus/i.test(found) && /Source:/.test(found), `${where}: found name: ${found.slice(60, 260)}`); ok(/Can't tell|Can’t tell/.test(await flat(chip)), `${where}: the card still says Can't tell`); await shot("2-found");
  await input.fill(shared); await choices.first().waitFor(); const n = await choices.count(); ok(n >= atLeast && await box.getByText(NOTE).count() === 0, `${where}: several plants: all ${n} shown, none picked`);
  await input.press("Enter"); await say.filter({ hasText: new RegExp(`“${shared}” fits \\d+ plants\\.( Here are ${n}\\.)? Pick the one you mean`) }).waitFor(); ok(await box.getByText(NOTE).count() === 0, `${where}: Enter doesn't choose for you`);
  const row = await choices.first().evaluate((b) => { const [a, l] = [b.querySelector("span"), b.querySelector("em")].map((e) => (e ?? b.firstChild.parentElement).getBoundingClientRect()); return { left: a.left - b.getBoundingClientRect().left, gap: l.left - a.right }; }).catch(() => null);
  if (where.startsWith("site")) ok(row && row.left < 20 && row.gap > 2, `${where}: names start at the left with a space before the scientific name ${JSON.stringify(row)}`); await shot("3-several");
  await input.fill("maple"); await say.filter({ hasText: "Showing 8 of" }).waitFor(); await shot("4-part");
  // By keyboard alone: past the button, into the list, pick the second one.
  await input.focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); if (!(await choices.first().evaluate((e) => e === e.getRootNode().activeElement))) await page.keyboard.press("Tab");
  await page.keyboard.press("Tab"); const second = await flat(choices.nth(1)); await page.keyboard.press("Enter"); await box.getByText(NOTE).waitFor();
  const latin = await box.locator("em").first().innerText().catch(() => ""); const focus = await page.evaluate(() => document.activeElement?.textContent ?? "");
  ok(focus.startsWith("You picked:"), `${where}: keyboard pick of “${second}” moves to its answer: ${focus} ${latin && ""}`); await shot("5-keyboard-pick");
  await enter("Glimmerwort of Nowhere"); await say.filter({ hasText: NONE }).waitFor(); ok(await box.getByText(NOTE).count() === 0, `${where}: unknown name stays Can't tell and the old answer is gone`); await shot("6-unknown");
  await input.fill(""); await input.pressSequentially("w".repeat(130), { delay: 0 }); ok((await input.inputValue()).length === 100, `${where}: typing stops at 100 letters`); await input.press("Enter"); await say.filter({ hasText: NONE }).waitFor(); await shot("7-long");
  await enter('<img src=x onerror="window.hit=1"> 日本 🌱'); await say.filter({ hasText: NONE }).waitFor(); ok(!(await page.evaluate(() => window.hit)) && await box.locator("img").count() === 0, `${where}: odd characters stay plain text`); await shot("8-odd");
  const after = sent.slice(mark).filter((r) => !/\/plant-names $/.test(r)); ok(!after.some((r) => /burning|oak|hawkweed|maple|glimmer|wwww|onerror|EUAL|sweetflag/i.test(r)), `${where}: nothing typed or picked was sent (${after.length} other requests)`);
  ok(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length) === 0, `${where}: nothing saved`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where}: no sideways scroll`);
  const small = await box.locator("button,input").evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 44).length); ok(small === 0, `${where}: everything to tap is 44 px tall`);
  await enter("burning bush"); await box.getByText(NOTE).waitFor();
  await page.addScriptTag({ content: AXE }).catch(async () => page.evaluate(AXE)); const bad = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] })).violations.map((v) => `${v.id}: ${v.nodes[0].target}`));
  ok(bad.length === 0, `${where}: axe finds nothing ${bad.join("; ")}`);
  return { input, say, enter };
}

async function site(width) {
  const where = `site ${width}`, list = (state, ...lines) => `/result?${new URLSearchParams({ state, list: lines.join("\n") })}`;
  const { ctx, page, sent, errs } = await open(width, list("NY", TITLE, "Kudzu", TITLE_2));
  const cards = page.locator("article"), boxOf = (i) => cards.nth(i).locator("div", { has: page.getByLabel("Type the plant's name") }).first();
  const shown = (box) => box.getByLabel("Type the plant's name").filter({ visible: true }).count();
  ok(await shown(page) === 2 && await shown(cards.nth(1)) === 0 && /Is this the plant\?/.test(await cards.nth(1).innerText()), `${where}: a box under each name not found; Kudzu asks, with its box behind “No, pick another”`);
  await cards.nth(1).locator("summary", { hasText: "No, pick another" }).click(); ok(await shown(cards.nth(1)) === 1, `${where}: “No, pick another” opens the box`);
  await cards.nth(1).getByRole("button", { name: "Yes, check it" }).click(); await cards.nth(1).getByText("You said this is Kudzu").waitFor(); await page.waitForLoadState("networkidle"); ok(await page.getByLabel("Type the plant's name").count() === 2, `${where}: after the yes, Kudzu has its answer and no box`);
  ok(!sent.some((r) => r.includes("/plant-names")), `${where}: the names file waits until the box is used`);
  const cart = await page.locator("main").innerText();
  const shot = async (name) => { const size = page.viewportSize(); await page.setViewportSize({ width, height: 1700 }); await cards.first().screenshot({ path: `${out}/site-${width}-${name}.png` }); await page.setViewportSize(size); };
  await steps({ where, page, sent, box: boxOf(0), chip: cards.first().locator("> span").first(), shot, shared: "hybrid oak", atLeast: 9 });
  ok(await boxOf(2).count() === 1 && await cards.nth(2).getByText(NOTE).count() === 0 && await cards.nth(2).getByLabel("Type the plant's name").inputValue() === "", `${where}: a second title keeps its own empty box`);
  const two = cards.nth(2).getByLabel("Type the plant's name"); await two.fill("kudzu"); await two.press("Enter"); await page.waitForTimeout(300); ok(/Euonymus/.test(await cards.first().innerText()), `${where}: using the second box leaves the first answer alone`);
  await page.screenshot({ path: `${out}/site-${width}-9-two-titles.png`, fullPage: true });
  ok(cart.split("Type the plant's name")[0] === (await page.locator("main").innerText()).split("Type the plant's name")[0], `${where}: everything above the box is the same as before the picks`);
  await page.locator("select").first().selectOption("NH"); await Promise.all([page.waitForURL(/state=NH/), page.locator("form:has(select) button").first().click()]); await page.waitForLoadState("networkidle");
  ok(await page.getByText(NOTE).count() === 0 && await page.getByLabel("Type the plant's name").first().inputValue() === "", `${where}: a new state starts with an empty box and no old answer`); await page.screenshot({ path: `${out}/site-${width}-10-new-state.png` });
  await page.goto(BASE + list(NO_LIST, "Burning bush")); await page.getByRole("button", { name: "Yes, check it" }).click(); await page.getByText("You said this is Burning bush").waitFor(); ok(await page.getByLabel("Type the plant's name").count() === 0, `${where}: ${NO_LIST} has no lists of its own: a plant with a yes gets no box`); await page.screenshot({ path: `${out}/site-${width}-11-no-list-known.png`, fullPage: true });
  await page.goto(BASE + list(NO_LIST, TITLE)); await page.getByLabel("Type the plant's name").fill("burning bush"); await page.getByLabel("Type the plant's name").press("Enter"); await page.getByText(NOTE).waitFor(); ok(/federal/i.test(await cards.first().innerText()), `${where}: there, a pick says it only has the federal list`); await cards.first().screenshot({ path: `${out}/site-${width}-12-no-list-pick.png` });
  // "Check as 2 plants" on the first line moves the cards along by one: a pick must not land under another listing.
  await page.goto(BASE + list("NY", "Spurge, Myrtle", TITLE, TITLE_2)); const last = page.locator("article", { hasText: `You typed: ${TITLE_2}` }).getByLabel("Type the plant's name"); await last.fill("burning bush"); await last.press("Enter"); await page.getByText(NOTE).waitFor();
  await page.locator("article").first().getByRole("link", { name: /2 plants/ }).click(); await page.waitForFunction(() => document.querySelectorAll("article").length === 4 && !/%2C/i.test(location.search)); await page.waitForTimeout(500);
  const under = page.locator("article", { hasText: `You typed: ${TITLE}` }); ok(await under.count() === 1 && await under.getByText(NOTE).count() === 0 && await under.getByLabel("Type the plant's name").inputValue() === "", `${where}: splitting another line never moves a pick to a different listing`);
  // The names file fails once: a plain line, then it works.
  await page.route("**/plant-names", (r) => r.abort()); await page.goto(BASE + list("NY", TITLE)); const again = page.getByLabel("Type the plant's name"); await again.fill("kudzu"); await page.getByText("My plant names didn't load. Check your connection and try again.").waitFor(); await cards.first().screenshot({ path: `${out}/site-${width}-13-no-connection.png` });
  await page.unroute("**/plant-names"); await again.press("Enter"); await page.getByText(/fits? \d+ plants|Pueraria montana/).first().waitFor(); ok(true, `${where}: a failed download says so and the next try works`);
  ok(errs.length === 0, `${where}: no page errors ${errs.slice(0, 2)}`); await ctx.close();
}

async function card(width) {
  const where = `card ${width}`; const { ctx, page, sent, errs } = await open(width, "/test-shop/one", (u) => (u.endsWith("one") ? TITLE : u.endsWith("two") ? TITLE_2 : "Burning Bush"));
  const root = page.locator("#bad-seed-card"); await root.waitFor(); await root.locator("#bad-seed-state").selectOption("NY"); const more = async () => { const b = root.getByRole("button", { name: "Show more" }); if (await b.count()) await b.click(); }; await more();
  const box = root.locator("div", { has: page.locator("#bad-seed-pick") }).last(); const shot = async (name) => { await page.screenshot({ path: `${out}/card-${width}-${name}.png` }); };
  const { input } = await steps({ where, page, sent, box, chip: root.locator("> div", { hasText: /Can.t tell/ }).first(), shot, shared: "hawkweed", atLeast: 2 });
  ok(await box.getAttribute("aria-live") === "off", `${where}: only the short line speaks while typing`);
  await root.locator("#bad-seed-state").selectOption("NH"); await root.getByText(NOTE).waitFor(); const nh = await flat(root); ok(/New Hampshire/.test(nh) && /Euonymus alatus/.test(nh) && await root.locator("#bad-seed-pick").inputValue() === "", `${where}: a new state answers for the same plant`); await root.getByText(NOTE).scrollIntoViewIfNeeded(); await shot("9-new-state");
  await root.locator("#bad-seed-state").selectOption(NO_LIST); await root.getByText(/federal/i).first().waitFor(); ok(true, `${where}: ${NO_LIST}: the pick says only the federal list is loaded`); await shot("10-no-list");
  await page.goto(BASE + "/test-shop/two"); await root.waitFor(); await more(); ok(await root.locator("#bad-seed-pick").inputValue() === "" && await root.getByText(NOTE).count() === 0, `${where}: a second title starts with an empty box`); await shot("11-second-title");
  await page.goto(BASE + "/test-shop/known"); await root.waitFor(); ok(await root.locator("#bad-seed-pick").count() === 0, `${where}: a title it can read asks first, and has no box until “No, pick another”`); await shot("12-known");
  ok(errs.length === 0 && !!input, `${where}: no page errors ${errs.slice(0, 2)}`); await ctx.close();
}
for (const w of [375, 1440]) if (!only || Number(only) === w) await Promise.all([site, card].map((run) => run(w).catch((e) => ok(false, `${run.name} ${w} stopped: ${String(e).slice(0, 500)}`))));
await browser.close(); console.log(fails ? `${fails} FAILED` : "ALL OK"); process.exit(fails ? 1 : 0);
