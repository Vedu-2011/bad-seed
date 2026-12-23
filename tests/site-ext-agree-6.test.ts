import { expect, it } from "vitest";
import { disagreements } from "./site-ext-agree";

it("the site and the extension agree on every common name of a listed plant in MN", () => {
  const r = disagreements(["MN"]);
  expect(r.names).toBeGreaterThan(1000);
  expect(r.bad).toEqual([]);
}, 60_000);
