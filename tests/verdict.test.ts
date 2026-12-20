import { describe, expect, it } from "vitest";
import { DataBundle, ListEntry } from "../lib/schema";
import { verdictFor } from "../lib/verdict";
import { splitList, cleanPlantName } from "../lib/clean";
import { LIST_KIND_WORDS } from "../lib/copy";
import sample from "../public-data/sample/bundle.json";

const bundle = DataBundle.parse(sample);

describe("schema", () => {
  it("rejects a record with a bad state and a missing source", () => {
    expect(ListEntry.safeParse({ usda_symbol: "X", state: "California", list_kind: "state_noxious", list_name: "n", source_url: "nope", as_of: "2026" }).success).toBe(false);
  });
  it("accepts the sample bundle and marks it sample", () => {
    expect(bundle.is_sample).toBe(true);
  });
});

describe("verdict", () => {
  it("says illegal for a noxious list row", () => {
    expect(verdictFor("Tree of heaven", "CA", bundle).result).toBe("Illegal here");
  });
  it("says invasive list for an advisory row", () => {
    expect(verdictFor("Burning bush", "CA", bundle).result).toBe("On invasive list here");
  });
  it("says not on any list for a listed-nowhere plant", () => {
    expect(verdictFor("California poppy", "CA", bundle).result).toBe("Not on any list here");
  });
  it("says can't tell for an unknown name, never a guess", () => {
    expect(verdictFor("Zzyzx madeupia", "CA", bundle).result).toBe("Can't tell");
  });
  it("matches a synonym and ignores pot size and price", () => {
    expect(verdictFor("Euonymus alatus 3 Gal. $24.99", "CA", bundle).result).toBe("On invasive list here");
  });
  it("only uses rows for the chosen state", () => {
    expect(verdictFor("Burning bush", "OR", bundle).entries.every((e) => e.state === "OR" || e.state === "US")).toBe(true);
  });
});

describe("wording map", () => {
  it("uses 'illegal' only for noxious kinds", () => {
    expect(LIST_KIND_WORDS.state_noxious("CA")).toMatch(/illegal/);
    expect(LIST_KIND_WORDS.federal_noxious("CA")).toMatch(/illegal/);
    expect(LIST_KIND_WORDS.state_invasive_advisory("CA")).not.toMatch(/illegal/);
  });
});

describe("clean", () => {
  it("strips sizes and quantities", () => {
    expect(cleanPlantName("2 x Butterfly bush (#2 container) $19.99")).toBe("Butterfly bush");
  });
  it("splits a pasted list and caps at 50", () => {
    expect(splitList("a\n\n b \nc").length).toBe(3);
    expect(splitList(Array.from({ length: 80 }, (_, i) => `p${i}`).join("\n")).length).toBe(50);
  });
});

import { findPlantName } from "../lib/pagename";
describe("page name finder", () => {
  it("prefers schema.org Product name and strips sizes", () => {
    const ld = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: "Burning bush 3 Gal. $24.99" });
    expect(findPlantName({ jsonLd: [ld], ogTitle: "Other", h1: "Other" })).toBe("Burning bush");
  });
  it("falls back to og:title then h1, and returns null when nothing is there", () => {
    expect(findPlantName({ jsonLd: ["{bad json"], ogTitle: "Butterfly bush", h1: "x" })).toBe("Butterfly bush");
    expect(findPlantName({ jsonLd: [], ogTitle: null, h1: "Scotch broom" })).toBe("Scotch broom");
    expect(findPlantName({ jsonLd: [], ogTitle: null, h1: null })).toBeNull();
  });
});
