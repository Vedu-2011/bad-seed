import { describe, expect, it } from "vitest";
import { checkList } from "./matcher-list";
import { cleanPlantName } from "../lib/clean";

const answer = (name: string, state: string) => checkList(name, state).items[0].v;

describe("how many are in the cart doesn't change the answer", () => {
  it.each([
    "x2", "x 2", "X2", "×3", "(x2)", "x10 $24.99", "2 pcs", "2 pcs.", "1 piece", "(3 pieces)", "4 units", "1 qty", "- 1 qty", "(1 qty)", "Qty 2", "- Qty: 2", "Qty",
  ])("Callery pear %s", (tail) => {
    expect(answer(`Callery pear ${tail}`, "OH")).toMatchObject({ usda_symbol: "PYCA80", rung: "BAN" });
    expect(answer(`Kudzu ${tail}`, "OR")).toMatchObject({ usda_symbol: "PUMOL", rung: "LAW" });
    expect(answer(`Tree of heaven ${tail}`, "OR").rung).toBe(answer("Tree of heaven", "OR").rung);
    expect(cleanPlantName(`Tree of heaven ${tail}`).replace(/ -$/, "")).toBe("Tree of heaven");
  });

  it("an x between two Latin words, and a number inside a variety name, stay", () => {
    for (const n of ["Salix x sepulcralis", "Canna 'X10'", "Platanus × acerifolia", "Phlox 'Unit 5 Pink'", "Reynoutria x bohemica"]) expect(cleanPlantName(n), n).toBe(n);
  });
});
