import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { fixCart, type SwapPick } from "../lib/actions";
import { shop } from "./shop-names";

// Breaks found in the job 030 judge walk (docs/JUDGE-WALK.md), on the real data.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const extra: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const index = buildIndex(bundle.taxa, extra, undefined, shop);
const v = (name: string, state: string) => verdictFor(name, state, bundle, index);

describe("B3: a genus that shares its species' common name never wins", () => {
  it("poison hemlock is Conium maculatum, on California's noxious weed list", () => {
    const x = v("Poison hemlock", "CA");
    expect(x.name).toBe("Conium maculatum");
    expect(x.rung).not.toBe("NL");
  });
  it("spotted knapweed in Washington is on its noxious weed list", () => {
    expect(["LAW", "VAR"]).toContain(v("Spotted knapweed", "WA").rung);
  });
});

describe("B4: a list that names only a variety or subspecies", () => {
  it("Pueraria montana in Oregon: the list names only its var. lobata, so it depends on the variety", () => {
    const x = v("Pueraria montana", "OR");
    expect(x.rung).toBe("VAR");
    expect(x.entries.length).toBeGreaterThan(0);
  });
  it("the plant people call kudzu is var. lobata, so Oregon's list counts in full", () => {
    const x = v("Kudzu", "OR");
    expect(x.name).toBe("Pueraria montana var. lobata");
    expect(x.rung).toBe("LAW");
  });
  it("every listed CA/OR/WA plant's first common name gives a listed verdict or a Can't tell, never 'not on any list'", () => {
    const states = new Map<string, Set<string>>();
    for (const e of bundle.entries) states.set(e.usda_symbol, (states.get(e.usda_symbol) ?? new Set()).add(e.state));
    const wrong: string[] = [];
    for (const t of bundle.taxa) {
      for (const st of ["CA", "OR", "WA"]) {
        if (!states.get(t.usda_symbol)?.has(st) || !t.common_names[0]) continue;
        const x = v(t.common_names[0], st);
        if (x.rung === "NL") wrong.push(`${st} ${t.common_names[0]} (${t.accepted_name})`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe("B2: a name that fits more than one plant says which ones and what each is", () => {
  it("purple loosestrife in Oregon stays Can't tell but names both plants and their verdicts", () => {
    const x = v("Purple loosestrife", "OR");
    expect(x.rung).toBe("CT");
    expect(x.reason).toMatch(/Lythrum salicaria: on Oregon's noxious weed list/);
    expect(x.reason).toMatch(/Lythrum virgatum/);
    expect(x.candidates?.map((c) => c.name)).toEqual(expect.arrayContaining(["Lythrum salicaria", "Lythrum virgatum"]));
  });
});

describe("B5: the card title uses the common name the person typed", () => {
  it("tansy ragwort is not titled 'stinking willie'", () => {
    expect(v("Tansy ragwort", "WA").common_name.toLowerCase()).toBe("tansy ragwort");
  });
  it("a trade name + butterfly bush is titled butterfly bush", () => {
    expect(v("Pink Cascade Butterfly Bush", "OR").common_name.toLowerCase()).toBe("butterfly bush");
  });
});

describe("B6: a small typo gets a suggestion, never a verdict", () => {
  it("Pampas gras → Can't tell, did you mean pampas grass", () => {
    const x = v("Pampas gras", "CA");
    expect(x.rung).toBe("CT");
    expect(x.suggestion?.toLowerCase()).toBe("pampas grass");
    expect(x.reason).toMatch(/Did you mean “pampas grass”\?/i);
  });
  it("Scotch brom → scotch broom", () => {
    expect(v("Scotch brom", "WA").suggestion?.toLowerCase()).toBe("scotch broom");
  });
  it("a made-up name gets no suggestion", () => {
    expect(v("Hand Pruner Bypass", "CA").suggestion).toBeUndefined();
  });
});

describe("B7: Fix my cart does not swap two plants for the same native", () => {
  it("uses the next swap when the first is already taken", () => {
    const pick = (symbol: string): SwapPick => ({ symbol, name: symbol, common: symbol, url: "" });
    const a = v("Scotch broom", "OR"), b = v("English ivy", "OR");
    const cart = fixCart([a, b], () => [pick("CEIN3"), pick("PHCA11")]);
    expect(cart.lines.map((l) => l.swap?.symbol)).toEqual(["CEIN3", "PHCA11"]);
  });
});

describe("genus rows carry down only when they name the whole genus", () => {
  it("cornflower in California is not flagged by the Centaurea x moncktonii row filed under Centaurea", () => {
    const x = v("Centaurea cyanus", "CA");
    expect(x.entries.some((e) => /moncktonii/i.test(e.listed_as ?? ""))).toBe(false);
  });
  it("a whole-genus row (Tamarix spp. in Texas) does carry down to a Tamarix species", () => {
    const x = v("Tamarix ramosissima", "TX");
    expect(x.entries.some((e) => /Tamarix spp/i.test(e.listed_as ?? ""))).toBe(true);
    expect(x.rung).not.toBe("NL");
  });
  it("a genus row with exceptions (Cuscuta, California natives) only says 'depends', never a flat yes", () => {
    const x = v("Cuscuta pentagona", "CA");
    const row = x.entries.find((e) => /Cuscuta spp/i.test(e.listed_as ?? ""));
    if (row) expect(row.variety_only).toBe(true);
  });
});
