import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { cleanPlantName } from "../lib/clean";
import { buildIndex, matchName, extensionNames, type NameOnly } from "../lib/match";
import { DataBundle } from "../lib/schema";
import { isSlip, shareASlip, slipsOf } from "../lib/title";
import { verdictFor } from "../lib/verdict";
import { shop } from "./shop-names";

// Shop titles on the real data. Every title here is made up for this test; none comes from a scored set.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const site = buildIndex(bundle.taxa, other, undefined, shop);
const names = extensionNames(bundle, other, shop);
const extension = buildIndex(bundle.taxa, names.name_only, undefined, names.shop_names);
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

  // From the code review: the extension knows fewer names, so it has to stay quiet where the site does.
  it.each([
    "Boston Ivy - English Ivy",
    "Boston Ivy English Ivy",
    "Berberis thunbergii / Buxus sempervirens",
    "Berberis thunbergii Buxus sempervirens",
    "Hedera helix + Hosta plantaginea",
    "Rock Elm - American Elm",
    "Echinochloa crus-galli rough barnyardgrass starter",
    "Acer rubrum Norway maple 1 gal",
    "Lythrum salicaria - Lythrum alatum",
    "Texas Mimosa Tree", // not the mimosa tree
    "Prairie Mimosa Tree",
    "Celastrus orbiculatus x Celastrus scandens", // crosses
    "Berberis thunbergii x B. koreana",
    "Lythrum saalicaria Lythrum alatum",
    "Lythrum saalicaria killer",
  ])("review: %s", (title) => {
    for (const [where, index] of [["site", site], ["extension", extension]] as const) expect([where, read(title, index).usda_symbol]).toEqual([where, null]);
  });

  it("two listed plants in one title are both offered", () => {
    expect(read("Vinca minor / vinca major").candidates).toHaveLength(2);
  });
});

