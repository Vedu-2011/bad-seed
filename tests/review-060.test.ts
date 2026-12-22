import { describe, expect, it } from "vitest";
import { checkList } from "../lib/check";
import { listItems, replaceItem } from "../lib/clean";
import { nameCheckFor } from "../lib/match";
import { loadIndex } from "../lib/data";

// codex review of job 060 (round 1). These three cases came from the 050 comma work already on next.
const check = nameCheckFor(loadIndex());

describe("codex review 060 round 1", () => {
  it("P1: a plain list keeps two plants apart when the second names a plant on its own (Acer palmatum, Burning Bush)", () => {
    const x = checkList("Acer palmatum, Burning Bush", "PA").items;
    expect(x.map((i) => i.v.name)).toEqual(["Acer palmatum", "Euonymus alatus"]);
    expect(x[1].v.rung).toBe("BAN");
  });

  it("P1: a known cultivar after its plant still stays with it", () => {
    const x = checkList("Euonymus alatus, Fireball", "PA").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.name).toBe("Euonymus alatus");
  });

  it("P2: a double-quoted unknown field is never folded silently into the plant before it", () => {
    const items = listItems('Burning bush, "mystery plant"', 50, check);
    expect(items).toHaveLength(1);
    expect(items[0].readings?.parts).toEqual(["Burning bush", '"mystery plant"']);
    const v = checkList('Burning bush, "mystery plant"', "PA").items[0].v;
    expect(v.rung).toBe("CT");
    expect(v.reason).toContain("banned from sale in Pennsylvania");
  });

  it("P2: a single-quoted unknown cultivar still stays with its plant", () => {
    expect(listItems("Burning bush, 'Purple Haze'", 50, check).map((i) => i.text)).toEqual(["Burning bush 'Purple Haze'"]);
  });

  it("P2: fixing one item's spelling keeps the price with the untouched comma item, so it still asks", () => {
    const line = "Scotch Broom, English Ivy, burnning bush, $12.00";
    const before = listItems(line, 50, check);
    expect(before[0].readings).toBeDefined();
    const after = listItems(replaceItem(line, 1, "burning bush", check), 50, check);
    expect(after).toHaveLength(2);
    expect(after[0].readings).toEqual(before[0].readings);
    expect(after[1].text).toBe("burning bush");
  });
});
