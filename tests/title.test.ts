import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { cleanPlantName } from "../lib/clean";
import { buildIndex, matchName, nameOnlyFor, type NameOnly } from "../lib/match";
import { DataBundle } from "../lib/schema";
import { isSlip, slipsOf } from "../lib/title";
import { verdictFor } from "../lib/verdict";

// Shop titles on the real data. Every title here is made up for this test; none comes from a scored set.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const site = buildIndex(bundle.taxa, other);
const extension = buildIndex(bundle.taxa, nameOnlyFor(bundle, other));
const read = (title: string, index = site) => matchName(cleanPlantName(title), index);

describe("a title whose every word is accounted for gets its plant, on the site and in the extension", () => {
  it.each([
    ["Burning bush starter", "Euonymus alatus"],
    ["Red maple tree - 5 gallon", "Acer rubrum"],
    ["Norway Maple (Acer platanoides)", "Acer platanoides"],
    ["Acer rubrum / red maple / 3 gal", "Acer rubrum"],
    ["Japanese barberry – Berberis thunbergii 'Crimson Pygmy' – 1 gal", "Berberis thunbergii"],
    ["Water hyacinth (Eichhornia crassipes) 3 pack", "Eichhornia crassipes"],
    ["Tree of heaven seedling", "Ailanthus altissima"],
    ["Mimosa tree 3 gal", "Albizia julibrissin"],
    ["Bradford Pear Tree 5 gal", "Pyrus calleryana"],
    ["Giant reed / Arundo donax", "Arundo donax"],
  ])("%s → %s", (title, name) => {
    for (const index of [site, extension]) {
      const m = read(title, index);
      expect(m.proposed_name).toBe(name);
      expect(m.variety_text).toBeUndefined();
    }
  });

  it("keeps the cultivar and leaves the shop words and the second name out of it", () => {
    expect(read("Crimson King Norway Maple (Acer platanoides 'Crimson King')").cultivar_text).toBe("Crimson King");
    expect(read("Rhamnus frangula 'Fine Line' 1 gal").cultivar_text).toBe("Fine Line");
    expect(read("Rosa multiflora / multiflora rose").cultivar_text).toBeUndefined();
  });
});

describe("a title that may mean another plant stays Can't tell, on the site and in the extension", () => {
  it.each([
    "Yellow Foxtail Lily starter", // a lily, not the grass yellow foxtail
    "Not Purple Loosestrife",
    "Not a Norway maple",
    "Scotch broom alternative",
    "Native alternative to burning bush",
    "Native burning bush, potted",
    "Purple loosestrife / native look-alike",
    "Euonymus alatus alternative",
    "Lythrum salicaria look-alike",
    "Artificial English ivy",
    "Plant stand for English ivy",
    "English ivy / Boston ivy",
    "English ivy and Boston ivy starter pack",
    "Norway maple or sugar maple",
    "Sugar maple / Norway maple",
    "Biddy-biddy or Bermuda buttercup",
    "Norway maple (Acer saccharum)",
    "Vinca minor / vinca major",
    "Euonymus alatus / Euonymus americanus",
    "Echinacea angustifolia E. purpurea",
    "Celastrus orbiculatus x scandens",
    "Trumpet honeysuckle not Japanese honeysuckle",
    "Acer platanoides var. xyz 1 gal",
  ])("%s", (title) => {
    for (const [where, index] of [["site", site], ["extension", extension]] as const) expect([where, read(title, index).usda_symbol]).toEqual([where, null]);
  });

  it("two listed plants in one title are both offered", () => {
    expect(read("Vinca minor / vinca major").candidates).toHaveLength(2);
  });
});

describe("a typo in a Latin name", () => {
  it("fixes one dropped, added or swapped letter and says so", () => {
    for (const typed of ["saalicaria", "salicria", "salciaria"]) {
      expect(read(`Lythrum ${typed}`).proposed_name).toBe("Lythrum salicaria");
      expect(verdictFor(`Lythrum ${typed}`, "CA", bundle, site).reason).toContain(`I read “${typed}” as “salicaria”.`);
    }
  });
  it("never fixes a changed letter, a wrong first letter, two mistakes, a misspelled genus or a common name", () => {
    for (const t of ["Lythrum salicoria", "Lythrum alicaria", "Lythrum saalicariaa", "Lythrumm salicaria", "Pampas gras"]) expect([t, read(t).usda_symbol]).toEqual([t, null]);
  });
  it("leaves a real species alone when another is one letter away", () => {
    expect(isSlip("hilii", "hillii")).toBe(true);
    expect(isSlip("hallii", "hillii")).toBe(false);
    expect(read("Cirsium hillii").proposed_name).toBe("Cirsium hillii");
  });
  it("the extension never fixes a typo the site would leave alone, for every possible slip in every Latin name it has", () => {
    const different: string[] = [];
    for (const [genus, words] of extension.species) {
      const all = site.species.get(genus) ?? new Set<string>();
      const extra = [...all].filter((w) => !words.has(w));
      const extraSlips = new Set(extra.flatMap((w) => [w, ...slipsOf(w)]));
      for (const word of words) {
        for (const typed of slipsOf(word)) {
          if (words.has(typed) || !extraSlips.has(typed)) continue;
          if ([...words].filter((s) => isSlip(typed, s)).length === 1) different.push(`${genus} ${typed}: ${word}`);
        }
      }
    }
    expect(different).toEqual([]);
  }, 60_000);
});
