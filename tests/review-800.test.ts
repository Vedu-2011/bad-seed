import { describe, expect, it } from "vitest";
import fs from "node:fs";
import CROPS from "../lib/crop-kinds.json";
import { listItems } from "../lib/clean";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { buildIndex, extensionNames, indexFor, matchName, nameCheckFor, type NameOnly } from "../lib/match";
import { readPage } from "../lib/pagename";
import { DataBundle } from "../lib/schema";
import { verdictFor } from "../lib/verdict";
import { shop } from "./shop-names";

// What a fresh reviewer got the title reader to say wrongly on Dec 24, 2026 (job 800). Every title is made up; none comes from a scored set.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const site = buildIndex(bundle.taxa, other, undefined, shop);
const small = expandBundle(JSON.stringify(compactBundle({ ...bundle, ...extensionNames(bundle, other, shop) }, {}))).bundle;
const ext = indexFor(small);
const check = nameCheckFor(site);

/** The plants the paste box finds in one line. */
const pasted = (line: string) => listItems(line, 50, check).map((i) => matchName(i.text, site).proposed_name);
const onPage = (title: string) => {
  const page = readPage({ jsonLd: [], ogTitle: title, h1: title }, ext);
  return page ? matchName(page.name, ext, { shop: !page.disagree }).proposed_name : "";
};

describe("a name written back to front", () => {
  it.each([
    ["Fern, Asparagus", "Asparagus aethiopicus"],
    ["Fern, Asparagus, 3 gal.", "Asparagus aethiopicus"],
    ["Olive, Russian", "Elaeagnus angustifolia"],
    ["Potato, Air", "Dioscorea bulbifera"],
    ["Spinach, Water", "Ipomoea aquatica"],
    ["Tree Seeds, Popcorn", "Triadica sebifera"],
    ["Chestnut, Water", "Trapa natans"],
  ])("%s → %s, in the paste box and on a shop page", (title, name) => {
    expect(pasted(title)).toEqual([name]);
    expect(onPage(title)).toBe(name);
  });
  it("keeps two plants apart", () => {
    expect(pasted("Burning bush, Scotch broom")).toEqual(["Euonymus alatus", "Cytisus scoparius"]);
    expect(pasted("Redwood, sorrel")).toHaveLength(2);
    expect(pasted("Cattail, sedge")).toHaveLength(2);
    expect(pasted("Privet, mystery thing")).toHaveLength(2);
  });
});

describe("words that say it is another plant", () => {
  it.each(["False Queen Anne's Lace", "Mock Queen Anne's Lace Seeds", "False Tree of Heaven", "Wild Lily of the Valley", "Lily of the Valley Shrub", "Yellow Nut-grass Seeds", "Silver Plume Grass"])("%s is not read as a variety", (title) => {
    expect(pasted(title)).toEqual([""]);
    expect(onPage(title)).toBe("");
  });
  it("a vine is not the water plant with the same first words", () => {
    expect(pasted("Dwarf Arrowhead Vine")).toEqual([""]);
    expect(onPage("Dwarf Arrowhead Vine")).not.toBe("Sagittaria pygmaea");
  });
  it("a shop word after the name still changes nothing", () => {
    expect(pasted("Lily of the Valley Plant")).toEqual(["Convallaria majalis"]);
    expect(pasted("Norway Maple Tree")).toEqual(["Acer platanoides"]);
    expect(pasted("Concord Grape Vine")).toEqual(["Vitis labrusca"]);
  });
});

describe("a colour name that belongs to another plant", () => {
  it.each([["Pink Baby's Breath", "Gypsophila paniculata", "Talinum paniculatum"], ["Yellow Nut-grass", "Cyperus rotundus", "Cyperus esculentus"], ["White Crown Vetch", "Securigera varia", "Securigera globosa"]])("%s asks which of the two it is", (title, one, two) => {
    const { usda_symbol, candidates } = matchName(title, site);
    expect(usda_symbol).toBeNull();
    expect((candidates ?? []).map((c) => site.bySymbol.get(c)?.accepted_name)).toEqual(expect.arrayContaining([one, two]));
  });
});

it("the extension doesn't call it a white one of the listed plant either", () => {
  for (const title of ["White Crown Vetch", "White Crown-Vetch"]) expect(onPage(title), title).toBe("");
});

