import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { cleanPlantName } from "../lib/clean";
import { buildIndex, matchName, nameOnlyFor, type NameOnly } from "../lib/match";
import { readPage } from "../lib/pagename";
import { DataBundle } from "../lib/schema";
import UNSURE from "../lib/unsure-names.json";
import { verdictFor } from "../lib/verdict";

// The wrong answers the second reader test found (scripts/benchmark/live-reader-fix/README.md), one test for each kind of mistake.
// The titles are written for this file: the same plants and the same trap, not the shops' own words.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const site = buildIndex(bundle.taxa, other);
const extension = buildIndex(bundle.taxa, nameOnlyFor(bundle, other));
const paste = (title: string) => matchName(cleanPlantName(title), site);
const page = (title: string) => {
  const read = readPage({ jsonLd: [JSON.stringify({ "@type": "Product", name: title })], ogTitle: null, h1: null }, extension);
  return matchName(read!.name, extension, { suggest: false });
};

describe("a title that doesn't clearly state one plant never gets one, pasted or on a shop page", () => {
  it.each([
    ["Creeping Phlox Purple Beauty", "Phlox stolonifera and Phlox subulata"],
    ["Creeping Phlox - 6 plugs", "Phlox stolonifera and Phlox subulata"],
    ["Christmas Cactus Plant", "several Schlumbergera, not Cylindropuntia leptocaulis"],
    ["Alocasia Black Velvet Elephant Ear", "an Alocasia, not Colocasia"],
    ["Elephant Ear Plant, 4 in", "Colocasia, Alocasia and Caladium"],
    ["Wandering Jew Purple", "several Tradescantia"],
    ["Hong Kong Orchid Tree", "Bauhinia x blakeana, not B. variegata"],
    ["Pacific Wax Myrtle", "Morella californica, not M. cerifera"],
    ["Red Creeping Thyme Seeds", "several Thymus"],
    ["Joseph's Coat Plant", "Alternanthera and Amaranthus"],
    ["Star Jasmine Vine", "Trachelospermum, not Jasminum multiflorum"],
    ["Lion's Tail Plant", "Leonotis, not Chaiturus"],
    ["Coast Live Oak Tree", "Quercus agrifolia, not Q. virginiana"],
    ["Sedum Blue Spruce", "a Sedum, not Picea pungens"],
    ["Tomato Seeds, Black Cherry", "a tomato, not Prunus serotina"],
    ["Hidcote St. John's Wort", "Hypericum x hidcoteense, not H. perforatum"],
    ["Yellow Butterfly Bush", "Buddleja x weyeriana, not B. davidii"],
    ["Vetch Seed", "several Vicia"],
  ])("%s (%s)", (title) => {
    expect([paste(title).usda_symbol, page(title).usda_symbol]).toEqual([null, null]);
  });
});

describe("the plants those names were taken for still get their answer", () => {
  it.each([
    ["Dwarf Burning Bush", "Euonymus alatus"],
    ["Pink Cascade Butterfly Bush", "Buddleja davidii"],
    ["Crimson Pygmy Japanese Barberry", "Berberis thunbergii"],
    ["Live Plant Japanese Barberry", "Berberis thunbergii"],
    ["Black Cherry Tree", "Prunus serotina"],
    ["St. John's Wort", "Hypericum perforatum"],
    ["Japanese Blood Grass", "Imperata cylindrica"],
    ["English Ivy", "Hedera helix"],
    ["Ribbon Grass", "Phalaris arundinacea"],
  ])("%s → %s", (title, name) => {
    expect([paste(title).proposed_name.split(" ").slice(0, 2).join(" "), page(title).proposed_name.split(" ").slice(0, 2).join(" ")]).toEqual([name, name]);
  });
});

describe("what the card says instead", () => {
  const card = (title: string, state = "CA") => verdictFor(title, state, bundle, site);
  it("offers the plants the name fits", () => {
    const v = card("Star jasmine");
    expect(v.rung).toBe("CT");
    expect(v.candidates?.map((c) => c.name)).toContain("Trachelospermum jasminoides");
  });
  it("says so plainly when I know only one of them", () => {
    const v = card("Christmas cactus");
    expect([v.rung, v.candidates?.length]).toEqual(["CT", 1]);
    expect(v.reason).toMatch(/^People use that name for more than one plant, and I know only one of them/);
    expect(v.reason).not.toMatch(/at least 1/);
  });
  it("names the shorter name's plant without answering for it", () => {
    const v = card("Coast live oak");
    expect([v.rung, v.usda_symbol]).toEqual(["CT", null]);
    expect(v.reason).toContain("The shorter name means Quercus virginiana");
  });
});

describe("lib/unsure-names.json", () => {
  it("no name in it answers for one plant, on the site or in the extension", () => {
    const answered = Object.keys(UNSURE.shared).filter((name) => [site, extension].some((index) => {
      const m = matchName(name, index, { suggest: false });
      return m.usda_symbol && !index.sciKeys.has(name);
    }));
    expect(answered).toEqual([]);
  });
});
