import { describe, expect, it } from "vitest";
import { checkList } from "../lib/check";
import { loadBundle, loadIndex } from "../lib/data";
import { matchName } from "../lib/match";
import { verdictFor, verdictFromMatch } from "../lib/verdict";
import sharedNames from "../lib/shared-names.json";

const answer = (name: string, state: string) => checkList(name, state).items[0].v;
const bundle = loadBundle();
const index = loadIndex();
const states = [...new Set(bundle.entries.map((e) => e.state))].filter((s) => s !== "US");
const SHOWN = 4;
const rungCache = new Map<string, string>();
/** What the plant's own scientific name answers in a state. */
const rungOf = (symbol: string, state: string): string => {
  const key = `${symbol}|${state}`;
  if (!rungCache.has(key)) rungCache.set(key, verdictFor(index.bySymbol.get(symbol)!.accepted_name, state, bundle, index).rung);
  return rungCache.get(key)!;
};

// A shared name used to offer the same 4 plants in every state, so the one a state lists could be left out (release check, Dec 23).
/** Lets the test worker answer vitest between names, so a long check isn't taken for a hang. */
const breathe = () => new Promise<void>((done) => setImmediate(done));

describe("a name several plants share offers the plants this state lists first", () => {
  it.each([
    ["Spurge", "UT", "Euphorbia myrsinites: banned from sale in Utah"],
    ["Spurge", "FL", "Euphorbia heterophylla"],
    ["Spurge", "SC", "Euphorbia heterophylla"],
    ["Spurge", "KS", "Euphorbia esula var. uralensis"],
    ["Spurge", "IL", "Euphorbia esula var. uralensis"],
    ["Barberry", "SC", "Berberis julianae: on South Carolina's invasive list"],
    ["Barberry", "TN", "Mahonia bealei: on Tennessee's invasive list"],
    ["Blackberry", "HI", "Rubus argutus"],
    ["Blackberry", "DE", "Rubus parvifolius"],
    ["Bluegrass", "PA", "Poa trivialis"],
    ["Bluegrass", "GA", "Poa annua"],
    ["Primrose willow", "CA", "Ludwigia peruviana: on California's noxious weed list"], // floating primrose-willow (advice only) is the "1 more"
    ["Tamarisk", "SC", "Tamarix parviflora"],
  ])("%s in %s names %s", (name, state, words) => {
    const v = answer(name, state);
    expect(v.rung).toBe("CT");
    expect(v.reason).toContain(words);
  });

  it("puts a sale ban before a law, a law before advice, and listed plants before unlisted ones", () => {
    const order = ["BAN", "LAW", "VAR", "REG", "ADV", "CT", "NL"];
    for (const [name, state] of [["Spurge", "PA"], ["Spurge", "CA"], ["Barberry", "NY"], ["Barberry", "MD"], ["Tamarisk", "CO"]]) {
      const ranks = answer(name, state).candidates!.map((c) => order.indexOf(rungOf(c.symbol, state)));
      expect(ranks, `${name} ${state}`).toEqual([...ranks].sort((a, b) => a - b));
    }
  });

  it("says how many more are listed here when the card can't fit them all", () => {
    const v = answer("Spurge", "CA");
    const listedHere = matchName("spurge", index).candidates!.filter((s) => rungOf(s, "CA") !== "NL").length;
    expect(listedHere).toBeGreaterThan(SHOWN);
    expect(v.candidates).toHaveLength(SHOWN);
    expect(v.reason).toContain(`${listedHere - SHOWN} more plants with that name are on a list I check for California.`);
    expect(answer("Spurge", "UT").reason).not.toMatch(/more plants? with that name/);
  });

  it("in every state, no name hides a plant that state lists while it shows one it doesn't", async () => {
    const hidden: string[] = [];
    for (const [key, hits] of index.byKey) {
      if (hits.length < 2) continue;
      const m = matchName(key, index);
      if (m.usda_symbol || !m.candidates?.length) continue;
      await breathe();
      for (const state of states) {
        const v = verdictFromMatch(m, state, bundle, index);
        const shown = v.candidates ?? [];
        const listedHere = m.candidates.filter((s) => rungOf(s, state) !== "NL");
        // A variety counts as shown when its own species is, because the card leaves such a variety out.
        const covered = (s: string) => shown.some((c) => c.symbol === s || index.bySymbol.get(s)!.accepted_name.startsWith(`${c.name} `));
        const left = listedHere.filter((s) => !covered(s));
        if (!left.length) continue;
        const allShownListed = shown.every((c) => !c.words.includes("not on any list"));
        // The count can be higher than `left`: same-genus plants with that name count too (the next block checks those).
        const more = Number(/\b(\d+) more plants? with that name (is|are) on a list I check/.exec(v.reason)?.[1] ?? 0);
        const says = more >= left.length;
        if (!allShownListed || !says) hidden.push(`${key} ${state}: ${left.join(",")}`);
      }
    }
    expect(hidden).toEqual([]);
  }, 120_000);

  it("a bare name offers every listed plant of its own genus that goes by that name", () => {
    const listed = new Set(bundle.entries.map((e) => e.usda_symbol));
    const missing: string[] = [];
    for (const entry of sharedNames.shared) {
      const genera = new Set(entry.symbols.map((s) => index.bySymbol.get(s)?.accepted_name.split(" ")[0]));
      for (const bare of entry.names) {
        const tail = ` ${bare.toLowerCase()}`;
        for (const t of bundle.taxa) {
          if (!listed.has(t.usda_symbol) || entry.symbols.includes(t.usda_symbol) || !genera.has(t.accepted_name.split(" ")[0])) continue;
          if (t.common_names.some((c) => c.toLowerCase().endsWith(tail))) missing.push(`${bare}: ${t.usda_symbol} ${t.accepted_name}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("every symbol in the shared names file is a plant I know", () => {
    const unknown = sharedNames.shared.flatMap((e) => e.symbols.filter((s) => !index.bySymbol.has(s)));
    expect(unknown).toEqual([]);
  });
});

// "saltcedar" is USDA's name for one plant, but lists print "salt cedar" for others. A clean answer there was wrong (release check, Dec 23).
describe("one spelling of a shared name never gives a clean answer where the other spelling is listed", () => {
  it.each([
    ["saltcedar", "SC", "Tamarix chinensis: on South Carolina's invasive list"],
    ["Saltcedar", "GA", "Tamarix gallica: on Georgia's invasive list"],
    ["Saltcedar 1 gal", "SC", "Tamarix ramosissima: not on any list I check for South Carolina"],
  ])("%s in %s", (name, state, words) => {
    const v = answer(name, state);
    expect(v.rung).toBe("CT");
    expect(v.reason).toContain(words);
    expect(v.reason).toContain("so I won't guess");
  });

  it.each([["saltcedar", "CA", "LAW"], ["saltcedar", "CO", "LAW"], ["Tamarix ramosissima", "SC", "NL"], ["Tamarix ramosissima", "GA", "NL"], ["saltcedar", "NY", "NL"]])("%s in %s keeps its answer", (name, state, rung) => {
    expect(answer(name, state).rung).toBe(rung);
    if (rung !== "CT") expect(answer(name, state).name).toBe("Tamarix ramosissima");
  });

  // Going the other way would undo answers people rely on: "burning bush" is Euonymus alatus, and the one-word "burningbush" is kochia.
  it.each([["Burning bush", "CA", "Euonymus alatus", "NL"], ["Eastern burning bush", "CA", "Euonymus atropurpureus", "NL"], ["Saltcedar (Tamarix ramosissima)", "SC", "Tamarix ramosissima", "NL"]])("%s in %s is still %s", (name, state, plant, rung) => {
    expect([answer(name, state).name, answer(name, state).rung]).toEqual([plant, rung]);
  });

  it("no one-word common name says not on any list where the same name written as two words is listed", () => {
    const squeeze = (k: string) => k.replace(/ /g, "");
    const shared = new Map<string, string[]>();
    for (const [key, hits] of index.byKey) {
      if (hits.length < 2 || !key.includes(" ")) continue;
      const m = matchName(key, index);
      if (!m.usda_symbol && m.candidates?.length) shared.set(squeeze(key), m.candidates);
    }
    const wrong: string[] = [];
    for (const [key] of index.byKey) {
      const twins = key.includes(" ") ? undefined : shared.get(key);
      if (!twins) continue;
      const m = matchName(key, index);
      if (!m.usda_symbol || index.sciKeys.has(key)) continue;
      for (const state of states) {
        if (verdictFromMatch(m, state, bundle, index).rung === "NL" && twins.some((s) => rungOf(s, state) !== "NL")) wrong.push(`${key} ${state}`);
      }
    }
    expect(wrong).toEqual([]);
  }, 120_000);
});

// "Iris" is the whole common name of two rare hybrids only, so the card offered those two and left out yellow flag iris,
// which Washington lists. A plant of the same genus whose name ends with the shared name is one of the plants the person may mean.
describe("a shared name also offers same-genus plants whose name ends with it", () => {
  it.each([
    ["Iris", "WA", "Iris pseudacorus"],
    ["Broom", "OR", "Cytisus scoparius"],
    ["Sage", "CO", "Salvia aethiopis"],
    ["Viburnum", "PA", "Viburnum dilatatum"],
    ["Lespedeza", "GA", "Lespedeza cuneata"],
    ["Pondweed", "MN", "Potamogeton crispus"],
    ["Cordgrass", "WA", "Spartina alterniflora"],
    ["Iris seeds", "WA", "Iris pseudacorus"],
  ])("%s in %s offers %s and still won't guess", (name, state, plant) => {
    const v = answer(name, state);
    expect(v.rung).toBe("CT");
    const offered = v.candidates?.find((c) => c.name === plant);
    expect(offered?.words).toBeDefined();
    expect(offered?.words).not.toContain("not on any list");
    expect(v.candidates?.[0]?.words).not.toContain("not on any list");
  });

  it("a variety is left out only when its own species is offered with the very same answer, or a stronger one", () => {
    const names = (answer("Lupine", "CA").candidates ?? []).map((c) => c.name);
    expect(names.filter((n) => n.startsWith("Lupinus polyphyllus"))).toEqual(["Lupinus polyphyllus"]);
    for (const key of ["spurge", "bluegrass", "primrose willow", "blackberry", "lupine", "iris"]) for (const state of states) {
      const shown = answer(key, state).candidates ?? [];
      for (const c of shown) for (const o of shown) if (o !== c && c.name.startsWith(`${o.name} `) && o.name.includes(" ") && !c.name.includes("×")) expect(`${key} ${state} ${c.name}: ${c.words}`).not.toBe(`${key} ${state} ${c.name}: ${o.words}`);
    }
  });

  // Review, Dec 24: a whole-genus row ("Tamarix") came in through a list's description of it and said Georgia lists the genus. It doesn't.
  it("never adds a whole genus, and never adds a plant this state doesn't list", async () => {
    expect(answer("Tamarisk", "GA").reason).not.toContain("Tamarix:");
    expect((answer("Tamarisk", "GA").candidates ?? []).map((c) => c.name)).toContain("Tamarix gallica");
    expect(answer("Johnsongrass", "NC").reason).not.toContain("Sorghum:");
    expect(answer("Wild oat", "CA").reason).not.toContain("Avena:");
    expect(answer("Broom", "NY").reason).not.toContain("Cytisus multiflorus");
    const bad: string[] = [];
    for (const [key, hits] of index.byKey) {
      if (hits.length < 2) continue;
      const m = matchName(key, index);
      if (m.usda_symbol || !m.candidates?.length) continue;
      await breathe();
      for (const state of states) for (const c of answer(key, state).candidates ?? []) {
        if (m.candidates.includes(c.symbol)) continue;
        if (!c.name.includes(" ") || c.words.includes("not on any list")) bad.push(`${key} ${state}: ${c.name}: ${c.words}`);
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  }, 120_000);

  it("for every shared name and state, no listed same-genus plant with that name is left out without saying so", async () => {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    const genus = (name: string) => name.split(" ")[0];
    // Species and below only: a whole genus is never added (see the test above). Grouped once, so each name reads only its own genera.
    const byGenus = Map.groupBy([...index.bySymbol.values()].filter((t) => t.accepted_name.includes(" ")), (t) => genus(t.accepted_name));
    const hidden: string[] = [];
    for (const [key, hits] of index.byKey) {
      if (hits.length < 2) continue;
      const m = matchName(key, index);
      if (m.usda_symbol || !m.candidates?.length) continue;
      await breathe();
      const genera = new Set(m.candidates.map((s) => genus(index.bySymbol.get(s)!.accepted_name)));
      const kin = [...genera].flatMap((g) => byGenus.get(g) ?? []).filter((t) => t.common_names.some((c) => norm(c).endsWith(` ${key}`)));
      if (!kin.length) continue;
      for (const state of states) {
        const listed = kin.filter((t) => rungOf(t.usda_symbol, state) !== "NL");
        if (!listed.length) continue;
        const v = answer(key, state);
        const shown = (v.candidates ?? []).map((c) => c.name);
        const more = Number(/\b(\d+) more plants? with that name (is|are) on a list/.exec(v.reason)?.[1] ?? 0);
        // A variety counts as shown when its species is.
        const missing = listed.filter((t) => !shown.some((n) => t.accepted_name === n || t.accepted_name.startsWith(`${n} `)));
        // The card must be full of listed plants before it may leave one out, and it must count every one it leaves out.
        const full = (v.candidates ?? []).length === SHOWN && (v.candidates ?? []).every((c) => !c.words.includes("not on any list"));
        const varietiesOfShown = (t: { accepted_name: string }) => missing.some((o) => o !== t && t.accepted_name.startsWith(`${o.accepted_name} `));
        if (missing.length && (!full || more < missing.filter((t) => !varietiesOfShown(t)).length)) hidden.push(`${key} in ${state}: ${missing[0].accepted_name}`);
      }
    }
    expect(hidden.slice(0, 10)).toEqual([]);
  }, 120_000);
});
