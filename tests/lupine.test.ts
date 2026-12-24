import { expect, test } from "vitest";
import { checkList } from "../lib/check";

const answer = (name: string, state: string) => checkList(name, state).items[0].v;

// USDA gives the bare name "lupine" only to a rare hybrid, so it used to come back "Not on any list" where a lupine is listed.
test("plain lupine never gets a clean answer: it could be the listed one", () => {
  for (const state of ["OR", "MN", "AK"]) for (const name of ["Lupine", "Lupines", "Lupine 'The Governor' 1 gallon"]) expect(answer(name, state).rung, `${name} ${state}`).toBe("CT");
  expect(answer("Lupine", "OR").reason).toContain("Lupinus arboreus: on Oregon's noxious weed list");
});

test("a lupine named in full keeps its own answer", () => {
  expect(answer("Yellow bush lupine", "OR").rung).toBe("LAW");
  expect(answer("Bigleaf lupine", "MN").rung).toBe("ADV");
  expect(answer("Sundial lupine", "MN").rung).toBe("NL");
});
