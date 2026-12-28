import { describe, expect, it } from "vitest";
import fs from "node:fs";
import data from "../data/audit-fixes.json";
import { loadBundle, loadIndex } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { hasUsdaPage, reportDraft, rowQuoteUrl } from "../lib/actions";
import { entryWords, isSeedOnly, missingWords } from "../lib/copy";
import { chipWords } from "../lib/dates";
import { verdictFor } from "../lib/verdict";
import type { Rung } from "../lib/schema";

// Job 030: the fixes in docs/SOURCE-AUDIT-FIXES.md. Each expectation was read off the list's own page.
const bundle = loadBundle();
const index = loadIndex();
const v = (name: string, st: string) => verdictFor(name, st, bundle, index, "2026-12-23");
const rowOf = (st: string, listedAs: string) => bundle.entries.filter((e) => e.state === st && e.listed_as === listedAs);

describe("wrong matches", () => {
  /** what a shopper types, the state, the answer */
  const CASES: [string, string, Rung][] = [
    // California's rule names only Cucumis melo var. dudaim.
    ["cantaloupe", "CA", "VAR"], ["Cucumis melo", "CA", "VAR"], ["dudaim melon", "CA", "LAW"], ["Cucumis melo var. dudaim", "CA", "LAW"],
    // South Carolina's list names only the Unshu (satsuma) orange.
    ["tangerine", "SC", "VAR"], ["Citrus reticulata", "SC", "VAR"], ["satsuma orange", "SC", "LAW"], ["Unshu orange", "SC", "LAW"],
    // Oregon and Wisconsin name only ribbon grass. Washington, Ohio and Maine print the whole species.
    ["reed canary grass", "OR", "VAR"], ["reed canary grass", "WI", "VAR"], ["Phalaris arundinacea", "OR", "VAR"],
    ["ribbon grass", "OR", "LAW"], ["Phalaris arundinacea var. picta", "WI", "LAW"], ["ribbongrass", "WI", "LAW"],
    ["reed canary grass", "WA", "LAW"], ["ribbon grass", "WA", "LAW"], ["reed canary grass", "OH", "BAN"], ["ribbon grass", "ME", "BAN"],
    // Virginia's rule names only wavyleaf basketgrass. New York and Pennsylvania print the whole species.
    ["wavyleaf basketgrass", "VA", "LAW"], ["Oplismenus hirtellus", "VA", "VAR"], ["wavyleaf basketgrass", "NY", "BAN"], ["wavyleaf basketgrass", "PA", "BAN"],
  ];
  it.each(CASES)("%s in %s is %s", (name, st, rung) => expect(v(name, st).rung).toBe(rung));

  it("Ohio, Pennsylvania and Minnesota councils name only the European kind of common reed", () => {
    for (const st of ["OH", "PA", "MN"]) {
      const rows = bundle.entries.filter((e) => e.state === st && e.legal_effect === "advisory" && /^Phragmites australis/.test(e.listed_as ?? ""));
      expect(rows.map((e) => e.usda_symbol)).toEqual(["PHAUA7"]);
      expect(rows[0].listed_as).toMatch(/(subsp\.|ssp|spp\.) australis$/);
      const native = v("Phragmites australis subsp. americanus", st);
      expect(["NL", "CT"]).toContain(native.rung);
    }
    const ca = rowOf("CA", "Phragmites australis subsp. altissimus")[0];
    expect(ca).toMatchObject({ variety_only: true, limits: ["Only this kind is listed: subspecies altissimus"] });
  });

  it("West Virginia's federal appendix and Maryland's doublefile viburnum say which kind is listed", () => {
    expect(rowOf("WV", "Prosopis reptans Bentham var. reptans")[0].variety_only).toBe(true);
    expect(rowOf("WV", "Mimosa pigra Linneaus var. pigra (catclaw mimosa)")[0].variety_only).toBe(true);
    expect(v("Viburnum plicatum", "MD").reason).toContain("only some kinds");
  });

  // 7 CFR 360.200 names Prosopis articulata. USDA files that name under velvet mesquite, a different tree that grows wild in Arizona.
  it("the federal law's Prosopis articulata is not velvet mesquite", () => {
    const states = ["US", "PA", "GA", "NC", "WV", "VT"];
    for (const st of states) {
      const rows = bundle.entries.filter((e) => e.state === st && e.listed_as?.startsWith("Prosopis articulata"));
      expect(rows.map((e) => e.usda_symbol), st).toEqual(["x-prosopis-articulata"]);
    }
    expect(bundle.entries.filter((e) => e.usda_symbol === "PRVE")).toEqual([]);
    for (const name of ["velvet mesquite", "Prosopis velutina", "Neltuma velutina", "Prosopis juliflora var. velutina", "Velvet Mesquite 15 Gal."]) {
      for (const st of ["AZ", "CA", "TX", "PA", "GA", "NC", "WV", "VT"]) {
        expect(v(name, st), `${name} ${st}`).toMatchObject({ name: "Prosopis velutina", rung: "NL" });
      }
    }
    for (const name of ["Prosopis articulata", "Prosopis juliflora var. articulata"]) {
      for (const st of ["AZ", "CA", "TX", "GA", "NC", "WV", "VT"]) expect(v(name, st), `${name} ${st}`).toMatchObject({ name: "Prosopis articulata", rung: "LAW" });
      expect(v(name, "PA").rung).toBe("BAN");
    }
    expect(v("mesquite", "TX").rung).toBe("VAR"); // the bare name still says only some kinds are listed
    expect(hasUsdaPage("x-prosopis-articulata")).toBe(false);
  });

  // USDA files Eucalyptus cladocalyx under Syzygium nervosum, a different tree. Cal-IPC lists the eucalyptus.
  it("sugargum is Eucalyptus cladocalyx, on California's watch list, and never Syzygium nervosum", () => {
    for (const name of ["sugargum", "Sugar gum", "Eucalyptus cladocalyx", "Sugargum 5 Gal."]) {
      const x = v(name, "CA");
      expect(x.name, name).toBe("Eucalyptus cladocalyx");
      expect(x.rung, name).toBe("ADV");
      expect(chipWords(x), name).toBe("On California's invasive plant watch list (advice, not a law)");
    }
    expect(hasUsdaPage(v("sugargum", "CA").usda_symbol!)).toBe(false);
    for (const name of ["Syzygium nervosum", "Cleistocalyx nitidus", "Daly River satinash"]) {
      expect(v(name, "CA").name, name).toBe("Syzygium nervosum");
      expect(v(name, "CA").rung, name).toBe("NL");
    }
    expect(rowOf("CA", "Eucalyptus cladocalyx")).toHaveLength(1);
  });

  // USDA files each of these names under a second plant too. The name has to answer for the plant the lists print.
  it.each([
    ["Prosopis juliflora", "PRJU3", "PRVE"], ["Salvinia auriculata", "SAAU", "SAMI7"], ["Silene latifolia", "SILA21", "SIVU"],
    ["Solanum nigrum", "SONI", "SOPT7"], ["Verbena bonariensis", "VEBO", "VEIN9"], ["Salix babylonica", "SABA", "SASE10"], ["Ipomoea triloba", "IPTR2", "IPBA2"],
  ])("%s is %s, never %s", (name, right, wrong) => {
    const states = new Set(bundle.entries.filter((e) => e.usda_symbol === right || e.usda_symbol === wrong).map((e) => e.state));
    expect(states.size).toBeGreaterThan(0);
    for (const st of [...states, "CA", "TX"]) expect(v(name, st).usda_symbol, st).toBe(right);
    const rows = bundle.entries.filter((e) => e.listed_as?.startsWith(name));
    expect(rows.length).toBeGreaterThan(0);
    for (const e of rows) expect(e.usda_symbol, `${e.state} ${e.list_name}`).toBe(right);
  });
  it("sweet potato is not on a law list by way of a morning glory", () => {
    for (const st of ["FL", "SC", "CA", "AZ"]) expect(v("Ipomoea batatas", st).rung, st).toBe("NL");
    for (const st of ["FL", "SC"]) expect(v("Ipomoea triloba", st).rung, st).toBe("LAW");
  });

  // Oregon prints hairy whitetop as Lepidium pubescens. USDA files that name under upright pepperweed, but Oregon's own profile gives USDA symbol CAPU6.
  it("Oregon's hairy whitetop is not upright pepperweed", () => {
    expect(rowOf("OR", "Lepidium pubescens").map((e) => e.usda_symbol)).toEqual(["CAPU6"]);
    for (const n of ["hairy whitetop", "Lepidium pubescens", "Cardaria pubescens", "Lepidium appelianum"]) {
      for (const st of ["OR", "CA"]) expect(v(n, st), `${n} ${st}`).toMatchObject({ usda_symbol: "CAPU6", rung: "LAW" });
    }
    for (const n of ["Lepidium strictum", "upright pepperweed"]) expect(v(n, "OR"), n).toMatchObject({ usda_symbol: "LEST2", rung: "NL" });
  });

  // Iowa prints Crown Vetch next to Coronilla L., the group it used to be filed in.
  it("Iowa's crown vetch is crown vetch", () => {
    for (const n of ["crown vetch", "Crownvetch", "Securigera varia", "Coronilla varia"]) expect(v(n, "IA"), n).toMatchObject({ usda_symbol: "SEVA4", rung: "ADV" });
    expect(rowOf("IA", "Coronilla L.").map((e) => e.usda_symbol)).toEqual(["SEVA4"]);
    expect(v("Coronilla valentina", "IA")).toMatchObject({ usda_symbol: "COVA4", rung: "NL" });
  });
  // Coronilla is still a group of garden plants, and crown vetch's old name. The bare group name is never read as the banned plant.
  it("a garden Coronilla is not called crown vetch", () => {
    for (const st of ["MN", "WI", "VA", "IA"]) {
      for (const n of ["Coronilla", "Coronilla 'Citrina'", "Coronilla 'Brockhill Blue' 1 gal", "Coronilla seeds", "Coronilla Citrina", "Coronilla glauca"]) expect(v(n, st).rung, `${n} ${st}`).toBe("CT");
      expect(v("Coronilla valentina 'Citrina'", st), st).toMatchObject({ usda_symbol: "COVA4", rung: "NL" });
      expect(v("Coronilla - Coronilla valentina", st).rung, st).not.toMatch(/LAW|BAN|ADV/);
      expect(["LAW", "BAN", "ADV"], st).toContain(v("Coronilla varia", st).rung);
    }
    expect(v("Coronilla", "WI").candidates?.map((c) => c.symbol).sort()).toEqual(["COVA4", "SEVA4"]);
  });

  it("Iowa's guide prints two names that don't belong together, so the native plants aren't flagged", () => {
    for (const n of ["Diervilla lonicera", "Euonymus occidentalis", "Senna lindheimeriana"]) expect(v(n, "IA").entries, n).toHaveLength(0);
  });
});

