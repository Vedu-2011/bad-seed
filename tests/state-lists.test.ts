import { describe, expect, it } from "vitest";
import data from "../data/state-lists.json";
import { checkList, federalOnlyNotice } from "../lib/check";
import { loadBundle, loadIndex, loadStates, loadSwaps } from "../lib/data";
import { swapsFor } from "../lib/actions";
import { countStates, pickerStates } from "../lib/states";
import { coverageFor } from "../lib/stats";
import { rowsFor, verdictFor } from "../lib/verdict";
import { ListEntry, type Rung } from "../lib/schema";

// Job 080: official lists for states that only had the federal check (data/state-lists.json).
const bundle = loadBundle();
const index = loadIndex();
const v = (name: string, st: string) => verdictFor(name, st, bundle, index, "2026-12-23");
const ownRow = (name: string, st: string) => v(name, st).entries.find((e) => e.state === st);

/** state, listed plant, its answer, the printed line, the source's host, a plant that is on no list there */
const CASES: [string, string, Rung, string, string, string][] = [
  ["AR", "Lythrum salicaria", "BAN", "Purple Loosestrife (Lythrum salicaria)", "webftp.blr.arkansas.gov", "Echinacea purpurea"],
  ["CO", "Elaeagnus angustifolia", "LAW", "Russian-olive (Elaeagnus angustifolia)", "www.sos.state.co.us", "Echinacea purpurea"],
  ["DC", "Buddleja davidii", "ADV", "Butterfly Bush (Buddleja davidii)", "doee.dc.gov", "Echinacea purpurea"],
  ["KS", "Lespedeza cuneata", "LAW", "sericea lespedeza, Lespedeza cuneata", "sos.ks.gov", "Echinacea purpurea"],
  ["KY", "Rosa multiflora", "LAW", "Multiflora rose", "apps.legislature.ky.gov", "Echinacea purpurea"],
  ["LA", "Pistia stratiotes", "LAW", "Pistia stratiotes (water lettuce)", "www.doa.la.gov", "Echinacea purpurea"],
];

describe("each added state", () => {
  it.each(CASES)("%s: %s is %s with its printed line and source; an unlisted plant is not flagged", (st, plant, rung, line, host, unlisted) => {
    const x = v(plant, st);
    expect(x.rung).toBe(rung);
    expect(x.top).toMatchObject({ state: st, listed_as: line });
    expect(new URL(x.top!.source_url).hostname).toBe(host);
    const no = v(unlisted, st);
    expect(no.rung).toBe("NL");
    expect(no.entries).toHaveLength(0);
  });

  it("every row in the data file flags its plant in its state, with the list's own effect", () => {
    for (const list of data.lists) for (const row of list.rows) {
      if ("no_usda" in row && row.no_usda) continue;
      const hit = bundle.entries.filter((e) => e.state === list.state && e.list_name === list.list_name && e.listed_as === row.listed_as);
      expect(hit.length, `${list.state} ${row.listed_as}`).toBeGreaterThan(0);
      for (const e of hit) expect(ListEntry.parse(e).legal_effect).toBe(list.legal_effect);
    }
  });
});

describe("the words fit what each list says", () => {
  it("AR quotes its own sale line; no other added list claims a sale ban", () => {
    const ar = v("Water hyacinth", "AR");
    expect(ar.reason).toContain("No plant, seed, or any reproductive structure may be sold or utilized in plantings in Arkansas");
    for (const st of ["CO", "DC", "KS", "KY", "LA"]) expect(bundle.entries.some((e) => e.state === st && e.legal_effect === "sale_ban")).toBe(false);
  });
  it("KY says the law is about roadsides and LA says it is about bringing the plant in", () => {
    expect(ownRow("Lonicera maackii", "KY")!.limits!.join(" ")).toMatch(/roadsides.*no line that stops sales/);
    expect(ownRow("Eichhornia azurea", "LA")!.limits!.join(" ")).toMatch(/into Louisiana.*without a state permit/);
  });
  it("KY uses the date and page of the rule that added a weed, and drops giant foxtail", () => {
    expect(ownRow("Dipsacus laciniatus", "KY")).toMatchObject({ as_of: "2022-01-25", source_url: "https://apps.legislature.ky.gov/law/kar/titles/603/003/100/" });
    expect(v("Setaria faberi", "KY").rung).toBe("NL");
  });
  it("DC flags bush honeysuckles but not the native vine ones", () => {
    expect(v("Lonicera maackii", "DC").rung).toBe("ADV");
    expect(v("Lonicera sempervirens", "DC").entries.filter((e) => e.state === "DC")).toHaveLength(0);
  });
  it("LA's whole-group rows cover their species", () => {
    expect(v("Casuarina equisetifolia", "LA").rung).toBe("LAW");
    expect(v("Salvinia molesta", "LA").rung).toBe("LAW");
  });
  it("AR's nursery inspection weeds are left out, so an onion or a morning glory is not flagged", () => {
    for (const p of ["Allium cepa", "Ipomoea tricolor"]) expect(v(p, "AR").entries.filter((e) => e.state === "AR")).toHaveLength(0);
  });
});

