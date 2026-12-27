import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
// @ts-expect-error plain .mjs script, no types
import { calIpcData } from "../scripts/calipc-ratings.mjs";
import { CAL_IPC_LIST, CalIpcFile, calIpcFor, isAdviceOnly, listedRelatives, ratingWords, saysNotABan, STATE_RATINGS, traitWords } from "../lib/calipc";
import { DataBundle } from "../lib/schema";
import { buildIndex, type NameOnly } from "../lib/match";
import { effectOf } from "../lib/copy";
import { verdictFor } from "../lib/verdict";

// Job mb1 390: every plant Cal-IPC rates High, Moderate or Limited has to be in the California answer.
const read = (f: string) => JSON.parse(fs.readFileSync(`public-data/live/${f}`, "utf8"));
const bundle = DataBundle.parse(read("bundle.json"));
const index = buildIndex(bundle.taxa, read("names_other.json") as NameOnly[]);
const file = CalIpcFile.parse(read("calipc.json"));
const rows = bundle.entries.filter((e) => e.state === "CA" && e.list_name === CAL_IPC_LIST);
const plant = (name: string) => file.plants.find((p) => p.name === name)!;
const taxon = (symbol: string) => index.bySymbol.get(symbol)!;

describe("every rated Cal-IPC plant is in the California answer", () => {
  it("there are 225: 44 High, 93 Moderate, 88 Limited, and the list data agrees", () => {
    expect(file.counts).toEqual({ High: 44, Moderate: 93, Limited: 88, Watch: 108 });
    expect(file.plants).toHaveLength(225);
    const lists = (read("lists.json") as { state: string; list_name: string; list_class?: string; source_entry?: string; scientific_name: string }[]).filter((r) => r.state === "CA" && r.list_name === CAL_IPC_LIST && r.list_class !== "Watch");
    expect(lists.map((r) => `${r.source_entry || r.scientific_name} ${r.list_class}`).sort()).toEqual(file.plants.map((p) => `${p.name} ${p.rating}`).sort());
  });

  it("none is missing, none is marked watch, and a shopper who types the printed name gets it as listed", () => {
    const missing: string[] = [];
    for (const p of file.plants) {
      const row = rows.find((e) => e.listed_as === p.name);
      if (!row || row.watch) { missing.push(`${p.name}: no row`); continue; }
      const byAccepted = verdictFor(taxon(row.usda_symbol).accepted_name, "CA", bundle, index);
      if (["NL", "CT"].includes(byAccepted.rung) || !byAccepted.entries.some((e) => e.listed_as === p.name)) missing.push(`${p.name}: ${byAccepted.rung}`);
      const typed = verdictFor(p.name, "CA", bundle, index);
      if (["NL", "CT"].includes(typed.rung)) missing.push(`${p.name} typed: ${typed.rung} ${typed.reason}`);
    }
    expect(missing).toEqual([]);
  });

  it("the five names USDA doesn't have go to the plant Cal-IPC's own row is filed under", () => {
    for (const name of ["Festuca perennis", "Glebionis coronaria", "Oncosiphon pilulifer", "Rytidosperma penicillatum", "Spartina alterniflora x S. foliosa"]) {
      const v = verdictFor(name, "CA", bundle, index);
      expect(v.entries.map((e) => e.listed_as), name).toContain(name);
    }
    // The hybrid cordgrass is on the law list, because that line says it includes hybrids. The native parent stays unlisted.
    expect(verdictFor("Spartina alterniflora x S. foliosa", "CA", bundle, index).rung).toBe("LAW");
    expect(verdictFor("Spartina foliosa", "CA", bundle, index).rung).toBe("NL");
  });

  // The CSV has reviewers' contact details, so it is not in the repo. On a computer that has it, check the copied facts against it.
  const csv = path.join(os.homedir(), "Hackathons/_data/cracklehacks/lists/raw/L004.source");
  it.skipIf(!fs.existsSync(csv))("the copied facts are exactly what Cal-IPC's own file says", () => {
    expect(calIpcData(fs.readFileSync(csv, "utf8"))).toEqual(read("calipc.json"));
  });
  it("holds no reviewer's details, only plant facts", () => {
    const text = fs.readFileSync("public-data/live/calipc.json", "utf8");
    expect(text).not.toMatch(/@|phone|affiliation|committee|evaluator/i);
  });
});

