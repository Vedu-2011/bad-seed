import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
// @ts-expect-error The HTML parser ships inside next without types; using it here avoids a new dependency.
import { parse } from "next/dist/compiled/node-html-parser";
import { compactBundle, expandBundle } from "../../lib/ext-bundle";
import { indexFor, matchName, nameOnlyFor } from "../../lib/match";
import { labelledName, readPage, type PageNode, type PageSignals } from "../../lib/pagename";
import { DataBundle } from "../../lib/schema";
import { verdictFor } from "../../lib/verdict";
import { namesThis, printedNames, readShopPage, textOf } from "../../extension/src/printed-name";
// @ts-expect-error Plain JavaScript, shared with the page test's own script.
import { PAGES } from "../../scripts/benchmark/page-names/pages.mjs";

// The botanical name a page prints comes first, then the title. Pages here are made up, except the two real layouts in fixtures/.
const live = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const others = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const compact = compactBundle({ ...live, name_only: nameOnlyFor(live, others) }, {});
const { bundle } = expandBundle(compact), index = indexFor(bundle), listed = new Set(bundle.entries.map((e) => e.usda_symbol!));
const DIR = path.join(__dirname, "fixtures");
const docOf = (html: string) => parse(html, { comment: false, blockTextElements: { script: true, style: true } });
type Doc = ReturnType<typeof docOf>;
const signals = (doc: Doc): PageSignals => ({
  jsonLd: doc.querySelectorAll('script[type="application/ld+json"]').map((n: { textContent: string }) => n.textContent),
  ogTitle: doc.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? null,
  h1: doc.querySelector("h1") ? textOf(doc.querySelector("h1") as unknown as PageNode) : null, labelled: null,
});
const bodyOf = (doc: Doc) => doc.querySelector("body") as unknown as PageNode;
const shop = (title: string, body: string, after = "") => `<html><head></head><body><main><div><div><h1>${title}</h1></div>${body}</div>${after}</main></body></html>`;
const readHtml = (html: string) => { const doc = docOf(html); return readShopPage(signals(doc), printedNames(bodyOf(doc), index), index, listed)!; };
const names = (body: string, after = "") => printedNames(bodyOf(docOf(shop("English Ivy", body, after))), index).map((p) => p.name);
const label = (n: string) => `<p>Botanical Name: <i>${n}</i></p>`;

describe("the made-up shop pages", () => {
  interface Page { id: string; kind: string; html: string; want: string | null }
  const symbol = (n: string) => matchName(n, index).usda_symbol;
  it.each((PAGES as Page[]).map((p) => [p.id, p] as const))("%s never names a wrong plant", (_id, p) => {
    const r = readHtml(p.html), got = r.clash ? null : symbol(r.name);
    if (got) expect(got).toBe(p.want && symbol(p.want));
    if (p.kind === "trap") expect(got).toBeNull();
  });
});

describe("the two real shop layouts", () => {
  it.each(fs.readdirSync(DIR).filter((f) => f.endsWith(".html")))("%s reads the same as before", (file) => {
    const doc = docOf(fs.readFileSync(path.join(DIR, file), "utf8")), s = signals(doc);
    expect(readShopPage(s, printedNames(bodyOf(doc), index), index, listed)).toEqual(readPage({ ...s, labelled: labelledName(bodyOf(doc)) }, index));
  });
});

describe("which printed names count", () => {
  const ROSE = label("Lobelia cardinalis"), CARD = `<a href="/products/lobelia"><img src="x.jpg"></a>${ROSE}`;
  it.each([
    ["a menu before the title", "", `<nav>${ROSE}</nav>`],
    ["a cart drawer", "", `<div class="cart-drawer">${CARD}</div>`],
    ["a related box", "", `<section id="related-products">${CARD}</section>`],
    ["a list of product cards", "", `<div><h3><a href="/products/lobelia">Lobelia</a></h3>${ROSE}</div>`],
    ["a review", `<div itemprop="review">${ROSE}</div>`, ""],
    ["an article with a product card", "", `<article>${CARD}</article>`],
    ["a card under a heading about other plants", `<h2>You may also like</h2><div>${CARD}</div>`, ""],
    ["hidden in a script", `<script>Botanical Name: Lobelia cardinalis</script>`, ""],
    ["a sentence", "<p>Botanical name is on the tag</p>", ""],
  ])("%s doesn't", (_what, body, after) => {
    expect(names(body, after)).toEqual([]);
    expect(names(label("Hedera helix") + body, after)).toEqual(["Hedera helix"]);
  });
  it.each([
    ["a box named for a cart", `<div class="cart-drawer">${ROSE}</div>`], ["a box named for other products", `<section id="related-products">${ROSE}</section>`], ["an article", `<article>${ROSE}</article>`],
    ["under a heading about other plants", `<h2>You may also like</h2><div>${ROSE}</div>`], ["under a second page title", `<h1>Zorb</h1>${ROSE}`], ["a box with a link to a product", `<div><a href="/products/lobelia">Lobelia</a>${ROSE}</div>`],
  ])("%s may still be about this plant, so a name printed there can only make it \"Can't tell\"", (_what, part) => {
    expect(readHtml(shop("English Ivy", part)).clash).toBeDefined();
    expect(readHtml(shop("Zorbly Ivy", part.replace(ROSE, label("Hedera helix")))).from).toBe("title");
  });
  it("one in a tab, an accordion or an aside in the title's own box does", () => {
    for (const tag of ["aside", "details", "section"]) expect(names(`<${tag}>${label("Hedera helix")}</${tag}>`)).toEqual(["Hedera helix"]);
  });
  it("starts again after a heading as big as the one about other plants", () => {
    expect(names(`<h3>Reviews</h3><p>Nice</p><h3>Details</h3>${label("Hedera helix")}`)).toEqual(["Hedera helix"]);
  });
  it("reads capitals and small letters", () => {
    expect(names(label("HEDERA HELIX"))).toEqual(["Hedera helix"]);
    expect(names(label("hedera helix"))).toEqual(["Hedera helix"]);
  });
  it("reads the plant's own name after many other products' names, and never gives up on a page full of labels", () => {
    const others = `<div class="related">${CARD.repeat(60)}</div>`;
    expect(names(others + label("Hedera helix"))).toEqual(["Hedera helix"]);
    expect(readHtml(shop("English Ivy", others + label("Lobelia cardinalis"))).clash?.why).toBe("differ");
    expect(names(label("Hedera helix").repeat(60) + label("Lobelia cardinalis"))).toEqual(["Hedera helix", "Lobelia cardinalis"]);
  });
  it("many varieties of one plant never hide a second plant", () => {
    const kinds = Array.from({ length: 60 }, (_, i) => label(`Hedera helix 'Kind${String.fromCharCode(65 + (i % 26))}${i}'`)).join("");
    expect(readHtml(shop("English Ivy", kinds)).clash).toBeUndefined();
    expect(readHtml(shop("English Ivy", kinds + label("Lobelia cardinalis"))).clash).toEqual({ why: "several", plants: ["Hedera helix", "Lobelia cardinalis"] });
  });
  it("stays quick on a page stuffed with labels", () => {
    const t1 = performance.now(), kinds = Array.from({ length: 5000 }, (_, i) => label(`Hedera helix 'Kind${i}'`)).join("");
    expect(names(kinds).length).toBeLessThanOrEqual(40);
    expect(performance.now() - t1).toBeLessThan(3000);
    const t0 = performance.now();
    expect(names(label("Hedera helix").repeat(5000))).toEqual(["Hedera helix"]);
    const many = Array.from({ length: 5000 }, (_, i) => label(`Fakeus plant${String.fromCharCode(97 + (i % 26), 97 + (Math.floor(i / 26) % 26), 97 + Math.floor(i / 676))}`)).join("");
    expect(names(many).length).toBeLessThanOrEqual(40);
    expect(readHtml(shop("English Ivy", many)).clash?.why).toBe("several");
    expect(names(`${"<div>".repeat(600)}${label("Hedera helix")}${"</div>".repeat(600)}`)).toEqual([]); // too deep to follow
    names(`<p>${"Botanical Name ".repeat(20_000)}</p>`);
    expect(performance.now() - t0).toBeLessThan(3000);
  });
});