describe("states that still get the federal list only", () => {
  it("are exactly the ones the data file says I couldn't load", () => {
    const left = pickerStates(loadStates()).filter(([, l]) => /federal list only/.test(l)).map(([s]) => s).sort();
    expect(left).toEqual(data.not_loaded.map((n) => n.state).sort());
  });
  it.each(data.not_loaded.map((n) => n.state))("%s flags nothing from its own list and says so", (st) => {
    const r = checkList("Scotch broom", st);
    expect(r.notice).toMatch(/only checks the federal noxious weed list/);
    expect(bundle.entries.some((e) => e.state === st)).toBe(false);
  });
  it("a state with seed-law rows only would say its lists never flag a live plant", () => {
    expect(federalOnlyNotice("Kentucky", true)).toMatch(/only cover weed seed in seed sold for planting/);
    expect(federalOnlyNotice("Arizona", false)).toMatch(/loaded yet/);
  });
});

it("swaps in the added states never suggest a plant on that state's lists", () => {
  for (const { state } of data.lists) {
    const listed = new Set(rowsFor(bundle, state).map((e) => e.usda_symbol));
    const withSwaps = Object.keys(loadSwaps()[state] ?? {}); // plants without a swap list have nothing to check
    expect(withSwaps.length, state).toBeGreaterThan(0);
    for (const sym of withSwaps) {
      const name = index.bySymbol.get(sym)!.accepted_name;
      for (const s of swapsFor(v(name, state), loadSwaps()[state], index.bySymbol, listed)) expect(listed.has(s.symbol), `${state} ${name} → ${s.symbol}`).toBe(false);
    }
  }
});

it("a common name printed on the list finds that plant, not another one", () => {
  for (const [typed, state, name, rung] of [
    ["Rooting water hyacinth", "LA", "Eichhornia azurea", "LAW"], ["Giant sensitive fern", "LA", "Aeschynomene", "VAR"],
    ["Chinese clematis", "CO", "Clematis orientalis", "LAW"], ["Wild caraway", "CO", "Carum carvi", "LAW"],
    ["bur ragweed", "KS", "Ambrosia grayi", "LAW"], ["Common daylily", "DC", "Hemerocallis fulva", "ADV"],
    ["Spanish bluebells", "DC", "Hyacinthoides hispanica", "ADV"],
  ]) {
    const x = verdictFor(typed, state, bundle, index);
    expect([typed, x.name, x.rung]).toEqual([typed, name, rung]);
  }
});

it("the coverage table counts each state's own lists, and D.C. is never called a state", () => {
  const rows = Object.fromEntries(coverageFor(bundle, "2026-12-23").map((c) => [c.code, c]));
  expect(Object.keys(rows)).toHaveLength(51);
  expect(Object.values(rows).filter((c) => c.law + c.advice === 0).map((c) => c.code)).toEqual(data.not_loaded.map((n) => n.state));
  expect(rows.DC).toMatchObject({ law: 0, advice: 1 });
  expect(rows.KY).toMatchObject({ law: 1, advice: 0 }); // its seed law isn't counted
  expect(rows.CA).toMatchObject({ advice: 2, plants: 517 });
  expect(countStates(loadStates())).toBe("48 states and Washington, D.C.");
});
