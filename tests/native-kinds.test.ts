import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { fixCart } from "../lib/actions";
import { loadBundle, loadIndex } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, matchName, extensionNames, type NameOnly } from "../lib/match";
import NATIVE_KINDS from "../lib/native-kinds.json";
import { readPage } from "../lib/pagename";
import { isSeedOnly } from "../lib/copy";
import { stillListed } from "../lib/dates";
import { STATE_NAMES } from "../lib/states";
import { verdictFor } from "../lib/verdict";
import { shop } from "./shop-names";

// ck2 085: a page titled "Common Native Reed", botanical name "Phragmites australis subsp. americanus", read as the banned species.
const bundle = loadBundle();
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const ext = expandBundle(JSON.stringify(compactBundle({ ...bundle, ...extensionNames(bundle, other, shop) }, {}))).bundle;
const both = [["site", bundle, loadIndex()], ["extension", ext, indexFor(ext)]] as const;
const STATES = Object.keys(STATE_NAMES);
const FLAGGED = ["BAN", "LAW", "VAR", "REG", "ADV"];

describe.each(both)("%s: a native kind of a listed species", (_where, b, index) => {
  const v = (name: string, st: string) => verdictFor(name, st, b, index, "2026-12-23");

  it("the native reed's shop page is never flagged, in any state", () => {
    const read = readPage({ jsonLd: [], ogTitle: "Common Native Reed", h1: "Common Native Reed", labelled: "Phragmites australis subsp. americanus" }, index)!;
    const names = [read.name, "Phragmites australis subsp. americanus", "Common Native Reed (Phragmites australis subsp. americanus)"];
    for (const st of STATES) for (const n of names) expect(["CT", "NL"], `${st} ${n}`).toContain(v(n, st).rung);
    for (const st of ["NY", "CT", "ME"]) {
      const x = v("Phragmites australis subsp. americanus", st);
      expect(x).toMatchObject({ rung: "CT", usda_symbol: "PHAUA6", entries: [], top: null });
      expect(x.reason).toContain("is native in the lower 48 states");
      expect(x.links?.length).toBeGreaterThan(0);
    }
  });

  it.each(["Phragmites australis ssp. americanus", "Phragmites australis ssp americanus", "Phragmites australis americanus", "American common reed"])("%s is the same plant", (name) => {
    expect(v(name, "NY")).toMatchObject({ rung: "CT", usda_symbol: "PHAUA6" });
  });

  it("the listed reed is still flagged, by species, by its own kind and with a cultivar", () => {
    for (const n of ["Phragmites australis", "Phragmites australis subsp. australis", "Phragmites australis 'Variegatus'", "Common reed"]) expect(v(n, "NY").rung, n).toBe("BAN");
  });

  it("a kind the data doesn't have is Can't tell, not its species", () => {
    for (const n of ["Phragmites australis var. madeupus", "Phragmites australis subsp. madeupus", "Pueraria montana var. madeupa"]) {
      const x = v(n, "NY");
      expect(x, n).toMatchObject({ rung: "CT", usda_symbol: null });
      expect(x.reason).toContain("isn't a kind of it in my data");
    }
  });

  it.each([
    "Phragmites australis (Cav.) Trin. ex Steud. subsp. americanus Saltonst.", "Phragmites australis subspecies americanus",
    "Phragmites australis (native) subsp. americanus", "PHRAGMITES AUSTRALIS SUBSP. AMERICANUS",
  ])("%s is still the native reed", (name) => {
    expect(v(name, "NY")).toMatchObject({ rung: "CT", usda_symbol: "PHAUA6" });
  });

  it.each([
    ["CT", "Polygonum sachalinense F. Schmidt ex."], ["NH", "Reynoutria sachalinensis (F. Schmidt ex Maxim.) Nakai"],
    ["AK", "Fallopia sachalinensis (F. Schmidt ex Maxim.) Ronse Decr."], ["AK", "Taraxacum officinale F.H. Wigg."],
    ["VT", "Hydrilla verticillata (L. f.) Royle"],
  ])("%s: an author's initial in %s is not a form", (st, name) => {
    expect(FLAGGED).toContain(v(name, st).rung);
  });

  it("an unknown kind of a listed species is Can't tell, and says what the list names", () => {
    for (const [name, st] of [["Lonicera japonica var. halliana", "NY"], ["Hedera helix f. poetarum", "OR"], ["Imperata cylindrica var. rubra", "FL"]]) {
      const x = v(name, st);
      expect(x, name).toMatchObject({ rung: "CT", usda_symbol: null, entries: [], top: null });
      expect(x.reason).toContain(`names “${name.split(" ").slice(0, 2).join(" ")}`);
      expect(x.links?.length, name).toBeGreaterThan(0);
    }
  });

  it("a kind that only the state's own row prints gets that row, and a law on its species still counts", () => {
    expect(v("Ligustrum obtusifolium ssp. suave", "MD").rung).toBe("ADV");
    expect(v("Citrus reticulata var. unshu", "SC").rung).toBe("LAW");
    expect(v("Phragmites australis subsp. altissimus", "CA").rung).toBe("ADV");
    expect(v("Centaurea stoebe ssp. australis", "CA").rung).toBe("LAW");
  });

  it("a kind a list leaves out is not flagged by the row that leaves it out, and the card says so", () => {
    const x = v("Foeniculum vulgare var. azoricum", "WA");
    expect(x.rung).toBe("CT");
    expect(x.reason).toContain("“azoricum” is one it leaves out");
    expect(x.links?.length).toBeGreaterThan(0);
  });

  it.each([
    ["NY", "Lythrum salicaria mixed variety perennial"], ["NY", "Berberis thunbergii (purple leaf variety) shrub"], ["ME", "Euonymus alatus compact variety shrub 3 gal"],
    ["OH", "Pyrus calleryana flowering variety tree"], ["OR", "Buddleja davidii variety black knight"], ["NY", "Berberis thunbergii var. 'Crimson Pygmy' shrub"],
  ])("%s: a shop's word “variety” in %s doesn't hide a listed plant", (st, name) => {
    expect(v(name, st).rung).toBe(v(name.split(" ").slice(0, 2).join(" "), st).rung);
    expect(FLAGGED).toContain(v(name, st).rung);
  });

  it.each([
    ["CT", "Hydrilla verticillata (L. f.) aquatic plant"], ["NC", "Vitex rotundifolia L. f. beach vitex"], ["FL", "Ficus microcarpa L. f. tree"],
    ["VT", "hydrilla verticillata (l. f.) royle"], ["TN", "Spiraea japonica L. f. var. fortunei (Planch.) Rehder"], ["CT", "POLYGONUM SACHALINENSE F. SCHMIDT"],
    ["NY", "Hydrilla verticillata (l f) royle"], ["OR", "Buddleja davidii hardy to -20 f plant"], ["OR", "Buddleja davidii zone 5 f to 9 f shrub"],
  ])("%s: the f in %s is a person or a temperature", (st, name) => {
    expect(FLAGGED).toContain(v(name, st).rung);
  });

  it.each([
    ["NY", "Phragmites australis (syn. P. communis) subsp. americanus"], ["NY", "Phragmites australis syn. communis ssp. americanus"], ["TX", "Calystegia sepium (syn. Convolvulus sepium) subsp. americana"],
    ["NY", "PHRAGMITES AUSTRALIS (NOT INVASIVE) SUBSP. AMERICANUS"], ["NY", "Phragmites australis, not the invasive one, subsp. americanus"], ["NY", "Phragmites australis variety Americanus"],
    ["NY", "PHRAGMITES AUSTRALIS VARIETY AMERICANUS"], ["NY", "Phragmites australis ssp.americanus"], ["OR", "Hedera helix Forma poetarum"], ["OR", "HEDERA HELIX F. POETARUM"],
    ["NY", "Phragmites australis Common reed subsp. americana"], ["NY", "Phragmites australis (Phragmites australis subsp. americana)"], ["OR", "Lonicera japonica Japanese honeysuckle var. halliana"],
    ["NY", "Phragmites australis subspecies: americanus"], ["NY", "Phragmites australis sub-species americanus"], ["NY", "Phragmites australis not the invasive ssp. australis but ssp. americanus"],
    ["NY", "Phragmites australis not invasive subsp. americanus"],
  ])("%s: the kind in %s is read, so it isn't flagged", (st, name) => {
    expect(v(name, st).rung).toBe("CT");
  });

  it("“not subsp. americanus” is the listed reed", () => {
    for (const n of [
      "Phragmites australis (not subsp. americanus)", "Phragmites australis except subsp. americanus", "Phragmites australis, not the native subsp. americanus",
      "Phragmites australis (not our native subsp. americanus)", "Phragmites australis, other than subsp. americanus",
    ]) expect(v(n, "NY").rung, n).toBe("BAN");
  });

  it("a row for the whole genus covers a kind the data doesn't have", () => {
    for (const [name, st] of [["Tamarix gallica var. indica", "TX"], ["Trapa natans var. japonica", "FL"], ["Striga asiatica var. lutea", "PA"]]) {
      const x = v(name, st);
      expect(FLAGGED, name).toContain(x.rung);
      expect(x, name).toMatchObject({ name, rung: v(name.split(" ").slice(0, 2).join(" "), st).rung });
      expect(x.top!.listed_as, name).toMatch(/spp/);
    }
  });

  it("a whole-genus row that leaves some kinds out doesn't answer flatly for one", () => {
    for (const [name, st] of [["Cuscuta americana", "NC"], ["Orobanche uniflora", "NC"], ["Orobanche fasciculata", "VT"]]) {
      expect(v(name, st).rung, name).toBe("VAR");
      expect(v(`${name} var. foo`, st).rung, name).toBe("CT");
    }
  });

  it("a very long line is still quick", () => {
    const from = performance.now();
    matchName(`Phragmites australis ${"variety zz ".repeat(1000)}`, index, { suggest: false });
    expect(performance.now() - from).toBeLessThan(3000);
  });

  it("a label that names a kind after a synonym isn't overruled by the page title", () => {
    for (const labelled of ["Phragmites australis syn communis subsp. americanus", "Phragmites australis subsp. americanus", "Phragmites australis not subsp. australis", "Phragmites australis (subsp. americanus)"]) {
      const read = readPage({ jsonLd: [], ogTitle: "Reed, Common 'Native'", h1: "Reed, Common 'Native'", labelled }, index)!;
      expect(v(read.name, "NY").rung, labelled).toBe("CT");
    }
  });

  it("every name a list prints with a kind in it is flagged in its own state", () => {
    // Not a plain Latin name: a common name in front, a misspelling, or no kind given. They read "Can't tell", never "not on any list".
    const ODD = /^(?:Phragmities |Centaurea stobe |Water primrose - |Glossy buckthorn - |European privet - |Red rice |Spotted knapweed )/;
    const rows = b.entries.filter((e) => e.state !== "US" && !isSeedOnly(e) && stillListed(e, "2026-12-23") && /^[A-Z][a-z]+ [a-z]+ .*\b(?:subsp|ssp|var|f)\b/.test(e.listed_as ?? "") && !/\bexcept/.test(e.listed_as!));
    expect(rows.length).toBeGreaterThan(80);
    for (const e of rows) expect(ODD.test(e.listed_as!) ? ["CT", ...FLAGGED] : FLAGGED, `${e.state} ${e.listed_as}`).toContain(v(e.listed_as!, e.state).rung);
  }, 30_000);

  it("the species' own type and a bare cultivar still read as the species", () => {
    expect(v("Euonymus alatus var. alatus", "ME").rung).toBe("BAN");
    expect(v("Buddleja davidii Black Knight", "OR").usda_symbol).toBe("BUDA2");
  });

  it("a kind that is on a list by its own name keeps that answer", () => {
    expect(v("Ludwigia peploides subsp. glabrescens", "DE").rung).toBe("ADV");
  });

  it("every kind in lib/native-kinds.json is flagged only by a row of its own or of its genus", () => {
    for (const [symbol, name] of Object.entries(NATIVE_KINDS.kinds)) for (const st of STATES) {
      const x = v(name, st);
      if (!FLAGGED.includes(x.rung)) continue;
      const species = b.taxa.find((t) => t.accepted_name === name.split(" ").slice(0, 2).join(" "))?.usda_symbol;
      expect(x.entries.map((e) => e.usda_symbol), `${st} ${symbol}`).not.toContain(species);
    }
  }, 30_000);
});

it("Fix my cart leaves a native kind alone and says why", () => {
  const x = verdictFor("Phragmites australis subsp. americanus", "NY", bundle, loadIndex());
  expect(matchName("Phragmites australis subsp. americanus", loadIndex()).usda_symbol).toBe("PHAUA6");
  expect(JSON.stringify(fixCart([x], () => []))).toContain("means this native kind");
});
