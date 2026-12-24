import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex, nameCheckFor, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { checkList } from "../lib/check";
import { replaceItem, splitList } from "../lib/clean";
import { shop } from "./shop-names";

// Job 060 step 2: the two open round-9 P1 cases from codex review 050, fixed with the cultivar data.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const extra: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const index = buildIndex(bundle.taxa, extra, undefined, shop);
const check = nameCheckFor(index);
const v = (name: string, state: string) => verdictFor(name, state, bundle, index, "2026-12-20");

describe("a known cultivar after its plant stays a cultivar, in any letter case", () => {
  it("R9 P1-a: Burning bush, fireball, 3 gal. is one burning bush, never a Bassia card", () => {
    for (const line of ["Burning bush, fireball, 3 gal.", "Burning bush, FIREBALL, 3 gal.", "burning bush, Fire Ball", "Burning bush, 'fireball', 3 gal"]) {
      const x = checkList(line, "PA").items;
      expect(x, line).toHaveLength(1);
      expect(x[0].v.name, line).toBe("Euonymus alatus");
      expect(x[0].v.rung, line).toBe(v("Burning bush", "PA").rung);
    }
  });
  it("an unknown word keeps today's split: Burning bush, Scotch broom 1 gal. = 2 plants; Japanese maple, fireball = 2", () => {
    expect(splitList("Burning bush, Scotch broom 1 gal.", 50, check)).toEqual(["Burning bush", "Scotch broom"]);
    expect(splitList("Japanese maple, fireball", 50, check)).toEqual(["Japanese maple", "fireball"]);
  });
  it("R9 P1-b: the 5-part line's retry never adds a Bassia card", () => {
    const text = 'Burning bush, Fireball, Japanese maple, "Burning Bush", 1 gal.';
    const x = checkList(text, "PA").items;
    expect(x).toHaveLength(2);
    expect(x[0].v.name).toBe("Euonymus alatus");
    expect(x[1].v.rung).toBe("CT");
    expect(x[1].v.split).toEqual(["Japanese maple", '"Burning Bush"']);
    for (const retry of [x[1].v.split!.join("\n"), x[1].v.candidates![0].query!]) {
      const after = checkList(replaceItem(text, 1, retry, check), "PA").items;
      expect(after.map((i) => i.v.name)).not.toContain("Bassia scoparia");
      expect(after[0].v.input_text).toMatch(/Burning bush,? Fireball/);
      expect(after[0].v.name).toBe("Euonymus alatus");
    }
  });
});
