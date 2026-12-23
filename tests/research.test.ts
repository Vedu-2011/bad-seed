import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { computeStats, counts, FENNEL_NOTE, NY_REGULATED, OREGON_SEED_NOTE, PA_SEED_NOTE, parseCsv, plantSpan, sellerSpan, publicRow, toCsv, publicName, PUBLIC_COLUMNS, type Method, type Row } from "../lib/research";

const dir = join(__dirname, "../data/research");
const file = (f: string) => readFileSync(join(dir, f), "utf8");
const listings = parseCsv(file("listings.csv"));
const lists = parseCsv(file("state-lists.csv"));
const method: Method = JSON.parse(file("method.json"));

const row = (over: Row = {}): Row => ({
  row_id: "MN-001", state: "MN", list_entry: "Test plant – Plantus testus L.", list_kind: "Restricted", list_source_url: "https://example.org/list",
  list_name: "Plantus testus", scientific_name_matched: "Plantus testus 'Only Here'", match_confidence: "exact name", seller: "Made-up Nursery",
  listing_url: "https://shop.example/p", listing_title: "Only Here Plant", date_checked_pt: "2026-12-23", price_shown: "$6.00", available_when_checked: "yes",
  ships_to_state: "yes", ships_to_state_evidence: "Made-up Nursery ships to MN", evidence_type: "names_state", evidence_url: "https://shop.example/ship",
  cant_tell: "false", saved_page: "pages/x", notes: "Made-up Nursery told me. Cultivar the state list exempts.", ...over,
});
const list: Row[] = ["Plantus testus", "Plantus alter", "Plantus tertius"].map((n) => ({ state: "MN", list_name: n, list_common: n, list_kind: "Restricted" }));
const m: Method = { read_date_pt: "2026-12-23", sellers_checked: 5, sellers_skipped: {}, product_addresses_read: 10, seconds_between_requests: 6 };

describe("the counting rule", () => {
  it("counts an exact name or listed synonym with confirmed shipping and stock", () => {
    expect(counts(row())).toBe(true);
    expect(counts(row({ match_confidence: "exact synonym" }))).toBe(true);
  });
  it.each([
    ["a common name only", { match_confidence: "other" }],
    ["a seller that does not ship there", { ships_to_state: "no", evidence_type: "excludes_state" }],
    ["shipping I can't confirm", { ships_to_state: "cant_tell", cant_tell: "true", evidence_type: "us_general" }],
    ["general U.S. text even if a row says yes", { evidence_type: "us_general" }],
    ["a sold-out listing", { available_when_checked: "no" }],
    ["unclear stock", { available_when_checked: "unclear" }],
  ])("leaves out %s", (_, over) => expect(counts(row(over as Row))).toBe(false));
});

describe("computeStats", () => {
  it("counts plants and sellers once each, over the state's own list", () => {
    const s = computeStats([row(), row({ row_id: "MN-002" }), row({ row_id: "MN-003", list_name: "Plantus alter", seller: "Other" }), row({ row_id: "MN-004", list_name: "Plantus tertius", available_when_checked: "no" })], list, m).states[0];
    expect([s.plants_counted, s.listed_plants, s.sellers_counted, s.rows_counted, s.if_sold_out_counted]).toEqual([2, 3, 2, 3, 3]);
    expect(s.headline).toBe("2 of 3 Minnesota-listed plants found for sale with shipping to Minnesota from 2 sellers, out of 5 I checked.");
  });
  it("keeps plants with no sale rule out of the headline and shows them apart", () => {
    const only = "Noxious weed list only, Class C (no sale rule found)";
    const wa = [...list.map((l) => ({ ...l, state: "WA", list_kind: "Quarantine" })), { state: "WA", list_name: "Plantus weedus", list_common: "weed", list_kind: only }];
    const s = computeStats([row({ state: "WA", list_kind: "Quarantine" }), row({ row_id: "WA-002", state: "WA", list_name: "Plantus weedus", list_kind: only, seller: "Other" })], wa, m).states[0];
    expect([s.plants_counted, s.listed_plants, s.sellers_counted, s.rows_counted, s.listing_rows]).toEqual([1, 3, 1, 1, 2]);
    expect(s.weed_list_only).toMatchObject({ listed_plants: 1, rows_counted: 1, sellers_counted: 1 });
    expect(s.rows_by_outcome).toMatchObject({ counted: 1, on_weed_list_only: 1 });
    expect(s.headline).toContain("1 of 3 plants on Washington's quarantine list");
  });
  it("refuses a row whose list section or state doesn't match the list file", () => {
    expect(() => computeStats([row({ list_kind: "Other section" })], list, m)).toThrow(/not on the MN list/);
    expect(() => computeStats([row({ state: "OR" })], list, m)).toThrow(/no list for OR/);
  });
  it("refuses a plant that is not on the list, and repeated ids", () => {
    expect(() => computeStats([row({ list_name: "Nope" })], list, m)).toThrow(/not on the MN list/);
    expect(() => computeStats([row(), row()], list, m)).toThrow(/Repeated/);
  });
});

