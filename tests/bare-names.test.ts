import { describe, expect, it } from "vitest";
import { checkList } from "../lib/check";
import bundle from "../public-data/live/bundle.json";
import otherNames from "../public-data/live/names_other.json";
import sharedNames from "../lib/shared-names.json";

const answer = (name: string, state: string) => checkList(name, state).items[0].v;

// USDA gives these bare names only to a rare hybrid, so they used to come back "Not on any list" in states that list the common plant.
describe("a bare name USDA gives to a rare hybrid is never a clean answer", () => {
  it.each([
    ["Barberry", "NY", "Berberis thunbergii: banned from sale in New York"],
    ["Barberry", "CT", "Berberis vulgaris: banned from sale in Connecticut"],
    ["Spurge", "NY", "Euphorbia esula: banned from sale in New York"],
    ["Spurge", "PA", "Euphorbia terracina: banned from sale in Pennsylvania"],
    ["Primrose willow", "NY", "Ludwigia grandiflora subsp. hexapetala: banned from sale in New York"],
    ["Poppy", "ME", "Glaucium flavum: banned from sale in Maine"],
    ["Yellowcress", "WA", "Rorippa austriaca: on Washington's noxious weed list"],
    ["Alder", "ME", "Alnus glutinosa: banned from sale in Maine"],
    ["Mountain ash", "ME", "Sorbus aucuparia: banned from sale in Maine"],
    ["Floatingheart", "NY", "Nymphoides peltata: banned from sale in New York"],
    ["Daisy", "WA", "Leucanthemum vulgare: on Washington's noxious weed list"],
    ["Spiderwort", "NY", "Murdannia keisak: banned from sale in New York"],
    ["Spiderwort", "CA", "Commelina benghalensis: on the federal noxious weed list"],
    ["Lupine", "OR", "Lupinus arboreus: on Oregon's noxious weed list"],
    ["Lupine 'The Governor' 1 gallon", "MN", "Lupinus polyphyllus: on Minnesota's invasive list"],
  ])("%s in %s", (name, state, words) => {
    expect(answer(name, state).rung).toBe("CT");
    expect(answer(name, state).reason).toContain(words);
  });

  it("says at least, because the card offers only a few of the plants that share a name", () => {
    expect(answer("Primrose willow", "NY").reason).toContain("That name fits several plants, so I won't guess.");
    expect(answer("Burningbush", "NY").reason).toContain("That name fits at least 3 plants, so I won't guess.");
  });

  // The bare names added on Dec 23. A mistyped symbol would be dropped quietly, so every symbol must be a real one.
  const added = "alder, barberry, bedstraw, beggarticks, blackberry, bluegrass, catchfly, daisy, eyebright, floatingheart, gum, halberd fern, hyacinthoides, lettuce, lily, lupine, marshweed, mountain ash, naupaka, passionflower, poppy, primrose willow, saltbush, spiderwort, spurge, tobacco, yellowcress".split(", ");
  const listed = new Set(bundle.entries.map((e) => e.usda_symbol));
  const real = new Set([...listed, ...(otherNames as unknown as [string][]).map((row) => row[0])]);
  it.each(added)("%s offers its plants and never says not on any list", (name) => {
    const entry = sharedNames.shared.find((e) => e.names.includes(name))!;
    expect(entry.symbols.filter((s) => !real.has(s))).toEqual([]);
    expect(entry.symbols.some((s) => listed.has(s))).toBe(true);
    for (const state of ["NY", "OR", "MN"]) expect(answer(name, state).rung).toBe("CT");
  });

  // Shasta daisy was "CT" while my data had no plant with that name. GRIN has it (Leucanthemum ×superbum), and Washington lists only the oxeye daisy.
  it.each([["Japanese barberry", "NY", "BAN"], ["Barberry, Japanese", "NY", "BAN"], ["Yellow bush lupine", "OR", "LAW"], ["Bigleaf lupine", "MN", "ADV"], ["Sundial lupine", "MN", "NL"], ["Shasta daisy", "WA", "NL"], ["Red alder", "OR", "NL"]])("%s in %s keeps its own answer", (name, state, rung) => {
    expect(answer(name, state).rung).toBe(rung);
  });
});