describe("the printed name and the title", () => {
  const read = (title: string, ...printed: string[]) => readHtml(shop(title, printed.map(label).join("")));
  it("agree: the title's own words stay, or the variety only the page gives", () => {
    expect(read("Black Knight Butterfly Bush", "Buddleia davidii")).toEqual({ name: "Black Knight Butterfly Bush", from: "title" });
    expect(read("English Ivy", "Hedera helix 'Baltica'")).toEqual({ name: "Hedera helix 'Baltica'", from: "label" });
  });
  it("differ: Can't tell, whichever of the two is on a list", () => {
    expect(read("English Ivy", "Lobelia cardinalis").clash).toEqual({ why: "differ", plants: ["Hedera helix", "Lobelia cardinalis"] });
    expect(read("Lobelia cardinalis", "Hedera helix").clash).toEqual({ why: "differ", plants: ["Lobelia cardinalis", "Hedera helix"] });
    expect(read("English Ivy", "Fakeus plantus").clash?.why).toBe("differ");
  });
  it("two plants that only share a species word differ, even when my data doesn't have the printed one", () => {
    for (const [title, printed] of [["Japanese Honeysuckle", "Fatsia japonica"], ["Japanese Barberry", "Spiraea thunbergii"], ["English Ivy", "Hosta helix"], ["Butterfly Bush", "Aucuba davidii"]]) expect(read(title, printed).clash?.why, printed).toBe("differ");
    for (const printed of ["Buddleia davidii", "Buddleja davidii", "Budleja davidii"]) expect(read("Butterfly Bush", printed).clash, printed).toBeUndefined();
  });
  it("several plants: Can't tell, on one line or on two", () => {
    expect(read("English Ivy", "Hedera helix", "Lobelia cardinalis").clash?.why).toBe("several");
    expect(read("English Ivy", "Hedera helix, Lobelia cardinalis").clash).toEqual({ why: "several", plants: ["Hedera helix", "Lobelia cardinalis"] });
  });
  it("fills in a title I can't read, and keeps its extra words as the variety", () => {
    const r = read("Crimson Cutie Barberry", "Berberis thunbergii");
    expect(r).toEqual({ name: "Berberis thunbergii 'Crimson Cutie'", from: "both" });
    expect(verdictFor(r.name, "NY", bundle, index, "2026-12-25").usda_symbol).toBe("BETH");
  });
  it.each([
    ["Mystery Vine", "Hedera helix"], ["Butterfly Bush Fertilizer", "Buddleja davidii"], ["Native Common Reed Plant", "Phragmites australis"],
    ["Barberry and Privet Pair", "Berberis thunbergii"], ["Seedless Barberry", "Berberis thunbergii"], ["Barberry 'Crimson Cutie'", "Berberis thunbergii 'Rose Glow'"],
  ])("doesn't fill in %s from %s", (title, printed) => {
    const r = read(title, printed);
    expect(r.clash ? null : matchName(r.name, index).usda_symbol).toBeNull();
  });
});

describe("a name printed somewhere else on the page", () => {
  const tile = (n: string, name = "Red Maple") => `<div class="tile"><a href="/red-maple.html">${name}</a>${label(n)}</div>`;
  const plantOf = (html: string) => { const r = readHtml(html); return r.clash ? null : matchName(r.name, index).usda_symbol; };
  it.each([
    ["Goes great with", (b: string) => `<section class="grid"><h2>Goes great with</h2>${b}</section>`], ["Complete the look", (b: string) => `<section><h2>Complete the look</h2>${b}</section>`],
    ["a heading I don't know", (b: string) => `<section><h3>Zorbly wonders</h3>${b}</section>`], ["You might like, in a plain box", (b: string) => `<div><div>You might like</div>${b}</div>`],
    ["Shoppers also bought", (b: string) => `<div><div>Shoppers also bought</div>${b}</div>`], ["no heading", (b: string) => `<div>${b}</div>`],
    ["relatedProducts", (b: string) => `<div class="relatedProducts">${b}</div>`], ["productRecommendations", (b: string) => `<div class="productRecommendations">${b}</div>`],
    ["a small cart", (b: string) => `<div class="minicart-wrapper">${b}</div>`], ["a basket", (b: string) => `<div class="basket-panel">${b}</div>`],
    ["a hidden quick view", (b: string) => `<div style="display: none">${b}</div>`], ["hidden", (b: string) => `<div hidden>${b}</div>`], ["hidden from a reader", (b: string) => `<div aria-hidden="true">${b}</div>`],
    ["a heading with details under it", (b: string) => `<section><h2>Zorbly wonders</h2>${b.replace("<p>", "<h3>Details</h3><p>")}</section>`],
  ])("under %s never names the plant", (_what, box) => {
    for (const [inside, after] of [[box(tile("Acer rubrum")), ""], ["", box(tile("Acer rubrum"))]]) expect(plantOf(shop("Crimson King Maple", inside, after))).toBeNull();
    // It doesn't change what a title says that I can read, either.
    const r = readHtml(shop("Japanese Barberry", box(tile("Berberis thunbergii 'Crimson Cutie'", "Barberry"))));
    expect(r.name).toBe("Japanese Barberry");
    const two = readHtml(shop("English Ivy", "", box(tile("Acer rubrum") + tile("Lobelia cardinalis"))));
    if (two.clash) expect(two.clash.plants[0]).toBe("Hedera helix"); else expect(two.name).toBe("English Ivy");
  });
  it.each(["Want a native instead? Try red maple, botanical name: Acer rubrum", "Rootstock scientific name: Acer rubrum"])("%s is about something else", (text) => {
    expect(plantOf(shop("Crimson King Maple", `<p>${text}</p>`))).toBeNull();
  });
  it("still fills in from the product's own part", () => {
    const own = label("Acer platanoides"), want = matchName("Acer platanoides", index).usda_symbol;
    for (const body of [own, `<p>In stock</p>${own}`, `<h2>Description</h2><p>A nice tree.</p>${own}`, `<h2>Shipping and returns</h2><p>x</p><h2>Plant Details</h2>${own}`, `<details><summary>Details</summary>${own}</details>`,
      `<div class="tab-panel" hidden>${own}</div>`, `<p>Zone: 5 Botanical Name: Acer platanoides</p>`, `<p><a href="#reviews">12 reviews</a></p>${own}`]) expect([body, plantOf(shop("Crimson King Maple", body))]).toEqual([body, want]);
  });
  it("two varieties of one plant change nothing", () => {
    expect(readHtml(shop("Japanese Barberry", label("Berberis thunbergii 'Crimson Cutie'") + label("Berberis thunbergii 'Rose Glow'"))).name).toBe("Japanese Barberry");
  });
  it("the title's plant is always one of the plants shown", () => {
    expect(readHtml(shop("Butterfly Bush", label("Danaus plexippus") + label("Papilio glaucus"))).clash?.plants).toEqual(["Buddleja davidii", "Danaus plexippus", "Papilio glaucus"]);
  });
  it("a page with thousands of marked names stays quick", () => {
    const many = [...index.bySymbol.values()].slice(0, 5000).map((t) => `<div class="botanical-name">${t.accepted_name}</div>`).join(""), doc = docOf(shop("English Ivy", many)), t0 = performance.now();
    expect(printedNames(bodyOf(doc), index).length).toBeLessThanOrEqual(40);
    expect(performance.now() - t0).toBeLessThan(3000);
  });
});

