import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { fixCart } from "../lib/actions";
import { loadBundle, loadIndex } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, matchName, nameOnlyFor, type NameOnly } from "../lib/match";
import NATIVE_KINDS from "../lib/native-kinds.json";
import { readPage } from "../lib/pagename";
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
  });
});

it("Fix my cart leaves a native kind alone and says why", () => {
  const x = verdictFor("Phragmites australis subsp. americanus", "NY", bundle, loadIndex());
  expect(matchName("Phragmites australis subsp. americanus", loadIndex()).usda_symbol).toBe("PHAUA6");
  expect(JSON.stringify(fixCart([x], () => []))).toContain("means this native kind");
});