describe("a bare word USDA prints beside a wild cross only", () => {
  it("is the crop GRIN gives it to, or no plant at all", () => {
    expect(matchName("Apple", site).proposed_name).toBe("Malus pumila");
    for (const word of ["Chestnut", "Agave", "Bauhinia"]) expect(matchName(word, site).usda_symbol, word).toBeNull();
  });
  it("leaves a word alone that also names a whole listed genus", () => {
    expect(matchName("Dock", site).proposed_name).toBe("Rumex");
    expect(matchName("Flatsedge", site).proposed_name).toBe("Cyperus");
  });
  it("never takes a name from a listed cross", () => {
    for (const read of [(t: string) => matchName(t, site).proposed_name, onPage]) expect([read("Peppermint"), read("Montbretia")]).toEqual(["Mentha ×piperita", "Crocosmia ×crocosmiiflora"]);
  });
  it("stays the cross when GRIN uses the word for it too", () => {
    expect(matchName("Lemon", site).proposed_name).toBe("Citrus ×limon");
    expect(matchName("Petunia", site).proposed_name).toBe("Petunia ×atkinsiana");
  });
});

describe("goods sold by weight", () => {
  it("dried herbs are not a plant for sale, seeds by the pound are", () => {
    expect(pasted("Catnip Bulk 1 lb")).toEqual([""]);
    expect(pasted("Catnip Seeds 1 lb")).toEqual(["Nepeta cataria"]);
  });
});

describe("a farm crop of the same species as a listed weed", () => {
  const verdict = (title: string, state: string) => verdictFor(title, state, bundle, site);
  it("grain sorghum is not called illegal where the list is about shattercane", () => {
    expect(Object.keys(CROPS.kinds)).toContain("SOBIB");
    for (const state of ["PA", "OH", "IA", "MD", "MN"]) {
      const v = verdict("Grain Sorghum Milo Seeds", state);
      expect(v.rung, state).toBe("CT");
      expect(v.reason, state).toContain("can't tell if the list means the crop");
    }
  });
  it("shattercane keeps the state's own answer", () => {
    expect(verdict("Shattercane", "PA").rung).toBe("BAN");
    expect(verdict("Shattercane", "OH").rung).toBe("LAW");
  });
  it("a row that names the kind itself still counts", () => expect(verdict("Sorghum Sudan Grass Seed", "MD").rung).toBe("ADV"));
  it("Illinois lists only the perennial sorghums: Johnsongrass is one, the grain is not", () => {
    expect(verdict("Grain Sorghum Milo Seeds", "IL").rung).toBe("VAR");
    expect(verdict("Johnson Grass", "IL").rung).toBe("LAW");
  });
});

describe("the second reviewer's wrong reads", () => {
  const asks = (title: string) => { const { usda_symbol, candidates } = matchName(title, site); return usda_symbol ? [] : (candidates ?? []).map((c) => site.bySymbol.get(c)?.accepted_name); };
  it.each([
    ["Flying Dragon Bitter Orange", ["Citrus ×aurantium", "Poncirus trifoliata"]], ["English Hawthorn", ["Crataegus monogyna", "Crataegus laevigata"]],
    ["Naked Lady Bulbs", ["Amaryllis belladonna", "Lycoris squamigera", "Euphorbia tirucalli"]], ["Summer Cypress Burning Bush Seeds", ["Bassia scoparia", "Euonymus alatus"]],
  ])("%s asks which plant it is", (title, names) => expect(asks(title)).toEqual(expect.arrayContaining(names)));
  it.each(["Lemon Button Fern", "Chilean Potato Tree", "Chilean Potato Vine"])("%s gets no plant", (title) => expect(matchName(title, site).usda_symbol).toBeNull());
  it("a vine that is the same plant as the plain name still reads", () => {
    expect([pasted("Concord Grape Vine"), pasted("Coral Honeysuckle Vine")]).toEqual([["Vitis labrusca"], ["Lonicera sempervirens"]]);
  });
  it("one half of a name written back to front never gets an answer of its own", () => {
    for (const title of ["Loosestrife, Yellow", "Pear, Prickly", "Potato, Sweet", "Sunflower, Mexican", "Hyacinth, Grape", "Hemp, False", "Apple, Custard"]) expect(pasted(title), title).toEqual([""]);
  });
  it("asks when both halves are plants and turned around they are a third", () => {
    const [item, ...more] = listItems("Mustard, Garlic", 50, nameCheckFor(site));
    expect(more).toEqual([]);
    expect(item.readings?.plants.map((s) => site.bySymbol.get(s)?.accepted_name)).toEqual(["Alliaria petiolata"]);
  });
  it("a short list of plants is still a list", () => {
    for (const title of ["Tomato, Basil", "Burning bush, Scotch broom", "Kudzu, English ivy"]) expect(pasted(title), title).toHaveLength(2);
  });
});
