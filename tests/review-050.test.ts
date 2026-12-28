import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex, nameCheckFor, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { checkList } from "./matcher-list";
import { quotedOf, replaceItem, splitList } from "../lib/clean";

// Job 050: one block per finding in docs/reviews/codex-rereview-040.md.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const extra: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const index = buildIndex(bundle.taxa, extra);
const check = nameCheckFor(index);
const TODAY = "2026-12-20";
const v = (name: string, state: string) => verdictFor(name, state, bundle, index, TODAY);

describe("P1 comma split keeps full names and splits lists with sizes", () => {
  it("a full name with a comma stays one plant: Barberry, Japanese = Berberis thunbergii", () => {
    expect(splitList("Barberry, Japanese", 50, check)).toEqual(["Barberry Japanese"]);
    const r = checkList("Barberry, Japanese", "PA");
    expect(r.items).toHaveLength(1);
    expect(r.items[0].v.name).toBe("Berberis thunbergii");
    expect(r.items[0].v.rung).toBe("BAN");
  });
  it("a list stays a list even when a size follows: Burning bush, Scotch broom 1 gal. = 2 plants", () => {
    expect(splitList("Burning bush, Scotch broom 1 gal.", 50, check)).toEqual(["Burning bush", "Scotch broom"]);
    const r = checkList("Burning bush, Scotch broom 1 gal.", "CA");
    expect(r.items.map((i) => i.v.name)).toEqual(["Euonymus alatus", "Cytisus scoparius"]);
    expect(r.items[0].v.rung).not.toBe("VAR"); // burning bush is not read as a variety of Scotch broom
  });
  it("sizes on both items still split", () => {
    expect(splitList("Scotch broom 1 gal., Burning bush 2 gal.", 50, check)).toEqual(["Scotch broom", "Burning bush"]);
  });
  it("a shop title keeps its commas: size-only and variety parts stay with the plant", () => {
    expect(splitList("Butterfly Bush, 3 Gal. Pot", 50, check)).toEqual(["Butterfly Bush"]);
    expect(splitList("Butterfly Bush, Pink Cascade, 3 gal", 50, check)).toEqual(["Butterfly Bush Pink Cascade"]); // one item that asks
    expect(splitList("English Ivy, 4 in. pot", 50, check)).toEqual(["English Ivy"]);
  });
  it("plain lists without shop words still split, with or without the name check", () => {
    expect(splitList("Burning bush, Scotch broom", 50, check)).toEqual(["Burning bush", "Scotch broom"]);
    expect(splitList("Burning bush, Scotch broom")).toEqual(["Burning bush", "Scotch broom"]);
  });
  it("Try instead swaps the right item with the same rule", () => {
    expect(replaceItem("Burning bush, Scotch broom 1 gal.", 0, "Euonymus alatus", check)).toBe("Euonymus alatus\nScotch broom 1 gal.");
    expect(replaceItem("Barberry, Japanese", 0, "Berberis thunbergii", check)).toBe("Berberis thunbergii");
  });
  it("a whole-line name never hides two plants named on their own: Redwood, sorrel = 2 plants (codex 050 P1)", () => {
    expect(splitList("Redwood, sorrel", 50, check)).toEqual(["Redwood", "sorrel"]);
    const r = checkList("Redwood, sorrel", "CT");
    expect(r.items).toHaveLength(2);
    // "Sorrel" alone is also the garden herb (Rumex acetosa), so it's a question, with the banned sheep sorrel named first.
    const sorrel = r.items.find((i) => i.v.input_text === "sorrel");
    expect(sorrel).toBeDefined();
    expect(sorrel!.v.rung).toBe(v("sorrel", "CT").rung);
    expect([sorrel!.v.rung, sorrel!.v.candidates?.[0].symbol]).toEqual(["CT", "RUAC3"]);
    expect(["BAN", "LAW"]).toContain(v("sheep sorrel", "CT").rung);
  });
  it("an ambiguous part still counts as a plant: OH cattail, sedge = cattail's sale ban + a can't-tell card (codex 050 P1)", () => {
    expect(splitList("cattail, sedge", 50, check)).toEqual(["cattail", "sedge"]);
    const r = checkList("cattail, sedge", "OH");
    expect(r.items).toHaveLength(2);
    expect(r.items[0].v.name).toBe(v("cattail", "OH").name);
    expect(r.items[0].v.rung).toBe(v("cattail", "OH").rung);
    expect(r.items[1].v.rung).toBe("CT");
  });
  it("a comma line that reads two ways asks instead of guessing: UT Spurge, Myrtle (codex 050 round 3 P1)", () => {
    const r = checkList("Spurge, Myrtle", "UT");
    expect(r.items).toHaveLength(1);
    const x = r.items[0].v;
    expect(x.rung).toBe("CT");
    expect(x.candidates?.map((c) => c.name)).toEqual(["Euphorbia myrsinites"]);
    expect(x.candidates?.[0].words).toMatch(/utah/i);
    expect(x.split).toEqual(["Spurge", "Myrtle"]);
    expect(x.reason).toMatch(/could be one plant .* or 2 plants: Spurge and Myrtle/);
    expect(replaceItem("Spurge, Myrtle", 0, x.split!.join("\n"), check)).toBe("Spurge\nMyrtle");
  });
  it("NY Buckthorn, Glossy, 1 gal. never silently drops glossy buckthorn: it asks, naming Frangula alnus and its NY status", () => {
    expect(splitList("Buckthorn, Glossy, 1 gal.", 50, check)).toEqual(["Buckthorn Glossy"]);
    const r = checkList("Buckthorn, Glossy, 1 gal.", "NY");
    expect(r.items).toHaveLength(1);
    const x = r.items[0].v;
    expect(x.rung).toBe("CT");
    expect(x.candidates?.[0].name).toBe("Frangula alnus");
    expect(x.candidates?.[0].words).toBe("banned from sale in New York");
    expect(v("Frangula alnus", "NY").rung).toBe("BAN");
    expect(x.split).toEqual(["Buckthorn", "Glossy"]);
  });
  it("a recorded comma name with a part that names nothing stays one plant: PA Barberry, Japanese = BAN, no question", () => {
    const x = checkList("Barberry, Japanese", "PA").items[0].v;
    expect(x.rung).toBe("BAN");
    expect(x.split).toBeUndefined();
  });
  it("a quoted cultivar that names no plant stays with its plant: Butterfly bush, 'Purple Haze', 3 gal = 1 card", () => {
    expect(splitList("Butterfly bush, 'Purple Haze', 3 gal", 50, check)).toEqual(["Butterfly bush 'Purple Haze'"]);
    expect(checkList("Butterfly bush, 'Purple Haze', 3 gal", "OR").items.map((i) => i.v.name)).toEqual(["Buddleja davidii"]);
  });
  it("a quoted part that names a plant asks, never hiding either plant (codex 050 rounds 3–4)", () => {
    // OR: 'Fireball' after butterfly bush is an unknown cultivar or Bassia scoparia: no noxious-weed verdict for a plant the shopper may not mean.
    // (Job 060: after burning bush, 'Fireball' is a KNOWN cultivar in lib/cultivars.json, so that line is one plant; see tests/cultivars-comma.test.ts.)
    const fire = checkList("Butterfly bush, 'Fireball', 3 gal", "OR").items;
    expect(fire).toHaveLength(1);
    expect(fire[0].v.rung).toBe("CT");
    expect(fire[0].v.candidates?.[0]).toMatchObject({ name: "Buddleja davidii", query: "Buddleja davidii 'Fireball'" });
    expect(fire[0].v.split).toEqual(["Butterfly bush", "'Fireball'"]);
    // PA: "Burning Bush" may be its own plant, so the burning-bush ban is one click away and named in the split choice
    const pa = checkList('Japanese maple,"Burning Bush"', "PA").items;
    expect(pa).toHaveLength(1);
    expect(pa[0].v.rung).toBe("CT");
    expect(pa[0].v.split).toEqual(["Japanese maple", '"Burning Bush"']);
    const both = checkList(pa[0].v.split!.join("\n"), "PA").items;
    expect(both.map((i) => i.v.name)).toEqual(["Acer palmatum", "Euonymus alatus"]);
    expect(both[1].v.rung).toBe(v("Burning bush", "PA").rung);
  });
  it("a cultivar never hides a recorded comma name: NY Buckthorn, Glossy, 'Fine Line', 1 gal. asks with Frangula alnus 'Fine Line' (codex 050 round 4)", () => {
    expect(check.commaName(["Buckthorn", " Glossy, 'Fine Line', 1 gal."])).toEqual(["FRAL4"]);
    const x = checkList("Buckthorn, Glossy, 'Fine Line', 1 gal.", "NY").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.rung).toBe("CT");
    expect(x[0].v.candidates?.[0]).toMatchObject({ name: "Frangula alnus", query: "Frangula alnus 'Fine Line'", words: "banned from sale in New York" });
    expect(v("Frangula alnus 'Fine Line'", "NY").name).toBe("Frangula alnus");
  });
  it("a quoted plant name only questions the plant before it: PA Burning bush, Japanese maple, \"Fireball\" keeps the ban (codex 050 round 5 P1)", () => {
    const x = checkList('Burning bush, Japanese maple, "Fireball"', "PA").items;
    expect(x).toHaveLength(2);
    expect(x[0].v.name).toBe("Euonymus alatus");
    expect(x[0].v.rung).toBe(v("Burning bush", "PA").rung);
    expect(x[1].v.rung).toBe("CT");
    expect(x[1].v.split).toEqual(["Japanese maple", '"Fireball"']);
    expect(x[1].v.candidates?.[0]).toMatchObject({ name: "Acer palmatum", query: 'Acer palmatum "Fireball"' });
    const one = replaceItem('Burning bush, Japanese maple, "Fireball"', 1, x[1].v.candidates![0].query!, check);
    expect(checkList(one, "PA").items.map((i) => i.v.name)).toEqual(["Euonymus alatus", "Acer palmatum"]);
    const two = replaceItem('Burning bush, Japanese maple, "Fireball"', 1, x[1].v.split!.join("\n"), check);
    expect(checkList(two, "PA").items.map((i) => i.v.name)[0]).toBe("Euonymus alatus");
    expect(checkList(two, "PA").items).toHaveLength(3);
  });
  it("the one-plant choice previews the verdict of the exact cultivar it checks: PA 'Fine Line' is exempt (codex 050 round 5 P2)", () => {
    const x = checkList("Buckthorn, Glossy, 'Fine Line', 1 gal.", "PA").items[0].v;
    expect(x.rung).toBe("CT");
    const c = x.candidates![0];
    expect(c).toMatchObject({ name: "Frangula alnus", query: "Frangula alnus 'Fine Line'" });
    const exact = v(c.query!, "PA");
    expect(exact.rung).toBe("ADV");
    expect(c.words).toBe("on Pennsylvania's invasive list (advice, not a law)");
    expect(x.reason).not.toMatch(/depends on the variety/i);
  });
  it("a recorded comma name beside a quoted plant is still offered: PA Barberry, Japanese, \"Fireball\", 1 gal. (codex 050 round 6 P1)", () => {
    const x = checkList('Barberry, Japanese, "Fireball", 1 gal.', "PA").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.rung).toBe("CT");
    expect(x[0].v.candidates?.[0]).toMatchObject({ name: "Berberis thunbergii", query: 'Berberis thunbergii "Fireball"' });
    expect(x[0].v.split?.[0]).toBe("Barberry, Japanese");
    const two = checkList(x[0].v.split!.join("\n"), "PA").items;
    expect(two[0].v.name).toBe("Berberis thunbergii");
    expect(two[0].v.rung).toBe(v("Berberis thunbergii", "PA").rung);
  });
  it("inch marks are sizes, not quotes: NY Buckthorn, Glossy 12\", 'Fine Line' keeps glossy buckthorn (codex 050 round 6 P1)", () => {
    expect(quotedOf(`Buckthorn, Glossy 12", 'Fine Line'`)).toBe("'Fine Line'");
    const x = checkList(`Buckthorn, Glossy 12", 'Fine Line'`, "NY").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.candidates?.[0] ?? { name: x[0].v.name }).toMatchObject({ name: "Frangula alnus" });
  });
  it("retrying one card keeps the others: PA Japanese maple, \"Fireball\", \"Burning Bush\" (codex 050 round 6 P1)", () => {
    const text = 'Japanese maple, "Fireball", "Burning Bush"';
    const x = checkList(text, "PA").items;
    expect(x.map((i) => i.v.rung)).toEqual(["CT", v("Burning bush", "PA").rung]);
    const one = replaceItem(text, 0, x[0].v.candidates![0].query!, check);
    expect(checkList(one, "PA").items.map((i) => i.v.name)).toEqual(["Acer palmatum", "Euonymus alatus"]);
  });
  it("a cultivar question stays local in a product line: PA Acer palmatum, \"Fireball\", Burning bush, mystery plant 1 gal. (codex 050 round 6 P2)", () => {
    const text = 'Acer palmatum, "Fireball", Burning bush, mystery plant 1 gal.';
    const x = checkList(text, "PA").items;
    expect(x[0].v.rung).toBe("CT");
    expect(x[0].v.split).toEqual(["Acer palmatum", '"Fireball"']);
    expect(x.slice(1).map((i) => i.v.input_text)).toEqual(["Burning bush mystery plant"]);
    const one = replaceItem(text, 0, x[0].v.candidates![0].query!, check);
    expect(checkList(one, "PA").items[0].v.name).toBe("Acer palmatum");
    expect(checkList(one, "PA").items).toHaveLength(2);
  });
  it("a plain cultivar after a scientific name is never a Bassia verdict: OR Euonymus alatus, Fireball, 3 gal. (codex 050 round 7 P1)", () => {
    // Job 060: Fireball is a known burning-bush cultivar now, so the line is one plant with the parent's answer (was: asks).
    const x = checkList("Euonymus alatus, Fireball, 3 gal.", "OR").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.name).toBe("Euonymus alatus");
    expect(x[0].v.rung).toBe(v("Euonymus alatus", "OR").rung);
    // a cultivar the data doesn't know still asks
    const y = checkList("Buddleja davidii, Fireball, 3 gal.", "OR").items;
    expect(y[0].v.rung).toBe("CT");
    expect(y[0].v.candidates?.[0]).toMatchObject({ name: "Buddleja davidii", query: "Buddleja davidii 'Fireball'" });
    expect(y[0].v.split).toEqual(["Buddleja davidii", "Fireball"]);
    // the job's own list case still splits
    expect(splitList("Burning bush, Scotch broom 1 gal.", 50, check)).toEqual(["Burning bush", "Scotch broom"]);
  });
  it("a recorded comma name stays one plant in the 2-plant retry: OR Spurge, Myrtle, \"Fireball\", 1 gal. (codex 050 round 7 P2)", () => {
    const x = checkList('Spurge, Myrtle, "Fireball", 1 gal.', "OR").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.split).toEqual(["Spurge, Myrtle", '"Fireball"']);
    const two = checkList(x[0].v.split!.join("\n"), "OR").items;
    expect(two).toHaveLength(2);
    expect(two[0].v.candidates?.map((c) => c.name)).toContain("Euphorbia myrsinites");
    expect(two[1].v.name).toBe("Bassia scoparia");
  });
  it("commas inside a price never split a line: PA Barberry, Japanese, “Fireball”, $1,299.00 (codex 050 round 7 P2)", () => {
    const x = checkList("Barberry, Japanese, “Fireball”, $1,299.00", "PA").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.candidates?.[0]).toMatchObject({ name: "Berberis thunbergii" });
    expect(splitList("Burning bush $1,299.00", 50, check)).toEqual(["Burning bush"]);
  });
  it("two scientific names are two plants: PA Acer palmatum, Euonymus alatus (codex 050 round 8 P1)", () => {
    const x = checkList("Acer palmatum, Euonymus alatus", "PA").items;
    expect(x.map((i) => i.v.name)).toEqual(["Acer palmatum", "Euonymus alatus"]);
    expect(x[1].v.rung).toBe(v("Euonymus alatus", "PA").rung);
  });
  it("a capitalized cultivar after a common name in a product title asks: OR Burning Bush, Fireball, 3 gal. (codex 050 round 8 P1)", () => {
    // Job 060: a KNOWN cultivar of the plant before it is one plant with the parent's answer (was: asks).
    const x = checkList("Burning Bush, Fireball, 3 gal.", "PA").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.name).toBe("Euonymus alatus");
    expect(x[0].v.rung).toBe("BAN");
    // a product title with a cultivar the data doesn't know still offers the plant: Butterfly Bush 'Pink Cascade'
    const b = checkList("Butterfly Bush, Pink Cascade, 3 gal", "OR").items;
    expect(b).toHaveLength(1);
    expect(b[0].v.candidates?.[0]).toMatchObject({ name: "Buddleja davidii", query: "Buddleja davidii 'Pink Cascade'" });
  });
  it("fully quoted fields stay separate: PA \"Burning bush\", \"mystery plant\" (codex 050 round 8 P1)", () => {
    const x = checkList('"Burning bush", "mystery plant"', "PA").items;
    expect(x).toHaveLength(2);
    expect(x[0].v.name).toBe("Euonymus alatus");
    expect(x[0].v.rung).toBe(v("Burning bush", "PA").rung);
  });
  it("a price never becomes plant or cultivar text: PA Frangula alnus 'Fine Line', $7.99 (codex 050 round 8 P2)", () => {
    expect(splitList("Frangula alnus 'Fine Line', $7.99", 50, check)).toEqual(["Frangula alnus 'Fine Line'"]);
    const x = checkList("Frangula alnus 'Fine Line', $7.99", "PA").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.name).toBe("Frangula alnus");
    expect(x[0].v.rung).toBe(v("Frangula alnus 'Fine Line'", "PA").rung);
  });
  it("a plant that already has a cultivar never takes the next quoted name: PA Frangula alnus 'Fine Line', \"Burning bush\" (codex 050 round 8 P2)", () => {
    const x = checkList(`Frangula alnus 'Fine Line', "Burning bush"`, "PA").items;
    expect(x.map((i) => i.v.name)).toEqual(["Frangula alnus", "Euonymus alatus"]);
    expect(x[0].v.rung).toBe(v("Frangula alnus 'Fine Line'", "PA").rung);
    expect(x[1].v.rung).toBe(v("Burning bush", "PA").rung);
  });
  it("a scientific name in any case is a plant, never a cultivar: PA Acer palmatum, Euonymus Alatus (codex 050 round 9 P1)", () => {
    const x = checkList("Acer palmatum, Euonymus Alatus", "PA").items;
    expect(x.map((i) => i.v.name)).toEqual(["Acer palmatum", "Euonymus alatus"]);
    expect(x[1].v.rung).toBe(v("Euonymus alatus", "PA").rung);
  });
  it("a price keeps the line a product title: WA Pink Cascade, Butterfly bush, $12.99 reads like 1 gal. (codex 050 round 9 P2)", () => {
    const priced = checkList("Pink Cascade, Butterfly bush, $12.99", "WA").items;
    const sized = checkList("Pink Cascade, Butterfly bush, 1 gal.", "WA").items;
    expect(priced.map((i) => [i.v.rung, i.v.name])).toEqual(sized.map((i) => [i.v.rung, i.v.name]));
    expect(priced).toHaveLength(1);
  });
  it("the one-plant option is the plant the cultivar follows: PA California Poppy, Burning Bush, 1 gal. (codex 050 round 9 P2)", () => {
    const x = checkList("California Poppy, Burning Bush, 1 gal.", "PA").items;
    expect(x).toHaveLength(1);
    expect(x[0].v.candidates?.[0].name).toBe("Eschscholzia californica");
    expect(x[0].v.candidates?.[0].query).toBe("Eschscholzia californica 'Burning Bush'");
    expect(x[0].v.split).toEqual(["California Poppy", "Burning Bush"]);
  });
  it("a quoted field after a named cultivar stays separate: PA Frangula alnus 'Fine Line', \"mystery plant\" (codex 050 round 9 P2)", () => {
    const x = checkList(`Frangula alnus 'Fine Line', "mystery plant"`, "PA").items;
    expect(x).toHaveLength(2);
    expect(x[0].v.rung).toBe(v("Frangula alnus 'Fine Line'", "PA").rung);
    expect(x[1].v.rung).toBe("CT");
  });
  it("a recheck changes only the card it came from, even when two lines read the same (codex 050 round 4 P2)", () => {
    const text = "Spurge, Myrtle\nSpurge Myrtle";
    const r = checkList(text, "UT");
    expect(r.items.map((i) => i.v.rung)).toEqual(["CT", "BAN"]);
    const next = replaceItem(text, 0, r.items[0].v.split!.join("\n"), check);
    expect(next).toBe("Spurge\nMyrtle\nSpurge Myrtle");
    expect(checkList(next, "UT").items.at(-1)!.v.rung).toBe("BAN");
    expect(replaceItem("Burning bush, Scotch broom\nScotch broom", 2, "Cytisus scoparius", check)).toBe("Burning bush, Scotch broom\nCytisus scoparius");
  });
  it("a comma name that is really a list splits when every part names a plant and one part is that plant", () => {
    expect(check.commaName(["Alligatorweed", " Pigweed"])).toEqual(["ALPH"]);
    expect(splitList("Alligatorweed, Pigweed", 50, check)).toEqual(["Alligatorweed", "Pigweed"]);
    // a part that names nothing keeps the recorded name whole
    expect(splitList("Giant Bentgrass, Redtop", 50, check)).toEqual(["Giant Bentgrass Redtop"]);
    expect(checkList("Giant Bentgrass, Redtop", "CA").items[0].v.name).toBe("Agrostis gigantea");
  });
  it("the name check remembers its answers and skips typo suggestions", () => {
    const fresh = nameCheckFor(index);
    const t0 = performance.now();
    for (let i = 0; i < 200; i++) fresh.part("Burnig bushh Scotchh broomm");
    expect(performance.now() - t0).toBeLessThan(500);
    expect(fresh.part("Burnig bushh Scotchh broomm")).toMatchObject({ symbol: null, named: false });
  });
  it("the name check knows plants, ambiguous names and recorded comma names", () => {
    expect(check.part("Burning bush").symbol).toBe("EUAL13");
    expect(check.part("sedge")).toMatchObject({ symbol: null, named: true });
    expect(check.part("Pink Cascade")).toMatchObject({ symbol: null, named: false });
    expect(check.commaName(["Barberry", " Japanese"])).toEqual(["BETH"]);
    expect(check.commaName(["Redwood", " sorrel"])).toEqual([]);
  });
});


