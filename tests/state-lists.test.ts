import { describe, expect, it } from "vitest";
import data from "../data/state-lists.json";
import { checkList, federalOnlyNotice } from "../lib/check";
import { loadBundle, loadIndex, loadStates, loadSwaps } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { countStates, pickerStates, stateEnd } from "../lib/states";
import { coverageFor } from "../lib/stats";
import { verdictFor } from "../lib/verdict";
import { ListEntry, type Rung } from "../lib/schema";

// Job 080: official lists for states that only had the federal check (data/state-lists.json).
const bundle = loadBundle();
const index = loadIndex();
const v = (name: string, st: string) => verdictFor(name, st, bundle, index, "2026-12-23");
const ownRow = (name: string, st: string) => v(name, st).entries.find((e) => e.state === st);

const RUNG_OF: Record<string, Rung> = { sale_ban: "BAN", on_law_list: "LAW", regulated: "REG", advisory: "ADV" };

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

  it("every row in the data file flags its own plant when I check it, with the list's own effect", () => {
    for (const list of data.lists) for (const row of list.rows) {
      if ("no_usda" in row && row.no_usda) continue;
      const at = `${list.state} ${row.name}`;
      const x = v(row.name, list.state);
      const own = x.entries.find((e) => e.list_name === list.list_name && e.listed_as === row.listed_as);
      expect(own, at).toBeDefined();
      expect(ListEntry.parse(own).legal_effect, at).toBe(list.legal_effect);
      // The federal list or a sale ban may outrank this row; nothing may make the plant look clean.
      expect(["BAN", "LAW", "VAR", "REG", "ADV"], `${at} ${x.rung}`).toContain(x.rung);
      if (x.top?.list_name === list.list_name) expect(x.rung, at).toBe((("one_kind" in row && row.one_kind) || ("some_kinds" in row && row.some_kinds)) && list.legal_effect !== "advisory" ? "VAR" : RUNG_OF[list.legal_effect]);
    }
  });
});

