import { describe, expect, it } from "vitest";
import { checkList } from "./matcher-list";
import { missingFor, missingWords, missingWhy } from "../lib/copy";
import { loadBundle } from "../lib/data";

const bundle = loadBundle();

describe("lists I say I don't have", () => {
  it("Wyoming's weed list is loaded, so no page says it is missing", () => {
    const rows = bundle.entries.filter((e) => e.state === "WY" && e.list_kind === "state_noxious");
    expect(rows.length).toBeGreaterThan(20);
    expect(missingFor(bundle, "WY")).toEqual([]);
    expect(checkList("red maple", "WY").missing).toEqual([]);
  });
  it("every other missing list is still said", () => {
    const rows = Object.entries(bundle.missing_lists!).filter(([st]) => st !== "WY");
    expect(rows.length).toBeGreaterThan(20);
    for (const [st, ms] of rows) expect([st, missingFor(bundle, st)]).toEqual([st, ms]);
  });
  it("a website that turned my reader away is not called broken or shut", () => {
    for (const st of ["AL", "KY", "ME", "TN"]) expect(missingWords(st, bundle.missing_lists![st][0])).toContain("(I could not get it from its website)");
  });
  it("the reason is in plain words for every status in the data", () => {
    for (const m of Object.values(bundle.missing_lists!).flat()) expect(missingWhy(m.status) ?? "").not.toMatch(/roster|fetched|loaded/i);
  });
});
