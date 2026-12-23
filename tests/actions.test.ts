import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { DataBundle } from "../lib/schema";
import { buildIndex } from "../lib/match";
import { verdictFor, rowsFor } from "../lib/verdict";
import { fixCart, reportDraft, swapsFor, mailtoFor, usdaUrl } from "../lib/actions";
import { OFFICES } from "../lib/offices";
import { splitList } from "../lib/clean";

const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const swaps: Record<string, Record<string, string[]>> = JSON.parse(fs.readFileSync("public-data/live/swaps_by_state.json", "utf8"));
const index = buildIndex(bundle.taxa);
const run = (names: string[], state: string) => {
  const listed = new Set(rowsFor(bundle, state).map((e) => e.usda_symbol));
  const verdicts = names.map((n) => verdictFor(n, state, bundle, index));
  const swapsOf = (v: (typeof verdicts)[number]) => swapsFor(v, swaps[state], index.bySymbol, listed);
  return { verdicts, swapsOf, listed };
};

describe("Fix my cart", () => {
  it("swaps Scotch broom in Oregon for a plant USDA lists as native to Oregon, keeps a plant on no list", () => {
    const { verdicts, swapsOf, listed } = run(["Scotch broom 1 gal.", "Pacific ninebark"], "OR");
    const cart = fixCart(verdicts, swapsOf);
    expect(cart.lines[0].action).toBe("swap");
    const sw = cart.lines[0].swap!;
    expect(index.bySymbol.get(sw.symbol)!.native_states).toContain("OR");
    expect(listed.has(sw.symbol)).toBe(false);
    expect(sw.url).toBe(usdaUrl(sw.symbol));
    expect(cart.lines[1].action).toBe("keep");
    expect(cart.text.split("\n")[1]).toBe("Pacific ninebark");
    expect(cart.changed).toBe(1);
  });
  it("leaves a can't-tell line as typed and never invents a swap for it", () => {
    const { verdicts, swapsOf } = run(["Zzyzx plant"], "CA");
    const cart = fixCart(verdicts, swapsOf);
    expect(cart.lines[0].action).toBe("check");
    expect(cart.text).toBe("Zzyzx plant");
    expect(cart.changed).toBe(0);
  });
  it("takes out a flagged plant with no swap and names it", () => {
    const { verdicts } = run(["Scotch broom"], "CA");
    const cart = fixCart(verdicts, () => []);
    expect(cart.lines[0].action).toBe("remove");
    expect(cart.text).toMatch(/Taken out \(no native swap in my data\): Scotch broom/);
  });
});

describe("Report this listing", () => {
  it("drafts to the checked CA office and quotes the list row with source and date", () => {
    const v = verdictFor("Scotch broom", "CA", bundle, index);
    const d = reportDraft(v, { listing: "Scotch Broom 1 Gal.", pageUrl: "http://localhost/demo-shop/scotch-broom" })!;
    expect(d.to).toBe(OFFICES.CA.email);
    expect(d.body).toContain(v.top!.source_url);
    expect(d.body).toContain(v.top!.list_name);
    expect(d.body).toContain("Scotch Broom 1 Gal.");
    expect(d.body).not.toMatch(/banned|illegal/i);
    expect(mailtoFor(d)).toMatch(/^mailto:ipcinfo@cdfa\.ca\.gov\?subject=/);
  });
  it("leaves To blank for a state without a checked address, and links the list source instead", () => {
    const v = verdictFor("Burning bush", "NH", bundle, index);
    const d = reportDraft(v)!;
    expect(d.to).toBe("");
    expect(d.officePage).toBe(v.top!.source_url);
    expect(d.body).toContain("The state says:");
  });
  it("offers no report for advice-only or unlisted plants", () => {
    expect(reportDraft(verdictFor("English ivy", "CA", bundle, index))).toBeNull();
    expect(reportDraft(verdictFor("California poppy", "CA", bundle, index))).toBeNull();
  });
});

describe("paste limits", () => {
  it("empty paste gives no lines; a 200-line paste is cut to 50 by default", () => {
    expect(splitList("")).toEqual([]);
    expect(splitList("\n \n")).toEqual([]);
    const big = Array.from({ length: 200 }, (_, i) => (i % 2 ? "Scotch broom" : "English ivy")).join("\n");
    expect(splitList(big)).toHaveLength(50);
    expect(splitList(big, Infinity)).toHaveLength(200);
  });
});
