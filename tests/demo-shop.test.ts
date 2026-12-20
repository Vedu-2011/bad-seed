import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { verdictFor } from "../lib/verdict";
import { cleanPlantName } from "../lib/clean";
import { DEMO_PLANTS } from "../lib/demo-shop";

// The extension ships only bundle.json (no name-only plants), so check the demo shop against exactly that.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const rung = (slug: string, s: string) => verdictFor(cleanPlantName(DEMO_PLANTS.find((p) => p.slug === slug)!.name), s, bundle).rung;

describe("demo shop plants (real lists)", () => {
  it("four listed plants are on a CA, OR or WA list", () => {
    for (const slug of ["scotch-broom", "butterfly-bush", "english-ivy", "tree-of-heaven"]) {
      expect(["CA", "OR", "WA"].some((s) => ["BAN", "LAW", "VAR", "REG", "ADV"].includes(rung(slug, s)))).toBe(true);
    }
  });
  it("the native is on no list and the made-up vine is Can't tell", () => {
    expect(rung("pacific-ninebark", "CA")).toBe("NL");
    expect(rung("mystery-vine", "CA")).toBe("CT");
  });
});
