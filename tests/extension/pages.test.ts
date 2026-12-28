import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
// @ts-expect-error The HTML parser ships inside next without types; using it here avoids a new dependency.
import { parse } from "next/dist/compiled/node-html-parser";
import { cleanPlantName } from "../../lib/clean";
import { compactBundle, expandBundle } from "../../lib/ext-bundle";
import { indexFor, nameOnlyFor } from "../../lib/match";
import { labelledName, readPage, type PageNode, type PageSignals } from "../../lib/pagename";
import { DataBundle } from "../../lib/schema";
import { verdictFor } from "../../lib/verdict";

// Real product pages from two shop layouts, cut down and made anonymous (fixtures/README.md).
// The data is what the extension ships: the live bundle after compacting, with the same name-only plants as scripts/build-extension.mjs.
const live = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const others = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const compact = compactBundle({ ...live, name_only: nameOnlyFor(live, others) }, {});
const { bundle } = expandBundle(compact);
const index = indexFor(bundle);
const DAY = "2026-12-23";
const FLAGS = ["BAN", "LAW", "VAR", "REG", "ADV"];

const DIR = path.join(__dirname, "fixtures");
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".html"));
const page = (html: string) => parse(html, { comment: false, blockTextElements: { script: true, style: true } });
const product = (html: string) => page(`<main><div><h1>English Ivy</h1></div><div>${html}</div></main>`) as unknown as PageNode;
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
    ["shop-a-1", "Dwarf Burning Bush", "title", "EUAL13", { CA: "NL", NH: "VAR", NY: "REG", WI: "VAR" }],
    ["shop-a-2", "Black Knight Butterfly Bush", "title", "BUDA2", { CA: "ADV", OR: "VAR", WA: "VAR", NY: "NL" }],
    ["shop-a-3", "Berberis thunbergii f. atropurpurea 'Rose Glow'", "label", "BETH", { CA: "NL", NH: "BAN", NY: "BAN" }],
    ["shop-b-1", "Black Knight Butterfly Bush", "title", "BUDA2", { CA: "ADV", OR: "VAR", WA: "VAR", NY: "NL" }],
    ["shop-b-2", "Fire Ball Seedless® Burning Bush", "title", "EUAL13", { CA: "NL", NH: "VAR", NY: "REG", WI: "VAR" }],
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
    ["shop-a-4", "Asclepias tuberosa", "ASTU"],
    ["shop-a-5", "Lobelia cardinalis 'Red'", "LOCA2"],
    ["shop-b-3", "Cercis canadensis 'Flame Thrower'", "CECA4"],
    // No label on the page, or a label with a typo in it: the plant isn't found, so "Can't tell", never a guess.
    ["shop-b-4", "Butterfly Weed Hello Yellow Asclepias", null],
    ["shop-b-5", "Milkweed Common Asclepias", null],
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
  const cantTell = (title: string, labelled: string | null = null) => {
    const r = at(title, labelled)!;
    expect(r.from).toBe("title");
    expect(verdictFor(r.name, "NY", bundle, index, DAY).rung).toBe("CT");
  };
  /** The title as written settles it: exactly this plant, and exactly this answer in each state. */
  const answers = (title: string, labelled: string | null, symbol: string, want: Record<string, string>) => {
    const r = at(title, labelled)!;
    expect(r).toEqual({ name: cleanPlantName(title), from: "title" });
    for (const [state, rung] of Object.entries(want)) expect(verdictFor(r.name, state, bundle, index, DAY), `${title} ${state}`).toMatchObject({ usda_symbol: symbol, rung });
  };
  it("a title that matches always wins over the label", () => {
    expect(at("Dwarf Burning Bush", "Euonymus alatus")).toEqual({ name: "Dwarf Burning Bush", from: "title" });
    expect(at("Burning Bush", "Lobelia cardinalis")).toEqual({ name: "Burning Bush", from: "title" });
    expect(at("Euonymus alatus, Burning Bush")!.name).toBe("Euonymus alatus Burning Bush");
  });
  it("turns a comma title around when that is a recorded name", () => {
    expect(at("Ivy, English")).toEqual({ name: "English Ivy", from: "title" });
    expect(at("Milkweed, Butterfly", "Asclepias tuberosa")).toEqual({ name: "Butterfly Milkweed", from: "title" });
  });
  it("doesn't take selling words in parentheses for a Latin name", () => {
    answers("Barberry, Japanese (Bare Root)", null, "BETH", { NY: "BAN", NJ: "VAR" });
    expect(at("Olive, Autumn (Live Plant)")!.name).toBe("Autumn Olive");
    cantTell("Reed, Common (Native Plant)"); // the native kind isn't the listed one
    cantTell("Barberry, Japanese (Crimson Pygmy)"); // a variety
  });
  it("reads a genus in front of a common name as the genus, not a variety", () => {
    const v = verdictFor(at("Iris, Yellow Flag")!.name, "NY", bundle, index, DAY);
    expect([v.usda_symbol, v.rung]).toEqual(["IRPS", verdictFor("Iris pseudacorus", "NY", bundle, index, DAY).rung]);
  });
  it("lets a title end in Plant or Shrub when the label backs it up", () => {
    expect(at("Purple Loosestrife Plant", "Lythrum salicaria")).toEqual({ name: "Lythrum salicaria", from: "label" });
    cantTell("Native Common Reed Plant", "Phragmites australis");
    answers("American Common Reed Plant", "Phragmites australis", "PHAUA6", { NJ: "NL", FL: "NL", OR: "NL" }); // USDA's name for the native reed
    cantTell("Native Common Reed Plant", "Phragmites australis subsp. americanus");
    cantTell("Common Native Reed", "Phragmites australis");
    answers("Sterile Butterfly Bush", "Buddleja davidii", "BUDA2", { NY: "NL", OR: "VAR" }); // "Sterile" is kept, so Oregon still asks which kind
    answers("Sterile Butterfly Bush Shrub", "Buddleja davidii", "BUDA2", { NY: "NL", OR: "VAR" });
    cantTell("Chinese Sunshine Privet Shrub", "Ligustrum sinense");
    cantTell("Golden Ticket Privet Shrub", "Ligustrum vulgare");
    cantTell("Mystery Shrub Plant", "Berberis thunbergii");
  });
  it("doesn't read a native look-alike or a product as a variety of a listed plant", () => {
    // Eastern burning bush is the native wahoo, a plant of its own (job 130).
    for (const title of ["Burning Bush, Eastern", "Burning Bush, Eastern (Euonymus atropurpureus)"]) {
      expect(verdictFor(at(title)!.name, "NY", bundle, index, DAY), title).toMatchObject({ rung: "NL", usda_symbol: "EUAT5", entries: [] });
    }
    cantTell("Butterfly Bush, Native California (Buddleja utahensis)");
    cantTell("Butterfly Bush, Fertilizer");
    cantTell("Butterfly Bush, Weeping", "Buddleja alternifolia");
    cantTell("Ivy, English (Hedera hibernica)");
  });
  it("doesn't use a label the title doesn't back up", () => {
    cantTell("Hosta Blue Angel", "Hedera helix");
    cantTell("Butterfly Weed", "Buddleja davidii");
    cantTell("Mystery Vine", "Fakeus plantus");
  });
  it("never lets a label hide a variety that only the title gives", () => {
    cantTell("Crimson Cutie Barberry", "Berberis thunbergii");
    cantTell("Golden Ticket Privet", "Ligustrum vulgare");
    cantTell("Fine Line Buckthorn", "Rhamnus frangula");
  });
  it("keeps an exempt variety read from the label (Pennsylvania names 'Fine Line')", () => {
    const plain = verdictFor("Rhamnus frangula 'Fine Line'", "PA", bundle, index, DAY).rung;
    expect(plain).toBe("ADV");
    for (const label of ["Rhamnus frangula 'Fine Line' PPAF", "Rhamnus frangula 'Fine Line' (syn. Frangula alnus)", "Rhamnus frangula (syn. Frangula alnus) ‘Fine Line’", "Frangula alnus syn. Rhamnus frangula 'Fine Line'"]) {
      const r = at("Fine Line Fernleaf Buckthorn", label)!;
      expect(r.from).toBe("label");
      expect(verdictFor(r.name, "PA", bundle, index, DAY).rung).toBe(plain);
    }
  });
  it("doesn't turn a title around when that drops a subspecies or variety the page gives", () => {
    cantTell("Privet, Chinese", "Ligustrum sinense 'Sunshine'");
    // Read as written, so 'Aurea' is kept: banned in New York, exempt in New Jersey.
    answers("Barberry, Japanese (Berberis thunbergii 'Aurea')", null, "BETH", { NY: "BAN", NJ: "NL" });
    cantTell("Reed, Common (Phragmites australis subsp. americanus)");
  });
  it("keeps the title's one extra word as the variety, so an exemption still counts", () => {
    const rung = (title: string, label: string, state: string) => verdictFor(at(title, label)!.name, state, bundle, index, DAY).rung;
    expect(at("Chinese Sunshine Privet", "Ligustrum sinense")).toEqual({ name: "Ligustrum sinense 'Sunshine'", from: "both" });
    expect(rung("Chinese Sunshine Privet", "Ligustrum sinense", "FL")).toBe("ADV");
    expect(rung("Japanese Aurea Barberry", "Berberis thunbergii", "NJ")).toBe("NL");
  });
  it("leaves unknown titles alone", () => {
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
  ])("%s", (html) => expect(labelledName(product(html))).toBe("Hedera helix"));
  it("keeps the variety after an italic name", () => {
    expect(labelledName(product("<p><b>Botanical Name:</b> <i>Hedera helix</i> 'Baltica'</p>"))).toBe("Hedera helix 'Baltica'");
    expect(labelledName(product("<p>Botanical Name: Hedera helix <b>'Baltica'</b> <b>Zone:</b> 5</p>"))).toBe("Hedera helix 'Baltica'");
  });
  it("ignores a label that belongs to a related product", () => {
    const card = "<li><a href='/products/ivy'>Ivy</a><p>Botanical Name: Hedera helix</p></li>";
    expect(labelledName(product(`<ul>${card}</ul>`))).toBeNull();
    expect(labelledName(product("<h2>You may also like</h2><p>Ivy</p><p>Botanical Name: Hedera helix</p>"))).toBeNull();
  });
  it.each(["Hedera helix", "none"])("stays quick on a page with thousands of labels (%s)", (value) => {
    const doc = product(`<a>Botanical Name:</a> <span>${value}</span>`.repeat(3000));
    const t0 = performance.now();
    labelledName(doc);
    expect(performance.now() - t0).toBeLessThan(1000);
  });
  it("returns nothing for sentences, scripts and pages with two different labelled plants", () => {
    expect(labelledName(product("<p>Botanical name is on the tag</p>"))).toBeNull();
    expect(labelledName(product("<script>Botanical Name: Hedera helix</script>"))).toBeNull();
    expect(labelledName(product("<p>Botanical Name: Hedera helix</p><p>Botanical Name: Lobelia cardinalis</p>"))).toBeNull();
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
    ["shop-a-3", "NY", "I read this as: Berberis thunbergii f. atropurpurea 'Rose Glow' (from the botanical name on this page)", "Is this the plant?"], // a named form of the plant, so it asks
    ["shop-b-1", "OR", "I read this as: Black Knight Butterfly Bush", "Buddleja davidii"],
    ["shop-a-5", "OR", "I read this as: Lobelia cardinalis 'Red' (from the title and the botanical name on this page)", "Is this the plant?"], // a named variety is a word I can't explain, so it asks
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
    if (cards[0].all().includes("Is this the plant?")) expect(cards[0].all()).not.toMatch(/6 NYCRR|noxious|invasive|Source:|not on any list/);
  });
});