describe("ranges for Oregon and Washington", () => {
  const in_ = (state: string) => list.map((l) => ({ ...l, state }));
  const stat = (state: string, rows: Row[]) => computeStats(rows.map((r, i) => ({ ...r, state, row_id: `${state}-${i}` })), in_(state), m).states[0];
  it("Oregon: takes out plants sold only as tree or shrub seed, and says why", () => {
    const s = stat("OR", [row({ notes: OREGON_SEED_NOTE }), row({ list_name: "Plantus alter", notes: OREGON_SEED_NOTE }), row({ list_name: "Plantus tertius", seller: "Other" })]);
    expect(s.open_question).toMatchObject({ plants_low: 1, sellers_low: 1, plants: ["Plantus alter", "Plantus testus"] });
    expect(s.headline).toBe("1 to 3 of 3 Oregon-listed plants found for sale with shipping to Oregon from 1 to 2 sellers, out of 5 I checked.");
    expect(s.open_question!.caveat).toBe('2 of the 3 are sold as tree or shrub seed. Oregon\'s rule exempts "agricultural seed" (defined in ORS 633.511). If the state reads that to cover them, the count is 1.');
  });
  it("Washington: takes out the fennel", () => {
    const s = stat("WA", [row({ notes: FENNEL_NOTE }), row({ list_name: "Plantus alter" })]);
    expect([plantSpan(s), sellerSpan(s)]).toEqual(["1 to 2", "1"]);
    expect(s.open_question!.caveat).toBe("1 of the 2 is Plantus testus, sold as seed for its leaves or for microgreens. The only fennel Washington's rule exempts is the bulbing kind. The microgreen pages don't say which kind theirs is. If the state exempts all of it, the count is 1.");
  });
  it("Pennsylvania: takes out a plant whose only counted listing is seed", () => {
    const s = stat("PA", [row({ notes: PA_SEED_NOTE }), row({ list_name: "Plantus alter", seller: "Other" })]);
    expect([plantSpan(s), sellerSpan(s)]).toEqual(["1 to 2", "1 to 2"]);
    expect(s.open_question!.caveat).toMatch(/^1 of the 2, Plantus testus, is in the count only because of seed\. .*7 Pa\. Code Chapter 111.* the count is 1\.$/);
  });
  it("a state with rows but nothing counted says zero", () => {
    const s = stat("MI", [row({ available_when_checked: "no" })]);
    expect([s.plants_counted, s.sellers_counted, s.fewest_without_one_seller, s.open_question]).toEqual([0, 0, 0, undefined]);
    expect(s.headline).toBe("0 of 3 Michigan-listed plants found for sale with shipping to Michigan from 0 sellers, out of 5 I checked.");
  });
  it("keeps a plant that also has a listing outside the question, so there is no range", () => {
    const s = stat("OR", [row({ notes: OREGON_SEED_NOTE }), row({ seller: "Other" })]);
    expect(s.open_question).toBeUndefined();
    expect(s.headline).toMatch(/^1 of 3 .* from 2 sellers/);
  });
  it("gives no range to a state without a question", () => expect(stat("MN", [row({ notes: OREGON_SEED_NOTE + FENNEL_NOTE })]).open_question).toBeUndefined());
});

describe("csv", () => {
  it("round-trips commas, quotes and line breaks", () => {
    const rows = [{ a: 'say "hi", ok', b: "two\nlines" }, { a: "", b: "x" }];
    expect(parseCsv(toCsv(rows, ["a", "b"]))).toEqual(rows);
  });
  it("stops on a short line", () => expect(() => parseCsv("a,b\n1\n")).toThrow(/line 2/));
});