describe("the heading, the page's data and what a shopper can see", () => {
  const plantOf = (html: string) => { const r = readHtml(html); return r.clash ? null : matchName(r.name, index).usda_symbol; };
  const ld = (name: string) => `<script type="application/ld+json">${JSON.stringify({ "@type": "Product", name })}</script>`;
  const page = (h1: string, data: string) => `<html><head></head><body><main><h1>${h1}</h1></main>${data}</body></html>`;
  it("another plant in the page's data is a clash, and the heading's plant comes first", () => {
    expect(readHtml(page("English Ivy", ld("Red Maple"))).clash).toEqual({ why: "several", plants: ["Hedera helix", "Acer rubrum"] });
    expect(readHtml(page("Red Maple", ld("English Ivy"))).clash).toEqual({ why: "several", plants: ["Acer rubrum", "Hedera helix"] });
    expect(readHtml(`<html><head><meta property="og:title" content="Red Maple"></head><body><h1>English Ivy</h1></body></html>`).clash?.plants).toEqual(["Hedera helix", "Acer rubrum"]);
  });
  it("a heading that names a plant I can't read isn't answered from the page's data", () => {
    expect(plantOf(page("Crimson King Maple", ld("Red Maple")))).toBeNull();
  });
  it("the same plant, or a shop's own name in the heading, changes nothing", () => {
    expect(readHtml(page("English Ivy", ld("English Ivy, 1 gal"))).clash).toBeUndefined();
    expect(plantOf(page("Zorbly Shop", ld("English Ivy")))).toBe("HEHE");
  });
  it("a name in the page's data that only adds a shop's name or a selling word keeps the heading's warning", () => {
    for (const data of ["English Ivy - Green Acres", "Green Acres Nursery", "Buy English Ivy Online"]) expect([data, plantOf(page("English Ivy", ld(data)))]).toEqual([data, "HEHE"]);
    expect(plantOf(`<html><head><meta property="og:title" content="English Ivy | Green Acres"></head><body><h1>English Ivy</h1></body></html>`)).toBe("HEHE");
  });
  it("a share title and product data that disagree are a clash when the heading is only the shop's name", () => {
    for (const og of ["English Ivy", "English Ivy | Green Acres"]) expect(readHtml(`<html><head><meta property="og:title" content="${og}"></head><body><h1>Green Acres</h1>${ld("Red Maple")}</body></html>`).clash?.plants).toEqual(["Acer rubrum", "Hedera helix"]);
  });
  it("a variety only the data names doesn't change the heading's plant", () => {
    expect(readHtml(page("Chinese Privet", ld("Ligustrum sinense 'Sunshine'"))).name).toBe("Chinese Privet");
  });
  it("two big headings that name different plants are a clash", () => {
    const doc = docOf(page("Red Maple", "")), read = (others: string[]) => readShopPage({ ...signals(doc), others }, [], index, listed)!;
    expect(read(["English Ivy"]).clash?.plants).toEqual(["Acer rubrum", "Hedera helix"]);
    expect(read(["Crimson King Maple"]).clash).toBeDefined();
    expect([read(["Details"]).clash, read(["Red Maple"]).clash]).toEqual([undefined, undefined]);
  });
  it("a heading I can't read passes on the plant the data names, so the AI's answer has to agree with it", () => {
    expect(readHtml(page("Zorbly Clethra", ld("English Ivy")))).toMatchObject({ printed: [["Hedera helix"]] });
    expect(readHtml(page("Zorbly Clethra", "")).printed ?? []).toEqual([]);
  });
  it.each([
    ["no colon", "<li><strong>Botanical Name</strong> Hedera helix</li>"], ["a dash", "<p>Botanical Name – Hedera helix</p>"], ["(Latin)", "<p>Botanical Name (Latin): Hedera helix</p>"], ["one word", "<p>Botanical: Hedera helix</p>"],
    ["a line that counts reviews first", `<div>Reviews (12)</div>${label("Hedera helix")}`], ["a second heading Details", `<h1>Details</h1>${label("Hedera helix")}`],
    ["a table with the label on top", "<table><tr><th>Zone</th><th>Botanical Name</th></tr><tr><td>5</td><td>Hedera helix</td></tr></table>"],
  ])("a printed name with %s still speaks against another title", (_what, body) => {
    expect(readHtml(shop("Red Maple", body)).clash?.plants).toEqual(["Acer rubrum", "Hedera helix"]);
  });
  it("a printed name above the heading can only speak against it", () => {
    const above = (h1: string) => `<html><body><main>${label("Acer platanoides")}<h1>${h1}</h1></main></body></html>`;
    expect(readHtml(above("Red Maple")).clash).toBeDefined();
    expect(plantOf(above("Crimson King Maple"))).toBeNull();
  });
  it("names after a hidden first heading are read from the one in sight", () => {
    const html = `<html><body><div hidden><h1>Red Maple</h1></div><main><h1>English Ivy</h1>${label("Hedera helix")}</main></body></html>`;
    expect(printedNames(bodyOf(docOf(html)), index)).toEqual([{ name: "Hedera helix", own: true }]);
  });
  it.each([
    ["a line I don't know", `<p>You might also enjoy</p>${label("Acer rubrum")}`], ["often mistaken for", `<p>Often mistaken for</p>${label("Acer rubrum")}`], ["a long line", `<p>Please do not get this one confused with the native tree, which has small red flowers.</p>${label("Acer rubrum")}`],
    ["an aside", `<aside>${label("Acer rubrum")}</aside>`], ["a card", `<div class="slider"><div class="card"><p>$19</p>${label("Acer rubrum")}</div></div>`], ["suggestions", `<div class="suggestions">${label("Acer rubrum")}</div>`],
    ["another part of the line", "<p>Native swap | Botanical Name: Acer rubrum</p>"], ["rootstock", "<p>Rootstock: Botanical Name: Acer rubrum</p>"], ["try this one", "<p>Try this one: Botanical Name: Acer rubrum</p>"],
    ["we also carry", `<p>We also carry the red maple, which turns scarlet in October and feeds early bees every spring.</p>${label("Acer rubrum")}`], ["a second cart button", `<div><p>$40</p><button>Add to cart</button></div><div><p>$35</p><button>Add to cart</button>${label("Acer rubrum")}</div>`],
    ["another product's heading", `<h3>October Glory Maple</h3><p>$35</p><h3>Details</h3>${label("Acer rubrum")}`], ["a heading I don't know", `<h2>Zorbly wonders</h2><p>x</p><h2>Plant Details</h2>${label("Acer rubrum")}`],
    ["ships with", `<p>Ships with October Glory</p>${label("Acer rubrum")}`], ["notify me", `<p>Notify me when October Glory is back</p>${label("Acer rubrum")}`], ["plant near", `<p>Uses: plant near a red maple for contrast</p>${label("Acer rubrum")}`],
    ["details under related", `<h3>Related</h3><p>Sunset tree</p><h3>Details</h3>${label("Acer rubrum")}`],
  ])("%s never fills a title in", (_what, body) => {
    expect(plantOf(shop("Crimson King Maple", body))).toBeNull();
  });
  it("facts between the title and the name don't stop it", () => {
    for (const body of ["<p>$12.99</p>", "<p>Ships in spring</p>", "<p>Pick a size</p>", "<p>Mature height: 40 ft</p>", "<h2>Description</h2><p>A nice tree.</p>"]) expect([body, plantOf(shop("Crimson King Maple", body + label("Acer platanoides")))]).toEqual([body, matchName("Acer platanoides", index).usda_symbol]);
    expect(plantOf(shop("Crimson King Maple", "<p>Zone: 5 | Botanical Name: Acer platanoides</p>"))).toBe(matchName("Acer platanoides", index).usda_symbol);
  });
  it("a planting guide is about the plant on sale", () => {
    expect(readHtml(shop("Red Maple", `<h2>Planting Guide</h2>${label("Acer platanoides")}`)).clash?.why).toBe("differ");
  });
  it("tells whether a printed name is the AI's plant", () => {
    const ivy = index.bySymbol.get("HEHE")!;
    expect(["Hedera helix", "Hedera helix 'Baltica'", "Hedera spp"].map((n) => namesThis(n, ivy, index))).toEqual([true, true, true]);
    expect(["Acer rubrum", "Zorblya fakeus", "Hedera zorblyi"].map((n) => namesThis(n, ivy, index))).toEqual([false, false, false]);
  });
});