describe("an author after a Latin name isn't a second plant", () => {
  it.each([
    ["Hydrilla verticillata (L. f.) Royle", "Hydrilla verticillata"],
    ["Reynoutria japonica Siebold & Zucc.", "Polygonum cuspidatum"],
    ["Heracleum mantegazzianum Sommier & Levier (giant hogweed)", "Heracleum mantegazzianum"],
    ["Reynoutria japonica (syn. Fallopia japonica)", "Polygonum cuspidatum"],
    ["Buddleja davidii zone 5 f to 9 f shrub", "Buddleja davidii"],
  ])("%s → %s", (title, name) => {
    for (const index of [site, extension]) for (const text of [title, cleanPlantName(title)]) expect(matchName(text, index).proposed_name).toBe(name);
  });
  it("an author in front of the common name isn't a variety", () => {
    for (const [title, name] of [["Solanum viarum Dunal tropical soda apple", "Solanum viarum"], ["Heracleum mantegazzianum Sommier & Levier giant hogweed", "Heracleum mantegazzianum"], ["Lythrum salicaria L. seeds", "Lythrum salicaria"]]) {
      expect(read(title).proposed_name).toBe(name);
      expect(read(title).variety_text).toBeUndefined();
    }
  });
  it.each(["Lythrum salicaria syn. nothing / Hosta", "Lythrum salicaria & L. alatum", "Hedera helix & Hosta", "Hedera helix L. & Hosta", "Hedera helix & St. John's wort", "Acer platanoides L. & Quercus alba L."])("two plants: %s", (title) => {
    for (const index of [site, extension]) for (const text of [title, cleanPlantName(title)]) expect(matchName(text, index).usda_symbol).toBeNull();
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

describe("shop words in front of a name", () => {
  it("come off without turning into a variety, also when the Latin name has a typo", () => {
    for (const index of [site, extension]) {
      expect(read("Potted Lythrum saalicaria", index)).toMatchObject({ proposed_name: "Lythrum salicaria" });
      expect(read("Potted Lythrum saalicaria", index).variety_text).toBeUndefined();
    }
  });
  it("a plant word that is part of the name stays on", () => {
    expect(read("Orange Blackeyed Susan Vine").proposed_name).toBe("Thunbergia alata");
    expect(read("Pink christmas berry tree").proposed_name).toBe("Schinus terebinthifolius");
  });
});

describe("a title never earns an exemption for a plant that isn't the exempt kind", () => {
  it("the exempt kind on its own does clear that row", () => {
    expect(verdictFor("Berberis thunbergii Aurea", "NJ", bundle, site).rung).toBe("NL");
    expect(verdictFor("Rhamnus frangula Fine Line", "PA", bundle, site).rung).toBe("ADV"); // only the advice list is left
    expect(verdictFor("Euonymus alatus 'Fire Ball Seedless'", "MN", bundle, site).rung).toBe("ADV");
  });
  // Each state here exempts some kinds by name. A second kind, or a kind the title says it isn't, must not clear the plant.
  it.each([
    ["NJ", "Berberis thunbergii Aurea / Atropurpurea"],
    ["NJ", "Berberis thunbergii Aurea / Berberis thunbergii Atropurpurea"],
    ["NJ", "Berberis thunbergii / not 'Aurea'"],
    ["PA", "Rhamnus frangula Columnaris / Rhamnus frangula Fine Line"],
    ["PA", "Rhamnus frangula + spiraea 'Fine Line'"],
    ["MN", "Seedless Burning Bush 'Fire Ball'"], // the exempt kind is 'Fire Ball Seedless'; plain 'Fire Ball' is banned
    ["MN", "Euonymus alatus / not 'Fire Ball Seedless'"],
    // From the second review: two kinds in one title, a second plant after an old name, and seeds, which don't come true to a cultivar.
    ["NJ", "Berberis thunbergii syn. Berberis japonica not 'Aurea'"],
    ["PA", "Rhamnus frangula syn. Frangula alnus Columnaris 'Fine Line'"],
    ["PA", "Rhamnus frangula syn. Frangula alnus and Spiraea japonica 'Fine Line'"],
    ["NJ", "Berberis thunbergii (syn. Berberis japonica), Spiraea japonica 'Aurea'"],
    ["NJ", "Rose Glow Japanese Barberry (Berberis thunbergii 'Aurea')"],
    ["NJ", "Rose Glow Japanese Barberry 'Aurea'"],
    ["WI", "Sutherland Siberian Peashrub 'Pendula'"],
    ["PA", "Columnaris Glossy Buckthorn 'Fine Line'"],
    ["NJ", "Aurea Japanese Barberry / Rose Glow Japanese Barberry"],
    ["NJ", "Aurea Japanese Barberry / Berberis thunbergii Atropurpurea"],
    ["NJ", "Berberis thunbergii 'Aurea' seedlings"],
    ["NJ", "Berberis thunbergii 'Aurea' seeds"],
    ["NJ", "Aurea Japanese Barberry seeds"],
    ["NJ", "Berberis thunbergii not 'Aurea'"],
  ])("%s: %s", (state, title) => {
    for (const index of [site, extension]) {
      expect(verdictFor(title, state, bundle, index).rung).toMatch(/^(VAR|CT)$/);
    }
  });
});

describe("a second plant without a separator in front stays Can't tell", () => {
  it.each([
    "Norway Maple (Acer platanoides) Sugar Maple",
    "Japanese Honeysuckle Lonicera japonica Trumpet Honeysuckle",
    "Hedera helix Trachelospermum jasminoides",
    "Trachelospermum jasminoides (English Ivy)",
    "Reynoutria japonica (syn. Fallopia japonica) root killer",
    "Euonymus alatus (syn. Celastrus alatus) and Itea virginica 1 gal",
    "Celastrus orbiculatus Thunb. & C. scandens L.",
    "Euonymus alatus Thunb. E. americanus",
    "Hedera helix V. minor",
    "Euonymus alatus & P.J.M. Rhododendron",
    "Euonymus alatus & E. Redbud",
    "Hedera helix & Vinca.",
    "Hedera helix & Gray Dogwood",
    "Burning Bush | Japanese Barberry",
    "Virginia Creeper | English Ivy",
    "Purple Coneflower | Butterfly Bush 1 gal",
    "Hedera helix with Boston Fern",
    "Acer rubrum not Norway Maple",
    "Lavender (Lavandula angustifolia), English Ivy",
    "Rosemary (Salvia rosmarinus), Burning Bush",
    "Hosta (Hosta plantaginea), Burning Bush",
    "Black Bamboo plus English Ivy",
    "English Ivy (Hedera helix) with spider plant",
    "Hedera helix with boston fern",
    "Hedera helix with Lavender",
    "Hedera helix with Boston Ferns",
    "Hedera helix with Snake Plant",
    "English Ivy (Hedera helix) with Snake Plant",
  ])("%s", (title) => {
    for (const index of [site, extension]) expect(read(title, index).usda_symbol).toBeNull();
  });
  it("the paste box also knows Boston ivy, a name the extension's smaller list doesn't have", () => {
    expect(read("English Ivy (Hedera helix) | Boston Ivy").usda_symbol).toBeNull();
    expect(read("Hedera helix with Hosta").usda_symbol).toBeNull(); // nor is Hosta in the smaller list
  });
  it("words that add nothing don't turn a plant into two", () => {
    expect(read("Hedera helix with pot").proposed_name).toBe("Hedera helix");
    expect(read("Berberis thunbergii syn. Berberis japonica 'Aurea' 1 gal")).toMatchObject({ proposed_name: "Berberis thunbergii", cultivar_text: "Aurea" });
    expect(read("Mimosa tree (one rooted liner)").proposed_name).toBe("Albizia julibrissin");
    expect(read("One leaf cape tulip starter").proposed_name).toBe("Moraea flaccida"); // "one" is part of this name
  });
});

describe("words about one plant don't hide its answer", () => {
  it.each([
    ["MN", "Euonymus alatus 'Compactus' with Red Fall Color", "BAN"],
    ["OR", "Buddleja davidii with Purple Flowers", "LAW"],
    ["OR", "Hedera helix 'Glacier' with White Edges", "LAW"],
    ["NJ", "Berberis thunbergii 'Rose Glow' with Pink Leaves", "VAR"],
    ["OR", "Hedera helix (Not Hardy)", "LAW"],
    ["NJ", "Berberis thunbergii Red leaves", "VAR"],
    ["OR", "Buddleja davidii Purple spikes", "LAW"],
    ["OR", "Hedera helix Variegated leaves", "LAW"],
    ["OR", "English Ivy - One Live Plant", "LAW"],
    ["OR", "English Ivy, one each", "LAW"],
    ["OR", "One English Ivy Plant", "LAW"],
    ["OR", "Vinca minor - Common Periwinkle - Lot of 50", "NL"],
    ["OR", "Lythrum salicaria L. purple flowers", "LAW"],
    ["NJ", "Mimosa tree (one rooted liner)", "LAW"],
    ["NJ", "One leaf cape tulip starter", "LAW"],
    // an exempt kind stays exempt when the plant's own common name follows it
    ["WI", "Caragana arborescens 'Pendula' (Siberian Peashrub)", "NL"],
    ["NJ", "Berberis thunbergii 'Aurea' (Japanese Barberry)", "NL"],
    ["PA", "Rhamnus frangula 'Fine Line' Glossy Buckthorn", "ADV"],
    ["MN", "Acer platanoides with purple leaf", "REG"],
    ["OR", "Buddleja davidii with orange eye", "LAW"],
    ["MN", "Euonymus alatus with red berry", "BAN"],
    ["OR", "Buddleja davidii with 2 plants", "LAW"],
    ["OR", "Dwarf magenta Butterfly Bush", "VAR"],
    ["OR", "English Ivy 4 inch pot", "LAW"],
    ["OR", "English Ivy, 4 inches", "LAW"],
    ["OR", "English Ivy 4 in. pot", "LAW"],
    ["OR", "Buddleja davidii with purple blossoms", "LAW"],
    ["OR", "Buddleja davidii with healthy plant", "LAW"],
    ["OR", "Buddleja davidii with flowering plants", "LAW"],
    ["NJ", "Berberis thunbergii 'Aurea' Live Japanese Barberry", "NL"],
    ["PA", "Rhamnus frangula 'Fine Line' Potted Glossy Buckthorn", "ADV"],
    // but a word in front of that common name is a second kind, so neither one's exemption counts
    ["PA", "Rhamnus frangula 'Fine Line' Columnaris Glossy Buckthorn", "VAR"],
    ["NJ", "Berberis thunbergii 'Aurea' Atropurpurea Japanese Barberry", "VAR"],
  ])("%s: %s → %s", (state, title, rung) => {
    for (const index of [site, extension]) expect(verdictFor(cleanPlantName(title), state, bundle, index).rung).toBe(rung);
  });
  it("one endless word is answered at once", () => {
    const start = performance.now();
    expect(read("a".repeat(8000)).usda_symbol).toBeNull();
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe("two words that could share one typo", () => {
  const share = (a: string, b: string) => { const slips = slipsOf(a); return [...slipsOf(b)].some((t) => slips.has(t)); };
  it("the quick look says the same as writing out every slip, for every pair of species words in a genus", () => {
    const different: string[] = [];
    for (const [genus, set] of extension.species) {
      const words = [...set];
      // Only pairs with the same first letter and close lengths can share a typo; the rest are checked in the next test.
      for (const [i, a] of words.entries()) for (const b of words.slice(i + 1)) if (a[0] === b[0] && Math.abs(a.length - b.length) <= 2 && shareASlip(a, b) !== share(a, b)) different.push(`${genus} ${a} ${b}`);
    }
    expect(different).toEqual([]);
  }, 60_000);
  it("words with another first letter, other lengths or other letters never share one", () => {
    for (const [a, b, same] of [["salicaria", "salicria", true], ["hallii", "hillii", true], ["salicaria", "talicaria", false], ["minor", "minorem", true], ["minor", "minoribus", false], ["repens", "rubens", false]] as const) {
      expect([a, b, share(a, b)]).toEqual([a, b, same]);
      expect([a, b, shareASlip(a, b)]).toEqual([a, b, same]);
    }
  });
});