describe("plants the lists name that never reached the app", () => {
  const CASES: [string, string, Rung][] = [
    ["Lythrum salicaria", "PA", "BAN"], ["Lythrum virgatum", "PA", "BAN"], ["saltcedar", "ND", "LAW"], ["porcelain berry", "ME", "BAN"],
    ["porcelain berry", "NJ", "LAW"], ["Phyllostachys aurea", "NJ", "LAW"], ["Bohemian knotweed", "NH", "BAN"], ["Chinese yam", "VA", "LAW"],
    ["Carduus crispus", "WV", "LAW"], ["musk thistle", "WV", "LAW"], ["Japanese knotweed", "WV", "LAW"], ["Lonicera morrowii", "WV", "LAW"],
    ["Lythrum virgatum", "NE", "LAW"], ["giant knotweed", "NE", "LAW"], ["Alhagi maurorum", "NM", "LAW"], ["Passiflora mollissima", "HI", "LAW"],
    ["squarrose knapweed", "ID", "LAW"], ["Typha angustifolia", "WA", "LAW"], ["Hieracium pilosella", "WA", "LAW"], ["Carduus cinereus", "OR", "LAW"],
    ["Orobanche cumana", "WA", "LAW"], ["Volutaria tubuliflora", "NV", "LAW"], ["Dryopteris erythrosora", "GA", "ADV"],
  ];
  it.each(CASES)("%s in %s is %s", (name, st, rung) => expect(v(name, st).rung).toBe(rung));

  it("Washington's cattail row leaves out the native common cattail", () => {
    expect(v("Typha latifolia", "WA").entries).toHaveLength(0);
    expect(v("common cattail", "WA").rung).not.toBe("LAW");
  });
  it("Washington's hawkweed rows name nonnative kinds, so a native hawkweed is never flatly listed", () => {
    expect(["VAR", "NL", "CT"]).toContain(v("Hieracium albiflorum", "WA").rung);
  });
  it("seed-law rows still never flag a live plant", () => {
    expect(rowOf("MI", "Seteria faberii").every(isSeedOnly)).toBe(true);
    expect(v("giant foxtail", "MI").rung).toBe("NL");
    expect(v("tomato", "MI").rung).not.toBe("LAW");
  });
  it("every added row is in the app's data once, on its list, with the list's own link", () => {
    for (const a of data.add) for (const r of a.rows) {
      const hits = bundle.entries.filter((e) => e.state === a.state && e.list_name === a.list_name && e.usda_symbol === r.symbol && e.listed_as === r.listed_as);
      expect(hits, `${a.state} ${r.symbol} ${r.listed_as}`).toHaveLength(1);
    }
  });
});

