import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex, nameCheckFor, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { checkList } from "../lib/check";
import { replaceItem, splitList } from "../lib/clean";

// Job 050: one block per finding in docs/reviews/codex-rereview-040.md.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const extra: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const index = buildIndex(bundle.taxa, extra);
const check = nameCheckFor(index);
const TODAY = "2026-12-20";
const v = (name: string, state: string) => verdictFor(name, state, bundle, index, TODAY);

describe("P1 comma split keeps full names and splits lists with sizes", () => {
  it("a full name with a comma stays one plant: Barberry, Japanese = Berberis thunbergii", () => {
    expect(splitList("Barberry, Japanese", 50, check)).toEqual(["Barberry Japanese"]);
    const r = checkList("Barberry, Japanese", "PA");
    expect(r.items).toHaveLength(1);
    expect(r.items[0].v.name).toBe("Berberis thunbergii");
    expect(r.items[0].v.rung).toBe("BAN");
  });
  it("a list stays a list even when a size follows: Burning bush, Scotch broom 1 gal. = 2 plants", () => {
    expect(splitList("Burning bush, Scotch broom 1 gal.", 50, check)).toEqual(["Burning bush", "Scotch broom"]);
    const r = checkList("Burning bush, Scotch broom 1 gal.", "CA");
    expect(r.items.map((i) => i.v.name)).toEqual(["Euonymus alatus", "Cytisus scoparius"]);
    expect(r.items[0].v.rung).not.toBe("VAR"); // burning bush is not read as a variety of Scotch broom
  });
  it("sizes on both items still split", () => {
    expect(splitList("Scotch broom 1 gal., Burning bush 2 gal.", 50, check)).toEqual(["Scotch broom", "Burning bush"]);
  });
  it("a shop title keeps its commas: size-only and variety parts stay with the plant", () => {
    expect(splitList("Butterfly Bush, 3 Gal. Pot", 50, check)).toEqual(["Butterfly Bush"]);
    expect(splitList("Butterfly Bush, Pink Cascade, 3 gal", 50, check)).toEqual(["Butterfly Bush Pink Cascade"]);
    expect(splitList("English Ivy, 4 in. pot", 50, check)).toEqual(["English Ivy"]);
  });
  it("plain lists without shop words still split, with or without the name check", () => {
    expect(splitList("Burning bush, Scotch broom", 50, check)).toEqual(["Burning bush", "Scotch broom"]);
    expect(splitList("Burning bush, Scotch broom")).toEqual(["Burning bush", "Scotch broom"]);
  });
  it("Try instead swaps the right item with the same rule", () => {
    expect(replaceItem("Burning bush, Scotch broom 1 gal.", "Burning bush", "Euonymus alatus", check)).toBe("Euonymus alatus, Scotch broom 1 gal.");
    expect(replaceItem("Barberry, Japanese", "Barberry Japanese", "Berberis thunbergii", check)).toBe("Berberis thunbergii");
  });
  it("the name check says exact only for a whole name", () => {
    expect(check("Barberry Japanese")).toBe("exact");
    expect(check("Burning bush Scotch broom")).toBe("loose");
    expect(check("Pink Cascade")).toBeNull();
  });
});


describe("P2 home counts leave out seed-only rows", () => {
  it("Georgia counts 244 plants on 2 lists, not 272 on 3 (28 plants are only on the seed law)", async () => {
    const { statsFor } = await import("../lib/stats");
    const ga = statsFor(bundle, { GA: "Georgia" }, TODAY).GA;
    expect(ga.plants).toBe(244);
    expect(ga.lists).toBe(2);
  });
});