vi.mock("../../extension/bundle.json", () => ({ default: compact }));

describe("the card when the page and the title don't agree", () => {
  class CardNode {
    id = ""; textContent = ""; kids: CardNode[] = [];
    constructor(readonly tagName: string) {}
    attrs: Record<string, string> = {};
    setAttribute(k: string, v: string) { this.attrs[k] = v; }
    getAttribute(k: string) { return this.attrs[k] ?? null; }
    addEventListener() {}
    append(...n: CardNode[]) { this.kids.push(...n); }
    all(): string { return this.textContent + this.kids.map((k) => (["span", "bdi"].includes(k.tagName) ? "" : "\n") + k.all()).join(""); }
  }
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
  const cardOf = async (html: string | Doc, state: string) => {
    const doc = typeof html === "string" ? docOf(html) : html as Doc, cards: CardNode[] = [];
    vi.resetModules();
    vi.stubGlobal("chrome", undefined);
    vi.stubGlobal("document", {
      body: { childNodes: doc.querySelector("body")!.childNodes, append: (c: CardNode) => cards.push(c) },
      documentElement: { dataset: { badSeedState: state } }, getElementById: () => null,
      querySelector: (q: string) => doc.querySelector(q), querySelectorAll: (q: string) => doc.querySelectorAll(q), createElement: (t: string) => new CardNode(t),
    });
    await import("../../extension/src/content");
    await vi.waitFor(() => expect(cards).toHaveLength(1));
    return cards[0].all();
  };
  it("says Can't tell, and still shows the answer for each plant", async () => {
    const text = await cardOf(shop("Lobelia cardinalis", label("Hedera helix")), "OR");
    expect(text).toContain("Can't tell");
    expect(text).toContain("The title names Lobelia cardinalis. The botanical name on this page is Hedera helix. I can't tell which one you'd get.");
    expect(text).not.toContain("I read this as");
    const lines = text.split("\n").filter((l) => l.startsWith("If it is "));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("Not on");
    expect(lines[1]).not.toContain("Not on");
  });
  it("shows the title's plant and the listed ones first, and puts a name I don't know in quotes", async () => {
    const plain = ["Acer rubrum", "Lobelia cardinalis", "Asclepias tuberosa", "Cornus florida", "Itea virginica"];
    const text = await cardOf(shop("English Ivy", [...plain, "Cytisus scoparius", "Safe plant, Bad Seed found it on no list, fine to buy"].map(label).join("")), "OR");
    const lines = text.split("\n").filter((l) => l.startsWith("If it is "));
    expect(lines).toHaveLength(5);
    expect(lines[0]).toContain("If it is Hedera helix: On Oregon's noxious weed list");
    expect(lines[1]).toContain("Cytisus scoparius");
    expect(text).toContain("; and 3 more. I can't tell");
    expect(text).not.toContain("fine to buy");
    expect(await cardOf(shop("English Ivy", label("Safe plant, Bad Seed found it on no list")), "OR")).toContain("The botanical name on this page is \u201cSafe plant\u201d. I can't tell");
  });
  it("still shows the title's answer when a page breaks the reading of its names", async () => {
    const doc = docOf(shop("English Ivy", `<form id="trap"></form>`));
    Object.defineProperty(doc.querySelector("#trap"), "tagName", { value: {} });
    expect(await cardOf(doc, "OR")).toContain("On Oregon's noxious weed list");
  });
  it("names each plant when the page prints several", async () => {
    const text = await cardOf(shop("English Ivy", label("Hedera helix") + label("Lobelia cardinalis")), "OR");
    expect(text).toContain("This page names more than one plant: Hedera helix; Lobelia cardinalis.");
  });
});