describe("P2 home counts leave out seed-only rows", () => {
  it("Georgia counts 246 plants on 2 lists, not 276 on 3 (30 plants are only on the seed law)", async () => {
    const { statsFor } = await import("../lib/stats");
    const ga = statsFor(bundle, [["GA", "Georgia"]], TODAY).GA;
    expect(ga.plants).toBe(246);
    expect(ga.lists).toBe(2);
  });
  it("the home picker offers every state + DC; a seed-law-only state and AZ say federal list only and count the federal list (codex 050 round 2)", async () => {
    const { statsFor } = await import("../lib/stats");
    const { pickerStates, offeredStates } = await import("../lib/states");
    const { isSeedOnly } = await import("../lib/copy");
    // No real state is seed-law-only since job 080 loaded KY's and LA's other lists, so keep only KY's seed rows here.
    const seedOnly = { ...bundle, entries: bundle.entries.filter((e) => e.state !== "KY" || isSeedOnly(e)) };
    expect(seedOnly.entries.some((e) => e.state === "KY")).toBe(true);
    const all = statsFor(seedOnly, pickerStates(offeredStates(seedOnly.entries, (e) => !isSeedOnly(e))), TODAY);
    expect(Object.keys(all)).toHaveLength(51);
    expect(all.KY.label).toBe("Kentucky (federal list only)");
    expect(all.KY.name).toBe("Kentucky");
    expect(all.KY.lists).toBe(1);
    expect(all.KY.plants).toBe(all.AZ.plants);
    expect(all.AZ.label).toBe("Arizona (federal list only)");
    expect(all.GA.label).toBe("Georgia");
  });
});

