import { expect, test } from "vitest";
import { isPlainListing } from "../lib/ai-reader/plain-listing";
import type { Taxon } from "../lib/schema";

const plant = (accepted_name: string, common_names: string[], synonyms: string[] = []) => ({ usda_symbol: "ZZ", accepted_name, common_names, synonyms, growth_habit: "unknown", native_states: [] }) as unknown as Taxon;
const maple = plant("Acer rubrum", ["red maple"]), pictures = /[🌳]/gu, fits = (t: string, p = maple) => isPlainListing(t, p, pictures);

test("an ordinary shop title is a plain listing", () => {
  for (const t of ["Red Maple", "Red Maple Tree - 1 Gallon Pot", "Acer rubrum (Red Maple) 2-3 ft, bare root", "3 Red Maple trees", "Red Maple 'October Glory' (Acer rubrum), 3 gallon", "10 Live Red Maple Plants 6\" tall", "🌳 Red Maple tree, full sun, zones 3-9",
    "Fast growing Red Maple tree for your yard, deer and drought tolerant", "Red Maple tree in a 3 gallon container for sale", "Maple, red - $12.99 - free shipping", "Red Maple #3 container", "Red Maple, 4' tall", "25 seeds of Red Maple"]) expect(fits(t), t).toBe(true);
  expect(fits("Geranium robertianum subsp. robertianum seeds", plant("Geranium robertianum subsp. robertianum", []))).toBe(true);
  expect(fits("Big Leaved Magnolia 1 gallon", plant("Magnolia macrophylla", ["bigleaf magnolia"]))).toBe(true);
  expect(fits("Butter cup 1 gal", plant("Cuppia lutea", ["buttercup"]))).toBe(true);
});
test("harmless words put together another way are not", () => {
  for (const t of ["Your Red Maple yard", "Pots for Red Maple", "10 trade gal pots: Red Maple", "Red Maple tree for low care yard", "Rooted in: Red Maple", "Red Maple tree in container for sale by nursery", "≠ Red Maple", "N0T Red Maple", "Red Maple free", "Red Maple and evergreen climber",
    "Red Maple yard size", "Low Red Maple maintenance", "Red Maple resistant", "Red Maple Zorblet", "Zorblet", "Red Maple in", "For Red Maple", "Red Maple & tree", "Red Maple care", "", "🌳"]) expect(fits(t), t).toBe(false);
});
test("a very long title takes no longer than its length", () => {
  const started = performance.now();
  for (const u of ["live plant ", "3 live plant ", "3 ft tall ", "3 x ", "full sun ", "mature height 3 ft ", "- ", "red maple "]) expect(fits(`Red Maple ${u.repeat(500)}zorb`)).toBe(false);
  expect(performance.now() - started).toBeLessThan(2_000);
});
