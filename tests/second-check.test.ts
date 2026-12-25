import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { SECOND } from "../lib/second-check";

const read = (p: string) => fs.readFileSync(p, "utf8");
const [head, ...lines] = read("public/data/audit-second-check.csv").trim().split("\n").map((l) => l.split(","));
const rows = lines.map((l) => Object.fromEntries(head!.map((k, i) => [k, l[i]])));

describe("the second listing check on /audit", () => {
  it("publishes the same files the script reads and writes", () => {
    expect(read("public/data/audit-second-check.csv")).toBe(read("docs/impact/audit-300/listings.csv"));
    expect(read("public/data/audit-second-check.json")).toBe(read("docs/impact/audit-300/result.json"));
  });
  it("shows the counts that are in the public table", () => {
    const counted = rows.filter((r) => r.outcome !== "left_out"), hits = counted.filter((r) => r.outcome === "hit");
    expect([SECOND.found, SECOND.of]).toEqual([hits.length, counted.length]);
    expect(SECOND.sentence).toContain(`${rows.length} more listings at ${new Set(rows.map((r) => r.seller)).size} other shops`);
    expect(SECOND.sentence).toContain(`at ${new Set(hits.map((r) => r.seller)).size} shops`);
    expect(SECOND.table[2]!.second.hits).toBe(counted.filter((r) => r.california === "hit").length);
    expect(SECOND.shopRows.reduce((n, r) => n + r.listings, 0)).toBe(counted.length);
  });
  it("sets both checks side by side, and does not add them together", () => {
    expect(SECOND.table[0]!.first).toMatchObject({ hits: 6, listings: 74 });
    expect(SECOND.table[1]!.first).toMatchObject({ hits: 6, listings: 64 });
    expect(JSON.stringify(SECOND)).not.toMatch(/17 of 266/);
  });
  it("names no shop and links to none", () => {
    expect(read("public/data/audit-second-check.csv")).not.toMatch(/http|www\.|\.com|@/);
    for (const r of rows) expect(r.seller).toMatch(/^Seller \d\d$/);
  });
  it("says no person has checked it, and that the readers differ on California", () => {
    expect(SECOND.checked).toContain("No person has checked them");
    expect(SECOND.limits.join(" ")).toContain("The second AI reader didn’t");
  });
});