describe("what a plant's page says", () => {
  it("every rated plant's row finds its rating, and no watch row gets one", () => {
    const rated = rows.filter((e) => calIpcFor(e));
    expect(new Set(rated.map((e) => e.listed_as)).size).toBe(225);
    expect(rows.filter((e) => e.watch && calIpcFor(e))).toEqual([]);
    expect(rated.length + rows.filter((e) => e.watch).length).toBe(rows.length);
  });
  it("“not a sales ban” shows only when no California or federal law line covers the plant", () => {
    for (const e of rows.filter((x) => calIpcFor(x))) {
      const t = taxon(e.usda_symbol);
      const own = bundle.entries.some((x) => x.usda_symbol === e.usda_symbol && ["CA", "US"].includes(x.state) && effectOf(x) !== "advisory");
      if (own) expect(isAdviceOnly(t, e.listed_as!, bundle, index), t.accepted_name).toBe(false);
    }
    // FEEDBACK.md and CLAIMS.md say 150 of the 225.
    expect(rows.filter((x) => calIpcFor(x) && isAdviceOnly(taxon(x.usda_symbol), x.listed_as!, bundle, index))).toHaveLength(150);
    // Scotch thistle has no line of its own, but the law list names its whole genus.
    expect(isAdviceOnly(taxon(rows.find((e) => e.listed_as === "Onopordum acanthium")!.usda_symbol), "Onopordum acanthium", bundle, index)).toBe(false);
    expect(isAdviceOnly(taxon(rows.find((e) => e.listed_as === "Vinca major")!.usda_symbol), "Vinca major", bundle, index)).toBe(true);
  });
  it("a plant the state agriculture department rates itself never says it isn't a ban", () => {
    const quiet = rows.filter((x) => calIpcFor(x) && isAdviceOnly(taxon(x.usda_symbol), x.listed_as!, bundle, index) && !saysNotABan(taxon(x.usda_symbol), x.listed_as!, bundle, index)).map((x) => x.listed_as);
    // A-rated ("prohibited from entering the state"): Clematis vitalba and Carrichtera annua. The rest are B- or C-rated.
    expect(quiet.sort()).toEqual(["Brassica tournefortii", "Bromus tectorum", "Carrichtera annua", "Clematis vitalba", "Cytisus striatus", "Erica lusitanica", "Iris pseudacorus", "Limonium duriusculum", "Limonium ramosissimum", "Myriophyllum aquaticum", "Tamarix aphylla"]);
    // No rated name slips past under another symbol.
    const stateNames = new Set(bundle.entries.filter((e) => e.list_name === STATE_RATINGS).map((e) => e.listed_as));
    expect(stateNames.size).toBeGreaterThan(40);
    const saying = rows.filter((x) => calIpcFor(x) && saysNotABan(taxon(x.usda_symbol), x.listed_as!, bundle, index));
    expect(saying.filter((x) => stateNames.has(x.listed_as!) || stateNames.has(taxon(x.usda_symbol).accepted_name))).toEqual([]);
    // FEEDBACK.md and DEVPOST.md say 139.
    expect(saying).toHaveLength(139);
  });
  it("meadow knapweed is on the law list under the name Cal-IPC prints, so its page never says it isn't a ban", () => {
    const row = rows.find((e) => e.listed_as === "Centaurea jacea ssp. pratensis")!;
    expect(isAdviceOnly(taxon(row.usda_symbol), row.listed_as!, bundle, index)).toBe(false);
  });
  it("a score Cal-IPC left blank isn't called unknown, and the review year is the newest one", () => {
    expect(plant("Euphorbia virgata").answers.elsewhere).toBe("");
    expect(traitWords(plant("Euphorbia virgata")).unknown).not.toContain("whether it has invaded other places");
    expect(plant("Ligustrum lucidum").reviewed).toBe("2017");
  });
  it("says the rating in plain words, with the Alert when there is one", () => {
    expect(ratingWords(plant("Vinca major"))).toBe("Cal-IPC rates it Moderate: clear harm to wild areas, but usually not severe.");
    expect(ratingWords(file.plants.find((p) => p.alert)!)).toContain("It also has an Alert");
  });
  it("shows only what the assessment said yes to, and says what it marked unknown", () => {
    const p = plant("Ailanthus altissima");
    expect(p.answers).toEqual({ young: "No", many_seeds: "Yes", seed_bank: "No", fragments: "Unknown", native_plants: "A", animals: "U", travels: "B", elsewhere: "C" });
    expect(traitWords(p)).toEqual({
      found: ["Changes the native plants around it severely", "Makes a lot of seed", "Sometimes spreads more than 1 km by animals, wind or water", "Has invaded wild areas in other states or countries too"],
      unknown: ["what it does to animals and other wildlife", "whether broken pieces can grow"],
    });
  });
  it("counts relatives as other species, never the plant itself or a kind of it", () => {
    const t = taxon(rows.find((e) => e.listed_as === "Acacia dealbata")!.usda_symbol);
    const rel = listedRelatives(t, bundle);
    expect(rel).toContain("Acacia melanoxylon");
    expect(rel).not.toContain("Acacia dealbata");
    for (const r of rel) expect(r).toMatch(/^Acacia [a-z-]+$/);
  });
});
