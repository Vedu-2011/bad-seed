import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { isSeedOnly } from "../lib/copy";
import { loadBundle, loadIndex, loadSwaps } from "../lib/data";
import { verdictFor } from "../lib/verdict";

// Fixes from the fresh review of next vs main (job 070).
const bundle = loadBundle();
const index = loadIndex();
const rung = (name: string, state: string) => verdictFor(name, state, bundle, index).rung;

describe("a row that names one species flags that species", () => {
  it.each([
    ["European frogbit", "WI", "LAW"], ["Black henbane", "WY", "LAW"], ["Centaurea iberica", "OR", "LAW"], ["Alyssum murale", "OR", "LAW"],
    ["Alyssum corsicum", "OR", "LAW"], ["Phragmites australis", "MO", "ADV"], ["Lonicera fragrantissima", "NC", "ADV"],
    ["Lonicera x bella", "CT", "BAN"], ["Typha x glauca", "OH", "BAN"], ["Himalayan knotweed", "CA", "LAW"], ["Punagrass", "CA", "LAW"],
  ])("%s in %s is %s", (name, state, want) => expect(rung(name, state)).toBe(want));

  it("every row filed under a genus really covers the genus, or says which kind it names", () => {
    const nameOf = new Map(bundle.taxa.map((t) => [t.usda_symbol, t.accepted_name]));
    const unread = bundle.entries.filter((e) => {
      const genus = nameOf.get(e.usda_symbol)!;
      const line = (e.listed_as ?? "").trim();
      if (genus.includes(" ") || e.genus_wide || e.one_kind) return false;
      return !/\bspp\b|\ball other species\b|\bgenus\b/i.test(line) && !new RegExp(`^${genus}\\b\\s*(L\\.|Mill\\.)?\\s*$`, "i").test(line);
    });
    // Alaska's and Michigan's rows are seed-purity rules, which never flag a plant. Washington's three name part of the genus and say which part.
    expect(unread.map((e) => `${e.state} ${e.listed_as}`)).toEqual([
      "AK Buckhorn plantain (Plantago sp.),",
      "MI Solanum species: including all of the following species and any other species with indistinguishable seed",
      "WA Hieracium, subgenus Hieracium", "WA Hieracium, subgenus Pilosella", "WA Typha species",
    ]);
    for (const e of unread.filter((x) => x.state === "WA")) {
      expect(e.variety_only, e.listed_as).toBe(true);
      expect((e.limits ?? []).join(" "), e.listed_as).toMatch(/nonnative .*species and hybrids/i);
    }
    expect(unread.filter((e) => e.state !== "WA").every(isSeedOnly)).toBe(true);
  });
});

describe("one listed kind never bans the whole genus", () => {
  it.each([["Honeysuckle", "NY"], ["Lonicera", "CT"], ["Cattail", "OH"]])("%s in %s depends on the variety", (name, state) => expect(rung(name, state)).toBe("VAR"));
  it("an advice list that names one kind says so", () => {
    expect(verdictFor("Mint", "GA", bundle, index).reason).toContain("only some kinds of Mentha");
    expect(verdictFor("Kalanchoe", "FL", bundle, index).reason).toContain("only some kinds of Kalanchoe");
  });
});

describe("names several plants share", () => {
  it.each([["Bush honeysuckle", "OH"], ["Exotic bush honeysuckle", "OH"], ["Asian bush honeysuckle", "NY"], ["Snow on the mountain", "CT"], ["Umbrella tree", "FL"]])(
    "%s in %s is Can't tell, with the listed plant offered", (name, state) => {
      const v = verdictFor(name, state, bundle, index);
      expect(v.rung).toBe("CT");
      expect((v.candidates ?? []).some((c) => !c.words.startsWith("not on any list"))).toBe(true);
    });
  it("'oat' means the genus, not one little-known species", () => expect(verdictFor("Oat", "CA", bundle, index).name).toBe("Avena"));
});

describe("swaps", () => {
  it("no swap is a plant the app itself flags in that state", () => {
    const seen = new Map<string, string>();
    for (const [state, m] of Object.entries(loadSwaps())) for (const sym of new Set(Object.values(m).flat())) {
      const name = index.bySymbol.get(sym)!.accepted_name;
      const r = rung(name, state);
      if (r !== "NL") seen.set(`${state} ${name}`, r);
    }
    expect([...seen]).toEqual([]);
  }, 60_000);
});

describe("demo shop", () => {
  it("uses full page loads, so the extension script runs on every plant", () => {
    for (const f of ["app/layout.tsx", "components/design/SiteFrame.tsx", "app/demo-shop/page.tsx", "app/demo-shop/[slug]/page.tsx"]) expect(fs.readFileSync(f, "utf8")).not.toContain("next/link");
  });
});

describe("/audit says what the checker says for the same plants", () => {
  it.each([["Cytisus scoparius", "CA"], ["Buddleja davidii", "OR"], ["Buddleja davidii", "WA"], ["Arum italicum", "WA"]])(
    "%s in %s reads as on the noxious weed list", (name, state) => expect(rung(name, state)).toBe("LAW"));
});
