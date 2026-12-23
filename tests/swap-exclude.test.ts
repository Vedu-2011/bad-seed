import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle, type Verdict } from "../lib/schema";
import { swapsFor } from "../lib/actions";
import { buildIndex } from "../lib/match";
import { verdictFor } from "../lib/verdict";

// Job 070 step 2a: the emerald ash borer kills ash trees, so no Fraxinus is ever suggested as a swap.
// Same for elm (Ulmus): Dutch elm disease kills American elm.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const swaps: Record<string, Record<string, string[]>> = JSON.parse(fs.readFileSync("public-data/live/swaps_by_state.json", "utf8"));
const index = buildIndex(bundle.taxa, []);
const ash = bundle.taxa.filter((t) => /^(Fraxinus|Ulmus) /.test(t.accepted_name));

describe("no ash or elm tree is ever a swap", () => {
  it("the live swap data names no ash or elm, and no list went empty", () => {
    const ashSymbols = new Set(ash.map((t) => t.usda_symbol));
    expect(ashSymbols.has("FRPE") && ashSymbols.has("ULAM")).toBe(true);
    for (const [state, m] of Object.entries(swaps)) for (const [target, picks] of Object.entries(m)) {
      expect(picks.length, `${state} ${target}`).toBeGreaterThan(0);
      for (const p of picks) expect(ashSymbols.has(p), `${state} ${target} suggests ${p}`).toBe(false);
    }
  });

  it("swapsFor drops ash and elm even if the data brings it back", () => {
    const v = { usda_symbol: "AIAL", rung: "LAW", state: "PA" } as Verdict;
    const got = swapsFor(v, { AIAL: ["FRPE", "ULAM", "ACRU"] }, index.bySymbol);
    expect(got.map((s) => s.symbol)).toEqual(["ACRU"]);
  });

  it("tree of heaven in Pennsylvania still gets five native swaps", () => {
    const v = verdictFor("Tree of heaven", "PA", bundle, index);
    const got = swapsFor(v, swaps.PA, index.bySymbol);
    expect(got).toHaveLength(5);
    expect(got.map((s) => s.name).join(", ")).not.toMatch(/Fraxinus|Ulmus/);
  });
});