describe("Wisconsin", () => {
  const IN = ["Japanese barberry", "Amur honeysuckle", "moneywort", "glossy buckthorn", "Amur cork tree", "lesser celandine", "giant knotweed", "Bohemian knotweed", "Japanese hops", "Dalmatian toadflax",
    "Sorghum halepense", "Leymus arenarius", "Glyceria maxima", "black swallow-wort", "wild chervil", "Epilobium hirsutum", "Torilis japonica", "Chinese yam", "Typha laxmannii", "Celastrus loeseneri"];
  it.each(IN)("%s was on the list before 2027, so it is listed", (name) => {
    const x = v(name, "WI");
    expect(["LAW", "VAR"]).toContain(x.rung);
    expect(x.top!.state).toBe("WI");
    expect(x.top!.legal_effect).toBe("on_law_list"); // no sale-ban words
  });
  it.each(["Callery pear", "Norway maple", "Miscanthus sinensis", "Ligustrum obtusifolium", "Ligustrum vulgare", "Gypsophila paniculata"])("%s starts Jan 1, 2027, so it isn't shown as listed today", (name) => {
    expect(v(name, "WI").entries.filter((e) => e.state === "WI")).toHaveLength(0);
  });
  it("says part of the list is missing, not that the list wasn't fetched", () => {
    const words = missingWords("WI", bundle.missing_lists!.WI[0]);
    expect(words).toMatch(/^I only have part of Wisconsin's invasive species rule: /);
    expect(words).toMatch(/41 plants/);
  });
  it("a missing list is explained in a shopper's words, never the data file's status words (job 701)", () => {
    const all = Object.entries(bundle.missing_lists!).flatMap(([st, rows]) => rows.map((m) => missingWords(st, m)));
    expect(all.length).toBeGreaterThan(10);
    for (const w of all) expect(w).not.toMatch(/roster|fetched|not loaded|\(\)/i);
    expect(missingWords("OR", bundle.missing_lists!.OR[0])).toBe("I don't have Oregon's invasive plant council list yet (the link to it was broken), so answers for Oregon leave it out.");
  });
  it("leaves golden moneywort out, as the rule does", () => expect(v("Lysimachia nummularia 'Aurea'", "WI").rung).not.toBe("LAW"));
  it("the bittersweet row ends Jan 1, 2027", () => expect(verdictFor("Celastrus loeseneri", "WI", bundle, index, "2027-01-02").rung).toBe("NL"));
});

describe("plants USDA has no page for", () => {
  it("get no USDA link and no USDA symbol in the report", () => {
    expect(hasUsdaPage("CYSC4")).toBe(true);
    expect(hasUsdaPage("x-carduus-cinereus")).toBe(false);
    const d = reportDraft(v("Carduus cinereus", "OR"));
    expect(d!.body).not.toMatch(/x-carduus|USDA symbol/);
  });
  it("every plant with an app-made id is marked x-, and every other id looks like a USDA symbol", () => {
    for (const t of bundle.taxa) expect(t.usda_symbol).toMatch(/^(?:x-[a-z-]+|[A-Z]{3,5}\d*)$/);
  });
});

describe("sources", () => {
  it("Texas quotes link to the page the quote is on, and the extension keeps that link", () => {
    const tx = bundle.entries.filter((e) => e.state === "TX" && e.sale_quote);
    expect(tx.length).toBe(32);
    for (const e of tx) expect(rowQuoteUrl(e)).toBe("https://www.law.cornell.edu/regulations/texas/4-Tex-Admin-Code-SS-19-300");
    const back = expandBundle(JSON.stringify(compactBundle(bundle, {}))).bundle;
    expect(back.entries.find((e) => e.state === "TX" && e.sale_quote)!.sale_quote_url).toBe(tx[0].sale_quote_url);
    const oh = bundle.entries.find((e) => e.state === "OH" && e.sale_quote)!;
    expect(rowQuoteUrl(oh)).toBe(oh.source_url);
  });
  it("Idaho's list has its date", () => expect(new Set(bundle.entries.filter((e) => e.state === "ID" && e.list_name.startsWith("Idaho IDAPA")).map((e) => e.as_of))).toEqual(new Set(["2022-03-15"])));
  it("Washington's four cordgrasses say the page doesn't name them", () => {
    for (const s of ["SPAN5", "SPDE2", "SPPA"]) expect(bundle.entries.find((e) => e.state === "WA" && e.usda_symbol === s && e.legal_effect === "advisory")!.limits!.join(" ")).toMatch(/four species/);
  });
});

describe("second read of the new rows", () => {
  it("a name several plants share never picks one of them", () => {
    for (const [name, st] of [["ginseng", "PA"], ["nightshade", "MI"], ["photinia", "PA"], ["Christmas berry", "PA"], ["wakame", "CA"], ["kingdevil", "OR"], ["king-devil", "OR"]]) expect(v(name, st).rung, name).toBe("CT");
    expect(v("Undaria pinnatifida", "CA").rung).not.toBe("CT");
    expect(v("Oriental photinia", "PA").usda_symbol).toBe("PHVI81");
  });
  it("monarch fern's name doesn't answer for the musk fern", () => {
    expect(v("Phymatosorus scolopendria", "FL").usda_symbol).not.toBe("PHGR61");
    expect(v("Phymatosorus grossus", "FL").rung).toBe("ADV");
  });
  it("Minnesota's nonnative water lilies leave the native ones out", () => {
    expect(v("Nymphaea odorata", "MN").rung).toBe("NL");
    expect(v("Nymphaea", "MN").rung).toBe("ADV");
  });
  it("Nebraska's giant knotweed row covers cultivars and hybrids, as the rule prints it", () => {
    expect(rowOf("NE", "Fallopia sachalinenis")[0].limits).toEqual(["The list says: Includes all cultivars and hybrids."]);
  });
  it("Indiana plants whose page cites a state rule are never called just advice", () => {
    const cited = bundle.entries.filter((e) => e.state === "IN" && (e.limits ?? []).some((l) => l.startsWith("The same page says:")));
    expect(cited.length).toBe(77);
    for (const e of cited) {
      expect(e.limits!.join(" "), e.usda_symbol).toMatch(/\bI(?:A)?C \d/);
      expect(entryWords(e)).toBe("On Indiana's invasive list (a state rule may apply)");
    }
    const tree = v("tree of heaven", "IN");
    expect(chipWords(tree)).toBe("On Indiana's invasive list (a state rule may apply)");
    expect(tree.reason).toBe("Indiana's invasive list names it. The list is advice, but the same page says a state rule covers this plant.");
    expect(v("Lespedeza bicolor", "IN").reason).toMatch(/That is advice, not a law/);
  });
  it("an Indiana group name says only some kinds are listed, and never 'not a law' when one of them cites a rule", () => {
    for (const name of ["honeysuckle", "Honeysuckle 'Major Wheeler'", "privet", "cattail", "thistle", "knotweed", "Lonicera", "Ligustrum", "Typha"]) {
      const x = v(name, "IN");
      if (x.rung === "CT") continue; // a name several groups share
      expect(x.rung, name).toBe("ADV");
      expect(chipWords(x), name).toBe("On Indiana's invasive list (a state rule may apply)");
      expect(x.reason, name).toMatch(/names only some kinds of .* a state rule covers at least one of them\./);
    }
    expect(v("honeysuckle", "IN").rung).toBe("ADV");
    expect(v("privet", "IN").rung).toBe("ADV");
    expect(v("Lonicera sempervirens", "IN").rung).toBe("NL");
  });
  it("no Indiana answer says 'not a law' above a row that cites a rule", () => {
    for (const t of bundle.taxa) {
      const x = v(t.accepted_name, "IN");
      if (x.entries.some((e) => (e.limits ?? []).some((l) => l.startsWith("The same page says:")))) expect(`${chipWords(x)} ${x.reason}`, t.accepted_name).not.toMatch(/not a law/);
    }
  });
});

it("the extension carries no zod (a value import from lib/schema.ts adds 460 KB of it)", () => {
  expect(fs.readFileSync("public/bad-seed-content.js", "utf8")).not.toMatch(/ZodError|invalid_type/);
});