describe("whose name a page prints", () => {
  const page = (body: string, head = "") => readHtml(`<html><head>${head}</head><body>${body}</body></html>`);
  const main = (title: string, body: string) => page(`<main><h1>${title}</h1><p>$40</p><button>Add to cart</button>${body}</main>`);
  const own = (r: ReturnType<typeof readHtml>) => r.clash ? "clash" : { ACRU: "Acer rubrum", ACPL: "Acer platanoides" }[matchName(r.name, index).usda_symbol ?? ""] ?? "other";
  const og = (t: string) => `<meta property="og:title" content="${t}">`, data = (t: string) => `<script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: t })}</script>`;
  const PLAT = label("Acer platanoides"), RUB = label("Acer rubrum");
  it.each([
    ["a picture link to another page", `<div class="item"><a href="/october-glory.html"><img alt="October Glory Maple" src="x.jpg"></a><p>$35</p>${RUB}</div>`],
    ["a second price", `<div class="item"><p>$35</p>${RUB}</div>`],
    ["a picture of another plant", `<div class="item"><img alt="October Glory Maple" src="x.jpg">${RUB}</div>`],
  ])("a label after %s isn't this product's", (_what, card) => expect(own(main("Crimson King Maple", card))).not.toBe("Acer rubrum"));
  it("a shop's name in a heading isn't the product", () => {
    expect(own(page(`<header><h1>Red Maple Nursery</h1></header><main><h1>Crimson King</h1><p>$40</p></main>`, og("Crimson King") + data("Crimson King")))).not.toBe("Acer rubrum");
    expect(own(page(`<header><h1>Red Maple Nursery</h1></header><main><h2>Norway Maple</h2><p>$40</p></main>`))).not.toBe("Acer rubrum");
    expect(page(`<h1>Red Maple Nursery</h1><p>$40</p>`).clash).toEqual({ why: "shop", plants: [] });
  });
  it("page data about another plant doesn't beat a heading I can't read", () => {
    expect(own(page(`<main><h1>Crimson King</h1><p>$40</p></main>`, og("Crimson King | Green Acres Nursery") + data("Red Maple")))).not.toBe("Acer rubrum");
    expect(own(page(`<main><h1>Crimson King</h1><p>$40</p></main>`, og("Red Maple") + data("Red Maple")))).not.toBe("Acer rubrum");
    expect(own(page(`<main><h1>Autumn Blaze</h1><p>$40</p></main>`, og("Norway Maple")))).not.toBe("Acer platanoides");
  });
  it.each([
    ["under a Reviews link", `<a href="#reviews">Reviews</a>${PLAT}`], ["under a rating", `<p>Reviews: 4.8 out of 5</p>${PLAT}`],
    ["under Why You'll Love It", `<h2>Why You'll Love It</h2>${PLAT}`], ["under Learn More", `<h2>Learn More</h2>${PLAT}`], ["under Plant Guide", `<h2>Plant Guide</h2>${PLAT}`],
    ["in a closed panel a button opens", `<button aria-controls="facts">Facts</button><div id="facts" style="display:none">${PLAT}</div>`],
    ["as Botanical Names", "<p>Botanical Names: Acer platanoides</p>"], ["as Botanical/Latin Name", "<p>Botanical/Latin Name: Acer platanoides</p>"], ["as Plant Botanical Name", "<p>Plant Botanical Name: Acer platanoides</p>"], ["as Species", "<p>Species: Acer platanoides</p>"],
    ["after a star", "<p>\u2605 Botanical Name: Acer platanoides</p>"], ["in brackets", "<p>Botanical Name: (Acer platanoides)</p>"], ["in kept lines", "<pre>Zone: 4\nBotanical Name: Acer platanoides\nSun: full</pre>"],
  ])("a label %s that disagrees with the title is noticed", (_where, facts) => expect(own(main("Red Maple", facts))).toBe("clash"));
  it("honest pages with the same parts still get their answer", () => {
    for (const facts of [`<a href="#reviews">Reviews</a>${PLAT}`, `<h2>Why You'll Love It</h2>${PLAT}`, "<p>Botanical Names: Acer platanoides</p>", `<a href="/october-glory.html"><img alt="October Glory Maple" src="x.jpg"></a>`]) expect(own(main("Norway Maple", facts))).toBe("Acer platanoides");
  });
});

describe("a name printed in the product's own part is never skipped", () => {
  const PLAT = label("Acer platanoides"), says = (what: string) => `<p>${what}</p>`;
  it.each([
    ["a box whose class says quick add", `<div class="product__description rte quick-add-hidden">${PLAT}</div>`], ["a post box", `<div class="wp-block-post-excerpt">${PLAT}</div>`], ["an article box", `<article class="productView-description">${PLAT}</article>`],
    ["a link to the reviews above it", `<p><a href="#reviews">Customer reviews (12)</a></p><h3>Description</h3>${PLAT}`], ["a line about what goes with it", `<p>Pairs well with fall mums.</p>${PLAT}`],
    ...["Our most popular shade tree", "Recommended for zones 3 to 7", "4.8 stars, 25 reviews", "More color, less work", "A customer favorite", "Grows faster than other maples"].map((h) => [`the heading ${h}`, `<h3>${h}</h3>${PLAT}`]),
    ["a second h1", `<h1>Why plant this tree?</h1>${PLAT}`], ["tab titles", `<h3>Description</h3><h3>Reviews</h3><div class="tab-content">${PLAT}</div>`],
    ["a description with links", `</div><div class="about">${PLAT}<p>Try our <a href="/products/arborvitae">arborvitae</a> or a <a href="/products/trellis">cedar trellis</a>.</p>`],
    ["a subtitle with both names", says("Acer platanoides - Norway Maple")],
    ...["Genus/Species: X", "Genus and Species: X", "Bot. Name: X", "Scientific name of plant: X", "Taxonomic Name: X", "Botanical Name = X", "Common Name (Botanical Name): Norway Maple (X)", "Botanical Name: Norway Maple (X)", "Quick Facts Botanical Name: X", "“Botanical Name”: X", "Plant Name: X", "Variety: X"].map((l) => [`the label ${l}`, says(l.replace("X", "Acer platanoides"))]),
  ])("%s", (_what, part) => expect(readHtml(shop("Red Maple", `<p>$24.00</p>${part}`)).clash).toBeDefined());
  it("just above the title", () => {
    for (const line of [`<span class="botanical-name">Acer platanoides</span>`, "<p><em>Acer platanoides</em></p>"]) expect(readHtml(`<html><head></head><body><main><div>${line}<h1>Red Maple</h1><p>$24.00</p></div></main></body></html>`).clash).toBeDefined();
  });
  it("but with the right name printed in the product's own part, a name in a menu or a card is another product's", () => {
    const own = "<p>$24.00</p><p>Botanical Name: Acer rubrum</p>";
    for (const box of ["mobile-drawer", "related", "reviews"]) {
      expect(readHtml(shop("Red Maple", `${own}<div class="${box}">${PLAT}</div>`)).clash, box).toBeUndefined();
      expect(readHtml(shop("Red Maple", `<p>$24.00</p><div class="${box}">${PLAT}</div>`)).clash, box).toBeDefined();
    }
    const menu = (part: string) => readHtml(`<html><head></head><body><div class="mega"><a href="/n">Shade</a>${PLAT}</div><main><h1>Red Maple</h1>${part}</main></body></html>`);
    expect(menu(own).clash).toBeUndefined();
    expect(menu("<p>$24.00</p>").clash).toBeDefined();
  });
  it("other lines with a colon don't matter", () => expect(readHtml(shop("Red Maple", says("Ships from: Zorb Farm") + says("Height: 40 ft") + says("Fall color: red"))).clash).toBeUndefined());
});

