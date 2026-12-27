import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Audit from "@/app/audit/page";

/** Two counts on /audit are typed by hand ("6 more matching listings", "The 3 Scotch broom pages"). These tests hold them in place. */
const read = (f: string) => fs.readFileSync(f, "utf8");
const page = renderToStaticMarkup(createElement(Audit)).replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const { taxa, entries } = JSON.parse(read("public-data/live/bundle.json")) as {
  taxa: { usda_symbol: string; accepted_name: string }[];
  entries: { usda_symbol: string; state: string; legal_effect: string; sale_quote?: string }[];
};
const bansSale = (name: string, state: string) => {
  const id = taxa.find((t) => t.accepted_name === name)?.usda_symbol;
  return entries.some((e) => e.usda_symbol === id && e.state === state && e.legal_effect === "sale_ban" && !!e.sale_quote);
};

describe("the counts typed by hand on /audit", () => {
  // That these pages leave Utah open is only written down in SHOP-RESULT.md. This counts the pages and checks Utah's ban; it does not read the pages again.
  it("the Scotch broom pages: counted from the listing table, all of them already finds, Utah not in the count", () => {
    const rows = read("docs/impact/audit-listings.csv").trim().split("\n").slice(1).map((l) => l.split(","));
    const broom = rows.filter((r) => r[2] === "Cytisus scoparius"), finds = rows.filter((r) => r[3] === "open_sale_ban_in_force");
    expect(broom.length).toBeGreaterThan(0);
    expect(broom.every((r) => finds.includes(r))).toBe(true);
    expect(page).toContain(`The ${broom.length} Scotch broom pages leave Utah open too, but they are already among the ${finds.length}.`);
    expect(bansSale("Cytisus scoparius", "UT")).toBe(true);
    const counted = JSON.parse(read("public/data/audit-public.json")).species.find((s: { species: string }) => s.species === "Cytisus scoparius");
    expect([counted.open_listings, counted.open_states]).toEqual([broom.length, ["CA"]]);
  });

  // The listings themselves are in the audit's private folder, because its files name the shops. So this holds the page to the
  // plant-by-plant count written down in SHOP-RESULT.md on Dec 24, and checks each plant's sale ban. It does not count the listings again.
  it("the listings never read: same total as the plants written down in SHOP-RESULT.md, each on a sale-ban list", () => {
    const line = read("docs/impact/SHOP-RESULT.md").match(/\*\*(\d+) matched listings were never checked\*\*[\s\S]*?at 3 shops/)!;
    const plants = [...line[0].replace(/\s+/g, " ").matchAll(/(moneywort|seaberry|European mountain ash|Japanese privet) \((\d+)(?: listings)?, (New Hampshire|Maine|Pennsylvania)\)/g)];
    expect(plants).toHaveLength(4);
    expect(plants.reduce((n, p) => n + Number(p[2]), 0)).toBe(Number(line[1]));
    expect(page).toContain(`So ${line[1]} more matching listings were never read`);
    const latin: Record<string, string> = { moneywort: "Lysimachia nummularia", seaberry: "Hippophae rhamnoides", "European mountain ash": "Sorbus aucuparia", "Japanese privet": "Ligustrum japonicum" };
    const code: Record<string, string> = { "New Hampshire": "NH", Maine: "ME", Pennsylvania: "PA" };
    for (const [, plant, , state] of plants) expect(bansSale(latin[plant!]!, code[state!]!), plant).toBe(true);
  });
});
