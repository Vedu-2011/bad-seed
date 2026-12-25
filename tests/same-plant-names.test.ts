import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { buildIndex, matchName, type NameOnly } from "../lib/match";
import { DataBundle } from "../lib/schema";
import { shop } from "./shop-names";

// USDA PLANTS and GRIN often file one plant under two Latin names. scripts/shop-names.mjs has to join them, or the reader shows the plant twice or under the wrong name.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const site = buildIndex(bundle.taxa, other, undefined, shop);
const nameOf = new Map([...bundle.taxa.map((t): [string, string] => [t.usda_symbol, t.accepted_name]), ...other.map((o): [string, string] => [o[0], o[1]])]);
const read = (title: string) => { const sym = matchName(title, site).usda_symbol; return sym && (nameOf.get(sym) ?? sym); };
const noX = (name: string) => name.replace(/×\s*/g, "").replace(/nothosubsp\./, "subsp.");

describe("one plant with a name in each source", () => {
  it("a hybrid sign alone never makes a second plant", () => {
    const usda = new Set([...nameOf.values()].map(noX));
    expect(shop.plants.filter(([sym, name]) => sym.startsWith("GRIN-") && name.includes(" ") && usda.has(noX(name))).map(([, name]) => name)).toEqual([]);
  });
  it.each([
    ["Sweet Orange Tree", "Citrus ×sinensis"],
    ["Valencia Orange Tree", "Citrus ×sinensis"],
    ["Blood Orange Tree", "Citrus ×sinensis"],
    ["Grapefruit", "Citrus ×paradisi"],
    ["Spelt Wheat Seeds", "Triticum spelta"],
    ["Garden Rhubarb Plant", "Rheum rhabarbarum"],
  ])("%s gets USDA's name", (title, name) => expect(read(title)).toBe(name));
});

describe("a name that only an old record ties to a variety", () => {
  it.each([["Pak Choi Seeds", "Brassica rapa"], ["Bok-Choy", "Brassica rapa"], ["Chinese White Cabbage", "Brassica rapa"]])("%s is the species, not one variety of it", (title, name) => expect(read(title)).toBe(name));
  it.each([["Brassica rapa subsp. chinensis", "Brassica rapa"], ["Organic Bok Choy Seeds (Brassica rapa subsp. chinensis)", "Brassica rapa"], ["Betula pendula subsp. mandshurica", "Betula platyphylla"], ["Prunus ilicifolia var. occidentalis", "Prunus ilicifolia"]])(
    "%s, GRIN's own name of the variety, answers too", (title, name) => expect(read(title)).toBe(name));
  it("keeps the variety when both sources use the same last word", () => {
    expect(shop.plants.find(([sym]) => sym === "ALVIS")?.[1]).toBe("Alnus alnobetula subsp. sinuata");
  });
  it("leaves a listed plant alone: spotted knapweed is still the listed one", () => {
    expect(shop.plants.find(([sym]) => sym === "CESTM")?.[3]).toContain("spotted knapweed");
  });
});

describe("a plant GRIN folded several others into", () => {
  const has = (sym: string) => shop.plants.find(([s]) => s === sym)?.[3] ?? [];
  it("only the names both sources give USDA's plant move to it", () => {
    expect(has("CIPA3")).toEqual(["grapefruit"]);
    expect(read("Hassaku Orange Tree")).not.toBe("Citrus ×paradisi");
    expect(read("Kinkoji")).not.toBe("Citrus ×paradisi");
  });
  it("a name GRIN notes under USDA's own name moves too", () => expect(has("CILAC")).toContain("citron-melon"));
  it("the two halves of a split plant never carry the same Latin name", () => {
    const names = shop.plants.filter(([sym]) => sym.startsWith("GRIN-")).map(([, name]) => name);
    const grin = new Set(names);
    expect(shop.plants.filter(([sym, name]) => !sym.startsWith("GRIN-") && grin.has(name)).map(([, name]) => name)).toEqual([]);
    expect(shop.plants.find(([, name]) => name === "Citrullus amarus")?.[0]).toBe(read("Citrullus amarus Seeds"));
  });
  it("a plant's full name is not read as a variety of the plant", () => {
    expect(matchName("Rocky Mountain fringed thistle", site).variety_text).toBeUndefined();
  });
});

describe("plants a list or the crop table names stay apart", () => {
  it("a farm sorghum is not joined to its species", () => expect(shop.plants.some(([sym]) => sym === "SOBIA")).toBe(true));
  it("the listed Coincya answers by GRIN's name and by USDA's", () => {
    const name = read("Coincya monensis");
    expect(name).toBeTruthy();
    expect(read("Coincya monensis subsp. cheiranthos")).toBe(name);
  });
});