describe("the anonymous copy", () => {
  const key = new Map([["Made-up Nursery", "Seller 07"]]);
  it("drops the seller's name, links, quote, cultivar and unknown notes", () => {
    const r = publicRow(row(), key, false);
    expect(Object.keys(r)).toEqual([...PUBLIC_COLUMNS]);
    expect(JSON.stringify(r)).not.toMatch(/Made-up|shop\.example|Only Here/);
    expect([r.seller, r.scientific_name_matched, r.notes]).toEqual(["Seller 07", "Plantus testus", "Cultivar the state list exempts."]);
  });
  it("keeps them with the one flag", () => expect(publicRow(row(), key, true)).toMatchObject({ seller: "Made-up Nursery", listing_url: "https://shop.example/p" }));
  it("stops if a seller has no number", () => expect(() => publicRow(row({ seller: "New" }), key, false)).toThrow(/pseudonym/));
  it("prints the known plant name, never the page's own text", () => {
    expect(publicName("Plantus testus f. mispeltt 'Rare One'", ["Plantus testus"])).toBe("Plantus testus");
    expect(publicName("Plantus testus var. Shopname", ["Plantus testus", "Alter nomen"])).toBe("Plantus testus");
    expect(publicName("Alter  Nomen", ["Plantus testus", "Alter nomen"])).toBe("Alter nomen");
    expect(publicName("Genus species 'X'", ["Genus spp."])).toBe("Genus species");
    expect(publicName("Plantus testus subsp. alter", ["Plantus testus", "Plantus testus ssp. alter"])).toBe("Plantus testus ssp. alter");
    expect(publicName("", ["Plantus testus"])).toBe("");
  });
  it("orders rows by seller number inside each plant, so the order says nothing about names", () => {
    for (let i = 1; i < listings.length; i++) {
      const [a, b] = [listings[i - 1], listings[i]];
      if (a.state === b.state && a.list_name === b.list_name) expect(a.seller <= b.seller, b.row_id).toBe(true);
    }
  });
});

describe("the published files", () => {
  const stats = JSON.parse(file("stats.json"));
  it("stats.json is what the script computes today", () => expect(stats).toEqual(JSON.parse(JSON.stringify(computeStats(listings, lists, method)))));
  it("covers all eight states, and every listed entry is in one count or the other", () => {
    expect(stats.states.map((s: { state: string }) => s.state)).toEqual(["MN", "CA", "OR", "WA", "WI", "MI", "NY", "PA"]);
    for (const s of stats.states) {
      expect(s.listing_rows, s.state).toBeGreaterThan(0);
      expect(s.listed_plants + (s.weed_list_only?.listed_plants ?? 0)).toBe(lists.filter((l) => l.state === s.state).length);
      for (const p of s.plants) expect(p.list_kind).not.toMatch(/no sale rule/);
    }
  });
  it("leads with firm counts for Minnesota and California, then ranges for Oregon and Washington", () => {
    const [mn, ca, or, wa] = stats.states;
    expect([mn, ca, or, wa].map(plantSpan)).toEqual(["6", "3", "1 to 3", "3 to 4"]);
    expect([mn, ca, or, wa].map(sellerSpan)).toEqual(["4", "2", "1 to 2", "3 to 4"]);
    expect([mn.open_question, ca.open_question]).toEqual([undefined, undefined]);
    expect(or.open_question.plants).toEqual(["Ailanthus altissima", "Cytisus scoparius"]);
    expect(wa.open_question.plants).toEqual(["Foeniculum vulgare"]);
    for (const s of stats.states) expect(s.headline.startsWith(`${plantSpan(s)} of ${s.listed_plants} `), s.state).toBe(true);
  });
  it("the four states added last: a zero for Michigan, and a range only for Pennsylvania", () => {
    const [wi, mi, ny, pa] = stats.states.slice(4);
    expect([wi, mi, ny, pa].map(plantSpan)).toEqual(["14", "0", "6", "4 to 5"]);
    expect([wi, mi, ny, pa].map(sellerSpan)).toEqual(["9", "0", "5", "2 to 3"]);
    expect([wi, mi, ny].map((s) => s.open_question)).toEqual([undefined, undefined, undefined]);
    expect(pa.open_question.plants).toEqual(["Ailanthus altissima"]);
    expect(ny.plants_counted_by_kind[NY_REGULATED] + ny.plants_counted_by_kind.Prohibited).toBe(ny.plants_counted);
    for (const r of listings.filter((r) => r.state !== "PA")) expect(r.notes, r.row_id).not.toContain(PA_SEED_NOTE);
  });
  it("each state's outcomes add up to its rows", () => {
    for (const s of stats.states) expect(Object.values(s.rows_by_outcome as Record<string, number>).reduce((a, b) => a + b, 0)).toBe(s.listing_rows);
  });
  it("cant_tell agrees with the shipping column on every row", () => {
    for (const r of listings) expect(r.cant_tell, r.row_id).toBe(String(r.ships_to_state === "cant_tell"));
  });
  it("every counted row prints a scientific name", () => {
    for (const r of listings.filter(counts)) expect(r.scientific_name_matched, r.row_id).not.toBe("");
  });
  it("gives no seller name or link while the copy is anonymous", () => {
    if (stats.seller_names === "named") return;
    for (const r of listings) {
      expect(r.seller).toMatch(/^Seller \d{2}$/);
      const { list_source_url, ...rest } = r;
      expect(new URL(list_source_url).hostname).toMatch(/\.gov$|\.state\.or\.us$/);
      expect(Object.values(rest).join(" "), r.row_id).not.toMatch(/https?:|www\.|\.com\b/);
    }
  });
  it("never uses the word illegal", () => expect(file("listings.csv") + file("stats.json")).not.toMatch(/illegal/i));
});
