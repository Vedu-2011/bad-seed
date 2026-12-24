import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex, type NameOnly } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { entryWords, shownLimits } from "../lib/copy";
import { chipWords, currentRows } from "../lib/dates";
import { reportDraft } from "../lib/actions";
import { checkList } from "../lib/check";
import { splitList } from "../lib/clean";
import { findPlantName } from "../lib/pagename";
import { shop } from "./shop-names";

// Job 040: one test per finding in _data/cracklehacks/tests/out/review-next-20261220.md.
// Rule: when the app is not sure a legal claim applies, it says less, never more.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const extra: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const index = buildIndex(bundle.taxa, extra, undefined, shop);
const TODAY = "2026-12-20";
const v = (name: string, state: string, today = TODAY) => verdictFor(name, state, bundle, index, today);
/** Everything a person reads for one verdict: chip, reason, every detail row and the report draft. */
const allWords = (name: string, state: string) => {
  const x = v(name, state);
  const draft = reportDraft(x);
  return [chipWords(x, TODAY), x.reason, ...x.entries.flatMap((e) => [entryWords(e), ...shownLimits(e)]), draft?.body ?? ""].join("\n");
};

describe("#1 HIGH: Pennsylvania exempt cultivars", () => {
  it("Frangula alnus ‘Fine Line’ in PA never says banned and offers no report", () => {
    const x = v("Frangula alnus ‘Fine Line’", "PA");
    expect(x.rung).not.toBe("BAN");
    expect(allWords("Frangula alnus ‘Fine Line’", "PA")).not.toMatch(/banned from sale/i);
    expect(reportDraft(x)).toBeNull();
    expect(x.reason).toMatch(/Fine Line/);
    expect(x.reason).toMatch(/exempt/i);
  });
  it("Fine Line with straight quotes and as a trailing word behaves the same", () => {
    for (const name of ["Frangula alnus 'Fine Line'", "Rhamnus frangula 'Fine Line'"]) {
      expect(allWords(name, "PA")).not.toMatch(/banned from sale/i);
      expect(reportDraft(v(name, "PA"))).toBeNull();
    }
  });
  it("plain glossy buckthorn in PA uses scoped words on the card, details and report", () => {
    const x = v("Frangula alnus", "PA");
    expect(x.rung).toBe("VAR");
    for (const e of x.entries.filter((r) => r.variety_only)) expect(entryWords(e)).not.toMatch(/^Banned from sale/);
    const draft = reportDraft(x);
    expect(draft?.body ?? "").not.toMatch(/Banned from sale in Pennsylvania:/);
    expect(draft?.body ?? "").toMatch(/exemptions may apply/i);
  });
});

describe("#2 HIGH: Georgia seed-lot rule", () => {
  it("onion (Allium cepa) in GA is not flagged as law and offers no report", () => {
    const x = v("Allium cepa", "GA");
    expect(["BAN", "LAW", "VAR", "REG"]).not.toContain(x.rung);
    expect(reportDraft(x)).toBeNull();
    expect(x.reason).toMatch(/seed/i);
  });
  it("no seed-only row ever sets a law rung or a report, in any state", () => {
    const seedRows = bundle.entries.filter((e) => (e.limits ?? []).some((l) => /weed seed in seed sold for planting/.test(l)));
    expect(seedRows.length).toBeGreaterThan(0);
    for (const e of seedRows.slice(0, 60)) {
      const name = index.bySymbol.get(e.usda_symbol)?.accepted_name;
      if (!name) continue;
      const x = v(name, e.state === "US" ? "CA" : e.state);
      expect(x.entries).not.toContainEqual(e);
    }
  });
});