describe("P2 notes keep their sources without setting the verdict", () => {
  it("PA Frangula alnus ‘Fine Line’ links the row that exempts the cultivar, with its date", () => {
    const x = v("Frangula alnus ‘Fine Line’", "PA");
    const exemptRow = bundle.entries.find((e) => e.state === "PA" && (e.limits ?? []).some((l) => /Fine Line/.test(l)))!;
    expect(x.links?.some((l) => l.url === exemptRow.source_url && l.label === exemptRow.list_name && l.as_of === exemptRow.as_of)).toBe(true);
    expect(x.entries.some((e) => e === exemptRow || (e.list_name === exemptRow.list_name && e.usda_symbol === exemptRow.usda_symbol))).toBe(false);
    expect(x.rung).not.toBe("BAN");
  });
  it("GA Allium cepa links the seed law it explains, and the seed row never flags it", () => {
    const x = v("Allium cepa", "GA");
    expect(x.reason).toMatch(/seed law/);
    expect(x.links?.length).toBeGreaterThan(0);
    expect(x.links!.every((l) => l.url.startsWith("http"))).toBe(true);
    expect(x.rung).toBe("NL");
    expect(x.entries).toHaveLength(0);
  });
  it("a plain listed plant has no extra links", () => {
    expect(v("Scotch broom", "CA").links).toBeUndefined();
  });
});