describe("the words fit what each list says", () => {
  it("AR quotes its own sale line; the lists with no sale line never claim a sale ban", () => {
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
  it("AR's nuisance weeds are flagged as law, with no sale ban claimed; garden onions are not", () => {
    for (const p of ["Johnson grass", "Convolvulus arvensis", "Ipomoea tricolor", "Cirsium arvense", "Allium vineale"]) {
      const x = v(p, "AR");
      expect([p, x.rung]).toEqual([p, "LAW"]);
      expect(x.top!.limits!.join(" ")).toMatch(/public nuisance weed.*no line that stops sales/);
    }
    for (const p of ["Allium cepa", "Allium sativum", "Allium schoenoprasum var. sibiricum"]) expect([p, v(p, "AR").rung]).toEqual([p, "NL"]);
    // The rule's group is wider than its words, so these depend and never look clean.
    for (const p of ["Allium cernuum", "Allium tricoccum", "Ipomoea batatas", "Cnicus benedictus", "Centaurea solstitialis", "Echinops ritro"]) expect([p, v(p, "AR").rung]).toEqual([p, "VAR"]);
    expect(v("Oryza sativa", "AR").rung).toBe("VAR"); // the rule names red rice only
  });
  it("all 35 weeds Arkansas prints are loaded, word for word", () => {
    const PRINTED = [
      "Field bindweed (Convolvulus arvensis)",
      "Nut grass (Cyperus rotundus)",
      "Wild onion and/or wild garlic (Allium spp.)",
      "Johnson grass (Sorghum halepense)",
      "Dodder (Cuscuta spp.)",
      "Bermudagrass (Cynodon dactylon)",
      "Cheat or chess (Bromus secalinus) and/or (Bromus commutatus)",
      "Darnel (Lolium temulentum)",
      "Corncockle (Agrostemma githago)",
      "Horsenettle (Solanum carolinense)",
      "Purple nightshade (Solanum elaeagnifolium)",
      "Buckhorn plantain (Plantago lanceolata)",
      "Bracted plantain (Plantago aristata)",
      "Rumex spp.",
      "Blueweed (Helianthus ciliaris)",
      "Morning glory (Ipomoea spp.)",
      "Hedge bindweed (Calystegia sepium)",
      "Red rice (Oryza sativa var.)",
      "Curly indigo (Aeschynomene indica)",
      "Tall indigo or coffee bean (Sesbania exaltata)",
      "Giant foxtail (Setaria faberi)",
      "Witchweed (Striga spp.)",
      "Crotalaria (Crotalaria spp.)",
      "Cocklebur (Xanthium spp.)",
      "Moonflower (Calonyction muricatum)",
      "Alligatorweed (Alternanthera spp.)",
      "Balloonvine (Cardiospermum halicacabum)",
      "Itchgrass (Rottboellia exaltata)",
      "Thistle (Carduus, Cirsium, Onopordum, Silybum, Scolymus, Salsola, and other genera)",
      "Serrated tussock (Nassella trichotoma)",
      "Purple loosestrife (Lythrum salicaria)",
      "Barnyard grass (Echinochloa crusgalli)",
      "Water hyacinth (Eichhornia crassipes, E. azurea)",
      "Japanese blood grass (Imperata cylindrica)",
      "Tropical soda apple (Solanum viarum)",
    ];
    const loaded = new Set(bundle.entries.filter((e) => e.list_name === "Arkansas 2 CAR § 50-101(d) Noxious Weeds").map((e) => e.listed_as));
    expect([...loaded].sort()).toEqual([...PRINTED].sort());
  });
  it("the extension gets the same answer for plants a group row leaves out", () => {
    const ext = expandBundle(JSON.stringify(compactBundle(bundle, {}))).bundle;
    for (const [p, rung] of [["Allium cepa", "NL"], ["Allium cernuum", "VAR"], ["Ipomoea batatas", "VAR"], ["Ipomoea tricolor", "LAW"]]) expect([p, verdictFor(p, "AR", ext, index, "2026-12-23").rung]).toEqual([p, rung]);
  });
  it("a sentence that ends in D.C. has one period", () => {
    expect([stateEnd("DC"), stateEnd("AR")]).toEqual(["Washington, D.C.", "Arkansas."]);
    for (const p of ["Echinacea purpurea", "bur ragweed"]) expect(v(p, "DC").reason).toMatch(/Washington, D\.C\.(?!\.)/);
  });
  it("a plant on both AR lists keeps the sale ban on top", () => {
    const x = v("Lythrum salicaria", "AR");
    expect(x.rung).toBe("BAN");
    expect(x.entries.filter((e) => e.state === "AR")).toHaveLength(2);
  });
  it("CO names wild proso millet, not every proso millet", () => {
    expect(v("Proso millet", "CO").rung).toBe("VAR");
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
  for (const state of new Set(data.lists.map((l) => l.state))) {
    // The raw swap data, before the app filters it. The verdict also counts whole-group rows (Cirsium spp.).
    const offered = new Set(Object.values(loadSwaps()[state] ?? {}).flat());
    expect(offered.size, state).toBeGreaterThan(0);
    for (const sym of offered) {
      const name = index.bySymbol.get(sym)!.accepted_name;
      expect([state, name, v(name, state).rung]).toEqual([state, name, "NL"]);
    }
  }
});

it("a common name printed on the list finds that plant, not another one", () => {
  for (const [typed, state, name, rung] of [
    ["Rooting water hyacinth", "LA", "Eichhornia azurea", "LAW"], ["Giant sensitive fern", "LA", "Aeschynomene", "VAR"],
    ["Chinese clematis", "CO", "Clematis orientalis", "LAW"], ["Wild caraway", "CO", "Carum carvi", "LAW"],
    ["Rhaponticum repens", "KS", "Acroptilon repens", "LAW"], ["Fallopia x bohemicum", "CO", "Polygonum ×bohemicum", "LAW"], ["Common daylily", "DC", "Hemerocallis fulva", "ADV"],
    ["Spanish bluebells", "DC", "Hyacinthoides hispanica", "ADV"],
  ]) {
    const x = verdictFor(typed, state, bundle, index);
    expect([typed, x.name, x.rung]).toEqual([typed, name, rung]);
  }
});

it("bur ragweed names two plants, so I never guess; WY lists the other one", () => {
  for (const st of ["KS", "WY"]) expect(v("bur ragweed", st).rung).toBe("CT");
  expect(v("Ambrosia grayi", "KS").rung).toBe("LAW");
  expect(v("Ambrosia tomentosa", "WY").rung).toBe("LAW");
});

it("the coverage table counts each state's own lists, and D.C. is never called a state", () => {
  const rows = Object.fromEntries(coverageFor(bundle, "2026-12-23").map((c) => [c.code, c]));
  expect(Object.keys(rows)).toHaveLength(51);
  expect(Object.values(rows).filter((c) => c.law + c.advice === 0).map((c) => c.code)).toEqual(data.not_loaded.map((n) => n.state));
  expect(rows.DC).toMatchObject({ name: "Washington, D.C.", law: 0, advice: 1 });
  expect(rows.AR).toMatchObject({ law: 2, advice: 0 });
  expect(rows.KY).toMatchObject({ law: 1, advice: 0 }); // its seed law isn't counted
  expect(rows.CA).toMatchObject({ advice: 2, plants: 533 });
  expect(countStates(loadStates())).toBe("48 states and Washington, D.C.");
});
