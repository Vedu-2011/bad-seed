import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { CULTIVAR_LINE, DEFAULT_CULTIVARS, cultivarData, isException } from "../lib/cultivars";
import { shop } from "./shop-names";

// Job 060 step 1: the cultivar rule from the UF/IFAS researcher's advice (docs/experts/EXPERTS.md).
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const extra: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const index = buildIndex(bundle.taxa, extra, undefined, shop);
const TODAY = "2026-12-20";
const v = (name: string, state: string, idx = index) => verdictFor(name, state, bundle, idx, TODAY);

/** A made-up assessment row that IS sterile and easy to tell apart: no real list row qualifies yet. */
const fixture = (symbol: string, state: string, sterile = "yes", tellApart = "yes") => buildIndex(bundle.taxa, extra, cultivarData({
  sources: { test: { name: "Test assessment", short: "The test assessment", kind: "assessment", state, url: "https://example.org/list" } },
  plants: [{ usda_symbol: symbol, cultivars: [{ name: "Test Sterile", source: "test", url: "https://example.org/test-sterile", read_on: "2026-12-22", status: "Not a problem", sterile, tell_apart: tellApart }] }],
}));

describe("a cultivar gets its parent plant's verdict", () => {
  it("an unlisted cultivar of a banned plant: PA Burning Bush 'Fireball' = the burning-bush ban, with the plain line", () => {
    const parent = v("Burning bush", "PA");
    for (const name of ["Burning Bush 'Fireball'", "Burning Bush 'Some Unknown Glow'", "Euonymus alatus 'Fireball'", "Fireball Burning Bush"]) {
      const x = v(name, "PA");
      expect(x.name, name).toBe("Euonymus alatus");
      expect(x.rung, name).toBe(parent.rung);
      expect(x.rung, name).toBe("BAN");
      expect(x.cultivar_note, name).toBe(CULTIVAR_LINE);
    }
  });
  it("letter case doesn't matter: burning bush fireball, BURNING BUSH FIREBALL, Burning Bush Fire Ball", () => {
    for (const name of ["burning bush fireball", "BURNING BUSH FIREBALL", "Burning Bush Fire Ball", "burning bush 'FIREBALL'"]) {
      const x = v(name, "PA");
      expect(x.name, name).toBe("Euonymus alatus");
      expect(x.rung, name).toBe("BAN");
    }
    expect(v("nandina firepower", "FL").name).toBe("Nandina domestica");
    expect(v("NANDINA FIREPOWER", "FL").rung).toBe(v("Nandina", "FL").rung);
  });
  it("an unknown cultivar of a plant on no list stays not listed, with no cultivar line", () => {
    const x = v("Echinacea purpurea 'Magnus'", "PA");
    expect(x.name).toBe("Echinacea purpurea");
    expect(x.rung).toBe("NL");
    expect(x.cultivar_note).toBeUndefined();
  });
  it("an unknown word before a plant type still says 'depends' (only known cultivars get the parent's answer)", () => {
    expect(v("Pink Cascade Butterfly Bush", "WA").rung).toBe("VAR");
    expect(v("Fireball Burning Bush", "PA").rung).toBe("BAN");
  });
});

describe("UF/IFAS Nandina cultivars (read Dec 22 2026)", () => {
  it("no real cultivar row earns an exception: each documented one is a look-alike or lacks proof", () => {
    for (const rows of DEFAULT_CULTIVARS.bySymbol.values()) for (const r of rows) expect(isException(r, DEFAULT_CULTIVARS), r.name).toBe(false);
    const nandina = DEFAULT_CULTIVARS.bySymbol.get("NADO") ?? [];
    expect(nandina.map((r) => r.name)).toEqual(expect.arrayContaining(["Firepower", "Firehouse", "Gulf Stream", "Harbour Dwarf"]));
    for (const r of nandina) expect(r.url).toMatch(/^https:\/\/assessment\.ifas\.ufl\.edu\/assessments\/nandina-domestica-cv-/);
  });
  it("FL Nandina 'Firepower' keeps the parent's answer and says what UF's page shows, tied to Florida", () => {
    const x = v("Nandina 'Firepower'", "FL");
    expect(x.rung).toBe(v("Nandina domestica", "FL").rung);
    expect(x.reason).toMatch(/UF\/IFAS's Florida assessment rates ‘Firepower’/);
    expect(x.reason).toMatch(/same answer as Nandina domestica/);
    expect(x.reason).not.toMatch(/Florida only/);
    expect(x.links?.[0].url).toBe("https://assessment.ifas.ufl.edu/assessments/nandina-domestica-cv-firepower/");
    const ga = v("Nandina 'Firepower'", "GA");
    expect(ga.rung).toBe(v("Nandina domestica", "GA").rung);
    expect(ga.reason).toMatch(/That rating is for Florida only/);
  });
});

describe("a documented exception: sterile AND easy to tell apart, only in the assessment's own state", () => {
  it("drops that state's invasive list and says why", () => {
    const x = v("Nandina 'Test Sterile'", "FL", fixture("NADO", "FL"));
    expect(x.rung).toBe("NL");
    expect(x.reason).toMatch(/finds ‘Test Sterile’ sterile and easy to tell apart from Nandina domestica, so Florida's invasive list doesn't count for it/);
    expect(x.cultivar_note).toBeUndefined();
    expect(x.links?.map((l) => l.url)).toContain("https://example.org/test-sterile");
  });
  it("another state's list still counts: Florida's assessment is not Georgia's rule", () => {
    const x = v("Nandina 'Test Sterile'", "GA", fixture("NADO", "FL"));
    expect(x.rung).toBe(v("Nandina domestica", "GA").rung);
    expect(x.reason).toMatch(/that is Florida's assessment, not Georgia's rule/);
  });
  it("never drops a law row", () => {
    expect(v("Burning bush 'Test Sterile'", "PA", fixture("EUAL13", "PA")).rung).toBe("BAN");
  });
  it("a look-alike never gets an exception, even if sterile", () => {
    const x = v("Nandina 'Test Sterile'", "FL", fixture("NADO", "FL", "yes", "no"));
    expect(x.rung).toBe(v("Nandina domestica", "FL").rung);
    expect(x.reason).toMatch(/same answer as Nandina domestica/);
  });
});

describe("a law's own words about cultivars", () => {
  it("WI names some cultivars as left out: Caragana 'Pendula' and Tansy 'Aureum' are exempt there", () => {
    expect(v("Caragana arborescens 'Pendula'", "WI").reason).toMatch(/names ‘Pendula’ as an exempt variety/);
    expect(v("Tanacetum vulgare 'Aureum'", "WI").reason).toMatch(/names ‘Aureum’ as an exempt variety/);
    expect(v("Tanacetum vulgare 'Isla Gold'", "WI").rung).toBe(v("Tanacetum vulgare", "WI").rung);
  });
  it("WI lists burning bush 'Nordine' and leaves out all other cultivars: 'Nordine' stays listed, 'Fireball' depends", () => {
    expect(v("Burning bush 'Nordine'", "WI").rung).toBe(v("Burning bush", "WI").rung);
    const fire = v("Burning bush 'Fireball'", "WI");
    expect(fire.rung).toBe("VAR");
    expect(fire.entries.find((e) => e.state === "WI")?.limits?.join(" ")).toMatch(/You typed the variety ‘Fireball’/);
  });
});
