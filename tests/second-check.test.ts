import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Audit from "../app/audit/page";
import { SECOND } from "../lib/second-check";

const read = (p: string) => fs.readFileSync(p, "utf8");
const [head, ...lines] = read("public/data/audit-second-check.csv").trim().split("\n").map((l) => l.split(","));
const rows = lines.map((l) => Object.fromEntries(head!.map((k, i) => [k, l[i]])));

const result = JSON.parse(read("docs/impact/audit-300/result.json"));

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
    for (const l of lines) expect(l).toHaveLength(head!.length); // no field holds a comma, so split(",") is safe
    for (const r of rows) expect(r.seller).toMatch(/^Seller \d\d$/);
  });
  it("keeps the typed sentences true: two California seed listings, and no open federal one", () => {
    expect(result.california_page_rule.this_check.hits).toBe(2);
    expect(result.federal).toEqual({ listings: 2, hits: 0, cannot_tell: 1 });
    expect(rows.filter((r) => r.seller === "Seller 10" && r.outcome === "hit")).toHaveLength(1);
    expect(rows.filter((r) => r.ban_states === "VT")).toHaveLength(1);
  });
  it("does not call the count a minimum, and puts the wider shop range in plain sight", () => {
    expect(SECOND.limits.join(" ")).not.toMatch(/fewest|at least/);
    expect(SECOND.range).toBe("That’s 5.7%, with a 95% range of 3.2% to 10.0%. But listings from one shop are alike. Grouped by shop, the range is 0.6% to 24.4%.");
    for (const x of [result.headline.rate_pct, ...result.headline.wilson_95, ...result.ranges_95.redraw_sellers]) expect(SECOND.range).toContain(`${x.toFixed(1)}%`);
  });
  it("says no person has checked it, and that the readers differ on California", () => {
    expect(SECOND.checked).toContain("No person has checked them");
    expect(SECOND.label).toBe("AI + rules, not checked by a person.");
    const page = renderToStaticMarkup(createElement(Audit)).replace(/<!-- -->/g, "");
    expect(page).toContain(`<strong>${SECOND.label}</strong> ${SECOND.sentence}</p><p>${SECOND.range}</p>`); // label and ranges sit with the count
    expect(SECOND.limits.join(" ")).toContain("The second AI reader didn’t");
  });
});
