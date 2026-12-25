import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { buildIndex, extensionNames, indexFor, matchName, type NameOnly } from "../lib/match";
import { readPage } from "../lib/pagename";
import { DataBundle } from "../lib/schema";
import { plainPacket } from "../lib/title";
import { rungOfEntry, verdictFor } from "../lib/verdict";
import { shop } from "./shop-names";

// Everyday names that several plants have, on the real data. The titles and varieties here are made up; none comes from a scored set.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const site = buildIndex(bundle.taxa, other, undefined, shop);
const ext = indexFor(expandBundle(JSON.stringify(compactBundle({ ...bundle, ...extensionNames(bundle, other, shop) }, {}))).bundle);
const onSite = (title: string) => matchName(title, site);
const onPage = (title: string) => {
  const page = readPage({ jsonLd: [], ogTitle: title, h1: title }, ext);
  return page ? matchName(page.name, ext, { shop: !page.disagree }) : null;
};
const names = (title: string) => (onSite(title).candidates ?? []).map((sym) => site.bySymbol.get(sym)?.accepted_name);

describe("a name that several plants have stays Can't tell", () => {
  it.each([
    "Goat's Rue Plant", // a listed weed, and a native garden plant
    "Wild Buckwheat Plant",
    "Japanese Sedge Moonlight Parade", // the listed one is a weed; the ones shops sell are its cousins
    "Prairie Coneflower Seeds",
    "Golden Alexander Plant", "Golden Alexanders Plant", // one plant or several, the same answer
    "Sanguinaria Plant", // bloodroot's genus, and USDA's Spanish name for another plant
    "Showy Evening Primrose Seeds",
  ])("%s", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });

  it("and says which plants it can be", () => {
    expect(names("Goat's Rue Plant")).toEqual(expect.arrayContaining(["Galega officinalis", "Tephrosia virginiana"]));
    expect(onSite("Golden Alexander Plant").candidates).toEqual(onSite("Golden Alexanders Plant").candidates);
  });
});

describe("a name that ends many plants' names", () => {
  it.each(["Live Oak", "St. John's Wort", "Asparagus Fern"])("answers alone: %s", (title) => expect(onSite(title).usda_symbol).not.toBeNull());

  it.each(["Moonlight Live Oak Tree", "Moonlight St. John's Wort", "Moonlight Asparagus Fern", "Moonlight Trumpet Tree", "Blue Moonlight Globe Thistle"])("stays open with a word in front: %s", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });

  it("names the other plant that has the name", () => {
    expect(names("Moonlight Asparagus Fern")).toEqual(["Asparagus aethiopicus", "Asparagus setaceus"]);
  });

  it("still answers when only a colour is in front", () => {
    expect(onSite("White Pampas Grass").proposed_name).toBe("Cortaderia selloana");
  });
});

describe("a garden hybrid sold under its parent's name", () => {
  it("keeps the parent alone and leaves a variety open", () => {
    expect(onSite("Red Maple Tree").proposed_name).toBe("Acer rubrum");
    const m = onSite("Moonlight Red Maple Tree");
    expect(m.usda_symbol).toBeNull();
    expect(names("Moonlight Red Maple Tree")).toEqual(expect.arrayContaining(["Acer rubrum", "Acer ×freemanii"]));
  });
});

describe("seed packets", () => {
  it.each([
    ["Tall Fescue Grass Seed - Coated", "Tall Fescue Seed"],
    ["Black-Eyed Susan Wildflower Seeds", "Black-Eyed Susan Seeds"],
    ["Red Clover Seed (Raw)", "Red Clover Seed"],
    ["Guinea Grass Seed", "Guinea Grass Seed"], // part of the name
    ["Wildflower Seed Mix", "Wildflower Seed Mix"],
  ])("%s is read as %s", (title, plain) => expect(plainPacket(title)).toBe(plain));

  it("reads a garden sunflower or snapdragon on a packet, and never as a plant or beside a weed's word", () => {
    expect(onSite("Moonlight Sunflower Seeds").proposed_name).toBe("Helianthus annuus");
    expect(onPage("Moonlight Snapdragon Seeds")?.proposed_name).toBe("Antirrhinum majus");
    for (const t of ["Moonlight Sunflower Plant", "Sawtooth Sunflower Seeds", "Maximilian Sunflower Seeds", "Mexican Sunflower Seeds", "Dalmatian Snapdragon Seeds"]) {
      expect([onSite(t).proposed_name, onPage(t)?.proposed_name], t).not.toContain(t.includes("Snapdragon") ? "Antirrhinum majus" : "Helianthus annuus");
    }
  });

  it("doesn't take a tree tomato for a tomato", () => {
    expect(onSite("Tomato Seeds, Tree").proposed_name).toBe("Solanum betaceum");
    expect(onPage("Tomato Seeds, Tree")?.usda_symbol ?? null).toBeNull();
  });

  it("doesn't take a pot for the plant on it", () => {
    expect(onSite("Tomato Plant Pot").usda_symbol).toBeNull();
    expect(onPage("Tomato Plant Pot")?.usda_symbol ?? null).toBeNull();
    expect(onPage("Tomato Plant, 4 inch pot")?.proposed_name).toBe("Solanum lycopersicum");
  });
});

it("a list row for the wild strain only is no yes for a garden variety", () => {
  const row = bundle.entries.find((e) => (e.limits ?? []).some((l) => /wild strain only/i.test(l)))!;
  expect(row.state).toBe("IA");
  expect(rungOfEntry(row)).toBe("VAR");
  expect(rungOfEntry({ ...row, limits: [] })).not.toBe("VAR");
});

describe("Can't tell ends with the one question that settles it", () => {
  const reason = (title: string, state = "CA") => verdictFor(title, state, bundle, site).reason;
  const ASK = "What scientific name is on the tag or the page? Type that one to check it.";

  it("for a name that isn't in the data, and for a name in front that can mean another plant", () => {
    expect(reason("Moonlight Zorble Plant")).toBe(`I couldn't find a plant with that name in my data. ${ASK}`);
    expect(reason("Moonlight Live Oak Tree")).toContain(ASK);
  });

  it("and with a likely misspelling it only asks about that", () => {
    expect(reason("Japanese barbary")).toBe("I couldn't find a plant with that name in my data. Did you mean “Japanese barberry”?");
  });

  it("and the scientific name it asks for is read, also for a garden hybrid or a kind only GRIN has", () => {
    for (const name of ["Arctotis ×hybrida", "Lolium ×hybridum", "Triticum turgidum subsp. durum"]) expect(onSite(name).proposed_name).toBe(name);
    expect(onSite("Arctotis x hybrida").proposed_name).toBe("Arctotis ×hybrida");
  });
});

it("the word lettuce alone offers its plants, and a packet of it is the crop", () => {
  expect(onSite("Lettuce").usda_symbol).toBeNull();
  expect(onSite("Lettuce Seeds").proposed_name).toBe("Lactuca sativa");
});
