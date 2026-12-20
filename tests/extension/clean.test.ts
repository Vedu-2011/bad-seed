import { describe, expect, it } from "vitest";
import { cleanPlantName, normalizeKey } from "../../lib/clean";

describe("shop title cleaning", () => {
  it.each([
    ["Purple coneflower (#2 Container) 3 Gal. $24.99", "Purple coneflower"],
    ["2 × Blue sage 10 cm, 4-pack", "Blue sage"],
    ["Pack of 3; Quantity: 2 | Blue sage", "Blue sage"],
    ["Japanese barberry 'Crimson Pygmy' #2 Container", "Japanese barberry 'Crimson Pygmy'"],
    ["Blue sage ‘E\u0301toile’ 1 qt.", "Blue sage ‘Étoile’"],
    ["3 Gal. | $24.99 | 4-pack", ""],
  ])("cleans %s", (input, expected) => {
    expect(cleanPlantName(input)).toBe(expected);
  });

  it("gives straight and curly cultivar quotes the same matching key", () => {
    expect(normalizeKey("Blue sage ‘Moonlight’")).toBe(normalizeKey("Blue sage 'Moonlight'"));
  });
});
