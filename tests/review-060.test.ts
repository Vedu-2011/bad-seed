import { describe, expect, it } from "vitest";
import { checkList } from "./matcher-list";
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

describe("codex review 060 round 2", () => {
  it("P1: a comma inside a double-quoted field doesn't split it", () => {
    const x = checkList('"Burning Bush", "Barberry, Japanese"', "PA").items;
    expect(x.map((i) => i.v.name)).toEqual(["Euonymus alatus", "Berberis thunbergii"]);
  });

  it("P1: a double-quoted field that is also a cultivar name is asked about, not merged", () => {
    const items = listItems('Burning bush, "Fireball"', 50, check);
    expect(items).toHaveLength(1);
    expect(items[0].readings?.parts).toEqual(["Burning bush", '"Fireball"']);
    expect(checkList('Burning bush, "Fireball"', "CT").items[0].v.rung).toBe("CT");
  });

  it("P2: a genus name after a plant is a second plant, never a cultivar (Acer palmatum, Hydrilla)", () => {
    const x = checkList("Acer palmatum, Hydrilla", "PA").items;
    expect(x.map((i) => i.v.name)).toEqual(["Acer palmatum", "Hydrilla verticillata"]);
  });

  it("P2: a part that already has a cultivar never takes a second one", () => {
    const x = checkList('Burning Bush Fireball, "Japanese Barberry"', "PA").items;
    expect(x.map((i) => i.v.name)).toEqual(["Euonymus alatus", "Berberis thunbergii"]);
  });

  it("P2: the fixed cart copies a line that reads two ways as typed, commas kept", () => {
    const r = checkList("Spurge, Myrtle\nTree of heaven", "PA");
    expect(r.items[0].v.rung).toBe("CT");
    expect(r.cart.text.split("\n")[0]).toBe("Spurge, Myrtle");
    expect(checkList(r.cart.text.split("\n")[0], "PA").items[0].v.rung).toBe("CT");
  });

  it("P2: a retry keeps an inline size with the untouched comma item", () => {
    const line = "Scotch Broom, English Ivy, burnning bush 1 gal.";
    const before = listItems(line, 50, check);
    const after = listItems(replaceItem(line, 1, "burning bush", check), 50, check);
    expect(after[0].readings).toEqual(before[0].readings);
    expect(after[1].text).toBe("burning bush");
  });

  it("still: an unquoted known cultivar after its plant stays with it; an unknown capitalized word still asks", () => {
    expect(checkList("Burning bush, fireball, 3 gal.", "PA").items.map((i) => i.v.name)).toEqual(["Euonymus alatus"]);
    expect(listItems("Buddleja davidii, Fireball", 50, check)[0].readings).toBeDefined();
  });
});

describe("codex review 060 round 3", () => {
  it("P1: a quoted scientific name after a plant is a second plant (Acer palmatum, \"Hydrilla verticillata\")", () => {
    const x = checkList('Acer palmatum, "Hydrilla verticillata"', "PA").items;
    expect(x.map((i) => [i.v.name, i.v.rung])).toEqual([["Acer palmatum", "ADV"], ["Hydrilla verticillata", "BAN"]]);
  });

  it("P1: a trade-name variety before the plant keeps the next field separate", () => {
    const x = checkList('Pink Cascade Butterfly Bush, "Burning bush"', "PA").items;
    expect(x.map((i) => i.v.name)).toEqual(["Buddleja davidii", "Euonymus alatus"]);
    expect(x[1].v.rung).toBe("BAN");
  });

  it("P2: the cart keeps the price of a line that reads two ways, so pasting it back still asks", () => {
    const r = checkList("Acer palmatum, Burning Bush, $12.00\nTree of heaven", "PA");
    expect(r.items[0].v.rung).toBe("CT");
    const copied = r.cart.text.split("\n")[0];
    expect(copied).toBe("Acer palmatum, Burning Bush, $12.00");
    expect(checkList(copied, "PA").items.map((i) => i.v.rung)).toEqual(["CT"]);
  });

  it("P2: a retry carries a qty marker to the untouched product title", () => {
    const line = 'Pink Cascade, Butterfly bush, Acer palmatum, "Tree of heaven" qty 2';
    const before = listItems(line, 50, check);
    const at = before.findIndex((i) => i.text.includes("Acer"));
    const after = listItems(replaceItem(line, at, "Acer palmatum", check), 50, check);
    expect(after[0].text).toBe(before[0].text);
    expect(after[0].text).toBe("Pink Cascade Butterfly bush");
  });

  it("P2: the one-plant option previews the taxon its link checks", () => {
    const v = checkList('Pueraria montana, "var. lobata"', "OR").items[0].v;
    const c = v.candidates?.[0];
    expect(c?.name).toBe("Pueraria montana var. lobata");
    expect(c?.words).toBe("on Oregon's noxious weed list");
  });
});
