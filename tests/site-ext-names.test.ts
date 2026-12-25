import fs from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { loadBundle, loadIndex } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, matchName, extensionNames, type NameIndex, type NameOnly } from "../lib/match";
import type { DataBundle, NameMatch } from "../lib/schema";
import { verdictFor } from "../lib/verdict";
import { shop } from "./shop-names";

// The extension ships a small part of the USDA name list. Every USDA name has to get the site's answer, or "Can't tell" for a plant no list names.
const site = loadBundle();
const siteIndex = loadIndex();
let ext: DataBundle;
let extIndex: NameIndex;
let names: string[];

beforeAll(() => {
  const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
  ext = expandBundle(JSON.stringify(compactBundle({ ...site, ...extensionNames(site, other, shop) }, {}))).bundle;
  extIndex = indexFor(ext);
  names = [...new Set([...site.taxa.flatMap((t) => [t.accepted_name, ...t.synonyms, ...t.common_names]), ...other.flatMap(([, name, old, common]) => [name, ...old, ...common])])];
}, 60_000);

/** What each reader makes of every name, read once: two tests go through all 80,000. */
let reads: { name: string; onSite: NameMatch; inExt: NameMatch }[] | undefined;
const allReads = () => (reads ??= names.map((name) => ({ name, onSite: matchName(name, siteIndex, { suggest: false }), inExt: matchName(name, extIndex, { suggest: false }) })));

const inExt = (name: string, state: string) => verdictFor(name, state, ext, extIndex).rung;
const onSite = (name: string, state: string) => verdictFor(name, state, site, siteIndex).rung;

describe("the extension reads names like the site", () => {
  it.each([["Crotalaria juncea", "AR"], ["Sunn hemp", "AR"], ["Cardinal climber", "AR"]])("%s is on %s's list through its genus", (name, state) => {
    expect([onSite(name, state), inExt(name, state)]).toEqual(["LAW", "LAW"]);
  });
  it.each([["Utah bird's-foot trefoil", "AK"], ["Artemisia vulgaris subsp. michauxiana", "NY"], ["Myriophyllum spicatum subsp. exalbescens", "CA"]])("%s isn't mistaken for a listed plant in %s", (name, state) => {
    expect([onSite(name, state), inExt(name, state)]).toEqual(["NL", "NL"]);
  });

  it.each([["Agrostis indica smut grass", "FL"], ["Scaevola frutescens beach naupaka", "FL"]])("%s: an old Latin name still counts in %s", (name, state) => {
    expect(inExt(name, state)).toBe(onSite(name, state));
  });
  it.each([["Euonymus 'Fire Ball' Burning Bush", "Burning Bush 'Fire Ball'", "WI"], ["Berberis 'Aurea' Japanese Barberry", "Japanese Barberry 'Aurea'", "PA"], ["Berberis 'Aurea' Japanese Barberry", "Japanese Barberry 'Aurea'", "WV"]])("%s keeps its variety, like %s in %s", (name, same, state) => {
    expect([onSite(name, state), inExt(name, state)]).toEqual(["VAR", "VAR"]);
    expect(onSite(same, state)).toBe("VAR");
  });

  it.each(["southern sugar maple", "western red columbine", "southern shagbark hickory", "western water hemlock", "American lily-of-the-valley", "western hound's tongue", "American wild carrot", "western bird's-foot trefoil", "American bird's-foot trefoil", "northern pin oak", "American black nightshade"])("%s is its own plant, not a listed one with a word in front", (name) => {
    const m = matchName(name, siteIndex, { suggest: false });
    expect(m.usda_symbol).toBeTruthy();
    expect(matchName(name, extIndex, { suggest: false }).usda_symbol).toBe(m.usda_symbol);
  });
  it("no USDA name with an origin word in front is \"Can't tell\" in the extension when the site knows it", () => {
    expect(allReads().filter((r) => r.inExt.near && r.onSite.usda_symbol).map((r) => r.name)).toEqual([]);
  }, 60_000);

  it("every USDA name gets the same answer in every state that lists the plant or a relative", () => {
    expect(names.length).toBeGreaterThan(80_000);
    const words = (s: string) => siteIndex.bySymbol.get(s)!.accepted_name.toLowerCase().split(/\s+/);
    // Listed names, whole and as a species. A plant is near a row if its genus or its species is one of them.
    const states = new Map<string, Set<string>>();
    for (const e of site.entries) for (const k of [words(e.usda_symbol).join(" "), words(e.usda_symbol).slice(0, 2).join(" ")]) states.set(k, (states.get(k) ?? new Set()).add(e.state === "US" ? "CA" : e.state));
    const bad: string[] = [];
    for (const { name, onSite: m, inExt: n } of allReads()) {
      const [a, b] = [m.usda_symbol, n.usda_symbol];
      if (a === b && m.variety_text === n.variety_text && m.cultivar_text === n.cultivar_text) continue;
      const near = new Set([a, b].flatMap((s) => (s ? [words(s)[0], words(s).slice(0, 2).join(" ")] : [])).flatMap((k) => [...(states.get(k) ?? [])]));
      for (const state of near) {
        const [x, y] = [onSite(name, state), inExt(name, state)];
        if (x !== y && !(x === "NL" && y === "CT")) bad.push(`${state} ${name}: site ${x}, extension ${y}`);
      }
    }
    expect(bad).toEqual([]);
  }, 60_000);
});
