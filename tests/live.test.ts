import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex, type NameOnly } from "../lib/match";
import { verdictFor, rungOfEntry } from "../lib/verdict";
import { RUNG_LABEL, entryWords, isSeedOnly } from "../lib/copy";
import { offeredStates } from "../lib/states";
import { shop } from "./shop-names";

// The real data (public-data/live). Each expectation below was read off the list row in lists.json.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const extra: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const swaps: Record<string, Record<string, string[]>> = JSON.parse(fs.readFileSync("public-data/live/swaps_by_state.json", "utf8"));
const index = buildIndex(bundle.taxa, extra, undefined, shop);
const v = (name: string, state: string) => verdictFor(name, state, bundle, index);
const label = (name: string, state: string) => { const x = v(name, state); return RUNG_LABEL[x.rung](state, x.top); };

describe("live data: the five check plants", () => {
  it("burning bush: on no CA/OR/WA list; banned from sale in New Hampshire with the quoted rule", () => {
    for (const s of ["CA", "OR", "WA"]) expect(v("Burning bush", s).rung).toBe("NL");
    const nh = v("Burning bush", "NH");
    expect(nh.rung).toBe("BAN");
    expect(nh.top?.sale_quote).toMatch(/sell/);
    expect(label("Burning bush", "NH")).toBe("Banned from sale in New Hampshire");
  });
  it("English ivy: CA invasive list (advice); OR noxious list; WA only some varieties", () => {
    expect(label("English ivy", "CA")).toBe("On California's invasive list (advice, not a law)");
    expect(label("English ivy", "OR")).toBe("On Oregon's noxious weed list");
    const wa = v("English ivy", "WA");
    expect(wa.rung).toBe("VAR");
    expect(wa.top?.limits?.join(" ")).toMatch(/Baltica, Pittsburgh, Star/);
  });
  it("butterfly bush: CA watch list (advice); OR and WA noxious lists", () => {
    expect(v("Butterfly bush 3 Gal.", "CA").rung).toBe("ADV");
    expect(label("Butterfly bush", "CA")).toBe("On California's invasive plant watch list (advice, not a law)");
    expect(label("Butterfly bush", "OR")).toBe("On Oregon's noxious weed list");
    expect(label("Butterfly bush", "WA")).toBe("On Washington's noxious weed list");
  });
  it("Scotch broom: on the CA, OR and WA noxious lists, never 'banned from sale' (no quoted sale line)", () => {
    for (const s of ["CA", "OR", "WA"]) {
      expect(v("Scotch broom", s).rung).toBe("LAW");
      expect(label("Scotch broom", s)).not.toMatch(/banned/i);
    }
  });
  it("a safe plant (California poppy) is on no list, and a made-up name is Can't tell", () => {
    expect(v("California poppy", "CA").rung).toBe("NL");
    expect(v("Zzyzx madeupia", "CA").rung).toBe("CT");
  });
});

describe("live data: every row in every offered state", () => {
  const states = offeredStates(bundle.entries);
  it("offers CA, OR and WA", () => { expect(states).toEqual(expect.arrayContaining(["CA", "OR", "WA"])); });
  it("each row's own name finds its plant, and the verdict includes that row at the right strength", () => {
    const bad: string[] = [];
    const bySym = new Map(bundle.taxa.map((t) => [t.usda_symbol, t]));
    for (const e of bundle.entries) {
      if (e.state === "US" || isSeedOnly(e)) continue; // seed-law rows never flag a live plant (job 040, review finding 2)
      const x = v(bySym.get(e.usda_symbol)!.accepted_name, e.state);
      const order = ["BAN", "LAW", "VAR", "REG", "ADV", "NL", "CT"];
      if (x.usda_symbol !== e.usda_symbol || !x.entries.includes(e) || order.indexOf(x.rung) > order.indexOf(rungOfEntry(e))) bad.push(`${e.state} ${e.usda_symbol}`);
    }
    expect(bad).toEqual([]);
  }, 60_000); // checks every row in every state: about 2 s alone, 20 s+ when the Mac is busy with other lanes (job 060)
  it("'banned from sale' only appears with a quoted line", () => {
    for (const e of bundle.entries) if (entryWords(e).startsWith("Banned")) expect(e.sale_quote?.length).toBeGreaterThan(10);
  });
  it("every row has a source link and a date", () => {
    for (const e of bundle.entries) { expect(e.source_url).toMatch(/^https?:\/\//); expect(e.as_of).toBeTruthy(); }
  });
  it("Oregon says its council list is missing", () => {
    expect(bundle.missing_lists?.OR?.some((m) => m.kind === "invasive")).toBe(true);
  });
  it("swaps exist for Scotch broom in CA, OR and WA and are never listed there", () => {
    for (const s of ["CA", "OR", "WA"]) {
      const natives = swaps[s]?.CYSC4 ?? [];
      expect(natives.length).toBeGreaterThan(0);
      for (const n of natives) expect(bundle.entries.some((e) => e.usda_symbol === n && (e.state === s || e.state === "US"))).toBe(false);
    }
  });
});

describe("live data: shop titles with a trade name before the plant type", () => {
  it("Pink Cascade Butterfly Bush: checks butterfly bush, says the variety was not checked, never more than 'depends' on a law list", () => {
    const wa = v("Pink Cascade Butterfly Bush", "WA");
    expect(wa.usda_symbol).toBe("BUDA2");
    expect(wa.rung).toBe("VAR");
    expect(wa.reason).toMatch(/“Pink Cascade” as a variety name/);
    expect(v("Pink Cascade Butterfly Bush", "CA").rung).toBe("ADV");
  });
  it("a plain name still matches the normal way, and junk words before a non-plant stay Can't tell", () => {
    expect(v("Butterfly bush", "WA").rung).toBe("LAW");
    expect(v("Hand Pruner Bypass", "WA").rung).toBe("CT");
  });
});
