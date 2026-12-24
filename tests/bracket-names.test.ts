import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { checkList } from "../lib/check";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { buildIndex, indexFor, matchName, extensionNames, type NameOnly } from "../lib/match";
import { readPage } from "../lib/pagename";
import { DataBundle } from "../lib/schema";
import { verdictFor } from "../lib/verdict";
import { shop } from "./shop-names";

// "Burning Bush (Euonymus alatus)": the common name, then the Latin name in brackets, the way shops write it.
// Every title goes the whole way a shopper's does: the paste box (checkList) and the extension (readPage, with its smaller name file).
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const extBundle = expandBundle(JSON.stringify(compactBundle({ ...bundle, ...extensionNames(bundle, other, shop) }, {}))).bundle;
const extIndex = indexFor(extBundle);
const siteIndex = buildIndex(bundle.taxa, other, undefined, shop);

function site(title: string, state: string) {
  const { items } = checkList(title, state);
  expect(items, title).toHaveLength(1);
  return items[0].v;
}
function extension(title: string, state: string) {
  const page = readPage({ jsonLd: [], ogTitle: title, h1: title }, extIndex);
  expect(page, title).not.toBeNull();
  return verdictFor(page!.name, state, extBundle, extIndex, "2026-12-23");
}
const both = (title: string, state: string) => [site(title, state), extension(title, state)];

describe("a common name with its Latin name in brackets", () => {
  it.each([
    ["Burning Bush (Euonymus alatus)", "Euonymus alatus"],
    ["Burning Bush [Euonymus alatus]", "Euonymus alatus"],
    ["Burning Bush (E. alatus)", "Euonymus alatus"],
    ["Tree of Heaven (Ailanthus altissima)", "Ailanthus altissima"],
  ])("%s is %s, with the same answer as the Latin name alone", (title, name) => {
    for (const st of ["MN", "PA", "CA"]) {
      const plain = site(name, st);
      for (const v of both(title, st)) expect([st, v.name, v.rung]).toEqual([st, name, plain.rung]);
    }
  });

  it("Burning Bush (Euonymus alatus) is flagged in Minnesota", () => {
    for (const v of both("Burning Bush (Euonymus alatus)", "MN")) expect(v.rung).toBe("BAN");
  });

  it.each([
    "Burning Bush 'Compactus' (Euonymus alatus)",
    "Burning Bush (Euonymus alatus 'Compactus')",
    "Burning Bush (Euonymus alatus) 'Compactus'",
  ])("keeps the cultivar in quotes: %s", (title) => {
    for (const index of [siteIndex, extIndex]) {
      const m = matchName(title, index);
      expect([m.proposed_name, m.cultivar_text]).toEqual(["Euonymus alatus", "Compactus"]);
    }
    for (const v of both(title, "MN")) expect([v.name, v.rung]).toEqual(["Euonymus alatus", "BAN"]);
  });

  // Minnesota leaves 'ZeroSeed' out of its ban, so a lost cultivar would show up as "banned" here.
  it.each([
    "Burning Bush 'ZeroSeed' (Euonymus alatus)",
    "Burning Bush (Euonymus alatus 'ZeroSeed')",
    "Burning Bush (Euonymus alatus) 'ZeroSeed'",
  ])("a cultivar Minnesota exempts is not called banned: %s", (title) => {
    const exempt = site("Euonymus alatus 'ZeroSeed'", "MN").rung;
    expect(exempt).not.toBe("BAN");
    for (const v of both(title, "MN")) expect([v.name, v.rung]).toEqual(["Euonymus alatus", exempt]);
  });

  it("stays Can't tell when neither name is in the data", () => {
    for (const v of both("Snake Plant (Dracaena trifasciata)", "MN")) expect([v.usda_symbol, v.rung]).toEqual([null, "CT"]);
  });

  it.each([
    "Burning Bush (Buxus sempervirens)", // a real plant that is on no list
    "Burning Bush (Euonymus zzyzxus)", // no such plant
    "Tree of Heaven (Notagenus fakeus)",
    "Burning Bush 'Compactus' (Buxus sempervirens)",
    "Burning Bush (Bassia scoparia)", // the brackets name another listed plant
  ])("never picks the common name's plant when the brackets say something else: %s", (title) => {
    for (const v of both(title, "MN")) expect([v.usda_symbol, v.rung]).toEqual([null, "CT"]);
  });
});

describe("South American spongeplant", () => {
  it("stays Can't tell, because the lists print that name for two plants", () => {
    const named = bundle.taxa.filter((t) => t.common_names.includes("South American spongeplant")).map((t) => t.accepted_name);
    expect(named.sort()).toEqual(["Limnobium laevigatum", "Limnobium spongia"]);
    for (const v of both("South American spongeplant", "CA")) expect([v.usda_symbol, v.rung]).toEqual([null, "CT"]);
    for (const v of both("Limnobium laevigatum", "CA")) expect(v.rung).not.toBe("CT");
  });
});
