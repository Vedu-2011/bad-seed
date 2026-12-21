import { describe, expect, it } from "vitest";
import { cleanPlantName } from "../../lib/clean";
import { loadBundle } from "../../lib/data";
import { indexFor, matchName } from "../../lib/match";

// These are the 15 incorrect answers from the original shop-audit resolver run.
// Use its hand-labelled answers to check the matcher shared by the web app and extension.
// Row numbers identify examples in the retired v1 set.
const cases: [number, string, string | null][] = [
  [3, "Pennisetum setaceum — green foliage / 4in", "Cenchrus setaceus"],
  [11, "Eichhornia crassipes — floating plant", "Pontederia crassipes"],
  [19, "  COMMON WATER HYACINTH  ", "Pontederia crassipes"],
  [25, "Mexican feather grass / 1-qt nursery pot", "Nassella tenuissima"],
  [29, "Reynoutria jaaponica | starter", "Reynoutria japonica"],
  [33, "Brazilian pepper / tag: Schinus terebinthifolia / local pickup", "Schinus terebinthifolia"],
  [34, "Fallopia japonica • nursery liner", "Reynoutria japonica"],
  [44, "common water hyacinth; plant tag reads Pontederia crassipes", "Pontederia crassipes"],
  [61, "Japanese knotweed — 2 gal container", "Reynoutria japonica"],
  [62, "Schinus terebinthifolius — 1 gal pot", "Schinus terebinthifolia"],
  [65, "  SCHINUS TEREBINTHIFOLIA  ", "Schinus terebinthifolia"],
  [70, "common water hyacinth (one rooted liner)", "Pontederia crassipes"],
  [71, "Plant listing — Japanese knotweed (Reynoutria japonica) · single unit", "Reynoutria japonica"],
  [92, "Potted Schinus teerebinthifolia", "Schinus terebinthifolia"],
  [100, "  REYNOUTRIA JAPONICA  ", "Reynoutria japonica"],
];

describe("name regressions from the v1 held-out set", () => {
  const index = indexFor(loadBundle());

  it.each(cases)("v1 row %i resolves %j to its labelled name", (_row, title, expected) => {
    const match = matchName(cleanPlantName(title), index);
    const actual = match.usda_symbol === null ? null : match.proposed_name;
    expect(actual?.trim().toLowerCase() ?? null).toBe(expected?.trim().toLowerCase() ?? null);
  });
});
