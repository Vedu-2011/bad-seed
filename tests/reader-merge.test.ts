import { describe, expect, it } from "vitest";
import { checkList } from "../lib/check";

// The shop title reader (lib/shopnames.ts) and the reader for typed and pasted lists (lib/typed.ts) at work on the same line.
const check = (text: string, state = "CA") => checkList(text, state).items.map(({ v }) => v);

describe("both readers on one line", () => {
  it.each(["- Fern, Asparagus", "1. Fern, Asparagus, 3 gal.", "* Fern, Asparagus $12.99"])("a turned around name in a list line is one plant: %s", (line) => {
    expect(check(line).map((v) => v.name)).toEqual(["Asparagus aethiopicus"]);
  });
  it("a Latin name next to another plant's English name still asks, and is not cut in two", () => {
    const [v, ...more] = check("Acer rubrum Norway maple");
    expect(more).toEqual([]);
    expect(v.rung).toBe("CT");
    expect(v.split).toBeUndefined();
  });
  it("two English names without a comma are still two plants", () => {
    expect(check("Scotch broom English ivy")[0].split).toEqual(["Scotch broom", "English ivy"]);
  });
  it("a name it doesn't know gets one next step, not two", () => {
    const { reason } = check("xyzzy plant")[0];
    expect(reason.match(/full English or Latin name/g)).toHaveLength(1);
  });
  it("a shop title with a variety gets its plant in the list box too", () => {
    expect(check("Moonlight Parade Tomato Seeds")[0].name).toBe("Solanum lycopersicum");
  });
});