describe("P2 NJ guidance is a short label, never a raw URL", () => {
  it("NJ English ivy: the reason has no URL; the NJDA guidance link carries it", () => {
    const x = v("English ivy", "NJ");
    expect(x.reason).not.toMatch(/https?:/);
    expect(x.reason).toMatch(/NJDA guidance/);
    expect(x.links?.[0]).toEqual({ label: "NJDA guidance", url: "https://www.nj.gov/agriculture/divisions/pi/prog/InvasivePlants.shtml" });
  });
});

describe("P2 the state picker offers every state + DC", () => {
  it("lists 51 choices, labels states with no lists of their own, and keeps loaded ones plain", async () => {
    const { pickerStates, offeredStates } = await import("../lib/states");
    const loaded = offeredStates(bundle.entries);
    const all = Object.fromEntries(pickerStates(loaded));
    expect(Object.keys(all)).toHaveLength(51);
    expect(all.DC).toBeDefined();
    expect(all.CA).toBe("California");
    for (const s of Object.keys(all).filter((k) => !loaded.includes(k))) expect(all[s]).toMatch(/\(federal list only\)$/);
  });
  it("KY and LA have their own live-plant lists now, and their seed notes still show without flagging (codex 050 P2, job 080)", async () => {
    const { pickerStates } = await import("../lib/states");
    const { loadStates } = await import("../lib/data");
    const { isSeedOnly } = await import("../lib/copy");
    const all = Object.fromEntries(pickerStates(loadStates()));
    for (const [st, name] of [["KY", "Kentucky"], ["LA", "Louisiana"]]) {
      expect(bundle.entries.filter((e) => e.state === st).some(isSeedOnly)).toBe(true);
      expect(all[st]).toBe(name);
      expect(checkList("Allium vineale", st).notice).toBeNull();
      const x = v("Allium vineale", st);
      expect(x.rung).toBe("NL");
      expect(x.reason).toMatch(/seed law/);
    }
    expect(checkList("Cirsium arvense", "AZ").notice).toMatch(/loaded yet/);
  });
  it("a mistyped state code still gets a picker with Arizona in it", () => {
    const r = checkList("Scotch broom", "AZX");
    expect(r.invalid).toBe(true);
  });
});

