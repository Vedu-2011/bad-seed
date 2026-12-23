import { describe, expect, it } from "vitest";
import { isSeedOnly, toneOf } from "../lib/copy";
import { loadBundle, loadIndex } from "../lib/data";
import { chipWords } from "../lib/dates";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor } from "../lib/match";
import { STATE_NAMES } from "../lib/states";
import { verdictFor } from "../lib/verdict";

// G3 #4: where I only have the federal list, a plant that isn't on it must not read as cleared.
const bundle = loadBundle();
const ext = expandBundle(JSON.stringify(compactBundle(bundle, {}))).bundle;
const both = [["site", bundle, loadIndex()], ["extension", ext, indexFor(ext)]] as const;
const own = new Set(bundle.entries.map((e) => e.state));
const federalOnly = Object.keys(STATE_NAMES).filter((st) => !own.has(st));

describe.each(both)("%s: places with only the federal list", (_where, b, index) => {
  const v = (name: string, st: string) => verdictFor(name, st, b, index, "2026-12-23");

  it("are Arizona and Massachusetts", () => expect(federalOnly).toEqual(["AZ", "MA"]));

  it.each([["AZ", "Arizona"], ["MA", "Massachusetts"]])("%s: an unflagged plant says I only have the federal list, in the neutral tone", (st, name) => {
    const x = v("Hedera helix", st);
    expect(x).toMatchObject({ rung: "NL", federal_only: true });
    expect(chipWords(x)).toBe(`I only have the federal list for ${name}`);
    expect(toneOf(x)).toBe("na");
    expect(x.reason).toContain("which I haven't loaded yet");
    expect(`${chipWords(x)} ${x.reason}`).not.toMatch(/not on any list/i);
  });

  it("a plant on the federal list is still flagged there", () => {
    const x = v("Heracleum mantegazzianum", "AZ");
    expect(x.rung).toBe("LAW");
    expect(x.federal_only).toBeUndefined();
  });

  it("a state with its own lists keeps its words and the ok tone", () => {
    const x = v("Physocarpus capitatus", "CA");
    expect(x.rung).toBe("NL");
    expect(x.federal_only).toBeUndefined();
    expect(chipWords(x)).toBe("Not on any list I check for California");
    expect(toneOf(x)).toBe("ok");
  });

  it("a state whose only rows are seed rules counts as federal only", () => {
    const seed = b.entries.filter((e) => e.state !== "US" && isSeedOnly(e)).map((e) => ({ ...e, state: "CA" }));
    expect(seed.length).toBeGreaterThan(0);
    const seedy = { ...b, entries: [...b.entries.filter((e) => e.state !== "CA"), ...seed] };
    expect(verdictFor("Physocarpus capitatus", "CA", seedy, index, "2026-12-23").federal_only).toBe(true);
  });
});
