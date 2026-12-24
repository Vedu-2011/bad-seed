import { describe, expect, it } from "vitest";
import { checkList } from "../lib/check";

const answer = (name: string, state: string) => checkList(name, state).items[0].v;

// USDA gives these bare names only to a rare hybrid, so they used to come back "Not on any list" in states that list the common plant.
describe("a bare name USDA gives to a rare hybrid is never a clean answer", () => {
  it.each([
    ["Barberry", "NY", "Berberis thunbergii: banned from sale in New York"],
    ["Barberry", "CT", "Berberis vulgaris: banned from sale in Connecticut"],
    ["Spurge", "NY", "Euphorbia esula: banned from sale in New York"],
    ["Alder", "ME", "Alnus glutinosa: banned from sale in Maine"],
    ["Mountain ash", "ME", "Sorbus aucuparia: banned from sale in Maine"],
    ["Floatingheart", "NY", "Nymphoides peltata: banned from sale in New York"],
    ["Daisy", "WA", "Leucanthemum vulgare: on Washington's noxious weed list"],
    ["Lupine", "OR", "Lupinus arboreus: on Oregon's noxious weed list"],
    ["Lupine 'The Governor' 1 gallon", "MN", "Lupinus polyphyllus: on Minnesota's invasive list"],
  ])("%s in %s", (name, state, words) => {
    expect(answer(name, state).rung).toBe("CT");
    expect(answer(name, state).reason).toContain(words);
  });

  it.each([["Japanese barberry", "NY", "BAN"], ["Barberry, Japanese", "NY", "BAN"], ["Yellow bush lupine", "OR", "LAW"], ["Bigleaf lupine", "MN", "ADV"], ["Sundial lupine", "MN", "NL"], ["Shasta daisy", "WA", "CT"], ["Red alder", "OR", "NL"]])("%s in %s keeps its own answer", (name, state, rung) => {
    expect(answer(name, state).rung).toBe(rung);
  });
});
