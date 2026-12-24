import fs from "node:fs";
import { describe, expect, it } from "vitest";
import data from "../data/state-lists.json";
import { checkList } from "../lib/check";
import { loadBundle, loadIndex } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, extensionNames, type NameOnly } from "../lib/match";
import { readPage } from "../lib/pagename";
import { parseCsv } from "../lib/research";
import { verdictFor } from "../lib/verdict";
import { shop } from "./shop-names";

// Job 130: the checker uses the same official Minnesota list as the /data page (data/research/state-lists.csv).
const bundle = loadBundle();
const index = loadIndex();
const v = (name: string, st = "MN") => verdictFor(name, st, bundle, index, "2026-12-23");
const LIST = "Minnesota Department of Agriculture Noxious Weed List";
const official = parseCsv(fs.readFileSync("data/research/state-lists.csv", "utf8")).filter((r) => r.state === "MN");
const barred = official.filter((r) => /^(Prohibited|Restricted)/.test(r.list_kind));
const special = official.filter((r) => r.list_kind === "Specially regulated");

describe("Minnesota's official noxious weed list", () => {
  it("has 55 prohibited or restricted plants and 7 specially regulated ones, and the checker has the same 62 lines", () => {
    expect([barred.length, special.length]).toEqual([55, 7]);
    const loaded = data.lists.filter((l) => l.state === "MN").flatMap((l) => l.rows.map((r) => r.listed_as));
    expect([...loaded].sort()).toEqual(official.map((r) => r.list_entry).sort());
  });
  it("every one of the 55 says law with the official list on top, never advice or 'not on any list'", () => {
    // These two rows leave some kinds out in their own words, so the answer is "some kinds", still from the law list.
    const SOME = ["Berberis thunbergii", "Pastinaca sativa"];
    for (const r of barred) {
      const x = v(r.list_name);
      expect([r.list_name, x.rung]).toEqual([r.list_name, SOME.includes(r.list_name) ? "VAR" : "BAN"]);
      expect(x.top, r.list_name).toMatchObject({ list_name: LIST, state: "MN", listed_as: r.list_entry, as_of: "2026-01-30" });
      expect(x.reason, r.list_name).not.toMatch(/advice|not on any list/i);
    }
  });
  it.each(["Tree of heaven", "Red hailstone", "Goldencreeper", "Thladiantha dubia", "Creeping meadow foxtail", "Alopecurus arundinaceus", "Golden honeysuckle vine", "Hooked hair hops", "Winged burning bush", "Crown vetch", "Non-native phragmites", "Spotted knapweed"])("%s may not be sold, in the state's own words", (name) => {
    const x = v(name);
    expect(x.rung).toBe("BAN");
    expect(x.reason).toMatch(/sold in Minnesota|May not be sold/);
  });
  it("the 7 specially regulated plants are never called banned: 6 are allowed with rules, and corktree depends on the kind", () => {
    for (const r of special) expect([r.list_name, v(r.list_name).rung]).toEqual([r.list_name, r.list_name === "Phellodendron amurense" ? "VAR" : "REG"]);
    expect(v("Rowan mountain ash").name).toBe("Sorbus aucuparia");
  });
  it("the varieties Minnesota exempts are not called banned; another variety of the same plant is", () => {
    for (const name of ["Euonymus alatus 'Fire Ball Seedless'", "Euonymus alatus 'ZeroSeed'", "Caragana arborescens 'Jefarb'", "Berberis thunbergii 'Mini Maroon'"]) {
      const x = v(name);
      expect([name, x.rung]).toEqual([name, "ADV"]);
      expect(x.reason).toMatch(/exempt variety/);
    }
    expect(v("Euonymus alatus 'Compactus'").rung).toBe("BAN");
  });
  it.each(["Euonymus alatus 'NCEA1' FIRE BALL SEEDLESS®", "Euonymus alatus 'NCEA1' Fire Ball Seedless", "Euonymus alatus Fire Ball Seedless® 'NCEA1' PP28,641", "Fire Ball Seedless® Burning Bush", "Berberis thunbergii 'UCONNBTCP4N' Crimson Cutie", "Berberis thunbergii 'NCBT1' SUNJOY MINI MAROON", "Berberis thunbergii 'UCONNBTB039' Mr. Green Genes"])("%s: an exempt variety sold under both of its names is still exempt", (name) => {
    const x = v(name);
    expect(x.rung).toBe("ADV");
    expect(x.reason).toMatch(/exempt variety/);
  });
  it("a name that only shares some words with an exempt variety is not exempt", () => {
    for (const name of ["Euonymus alatus 'Fire Ball'", "Euonymus alatus 'Seedless'", "Burning bush Fire Ball", "Euonymus alatus 'Compactus' Fire Ball"]) expect([name, v(name).rung]).toEqual([name, "BAN"]);
    expect(v("Berberis thunbergii 'Aurea'", "NJ").reason).toMatch(/exempt variety/);
    expect(v("Berberis thunbergii 'Aurea Nana'", "NJ").reason).not.toMatch(/exempt variety/); // another plant than 'Aurea'
  });
  const SURE = [["Euonymus alatus Fire Ball Seedless® PP28,641", "MN"], ["Euonymus alatus 'Fire Ball Seedless' PP28,641", "MN"], ["Euonymus alatus 'Fire Ball Seedless' Burning Bush", "MN"], ["Euonymus alatus 'Fire Ball Seedless' Shrub PPAF", "MN"], ["Fire Ball Seedless® Burning Bush PP28,641", "MN"], ["Fire Ball Seedless™ Burning Bush", "MN"], ["Euonymus alatus Fire Ball Seedless™", "MN"], ["Euonymus alatus 'ZeroSeed' ZeroSeed Blaze™", "MN"], ["Euonymus alatus ZeroSeed Blaze (TM)", "MN"], ["Caragana arborescens Green Spires™", "MN"], ["Ligustrum sinense 'Sunshine' PP20,379", "FL"], ["Ligustrum sinense Sunshine™", "FL"], ["Rhamnus frangula Fine Line™", "PA"]];
  // An exempt name next to other words: never "exempt" (it could be a barred variety), never "banned" (it could be the exempt one).
  const UNSURE = [["Euonymus alatus 'Compactus' (compare NCEA1)", "MN"], ["Euonymus alatus 'Compactus' not NCEA1", "MN"], ["Euonymus alatus 'Compactus' and 'NCEA1' 2 pack", "MN"], ["Euonymus alatus 'Fireball' NCEA1", "MN"], ["Berberis thunbergii 'Crimson Pygmy' like UCONNBTCP4N", "MN"], ["Berberis thunbergii 'Crimson Pygmy' like UCONNBTCP4N", "NJ"], ["Euonymus alatus Fire Ball Seedless Dwarf", "MN"]];
  const page = (title: string, st: string) => { const r = readPage({ jsonLd: [], ogTitle: title, h1: title, labelled: null }, index)!; return v(r.name, st); };
  const list = (title: string, st: string) => checkList(title, st).items.map((i) => i.v);
  it.each(SURE)("shop title “%s” in %s is the exempt variety, on the site and on a shop page", (title, st) => {
    const got = [...list(title, st), page(title, st)];
    expect(got).toHaveLength(2);
    for (const x of got) expect(x.reason).toMatch(/exempt variety/);
  });
  it.each(UNSURE)("shop title “%s” in %s says it depends", (title, st) => {
    const got = [...list(title, st), page(title, st)];
    expect(got).toHaveLength(2);
    for (const x of got) { expect(x.rung).toBe("VAR"); expect(x.reason).not.toMatch(/exempt variety/); }
  });
  it("wild carrot's row says garden carrot is the same species", () => {
    expect(v("Wild carrot").top!.limits!.join(" ")).toMatch(/Garden carrot is the same species/);
  });
  it("no longer says the noxious weed list is missing, and says the water-plant list is", () => {
    expect(bundle.missing_lists!.MN.map((m) => m.kind)).toEqual(["water"]);
  });
});