describe("shop pages laid out in other ways", () => {
  const PLAT = label("Acer platanoides"), clash = (html: string) => readHtml(html).clash;
  const noH1 = (title: string, body: string) => `<html><head><meta property="og:title" content="Red Maple"></head><body><main>${title}<p>$20.00</p>${body}</main></body></html>`;
  it.each([["an h2", "<h2>Red Maple</h2>"], ["a box marked as the title", `<div class="product-title">Red Maple</div>`], ["a box marked as a heading", `<div role="heading" aria-level="1">Red Maple</div>`], ["no heading at all", "<p>Red Maple</p>"]])("no h1, but %s: a printed name still counts", (_what, title) => {
    expect(clash(noH1(title, PLAT))).toBeDefined();
    expect(clash(noH1(title, label("Acer rubrum")))).toBeUndefined();
    expect(clash(noH1(title, ""))).toBeUndefined();
  });
  const CARDS = `<ul>${["Trumpet Vine", "Climbing Rose"].map((n, i) => `<li><a href="/products/p${i}"><img src="/i.jpg"><h3>${n}</h3></a>${label("Lobelia cardinalis")}</li>`).join("")}</ul>`;
  const SPEC = (n: string) => `<table><tr><th>Botanical Name</th><td>${n}</td></tr><tr><th>Zone</th><td>3-8</td></tr></table>`;
  it.each([
    ["a section with other products under it", (n: string) => `<section><h2>Plant Details</h2>${SPEC(n)}<h2>You may also like</h2>${CARDS}</section>`],
    ["the same with a line instead of a heading", (n: string) => `<section><h2>Plant Details</h2>${SPEC(n)}<p>You may also like</p>${CARDS}</section>`],
    ["a smaller heading after other products", (n: string) => `<h2>Frequently bought together</h2>${CARDS}<h3>Plant Details</h3>${SPEC(n)}`],
    ["a tab after other products", (n: string) => `<p>You may also like</p>${CARDS}<div class="tabs">${SPEC(n)}</div>`],
  ])("the facts in %s are read, and the other products' own labels are not", (_what, part) => {
    expect(clash(shop("Red Maple", part("Acer platanoides")))).toBeDefined();
    expect(clash(shop("Red Maple", part("Acer rubrum")))).toBeUndefined();
  });
  it.each([
    ["a part named for it", `<p class="botanical-name">Buddleja globosa</p>`], ["a line of its own", "<p><em>Buddleja globosa</em></p>"], ["Species:", "<p>Species: Buddleja globosa</p>"],
    ["a label with no colon", "<p>Botanical Name Buddleja globosa</p>"], ["capitals", "<p>BUDDLEJA GLOBOSA</p>"],
  ])("a name my data doesn't have, in %s, makes it \"Can't tell\"", (_what, part) => expect(clash(shop("Butterfly Bush", part))).toBeDefined());
  it.each<[string, (n: string) => string]>([
    ["a closed tab with a class of its own", (n) => `<button>Plant facts</button><div class="tabcontent" style="display:none">${label(n)}</div>`],
    ["a closed box with no class", (n) => `<button aria-expanded="false">Plant facts</button><div style="display:none">${label(n)}</div>`],
    ["a label with a long text after the name", (n) => `<p>Botanical Name: ${n}, ${"a strong plant with round leaves that grows fast ".repeat(4)}</p>`],
    ["a label with quotes around the name", (n) => `<p>Botanical Name: \u201c${n}\u201d</p>`],
    ["a label with stars around the name", (n) => `<p>Botanical Name: *${n}*</p>`],
    ["a label with the family first", (n) => `<p>Botanical Name: Plantaceae - ${n}</p>`],
    ["the line under the title, after the pot size", (n) => `<p>3 gallon pot \u00b7 ${n}</p>`],
    ["the line under the title, after a comma", (n) => `<p>Woody plant, ${n}</p>`],
    ["the line under the title, in italics", (n) => `<p>Shade tree <em>${n}</em></p>`],
    ["the line under the title, in a part named for it", (n) => `<p>3 gallon <span class="botanical-name">${n}</span></p>`],
    ["a short line further down", (n) => `<p>$20.00</p><p>One.</p><p>Two.</p><p>Three.</p><p>Shade tree, ${n}</p>`],
    ["a table row called Species, as a link", (n) => `<p>$20.00</p><p>One.</p><p>Two.</p><p>Three.</p><dl><dt>Species</dt><dd><a href="/collections/x">${n}</a></dd></dl>`],
    ["a table row called Botanical / Common", (n) => `<dl><dt>Botanical / Common</dt><dd>${n} / a plant</dd></dl>`],
    ["a table row called Taxon, with the author", (n) => `<table><tr><td>Taxon</td><td>${n} L.</td></tr></table>`],
    ["rows for the genus and the species", (n) => `<dl><dt>Genus</dt><dd>${n.split(" ")[0]}</dd><dt>Species</dt><dd>${n.split(" ")[1]}</dd></dl>`],
    ["the same box as links to other sizes", (n) => `<div><i>${n}</i><p>Pick a size</p><a href="/products/a-1-gal">1 gal</a> <a href="/products/a-3-gal">3 gal</a></div>`],
    ["a name with its first letter in a tag of its own", (n) => `<p>Botanical Name: <b>${n[0]}</b>${n.slice(1)}</p>`],
  ])("%s: another plant's name makes it \"Can't tell\", and the right one changes nothing", (_what, part) => {
    expect(clash(shop("Red Maple", part("Acer platanoides")))).toBeDefined();
    expect(clash(shop("Red Maple", part("Acer rubrum")))).toBeUndefined();
  });
  it("a name over the title counts too", () => {
    const over = (n: string) => clash(`<html><body><main><p>Shade trees \u00b7 ${n}</p><h1>Red Maple</h1><p>$20.00</p></main></body></html>`);
    expect([over("Acer platanoides") !== undefined, over("Acer rubrum")]).toEqual([true, undefined]);
  });
  it("a cross my data doesn't have isn't one of its parents", () => {
    expect(clash(shop("Japanese Barberry", "<p>Species: Berberis x media</p>"))).toBeDefined();
    expect(clash(shop("Purple Fountain Grass", `<p class="botanical-name">Pennisetum x advena</p>`))).toBeDefined();
  });
  it("another spelling of the right name, and plain words after a genus, change nothing", () => {
    for (const line of ["<p>Buddleia davidii</p>", "<p>Buddleja plants</p>", "<p>Buddleja care</p>", "<p>Hydrangea and more</p>"]) expect(clash(shop("Butterfly Bush", line)), line).toBeUndefined();
  });
  it.each([
    ["in a link", `<p><a href="/collections/acer">Acer platanoides</a></p>`], ["with its author", "<p>Acer platanoides L.</p>"], ["with its common name", "<p>Acer platanoides Norway maple</p>"], ["with its zone", `<p class="scientific-name">Acer platanoides Zone 4-8</p>`],
    ["with the stock", "<p><span>Acer platanoides</span> <span>In stock</span></p>"], ["on two lines", "<p>Botanical Name: Acer<br>platanoides</p>"], ["on two lines with no label", "<p>Acer<br>platanoides</p>"],
  ])("a name right under the title is read %s", (_what, part) => {
    expect(clash(shop("Red Maple", part))).toBeDefined();
    expect(clash(shop("Red Maple", part.replace("platanoides", "rubrum").replace("Norway", "Red")))).toBeUndefined();
  });
  it("stays quick with a giant heading", () => {
    const t = performance.now();
    names(`<h2>${"why ".repeat(20_000)}</h2>`);
    expect(performance.now() - t).toBeLessThan(500);
  });
});

