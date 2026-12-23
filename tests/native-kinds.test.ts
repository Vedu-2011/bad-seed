import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { fixCart } from "../lib/actions";
import { loadBundle, loadIndex } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, matchName, nameOnlyFor, type NameOnly } from "../lib/match";
import NATIVE_KINDS from "../lib/native-kinds.json";
import { readPage } from "../lib/pagename";
import { isSeedOnly } from "../lib/copy";
import { stillListed } from "../lib/dates";
import { STATE_NAMES } from "../lib/states";
import { verdictFor } from "../lib/verdict";

// ck2 085: a page titled "Common Native Reed", botanical name "Phragmites australis subsp. americanus", read as the banned species.
const bundle = loadBundle();
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const ext = expandBundle(JSON.stringify(compactBundle({ ...bundle, name_only: nameOnlyFor(bundle, other) }, {}))).bundle;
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

  it("a kind a list leaves out is not flagged by the row that leaves it out", () => {
    expect(v("Foeniculum vulgare var. azoricum", "WA").rung).toBe("CT");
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
