import { expect, it } from "vitest";
import { disagreements } from "./site-ext-agree";

it("the site and the extension agree on every common name of a listed plant in NY and FL", () => {
  const r = disagreements(["NY", "FL"]);
  expect(r.names).toBeGreaterThan(1000);
  expect(r.bad).toEqual([]);
}, 60_000);