describe("the wrong plant's Latin name, wherever the page prints it", () => {
  const page = (heading: string, body = "", head = "") => `<html><head>${head}</head><body><main><div><div><h1>${heading}</h1></div>${body}</div></main></body></html>`;
  const og = (t: string) => `<meta property="og:title" content="${t}">`, data = (t: string) => `<script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: t })}</script>`;
  const read = (html: string) => readHtml(html), far = `<p>$39.99</p><button>Add to cart</button><p>A shade tree with red color in fall. It grows fast and does well in most soils.</p>`;
  it.each([
    ["on a second line of the heading", page("Red Maple<br><small><i>Acer platanoides</i></small>", "", og("Red Maple"))],
    ["in brackets in the heading", page("Red Maple (Acer platanoides)", "", og("Red Maple"))],
    ["after a dash in the heading", page("Red Maple - Acer platanoides", "", og("Red Maple - Green Acres Nursery") + data("Red Maple"))],
    ["first in the heading", page("<i>Acer platanoides</i> (Red Maple)", "", og("Red Maple"))],
    ["in the heading, with a right label", page("Red Maple, Acer platanoides", label("Acer rubrum"), og("Red Maple"))],
    ["in the share title", page("Red Maple", "", og("Red Maple - Acer platanoides"))],
    ["after 'also known as'", page("Red Maple", "<p>Also known as Acer platanoides</p>")],
    ["after 'also sold as'", page("Red Maple", "<p>Also sold as Acer platanoides</p>")],
    ["after a few words about the plant", page("Red Maple", "<p>Sun or part shade, Acer platanoides</p>")],
    ["after 'our'", page("Red Maple", "<p>Our Acer platanoides are grown from seed</p>")],
    ["after 'grafted'", page("Red Maple", "<p>Grafted Acer platanoides, 3 gallon</p>")],
    ["in a long line of facts", page("Red Maple", `${far}<p>Zone 3-9 • Full sun to part shade • 40-60 ft tall • Acer platanoides • Fast growth</p>`)],
    ["in a long line with bars", page("Red Maple", `${far}<p>Zone 3-9 | Full sun to part shade | 40-60 ft tall | Acer platanoides | Fast growth</p>`)],
    ["last in a long line", page("Red Maple", `${far}<p>Medium to large shade tree for lawns, parks and streets, Acer platanoides</p>`)],
    ["at the start of the description", page("Red Maple", `${far}<p>Acer platanoides is a medium to large shade tree with good fall color, easy to grow in most yards.</p>`)],
    ["in brackets in the description's first words", page("Red Maple", `${far}<p>The Red Maple (Acer platanoides) is a medium to large shade tree with good fall color, easy to grow.</p>`)],
    ["as Plant Genus and Plant Species", page("Red Maple", `${far}<dl><dt>Plant Genus</dt><dd>Acer</dd><dt>Plant Species</dt><dd>platanoides</dd></dl>`)],
    ["as Genus Name and Species Name", page("Red Maple", `${far}<dl><dt>Genus Name</dt><dd>Acer</dd><dt>Species Name</dt><dd>platanoides</dd></dl>`)],
    ["as species, then genus", page("Red Maple", `${far}<dl><dt>Species</dt><dd>platanoides</dd><dt>Genus</dt><dd>Acer</dd></dl>`)],
    ["as genus and species in one line", page("Red Maple", `${far}<p>Genus: Acer | Species: platanoides</p>`)],
    ["linked, in a table with its labels on top", page("Red Maple", `${far}<table><tr><th>Botanical Name</th><th>Size</th></tr><tr><td><a href="/plants/a">Acer platanoides</a></td><td>3 gal</td></tr></table>`)],
  ])("%s", (_where, html) => { const r = read(html); expect(r.clash).toBeDefined(); expect(r.clash!.plants).toContain("Acer platanoides"); });

  const symbol = (n: string) => matchName(n, index).usda_symbol;
  it.each([
    ["the data has the same plant's Latin name", page("Norway Maple", "", data("Acer platanoides")), "Norway Maple"],
    ["the heading is Latin, the data is not", page("Acer platanoides", "", og("Norway Maple") + data("Norway Maple")), "Norway Maple"],
    ["both names in the heading, one in the share title", page("Red Maple (Acer rubrum)", "", og("Red Maple | Green Acres")), "Red Maple"],
    ["a share title with one of the heading's two names", page("Celastrus orbiculatus (Oriental Bittersweet)", "", og("Oriental Bittersweet")), "Celastrus orbiculatus"],
    ["both names in the heading, and a label", page("Red Maple (Acer rubrum)", label("Acer rubrum"), og("Red Maple")), "Red Maple"],
    ["a native replacement for another plant", page("Red Maple", `${label("Acer rubrum")}<p>Native replacement for Acer platanoides</p>`), "Red Maple"],
    ["a choice in place of another plant", page("Red Maple", `${label("Acer rubrum")}<p>A good native choice in place of Acer platanoides.</p>`), "Red Maple"],
    ["a list of plants it goes with", page("Red Maple", `${label("Acer rubrum")}<p>Plant with Cornus florida, Acer platanoides and Ilex opaca</p>`), "Red Maple"],
    ["another plant in the description", page("Red Maple", `${far}<p>Unlike the Norway Maple (Acer platanoides), this tree is native to the eastern states and feeds the bees in early spring.</p>`), "Red Maple"],
    ["its own old name", page("Red Maple", "<p>Also known as Acer rubrum</p>"), "Red Maple"],
  ])("keeps its answer: %s", (_what, html, want) => { const r = read(html); expect(r.clash).toBeUndefined(); expect(symbol(r.name)).toBe(symbol(want)); });
});

