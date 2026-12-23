import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
// @ts-expect-error The HTML parser ships inside next without types; using it here avoids a new dependency.
import { parse } from "next/dist/compiled/node-html-parser";
import { compactBundle, expandBundle } from "../../lib/ext-bundle";
import { indexFor } from "../../lib/match";
import { labelledName, readPage, type PageNode, type PageSignals } from "../../lib/pagename";
import { DataBundle } from "../../lib/schema";
import { verdictFor } from "../../lib/verdict";

// Real product pages from two shop layouts, cut down and made anonymous (fixtures/README.md).
// The data is what the extension ships: the live bundle after compacting, with no name-only plants.
const live = JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8"));
const compact = compactBundle(DataBundle.parse(live), {});
const { bundle } = expandBundle(compact);
const index = indexFor(bundle);
const DAY = "2026-12-23";
const FLAGS = ["BAN", "LAW", "VAR", "REG", "ADV"];

const DIR = path.join(__dirname, "fixtures");
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".html"));
const page = (html: string) => parse(html, { comment: false, blockTextElements: { script: true, style: true } });
const node = (html: string) => page(html) as unknown as PageNode;
function signals(file: string): PageSignals {
  const doc = page(fs.readFileSync(path.join(DIR, file), "utf8"));
  return {
    jsonLd: doc.querySelectorAll('script[type="application/ld+json"]').map((n: { textContent: string }) => n.textContent),
    ogTitle: doc.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? null,
    h1: doc.querySelector("h1")?.textContent ?? null,
    labelled: labelledName(doc.querySelector("body") as unknown as PageNode),
  };
}
const read = (file: string) => readPage(signals(file), index)!;
const rungs = (name: string, states: string[]) => states.map((s) => verdictFor(name, s, bundle, index, DAY).rung);

describe("listed plants on two real shop layouts", () => {
  const cases: [string, string, string, string, Record<string, string>][] = [
    ["shop-a--burning-bush-hedge", "Dwarf Burning Bush", "title", "EUAL13", { CA: "NL", NH: "VAR", NY: "REG", WI: "VAR" }],
    ["shop-a--black-knight-butterfly-bush", "Black Knight Butterfly Bush", "title", "BUDA2", { CA: "ADV", OR: "VAR", WA: "VAR", NY: "NL" }],
    ["shop-a--rose-glow-barberry", "Berberis thunbergii f. atropurpurea 'Rose Glow'", "label", "BETH", { CA: "NL", NH: "BAN", NY: "BAN" }],
    ["shop-b--butterfly-bush-black-knight", "Black Knight Butterfly Bush", "title", "BUDA2", { CA: "ADV", OR: "VAR", WA: "VAR", NY: "NL" }],
    ["shop-b--burning-bush-fire-ball-seedless", "Fire Ball Seedless® Burning Bush", "title", "EUAL13", { CA: "NL", NH: "VAR", NY: "REG", WI: "VAR" }],
  ];
  it.each(cases)("%s", (file, name, from, symbol, want) => {
    const r = read(`${file}.html`);
    expect(r).toEqual({ name: name.normalize("NFKC"), from });
    for (const [state, rung] of Object.entries(want)) {
      const v = verdictFor(r.name, state, bundle, index, DAY);
      expect([state, v.usda_symbol, v.rung]).toEqual([state, symbol, rung]);
    }
  });
});

describe("native plants on the same layouts are never flagged", () => {
  const states = [...new Set(bundle.entries.map((e) => e.state))].filter((s) => s !== "US");
  const cases: [string, string, string | null][] = [
    ["shop-a--butterfly-weed", "Asclepias tuberosa", "ASTU"],
    ["shop-a--cardinal-flower", "Lobelia cardinalis", "LOCA2"],
    ["shop-b--redbud-flame-thrower", "Cercis canadensis 'Flame Thrower'", "CECA4"],
    // No label on the page, or a label with a typo in it: the plant isn't found, so "Can't tell", never a guess.
    ["shop-b--butterfly-weed-hello-yellow-asclepias-1", "Butterfly Weed Hello Yellow Asclepias", null],
    ["shop-b--milkweed-common-asclepias", "Milkweed Common Asclepias", null],
  ];
  it.each(cases)("%s", (file, name, symbol) => {
    const r = read(`${file}.html`);
    expect(r.name).toBe(name);
    expect(states.length).toBeGreaterThan(40);
    expect(new Set(rungs(r.name, states))).toEqual(new Set([symbol ? "NL" : "CT"]));
    expect(verdictFor(r.name, "OR", bundle, index, DAY).usda_symbol).toBe(symbol);
  });
  it("every fixture is covered by a case", () => expect(files).toHaveLength(10));
});