describe("eastern burning bush is the native wahoo", () => {
  const other = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8")) as NameOnly[];
  const ext = expandBundle(JSON.stringify(compactBundle({ ...bundle, ...extensionNames(bundle, other, shop) }, {}))).bundle;
  const extIndex = indexFor(ext);
  it.each(["MN", "CA", "PA", "WI", "MA"])("%s: never reads as Euonymus alatus, on the site or in the extension", (st) => {
    for (const name of ["Eastern burning bush", "eastern burningbush", "Eastern Burning Bush", "Eastern Wahoo Burning Bush", "Wahoo Burning Bush", "Native Wahoo Burning Bush", "Native Eastern Burning Bush"]) {
      const x = v(name, st);
      expect([x.name, x.rung]).toEqual(["Euonymus atropurpureus", "NL"]);
      const y = verdictFor(name, st, ext, extIndex, "2026-12-23");
      expect([y.name, y.rung]).toEqual([x.name, x.rung]);
    }
  });
  it("burning bush and winged burning bush are still the invasive one", () => {
    for (const name of ["Burning bush", "Winged burning bush"]) expect(v(name).name).toBe("Euonymus alatus");
  });
  it("an origin word alone is never read as a variety of a listed plant", () => {
    for (const name of ["Native burning bush", "American burning bush", "North American Burning Bush", "US Native Burning Bush", "U.S. Native Burning Bush", "Indigenous burning bush"]) {
      expect(v(name).rung).toBe("CT");
      expect(v(name).reason).toMatch(/different plant.*The shorter name means Euonymus alatus: banned from sale in Minnesota\./);
    }
    expect(v("Pink Cascade Butterfly Bush", "OR").usda_symbol).toBe("BUDA2"); // a trade name still is
  });
});