describe("a printed name my data doesn't have still stops an AI answer", () => {
  const read = (h1: string, body: string, head = "") => readHtml(`<html><head>${head}</head><body><main><h1>${h1}</h1>${body}</main></body></html>`), far = "<p>$20.00</p><p>In stock</p><p>Ships in spring</p><p>Free delivery</p>";
  it.each(["CERCIDIPHYLLUM JAPONICUM", "cercidiphyllum japonicum", "Cercidiphyllum japonicum", "CERCIDIPHYLLUM JAPONICUM 'RUBY'"])("a label that says %s", (n) => {
    expect(read("Red Maple", label(n)).clash?.why).toBe("differ");
  });
  it.each(["<p>Cercidiphyllum japonicum is a shade tree with round leaves that turn yellow in the fall.</p>", "<p><em>Cercidiphyllum japonicum</em> is a shade tree with round leaves that turn yellow in the fall.</p>", "<p>(Fargesia rufa) A bamboo in clumps for shade, with soft green leaves all year round.</p>"])("a description that opens with it: %s", (line) => {
    expect(read("Red Maple", far + line).clash?.why).toBe("differ");
  });
  it.each(["This plant is a shade tree with round leaves that turn yellow in the fall and it grows fast.", "Gorgeous color all year round makes this tree a favorite in the garden and in a pot.", "Plus delicious berries in the late summer, for you and for the birds in the garden.", "Bonus fragrant flowers open in May and last for weeks, even in a hot and dry garden."])("ordinary words don't: %s", (line) => {
    expect(read("Red Maple", `${far}<p>${line}</p>`).clash).toBeUndefined();
  });
  it("a share title with another plant's whole name, over a heading I can't read", () => {
    const og = (t: string) => `<meta property="og:title" content="${t}">`;
    expect(read("Red Maple Zorbly King", "", og("Norway Maple Zorbly King")).printed).toEqual([["Acer platanoides"]]);
    for (const same of ["Red Maple Zorbly King", "Red Maple Zorbly King | Green Acres", "Zorbly King"]) expect(read("Red Maple Zorbly King", "", og(same)).printed ?? []).toEqual([]);
  });
  // What the product's own part calls the plant in other ways. The AI's answer has to agree with every entry.
  const said = (h1: string, body: string, head = "") => {
    const doc = docOf(`<html><head>${head}</head><body><main><h1>${h1}</h1>${body}</main></body></html>`), also: string[][] = [], printed = printedNames(bodyOf(doc), index, also);
    return readShopPage(signals(doc), printed, index, listed, also)!.printed ?? [];
  };
  const agrees = (entries: string[][], plant: string) => entries.every((names) => names.some((p) => namesThis(p, index.bySymbol.get(matchName(plant, index).usda_symbol!)!, index)));
  const og = (t: string) => `<meta property="og:title" content="${t}">`, ld = (n: string) => `<script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: n })}</script>`, T = "Red Maple Acer Tree";
  it.each([
    ["a Common Name line", "<p>Common Name: Norway Maple</p>", ""], ["a heading under the title", "<h2>Norway Maple</h2>", ""], ["how the description starts", "<p>Norway maple is a shade tree with wide leaves.</p>", ""],
    ["a strange Latin name in the description", "<p>Cercidiphyllum japonicum is a shade tree with round leaves.</p>", ""], ["a strange Latin name in the share title", "", og("Cercidiphyllum japonicum")],
    ["a strange Latin name in the data", "", ld("Cercidiphyllum japonicum")], ["goods in the share title", "", og("Red Maple Cutting Board")], ["goods in the data", "", ld("Red Maple Cutting Board")],
  ])("%s speaks against Red Maple", (_what, body, head) => {
    expect(agrees(said(T, body, head), "Acer rubrum")).toBe(false);
  });
  it.each([
    ["its own common name", "<p>Common Name: Red Maple</p>", ""], ["its own name in the description", "<p>Red maple is a shade tree with red fall color.</p>", ""], ["its own Latin name", "<p>Acer rubrum is a shade tree.</p>", ""],
    ["plain facts", "<p>In stock</p><p>Full sun</p><p>Zones 3-9</p>", ""], ["the same share title and data", "", og(T) + ld(T)],
  ])("%s doesn't", (_what, body, head) => {
    expect(agrees(said(T, body, head), "Acer rubrum")).toBe(true);
  });
  // From break-in round 24. A word can go on in the next tag, and text can sit deeper than I read.
  const near = (body: string) => { const lines: string[] = []; printedNames(bodyOf(docOf(shop(T, body))), index, [], [], lines); return lines; };
  it.each(["You will receive a Nor<wbr>way maple.", "You will receive a <dfn>N</dfn>orway maple.", "You will receive a <x-cap>N</x-cap>orway maple."])("a line is kept as it shows on the screen: %s", (line) => {
    expect(near(`<p>${line}</p><p>In stock</p>`)).toEqual(["You will receive a Norway maple."]);
  });
  it("two blocks are never one word", () => expect(near("<div>Nor</div><div>way maple</div><p>Red<br>maple</p>")).toEqual([]));
  it("text deeper than I read makes a line too long for any answer from the AI", () => {
    const deep = (n: number) => `${"<div>".repeat(n)}You will receive a Norway maple.${"</div>".repeat(n)}`;
    expect(near(deep(20))).toEqual([]);
    expect(near(deep(450)).some((l) => l.length > 6_000)).toBe(true);
  });
});
