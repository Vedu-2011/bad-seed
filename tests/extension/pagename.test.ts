import { describe, expect, it } from "vitest";
import { findPlantName } from "../../lib/pagename";

const product = (name: string) => ({ "@context": "https://schema.org", "@type": "Product", name });
const crumb = { "@type": "BreadcrumbList", name: "Garden aisle" };
const title = "Blue sage 3 Gal. $24.99";

describe("plant name signals", () => {
  it.each([
    ["a Product object", product(title)],
    ["a top-level array", [crumb, product(title)]],
    ["an @graph", { "@graph": [crumb, product(title)] }],
    ["a Product in a type array", { ...product(title), "@type": ["Thing", "Product"] }],
  ])("prefers %s to the og:title and h1", (_label, value) => {
    expect(findPlantName({
      jsonLd: [JSON.stringify(value)], ogTitle: "Purple coneflower", h1: "California poppy",
    })).toBe("Blue sage");
  });

  it("uses the first valid Product after malformed or unrelated blocks", () => {
    expect(findPlantName({
      jsonLd: ["{broken", JSON.stringify(crumb), JSON.stringify(product(title)),
        JSON.stringify(product("California poppy"))],
      ogTitle: null,
      h1: null,
    })).toBe("Blue sage");
  });

  it("uses og:title when the JSON-LD is broken", () => {
    expect(findPlantName({
      jsonLd: ["{broken"], ogTitle: "Purple coneflower 4-pack", h1: "California poppy",
    })).toBe("Purple coneflower");
  });

  it("uses og:title on a page with no other title", () => {
    expect(findPlantName({ jsonLd: [], ogTitle: "Purple coneflower", h1: null }))
      .toBe("Purple coneflower");
  });

  it("uses h1 on a page with no metadata", () => {
    expect(findPlantName({ jsonLd: [], ogTitle: null, h1: "California poppy 12 cm" }))
      .toBe("California poppy");
  });

  it("returns null when no signal supplies a plant name", () => {
    expect(findPlantName({ jsonLd: [JSON.stringify(crumb)], ogTitle: null, h1: null }))
      .toBeNull();
  });

  it("preserves the name in a long title", () => {
    const name = "Blue sage " + "meadow ".repeat(600) + "‘Étoile’";
    expect(findPlantName({ jsonLd: [JSON.stringify(product(name))], ogTitle: null, h1: null }))
      .toBe(name);
  });

  // Known failure (E1): size is stripped, but the separator and 'Pot' remain.
  it.fails("drops the full shop pot suffix while preserving the cultivar", () => {
    const name = "Burning Bush 'Compactus' - 3 Gal. Pot";
    expect(findPlantName({ jsonLd: [JSON.stringify(product(name))], ogTitle: null, h1: null }))
      .toBe("Burning Bush 'Compactus'");
  });

  // Known failure (E2): cleaning strips the pipe but keeps a shop's title suffix.
  it.fails("drops the shop suffix from og:title", () => {
    expect(findPlantName({
      jsonLd: [], ogTitle: "Cleveland Select Flowering Pear Tree | Demo Garden Shop", h1: null,
    })).toBe("Cleveland Select Flowering Pear Tree");
  });

  // Known failure (E3): the cleaner removes the botanical-name delimiters and leaves the dash.
  it.fails("preserves a parenthesized botanical name and drops the pack suffix", () => {
    expect(findPlantName({
      jsonLd: [], ogTitle: null, h1: "Purple Coneflower (Echinacea purpurea) – Pack of 3",
    })).toBe("Purple Coneflower (Echinacea purpurea)");
  });

  // Known failure: a blank metadata title masks a usable heading.
  it.fails("uses h1 when og:title is blank", () => {
    expect(findPlantName({ jsonLd: [], ogTitle: "", h1: "California poppy" }))
      .toBe("California poppy");
  });
});
