import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { swapNoteFor } from "../lib/swap-notes";
import { EXPERTS } from "../lib/experts";

// Job 060 step 3: the tree-of-heaven note quotes Dr. Huebner's exact words from docs/experts/EXPERTS.md.
const experts = fs.readFileSync("docs/experts/EXPERTS.md", "utf8");
const herBlock = experts.split("## A plant-invasion researcher")[0];

describe("tree of heaven swap note", () => {
  it("only tree of heaven has a note", () => {
    expect(swapNoteFor("AIAL")).not.toBeNull();
    expect(swapNoteFor("EUAL13")).toBeNull();
    expect(swapNoteFor(null)).toBeNull();
  });
  it("quotes her exact words, by name and title, and links her study's DOI", () => {
    const n = swapNoteFor("AIAL")!;
    expect(herBlock).toContain(n.quote);
    expect(n.who).toMatch(/^Dr\. Cynthia Huebner, Research Botanist, USDA Forest Service/);
    expect(n.study.url).toBe("https://doi.org/10.1017/inp.2025.10034");
  });
  // Job 220: her study is a greenhouse pot test with three native plants, so the label can't say all seedlings, outdoors or "at least".
  it("says only what her study measured", () => {
    const { label } = swapNoteFor("AIAL")!.study;
    for (const w of [/greenhouse pots/, /18 months/, /2 of 3 native plants/]) expect(label).toMatch(w);
    expect(label).not.toMatch(/at least|held back seedlings/);
    expect(EXPERTS.find((x) => x.id === "huebner")!.link).toEqual(swapNoteFor("AIAL")!.study);
  });
  it("says what changed: move the dead wood, mulch it elsewhere, the effect fades, speed depends on rain, soil and microbes, still studied", () => {
    const { steps } = swapNoteFor("AIAL")!;
    for (const w of [/dead wood off the spot/, /mulch/, /fades once it is gone/, /rain, soil and soil microbes/, /still being studied/]) expect(steps).toMatch(w);
  });
});
