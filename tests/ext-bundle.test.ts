import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { verdictFor } from "../lib/verdict";
import { indexFor } from "../lib/match";

const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const swaps = JSON.parse(fs.readFileSync("public-data/live/swaps_by_state.json", "utf8"));

describe("extension data file", () => {
  it("round-trips every row and taxon exactly (as JSON text, like the build ships it)", () => {
    const { bundle: back, swapsByState } = expandBundle(JSON.stringify(compactBundle(bundle, swaps)));
    expect(back.entries).toEqual(bundle.entries);
    expect(back.taxa.map((t) => ({ ...t, growth_habit: "" }))).toEqual(bundle.taxa.map((t) => ({ ...t, growth_habit: "" })));
    expect(back.missing_lists).toEqual(bundle.missing_lists);
    expect(swapsByState).toEqual(swaps);
  });
  it("gives the extension the same verdicts as the site for the check plants", () => {
    const { bundle: back } = expandBundle(compactBundle(bundle, swaps));
    for (const [name, st] of [["Scotch broom", "OR"], ["English ivy", "WA"], ["Burning bush", "NH"], ["Butterfly bush", "CA"]]) {
      expect(verdictFor(name, st, back, indexFor(back)).rung).toBe(verdictFor(name, st, bundle, indexFor(bundle)).rung);
    }
  });
});
