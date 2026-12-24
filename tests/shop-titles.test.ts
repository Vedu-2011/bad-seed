import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { splitList } from "../lib/clean";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { buildIndex, extensionNames, indexFor, matchName, nameCheckFor, type NameOnly } from "../lib/match";
import { readPage } from "../lib/pagename";
import { DataBundle } from "../lib/schema";
import { shop } from "./shop-names";

// The last step of the title reader (lib/shopnames.ts) on the real data. Every title and variety here is made up; none comes from a scored set.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const before = buildIndex(bundle.taxa, other);
const site = buildIndex(bundle.taxa, other, undefined, shop);
const small = expandBundle(JSON.stringify(compactBundle({ ...bundle, ...extensionNames(bundle, other, shop) }, {}))).bundle;
const ext = indexFor(small);

const onSite = (title: string) => matchName(title, site);
const onPage = (title: string) => {
  const page = readPage({ jsonLd: [], ogTitle: title, h1: title }, ext);
  return page ? matchName(page.name, ext) : null;
};

describe("a shop title with a variety in it gets its plant", () => {
  it.each([
    ["Tomato Moonlight Parade F1 Seed", "Solanum lycopersicum"],
    ["Moonlight Parade Tomato Seeds", "Solanum lycopersicum"],
    ["Okra Seeds, Moonlight Parade", "Abelmoschus esculentus"],
    ["Eggplant Seeds, Little Lantern", "Solanum melongena"],
    ["Moonlight Parade Avocado Tree", "Persea americana"],
    ["Cucumber Moonlight Organic Seed", "Cucumis sativus"],
    ["Tree Tomato Seeds", "Solanum betaceum"], // not the tomato
    ["Narrow Leaf Purple Coneflower", "Echinacea angustifolia"], // not the purple coneflower, E. purpurea
  ])("%s → %s, in the paste box and on a shop page", (title, name) => {
    expect(matchName(title, before).usda_symbol).toBeNull();
    expect(onSite(title).proposed_name).toBe(name);
    expect(onPage(title)?.proposed_name).toBe(name);
  });

  it("says which words it took for the variety", () => {
    const m = onSite("Moonlight Parade Tomato Seeds");
    expect(m.variety_text).toBe("Moonlight Parade seeds");
    expect(m.confidence_note).toContain("I read “Moonlight Parade” as a variety name");
  });
});

describe("a shop page whose own Latin name is another plant", () => {
  const read = (labelled: string | null) => readPage({ jsonLd: [], ogTitle: "Moonlight Parade Tomato Seeds", h1: "Moonlight Parade Tomato Seeds", labelled }, ext)!;
  it("is not read by the title alone", () => {
    expect(read("Physalis philadelphica").disagree).toBe(true);
    expect(read("Solanum lycopersicum").disagree).toBeUndefined();
    expect(read(null).disagree).toBeUndefined();
  });
});

describe("a title that could be another plant, or no plant, stays Can't tell", () => {
  it.each([
    "Moonlight Parade", // no plant named
    "Moonlight Squash Seeds", // four species are sold as squash
    "California Lilac", // the whole genus
    "Egyptian Wheat Seed", // a sorghum
    "Celosia Moonlight Orange Seed", // a colour
    "Celosia Twisted Strawberry", // a flavour
    "Hoya Sweetheart",
    "Purple Moonlight Blue Flag Iris", // a native iris, not the yellow flag iris on the lists
    "Tomato Fertilizer 5 lb",
    "Tomato Cage",
    "Tomato and Basil Seeds",
    "Heirloom Tomato Seed Collection",
    "Hummingbird Nectar Protector, Orange",
    "Cedar Butterfly House, Celery",
    "Biddy-biddy or Bermuda buttercup", // two plants
    "Amaranth Seeds, Moonlight Orange",
    "Tomato Moonlight", // nothing says the rest is a variety
  ])("%s", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });

  // Found by the review of Dec 23: names that several plants share, other goods, and short Latin names.
  it.each([
    "Bluebonnet Seeds", "Banana Plant", "Snake Plant", "Elephant Ear Bulbs", "Fan Palm Tree", "Flag Iris",
    "Artificial Tomato Plant", "Tomato Plant Support", "Bittersweet Vine (C. scandens)", "Moonlight Parade Tomato Seeds (P. philadelphica)",
  ])("%s, in the paste box and on a shop page", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });
  // The paste box knows these plants. The extension doesn't, and must not find another plant inside the name.
  it.each([["Shadow Beni Seeds", "Sesamum orientale"], ["Cotton's Milkvetch Seeds", "Gossypium hirsutum"], ["Mountain Sweet Cicely Seeds", "Ceanothus americanus"]])("%s is not %s", (title, not) => {
    expect(onSite(title).proposed_name).not.toBe(not);
    expect(onPage(title)?.proposed_name ?? "").not.toBe(not);
  });
  it("reads a whole everyday name before a variety of a shorter one", () => {
    expect(onSite("Pygmy Date Palm").proposed_name).toBe("Phoenix roebelenii");
    expect(onSite("Coral Honeysuckle Vine").proposed_name).toBe("Lonicera sempervirens"); // was Lonicera japonica, which is on lists
    expect(onPage("Coral Honeysuckle Vine")?.proposed_name).toBe("Lonicera sempervirens");
  });

  it("never reads New Zealand spinach as spinach", () => {
    expect(onSite("Spinach Seeds, New Zealand").proposed_name).not.toBe("Spinacia oleracea");
    expect(onPage("Spinach Seeds, New Zealand")?.proposed_name).not.toBe("Spinacia oleracea");
  });
});

