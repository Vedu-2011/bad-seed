import { describe, expect, test } from "vitest";
import { checkList } from "../lib/check";
import { loadIndex } from "../lib/data";
import { nameCheckFor } from "../lib/match";
import { listItems } from "../lib/clean";
import { decide } from "../lib/ai-reader/decide";
import { splitByRead } from "../lib/ai-reader/lines";
import { loadListed } from "../lib/ai-reader/listed";
import { usdaPlant } from "../lib/ai-reader/name-words";

// The AI is wrong on purpose in every case here. Code has to turn the answer down, or give it only to the words it is about. Real plant data, made-up answers.
const index = loadIndex(), listed = loadListed(), check = nameCheckFor(index);
const plant = (name: string) => { const p = usdaPlant(name, index); if (!p) throw new Error(`${name} isn't in the data`); return p; };
const why = (title: string, name: string, words = title) => decide({ sells: "one_plant", names: [{ scientific_name: name, words }], sure: true }, title, index, listed).why;

describe("a wrong plant from the AI", () => {
  test.each([
    ["Rose Glow Barberry", "Berberis ×ottawensis"], ["Anthony Waterer Spirea", "Spiraea ×vanhouttei"], ["Trailing Lantana", "Lantana camara"], ["Greek Mullein", "Verbascum thapsus"],
    ["Pineapple Guava", "Psidium guajava"], ["Dwarf Comfrey", "Symphytum ×uplandicum"], ["Winter Heather", "Calluna vulgaris"],
  ])("a one-word name at the end of %s isn't the whole name of %s", (title, name) => {
    expect(why(title, name)).not.toBe("read");
    expect(why(`${title} 1 gal`, name)).not.toBe("read");
  });
  test.each([["Hardy Kiwi", "Actinidia chinensis"], ["Hardy Kiwi 1 gal", "Actinidia chinensis"], ["Dwarf Heather plant", "Calluna vulgaris"], ["Dwarf Tansy 1 gal", "Tanacetum vulgare"]])(
    "the first word of %s can be part of another plant's name, so it isn't %s", (title, name) => expect(why(title, name)).not.toBe("read"));
  test.each(["Eastern redbud 1 gal, holly 1 gal", "1 x Eastern redbud, 2 x holly", "Eastern redbud / holly", "holly; Eastern redbud", "Eastern redbud (holly)"])(
    "%s sells two plants", (title) => expect(why(title, "Cercis canadensis", "Eastern redbud")).toBe("two_plants"));
  test.each([["Eastern redbud, 1 gal", "Cercis canadensis"], ["Eastern redbud, 3 pack, live plants", "Cercis canadensis"], ["Butter cup squash vine Cucurbita maxima", "Cucurbita maxima"]])(
    "%s is still one plant", (title, name) => expect(why(title, name)).toBe("read"));
});

describe("a line with a part the AI didn't speak about", () => {
  const split = (line: string, name: string) => { const r = splitByRead(line, listItems(line, Number.POSITIVE_INFINITY, check), plant(name), index, listed); return r && r.unread.map((i) => i.text); };
  test.each(["holly", "pampas", "ivvy", "bamboo", "kudzoo", "moonglow delight"])("Lavandula angustifolia, %s: that part keeps its own answer", (other) => {
    for (const line of [`Lavandula angustifolia, ${other}`, `${other}, Lavandula angustifolia`]) {
      expect(split(line, "Lavandula angustifolia") ?? []).toEqual([]);
      const plain = checkList(line, "CA", check).items.map((i) => i.v.rung);
      expect(checkList(line, "CA", check, new Map([[0, plant("Lavandula angustifolia").usda_symbol]])).items.map((i) => i.v.rung)).toEqual(plain);
    }
  });
  test("a listed plant's warning isn't given to the words next to it", () => {
    expect(split("English ivy, moonglow delight", "Hedera helix") ?? []).toEqual([]);
  });
});