describe("#3 HIGH: New Jersey dates and exemptions", () => {
  it("no exact NJ start dates and no flat ban words; membership wording with the law named", () => {
    for (const name of ["Berberis thunbergii", "English ivy"]) {
      const words = allWords(name, "NJ");
      expect(words).not.toMatch(/2027|2030/);
      expect(words).not.toMatch(/banned/i);
      expect(words).toMatch(/New Jersey's invasive plant list/);
      expect(words).toMatch(/P\.L\. 2025, c\.290/);
    }
  });
  it("a VAR row in NJ mentions exemptions; the named exempt cultivar ‘Aurea’ is not reported", () => {
    const x = v("Berberis thunbergii", "NJ");
    expect(x.rung).toBe("VAR");
    expect(allWords("Berberis thunbergii", "NJ")).toMatch(/exempt/i);
    expect(reportDraft(v("Berberis thunbergii ‘Aurea’", "NJ"))).toBeNull();
  });
  it("NJ rows link to the NJDA page (as a short label since review 050)", () => {
    const x = v("Berberis thunbergii", "NJ");
    expect(x.links?.some((l) => /nj\.gov\/agriculture/.test(l.url) && l.label === "NJDA guidance")).toBe(true);
  });
});

describe("#4 MEDIUM: a state with no rows never becomes California", () => {
  it("AZ stays AZ, says its list isn't loaded, and checks the federal list only", () => {
    const r = checkList("Scotch broom", "AZ");
    expect(r.state).toBe("AZ");
    expect(r.notice).toMatch(/Arizona/);
    expect(r.notice).toMatch(/federal/i);
    for (const { v: x } of r.items) for (const e of x.entries) expect(e.state).toBe("US");
    expect(r.items.every(({ draft }) => !draft || !/California/.test(draft.body))).toBe(true);
  });
  it("an invalid code gets a friendly message and no verdicts", () => {
    const r = checkList("Scotch broom", "ZZ");
    expect(r.invalid).toBe(true);
    expect(r.items).toHaveLength(0);
    expect(r.notice).toMatch(/ZZ/);
  });
});

describe("#5 MEDIUM: expired rows, blank og:title, comma lists", () => {
  it("currentRows drops the WI white poplar row after Jan 1, 2027 (plant page + home count use it)", () => {
    const poplar = bundle.entries.filter((e) => e.state === "WI" && e.usda_symbol === "POAL7");
    expect(currentRows(poplar, "2026-12-20")).toHaveLength(poplar.length);
    expect(currentRows(poplar, "2027-01-02")).toHaveLength(0);
  });
  it("a blank og:title falls through to the h1", () => {
    expect(findPlantName({ jsonLd: [], ogTitle: "   ", h1: "Scotch broom" })).toBe("Scotch broom");
    expect(findPlantName({ jsonLd: [], ogTitle: "", h1: "Scotch broom" })).toBe("Scotch broom");
    expect(findPlantName({ jsonLd: [], ogTitle: "$12.99", h1: "Scotch broom" })).toBe("Scotch broom");
  });
  it("comma-separated paste is split; a shop title with a size keeps its comma", () => {
    expect(splitList("Burning bush, Scotch broom")).toEqual(["Burning bush", "Scotch broom"]);
    expect(splitList("Burning bush,Scotch broom\nEnglish ivy")).toEqual(["Burning bush", "Scotch broom", "English ivy"]);
    expect(splitList("Butterfly Bush, 3 Gal. Pot")).toEqual(["Butterfly Bush"]);
    const r = checkList("Burning bush, Scotch broom", "CA");
    expect(r.items.map((i) => i.v.input_text)).toEqual(["Burning bush", "Scotch broom"]);
    expect(r.items[0].v.rung).toBe("NL");
    expect(r.items[1].v.rung).toBe("LAW");
  });
});

describe("#6 LOW: /method wording", () => {
  const src = fs.readFileSync("app/method/page.tsx", "utf8");
  it("doesn't promise a source on every verdict, and doesn't reuse the held-out total for the tuning set", () => {
    expect(src).not.toMatch(/Every verdict shows them/);
    expect(src).not.toMatch(/different set of \{bench\.total\}/);
    expect(fs.readFileSync("app/extension/page.tsx", "utf8")).not.toMatch(/source and date on every answer/);
  });
});