describe("readPage picks between the title and the botanical name", () => {
  const at = (title: string, labelled: string | null = null) => readPage({ jsonLd: [], ogTitle: title, h1: null, labelled }, index);
  it("keeps a title that already matches, so its variety is not lost", () => {
    expect(at("Dwarf Burning Bush", "Euonymus alatus")).toEqual({ name: "Dwarf Burning Bush", from: "title" });
    expect(at("Euonymus alatus, Burning Bush")!.name).toBe("Euonymus alatus Burning Bush");
  });
  it("trusts the label when it names another species than the title", () => {
    expect(at("Burning Bush", "Asclepias tuberosa")).toEqual({ name: "Asclepias tuberosa", from: "label" });
  });
  it("uses the label when the title fits several plants or none", () => {
    expect(at("Mystery Vine", "Hedera helix")).toEqual({ name: "Hedera helix", from: "label" });
  });
  it("ignores a label it can't match, and leaves unknown titles alone", () => {
    expect(at("Mystery Vine", "Fakeus plantus")).toEqual({ name: "Mystery Vine", from: "title" });
    expect(at("Vine, Mystery")!.name).toBe("Vine Mystery");
    expect(at("Hosta, Burning Bush, Fern")!.name).toBe("Hosta Burning Bush Fern");
    expect(readPage({ jsonLd: [], ogTitle: " ", h1: null, labelled: "Hedera helix" }, index)).toBeNull();
  });
});

describe("labelledName reads the label in common markup", () => {
  it.each([
    ["<dl><dt>Botanical Name</dt><dd>Hedera helix</dd><dt>Zone</dt><dd>5</dd></dl>"],
    ["<table><tr><th>Scientific Name:</th><td>Hedera helix</td></tr><tr><th>Zone</th><td>5</td></tr></table>"],
    ["<p>Latin name: <em>Hedera helix</em><br>Zone: 5</p>"],
    ["<p>Botanical Name: Hedera helix Common Name: English ivy</p>"],
    ["<ul><li><b>Botanical name</b>: <i>Hedera</i> <i>helix</i></li><li>Zone 5</li></ul>"],
  ])("%s", (html) => expect(labelledName(node(html))).toBe("Hedera helix"));
  it("keeps the variety after an italic name", () => {
    expect(labelledName(node("<p><b>Botanical Name:</b> <i>Hedera helix</i> 'Baltica'</p>"))).toBe("Hedera helix 'Baltica'");
  });
  it("returns nothing for sentences, scripts and pages with two different labelled plants", () => {
    expect(labelledName(node("<p>Botanical name is on the tag</p>"))).toBeNull();
    expect(labelledName(node("<script>Botanical Name: Hedera helix</script>"))).toBeNull();
    expect(labelledName(node("<p>Botanical Name: Hedera helix</p><p>Botanical Name: Lobelia cardinalis</p>"))).toBeNull();
  });
});

vi.mock("../../extension/bundle.json", () => ({ default: compact }));

/** Just enough of an element for the card: the script writes text with textContent and append only. */
class CardNode {
  id = ""; textContent = ""; kids: CardNode[] = [];
  constructor(readonly tagName: string) {}
  setAttribute() {}
  addEventListener() {}
  append(...n: CardNode[]) { this.kids.push(...n); }
  all(): string { return [this.textContent, ...this.kids.map((k) => k.all())].filter(Boolean).join("\n"); }
}

describe("the content script on the fixtures", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
  it.each([
    ["shop-a--rose-glow-barberry", "NY", "I read this as: Berberis thunbergii f. atropurpurea 'Rose Glow' (from the botanical name on this page)", "6 NYCRR"],
    ["shop-b--butterfly-bush-black-knight", "OR", "I read this as: Black Knight Butterfly Bush", "Buddleja davidii"],
    ["shop-a--cardinal-flower", "OR", "I read this as: Lobelia cardinalis (from the botanical name on this page)", "is not on any list I have for Oregon"],
  ])("%s in %s", async (file, state, line, also) => {
    const doc = page(fs.readFileSync(path.join(DIR, `${file}.html`), "utf8"));
    const cards: CardNode[] = [];
    vi.stubGlobal("chrome", undefined);
    vi.stubGlobal("document", {
      body: { childNodes: doc.querySelector("body")!.childNodes, append: (c: CardNode) => cards.push(c) },
      documentElement: { dataset: { badSeedState: state } },
      getElementById: () => null,
      querySelector: (q: string) => doc.querySelector(q),
      querySelectorAll: (q: string) => doc.querySelectorAll(q),
      createElement: (t: string) => new CardNode(t),
    });
    await import("../../extension/src/content");
    await vi.waitFor(() => expect(cards).toHaveLength(1));
    expect(cards[0].all().split("\n")).toContain(line);
    expect(cards[0].all()).toContain(also);
  });
});
