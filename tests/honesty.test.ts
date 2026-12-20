import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { chipWords, datesOf, prettyLimit, todayISO } from "../lib/dates";

// Job 030 step 4: dates instead of a flat yes/no, and a clean result is not a guarantee.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const extra: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const index = buildIndex(bundle.taxa, extra);
const BEFORE = "2026-12-20";
const AFTER = "2027-01-02";

describe("rows with a date", () => {
  it("Wisconsin: white poplar is listed until Jan 1, 2027, and says so", () => {
    const v = verdictFor("Populus alba", "WI", bundle, index, BEFORE);
    expect(v.rung).toBe("LAW");
    expect(chipWords(v, BEFORE)).toBe("On Wisconsin's noxious weed list until Jan 1, 2027");
    expect(v.reason).toContain("drops it on Jan 1, 2027");
  });
  it("Wisconsin: after Jan 1, 2027 that row no longer counts", () => {
    const v = verdictFor("Populus alba", "WI", bundle, index, AFTER);
    expect(v.entries.some((e) => e.state === "WI")).toBe(false);
  });
  it("New Jersey: English ivy shows when growing and selling bans start", () => {
    const v = verdictFor("English ivy", "NJ", bundle, index, BEFORE);
    expect(v.reason).toContain("Growing it for sale is banned starting Jan 1, 2027.");
    expect(v.reason).toContain("Selling it is banned starting Jan 1, 2030.");
    expect(verdictFor("English ivy", "NJ", bundle, index, AFTER).reason).toContain("Growing it for sale has been banned since Jan 1, 2027.");
  });
  it("parses the two date shapes and prints dates for people", () => {
    expect(datesOf({ ...bundle.entries[0], limits: ["Comes off the list 2027-01-01"] }).ends).toBe("2027-01-01");
    expect(datesOf({ ...bundle.entries[0], limits: ["Selling it is banned from 2030-01-01"] }).starts).toEqual([{ what: "Selling it is banned", date: "2030-01-01" }]);
    expect(prettyLimit("Comes off the list 2027-01-01")).toBe("Comes off the list Jan 1, 2027");
  });
  it("today is a Pacific date", () => {
    expect(todayISO(new Date("2026-12-21T05:00:00Z"))).toBe("2026-12-20");
  });
});

describe("a clean result is not a guarantee", () => {
  it("says lists can't catch hitchhikers", () => {
    const v = verdictFor("California poppy", "CA", bundle, index, BEFORE);
    expect(v.rung).toBe("NL");
    expect(v.reason).toMatch(/not a guarantee/);
    expect(v.reason).toMatch(/hitchhiking in the pot/);
  });
});