describe("the step only fills gaps", () => {
  it("gives every name of a listed plant the same answer as before, unless two plants share the name", () => {
    const listed = new Set(bundle.entries.map((e) => e.usda_symbol));
    const names = [...new Set(bundle.taxa.filter((t) => listed.has(t.usda_symbol)).flatMap((t) => [t.accepted_name, ...t.common_names]))];
    expect(names.length).toBeGreaterThan(1000);
    const changed = names.filter((n) => { const was = matchName(n, before).usda_symbol; return was && was !== onSite(n).usda_symbol; });
    // The old reader took "giant" for a variety in "giant plumeless thistle", which USDA PLANTS calls two species. Only a name shared like that may change, and only to Can't tell.
    const owners = (n: string) => new Set([...bundle.taxa.map((t) => [t.usda_symbol, t.common_names] as const), ...other.map((o) => [o[0], o[3]] as const)].filter(([, cs]) => cs.some((c) => c.toLowerCase().replace(/[ -]/g, "") === n.toLowerCase().replace(/[ -]/g, ""))).map(([sym]) => sym));
    expect(changed.filter((n) => owners(n).size < 2 || onSite(n).usda_symbol)).toEqual([]);
    expect(changed.length).toBeLessThan(5);
  });

  it("keeps a name that fits more than one plant open", () => {
    const names = [...new Set(bundle.taxa.flatMap((t) => t.common_names))].filter((n) => (matchName(n, before).candidates?.length ?? 0) > 1);
    expect(names.length).toBeGreaterThan(50);
    expect(names.filter((n) => onSite(n).usda_symbol)).toEqual([]);
  });
});

describe("“plant seeds, variety” is one item in the paste box", () => {
  const items = (line: string) => splitList(line, 50, nameCheckFor(site));
  it("joins the variety to its plant", () => {
    expect(items("Okra Seeds, Moonlight Parade")).toHaveLength(1);
  });
  it("still splits two plants", () => {
    expect(items("Tomato Seeds, Okra Seeds")).toHaveLength(2);
    expect(items("Tomato Seeds, English Ivy")).toHaveLength(2);
    expect(items("Lettuce Seeds, Porcelain Vine")).toHaveLength(2);
    expect(items("Tomato Seeds, Purple Loostrife")).toHaveLength(2); // a misspelled plant is still a plant
    expect(items("Tomato seeds, kudzu, English ivy")).toHaveLength(3);
  });
});

describe("the names file", () => {
  it("says where it comes from and holds no plant without a name", () => {
    expect((shop as unknown as { source: unknown }).source).toBeTruthy();
    expect(shop.plants.length).toBeGreaterThan(10000);
    expect(shop.plants.filter(([sym, name, , names]) => !sym || !name || !names.length)).toEqual([]);
  });
  it("never counts a plant on a list as a food crop", () => {
    const listed = new Set(bundle.entries.map((e) => e.usda_symbol));
    expect(shop.crops.filter((sym) => listed.has(sym))).toEqual([]);
  });
});
