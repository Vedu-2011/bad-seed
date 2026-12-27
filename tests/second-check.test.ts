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
    expect(SECOND.sentence).toContain(`${rows.length} more listings at ${result.sellers.read} other shops`);
    expect(SECOND.sentence).toContain(`at ${result.by_seller.filter((s: { hits: number }) => s.hits).length} shops`);
    expect(SECOND.table[2]!.second.hits).toBe(counted.filter((r) => r.california === "hit").length);
    expect(SECOND.unclear.count).toBe(`Unclear in California: ${counted.filter((r) => r.california === "unclear_seed").length} listings.`);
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
    expect(head).not.toContain("seller");
    for (const f of ["public/data/audit-second-check.csv", "public/data/audit-second-check.json", "docs/impact/audit-300/RULES.md"]) expect(read(f), f).not.toMatch(/Seller \d|N\d{3}/);
    expect(renderToStaticMarkup(createElement(Audit))).not.toMatch(/Seller \d/);
  });
  it("keeps the typed sentences true: two seed listings unclear in California, and no open federal one", () => {
    expect(result.california_page_rule.this_check.hits).toBe(0);
    const seed = rows.filter((r) => r.california === "unclear_seed");
    expect(seed.map((r) => r.outcome)).toEqual(["hit", "hit"]);
    for (const r of seed) expect(r.ban_states!.split(" ")).toEqual(expect.arrayContaining(["OR", "WI"]));
    expect(rows.filter((r) => /\bOR\b/.test(r.ban_states!))).toEqual(seed); // "the same 2 seed listings"
    expect(rows.filter((r) => /\bCA\b/.test(r.ban_states!))).toEqual([]);
    expect(result.federal).toEqual({ listings: 2, hits: 0, cannot_tell: 1 });
    expect(result.state_list_only_in_the_page_code.hits).toBe(1);
    expect(result.hits_by_stock.sold_out).toBe(1);
    expect(rows.filter((r) => r.ban_states === "VT")).toHaveLength(1);
  });
  it("does not call the count a minimum, and puts the wider shop range in plain sight", () => {
    expect(SECOND.limits.join(" ")).not.toMatch(/fewest|at least/);
    expect(SECOND.range).toBe("That’s 5.7%, with a 95% range of 3.2% to 10.0%. But listings from one shop are alike. Grouped by shop, the range is 0.6% to 24.4%.");
    for (const x of [result.headline.rate_pct, ...result.headline.wilson_95, ...result.ranges_95.redraw_sellers]) expect(SECOND.range).toContain(`${x.toFixed(1)}%`);
  });
  it("says no person has checked it, and that the readers differ on California only", () => {
    expect(SECOND.checked).toContain("No person has checked them");
    expect(SECOND.label).toBe("AI + rules, not checked by a person.");
    const page = renderToStaticMarkup(createElement(Audit)).replace(/<!-- -->/g, "");
    expect(page).toContain(`<strong>${SECOND.label}</strong> ${SECOND.sentence}</p><p>${SECOND.range}</p>`); // label and ranges sit with the count
    expect(SECOND.checked).toContain("agreed on 71 about whether the page leaves open some state that bans the sale. They differed on California for the 2 seed listings");
    expect(page).not.toMatch(/gave the same answer|so I counted them/);
  });
  it("shows the dated change, with the old and the new number, next to the unclear group", () => {
    const page = renderToStaticMarkup(createElement(Audit)).replace(/<!-- -->/g, "");
    expect(page).toContain(`<strong>${SECOND.unclear.count}</strong> ${SECOND.unclear.why}`);
    expect(page).toContain("<strong>Changed Dec 25, 2026, after the count.</strong>");
    expect(SECOND.unclear.correction).toContain("from 2 of 192 (1.0%, range 0.3% to 3.7%) to 0 of 192 (0.0%, range 0.0% to 2.0%)");
    expect(SECOND.unclear.correction).toContain("9 of 192 (4.7%, range 2.5% to 8.7%). Grouped by shop, that range is 0.5% to 21.1%");
    expect(read("app/data/page.tsx")).toContain("I couldn’t settle whether that rule covers seed"); // the page this one follows
  });
});
