import { describe, expect, it } from "vitest";
import { DataBundle, ListEntry } from "../lib/schema";
import { verdictFor } from "../lib/verdict";
import { splitList, cleanPlantName } from "../lib/clean";
import { LIST_KIND_WORDS, RUNG_LABEL, entryWords } from "../lib/copy";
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
  it("puts a federal law row above a state advisory row", () => {
    const v = verdictFor("Tree of heaven", "CA", bundle);
    expect(v.rung).toBe("LAW");
    expect(RUNG_LABEL[v.rung](v.state, v.top)).toBe("On the federal noxious weed list");
  });
  it("says invasive list (advice) for an advisory row", () => {
    expect(verdictFor("Burning bush", "CA", bundle).rung).toBe("ADV");
  });
  it("says not on any list for a listed-nowhere plant", () => {
    expect(verdictFor("California poppy", "CA", bundle).rung).toBe("NL");
  });
  it("says can't tell for an unknown name, never a guess", () => {
    expect(verdictFor("Zzyzx madeupia", "CA", bundle).rung).toBe("CT");
  });
  it("matches a synonym and ignores pot size and price", () => {
    expect(verdictFor("Euonymus alatus 3 Gal. $24.99", "CA", bundle).rung).toBe("ADV");
  });
  it("never says banned from sale without a quoted line, even if the row claims it", () => {
    const row = { ...bundle.entries.find((e) => e.state === "OR")!, legal_effect: "sale_ban" as const };
    expect(ListEntry.safeParse(row).success).toBe(false);
    expect(entryWords(row)).toBe("On Oregon's noxious weed list");
  });
  it("only uses rows for the chosen state", () => {
    expect(verdictFor("Burning bush", "OR", bundle).entries.every((e) => e.state === "OR" || e.state === "US")).toBe(true);
  });
});

describe("wording map", () => {
  it("never says 'illegal' from the list kind alone", () => {
    expect(LIST_KIND_WORDS.state_noxious("CA")).toBe("On California's noxious weed list");
    expect(LIST_KIND_WORDS.federal_noxious()).not.toMatch(/illegal/i);
    expect(LIST_KIND_WORDS.state_invasive_advisory("CA")).toBe("On California's invasive list (advice, not a law)");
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
