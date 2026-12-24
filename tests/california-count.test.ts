import { describe, expect, it } from "vitest";
import fs from "node:fs";
// @ts-expect-error plain .mjs script, no types
import { calIpcClasses, californiaCount, markWatch } from "../scripts/california-count.mjs";
import { DataBundle, type ListEntry } from "../lib/schema";
import { buildIndex, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { chipWords, todayISO } from "../lib/dates";
import { entryWords } from "../lib/copy";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { caLawSplit, coverageFor, splitFor, statsFor } from "../lib/stats";
import { shop } from "./shop-names";

// Job ck7 040: Cal-IPC says its Watch plants “are not currently invasive in California”, so the headline leaves out plants that are only there.
const read = (f: string) => JSON.parse(fs.readFileSync(`public-data/live/${f}`, "utf8"));
const bundle = DataBundle.parse(read("bundle.json"));
const lists = read("lists.json");
const index = buildIndex(bundle.taxa, read("names_other.json") as NameOnly[], undefined, shop);
const today = todayISO();
const ca = (name: string) => verdictFor(name, "CA", bundle, index);
const WATCH = "On California's invasive plant watch list (advice, not a law)";

describe("the California count", () => {
  const c = californiaCount(bundle.entries, lists, today);
  it("is 457 without the 76 plants that are only on the watch list", () => {
    expect(c).toEqual({ total: 533, headline: 457, law: 268, advice: 189, watchOnly: 76, own: 373, federalOnly: 84 });
  });
  it("is the number the site shows: home, the state picker and /method", () => {
    expect(statsFor(bundle, [["CA", "California"]], today).CA.plants).toBe(c.headline);
    expect(coverageFor(bundle, today).find((x) => x.code === "CA")!.plants).toBe(c.headline);
    expect(splitFor(bundle, "CA", today)).toEqual({ own: c.own, federalOnly: c.federalOnly, watchOnly: c.watchOnly });
  });
  // Job 220: why the write-up says 189 "have no line of their own on a law list". Not "only on advice lists", and not "not named" either:
  // two of the law lines below also print the plant's old name, C. maculosa and L. genistifolia subsp. dalmatica.
  it("4 of the 189 still get a law list's answer, because it has a line for their species or genus", () => {
    const rows = bundle.entries.filter((e) => (e.state === "CA" || e.state === "US") && !e.watch);
    const law = new Set(rows.filter((e) => e.legal_effect !== "advisory").map((e) => e.usda_symbol));
    const others = [...new Set(rows.map((e) => e.usda_symbol))].filter((s) => !law.has(s));
    expect(others).toHaveLength(c.advice);
    const nameOf = new Map(bundle.taxa.map((t) => [t.usda_symbol, t.accepted_name]));
    const lawful = others.map((s) => [nameOf.get(s)!, ca(nameOf.get(s)!)] as const).filter(([, v]) => v.rung !== "ADV");
    expect(lawful.map(([name, v]) => [name, v.rung, v.top?.listed_as]).sort()).toEqual([
      ["Centaurea stoebe subsp. micranthos", "LAW", "Centaurea stoebe (syn. C. maculosa )"],
      ["Linaria dalmatica subsp. dalmatica", "LAW", "Linaria dalmatica (syn. L. genistifolia subsp. d.)"],
      ["Onopordum acanthium", "LAW", "Onopordum spp."],
      ["Orobanche aegyptiaca", "VAR", expect.stringMatching(/^Orobanche spp\. \(broomrapes\)/)],
    ]);
  });
  it("35 of the 189 are there only because of the state's own weed ratings", () => {
    expect(caLawSplit(bundle, today)).toEqual({ law: c.law, noLine: c.advice, ratingsOnly: 35 });
  });
  it("the home page says who keeps California's 4 lists, and no other state gets that line", () => {
    const s = statsFor(bundle, [["CA", "California"], ["OR", "Oregon"], ["AZ", "Arizona"]], today);
    expect(s.CA).toMatchObject({ lists: 4, listsFrom: "3 from government, 1 from the California Invasive Plant Council" });
    expect([s.OR.listsFrom, s.AZ.listsFrom]).toEqual([undefined, undefined]);
  });
  it("marks exactly Cal-IPC's Watch rows, by the class in lists.json, and marking twice changes nothing", () => {
    expect([...calIpcClasses(lists).values()].filter((k) => k === "Watch")).toHaveLength(108);
    expect(bundle.entries.filter((e) => e.watch)).toHaveLength(108);
    expect(markWatch(bundle.entries, lists)).toEqual(bundle.entries);
  });
  it("a plant on the watch list and on a law list still counts", () => {
    const row = (over: Partial<ListEntry>) => ({ usda_symbol: "X", state: "CA", list_name: "Cal-IPC Inventory and Watch List", legal_effect: "advisory", listed_as: "Xus yus", ...over });
    const rows = [{ state: "CA", list_name: "Cal-IPC Inventory and Watch List", scientific_name: "Xus yus", list_class: "Watch" }];
    expect(californiaCount([row({})], rows, today)).toMatchObject({ headline: 0, watchOnly: 1 });
    expect(californiaCount([row({}), row({ state: "US", list_name: "F", legal_effect: "on_law_list" })], rows, today)).toMatchObject({ headline: 1, law: 1, watchOnly: 0, federalOnly: 1 });
  });
});

describe("the words for a watch-list plant", () => {
  it("butterfly bush in California is on the watch list, not the invasive list", () => {
    const x = ca("Butterfly bush 3 Gal.");
    expect(x.rung).toBe("ADV");
    expect(chipWords(x)).toBe(WATCH);
    expect(entryWords(x.top!)).toBe(WATCH);
    expect(x.reason).toBe("It is on California's invasive plant watch list: at high risk of becoming invasive in California, but not invasive there now. That is advice, not a law.");
  });
  it("no plant that is only on the watch list is ever called invasive, and every other advice plant keeps its words", () => {
    const own = bundle.entries.filter((e) => e.state === "CA" && e.legal_effect === "advisory");
    const nameOf = new Map(bundle.taxa.map((t) => [t.usda_symbol, t.accepted_name]));
    let watch = 0;
    for (const sym of new Set(own.map((e) => e.usda_symbol))) {
      const x = ca(nameOf.get(sym)!);
      if (x.rung !== "ADV") continue;
      const only = x.entries.every((e) => e.watch);
      if (only) watch++;
      expect(chipWords(x), nameOf.get(sym)).toBe(only ? WATCH : "On California's invasive list (advice, not a law)");
      expect(/watch list/.test(x.reason), nameOf.get(sym)).toBe(only);
    }
    expect(watch).toBe(75); // 76 less Japanese dodder: the law lists name dodders as a group, so its card says "Depends on the variety"
    expect(ca("Cuscuta japonica").rung).toBe("VAR");
  });
  it("an invasive-list row leads a watch row", () => {
    const base = bundle.entries.find((e) => e.watch && e.usda_symbol === "BUDA2")!;
    const { watch: _w, ...plain } = base;
    const x = verdictFor("Buddleja davidii", "CA", { ...bundle, entries: [base, { ...plain, list_name: "Another council" }] }, index);
    expect(x.top?.watch).toBeUndefined();
    expect(chipWords(x)).toBe("On California's invasive list (advice, not a law)");
  });
  it("the extension's data file keeps the mark", () => {
    const back = expandBundle(JSON.parse(JSON.stringify(compactBundle(bundle, {})))).bundle;
    expect(back.entries.map((e) => !!e.watch)).toEqual(bundle.entries.map((e) => !!e.watch));
    expect(chipWords(verdictFor("Butterfly bush", "CA", back))).toBe(WATCH);
  });
});