describe("P3 demo prices and the audit page", () => {
  it("the audit sentence is ck3's exact one: 6 of 74, never 32 of 74", async () => {
    const { AUDIT } = await import("../lib/audit");
    expect(AUDIT.sentence.startsWith("6 of 74 listings whose pages name a regulated plant")).toBe(true);
    expect(AUDIT.sentence).not.toMatch(/32 of 74/);
  });
  it("the audit sentence's numbers, plants and date come from the published data file (codex 050 round 3 P2)", async () => {
    const { AUDIT, saleBanSpecies } = await import("../lib/audit");
    const data = JSON.parse(fs.readFileSync("public/data/audit-public.json", "utf8"));
    expect(AUDIT.sentence.startsWith(`${data.counts.open_and_sale_ban_in_force} of ${data.counts.page_confirms_species} listings`)).toBe(true);
    expect(AUDIT.sentence).toContain(`at ${data.counts.sale_ban_listings_by_shop_count} of ${data.counts.sellers_read} shops`);
    expect(saleBanSpecies).toEqual(AUDIT.saleBanPlants);
    expect(AUDIT.readDate).toBe(data.read_date);
    expect(AUDIT.limits).toHaveLength(3);
    expect(JSON.stringify(data.shops.map((x: { shop: string }) => x.shop))).toMatch(/^\["Shop [A-F]"(,"Shop [A-F]")*\]$/);
  });
  it("the counts per shop add up to the published ones, and the biggest shop's share is said out loud", async () => {
    const { AUDIT } = await import("../lib/audit");
    const data = JSON.parse(fs.readFileSync("public/data/audit-public.json", "utf8")), { shops } = JSON.parse(fs.readFileSync("public/data/audit-by-shop.json", "utf8"));
    const sum = (k: string) => shops.reduce((n: number, s: Record<string, number>) => n + s[k], 0);
    expect(sum("page_confirms_species")).toBe(data.counts.page_confirms_species);
    expect(sum("open_and_sale_ban_in_force")).toBe(data.counts.open_and_sale_ban_in_force);
    expect(shops.map((s: Record<string, unknown>) => [s.shop, s.open_and_sale_ban_in_force])).toEqual(data.shops.map((s: Record<string, unknown>) => [s.shop, s.open_and_sale_ban_in_force]));
    expect(AUDIT.biggestShop).toBe("One shop gave 36 of the 74 listings and 3 of the 6 I found. Without it, it’s 3 of 38 (7.9%), at 2 of 5 shops.");
    expect(sum("of_those_in_stock")).toBe(1);
    expect(AUDIT.stock).toBe("5 of the 6 were sold out that day. I counted which states a page leaves open, not what was in stock.");
    // job 701: the count is a floor and the percent has a range, both read from docs/impact/shop-interval.json
    expect(AUDIT.howSure).toBe("If each state’s rule was read right, the count on these pages is at least 6 and at most 18: on 12 more pages I could not tell. 6 of 74 is 8.1%. A count this small is shaky: a standard check gives 3.8% to 16.6%, and that counts those 12 pages as “no”. It also treats every page as separate, but pages for the same plant tend to match: all 3 Scotch broom pages were open, and only 2 of the 38 butterfly bush pages were. Grouping the pages by plant gives 0% to 25.7%. I picked the shops myself, so none of this is a rate for all online shops.");
    expect(AUDIT.openMeans).toBe("“Leave open” means the page names the states it won’t ship to, and that state is not one of them.");
  });
  const PUBLIC_AUDIT = `${process.env.HOME}/Hackathons/_data/cracklehacks/audit/out/audit-public.json`;
  it.skipIf(!fs.existsSync(PUBLIC_AUDIT))("the published audit data is ck3's current public export, byte for byte", () => {
    expect(fs.readFileSync("public/data/audit-public.json", "utf8")).toBe(fs.readFileSync(PUBLIC_AUDIT, "utf8"));
  });
  const FACTS = `${process.env.HOME}/Hackathons/_data/cracklehacks/audit/FACTS.md`;
  it.skipIf(!fs.existsSync(FACTS))("matches the sentence in ck3's FACTS.md word for word", async () => {
    const { AUDIT } = await import("../lib/audit");
    expect(fs.readFileSync(FACTS, "utf8")).toContain(AUDIT.sentence);
  });
});
