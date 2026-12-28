import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DataBundle } from "../lib/schema";
import { buildIndex } from "../lib/match";
import { verdictFor } from "../lib/verdict";
import { chipWords } from "../lib/dates";
import { reportDraft } from "../lib/actions";
import { LAW_LABELS, LIST_KIND_WORDS, RUNG_LABEL, entryWords, missingWords } from "../lib/copy";
import MethodPage from "../app/method/page";

// Job 104: NR 40 is Wisconsin's invasive species rule. The noxious weed law there is Wis. Stat. 66.0407, which this list is not.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const index = buildIndex(bundle.taxa, JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8")));
const NAME = "Wisconsin NR 40 Invasive Plant List", TODAY = "2026-12-28";
const rows = bundle.entries.filter((e) => e.state === "WI");
const text = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("Wisconsin's NR 40", () => {
  it("is labelled in the data as an invasive species rule, with its citation, and every label matches a loaded list", () => {
    const wi = LAW_LABELS.find((l) => l.state === "WI")!;
    expect(wi).toMatchObject({ list_name: NAME, label: "invasive species rule", cite: "Wis. Admin. Code ch. NR 40" });
    expect(wi.parts).toMatch(/prohibited plants in NR 40\.04, restricted plants in NR 40\.05/);
    for (const l of LAW_LABELS) {
      expect(l.label).not.toMatch(/noxious/i);
      expect(bundle.entries.some((e) => e.state === l.state && e.list_name === l.list_name), l.list_name).toBe(true);
    }
  });

  it("never reads as a noxious weed list, on any of its rows", () => {
    expect(rows.length).toBeGreaterThan(100);
    expect(new Set(rows.map((e) => e.list_name))).toEqual(new Set([NAME]));
    for (const e of rows) {
      expect(entryWords(e), e.usda_symbol).toMatch(/^In Wisconsin's invasive species rule/);
      expect(entryWords(e), e.usda_symbol).not.toMatch(/noxious/i);
    }
    for (const words of [RUNG_LABEL.LAW("WI"), LIST_KIND_WORDS.state_noxious("WI"), missingWords("WI", bundle.missing_lists!.WI[0])]) {
      expect(words).toContain("Wisconsin's invasive species rule");
      expect(words).not.toMatch(/noxious/i);
    }
  });

  it("says so in every answer the shopper reads, and in the report draft", () => {
    let law = 0, drafts = 0;
    for (const t of bundle.taxa.filter((t) => rows.some((e) => e.usda_symbol === t.usda_symbol))) {
      const v = verdictFor(t.accepted_name, "WI", bundle, index, TODAY);
      if (v.top?.state !== "WI") continue; // the federal list leads: that one is a noxious weed list
      expect(`${chipWords(v, TODAY)} ${v.reason}`, t.usda_symbol).not.toMatch(/noxious/i);
      if (v.rung === "LAW") { law++; expect(v.reason).toContain("Wisconsin's invasive species rule (Wis. Admin. Code ch. NR 40), which is law."); }
      const draft = reportDraft(v);
      if (draft) { drafts++; expect(`${draft.subject} ${draft.body}`).toContain("may be in an invasive species rule"); expect(`${draft.subject} ${draft.body}`).not.toMatch(/noxious/i); }
    }
    expect(law).toBeGreaterThan(80);
    expect(drafts).toBeGreaterThan(80);
    const some = verdictFor("reed canary grass", "WI", bundle, index, TODAY);
    expect(some.rung).toBe("VAR");
    expect(some.reason).toContain("Wisconsin's invasive species rule names only some kinds of");
    expect(some.reason).not.toMatch(/noxious/i);
  });

  it("is explained on /method, next to the law it is not", () => {
    const page = text(renderToStaticMarkup(createElement(MethodPage)));
    expect(page).toContain("In Wisconsin's invasive species rule: this one is Wis. Admin. Code ch. NR 40");
    expect(page).toContain("Wisconsin's noxious weed law is Wis. Stat. 66.0407, a different law.");
    expect(page).toContain("Wisconsin: invasive species rule (I only have part of it)");
    expect(page).not.toMatch(/Wisconsin: noxious weed list/);
  });

  it("says so for a named variety, on /data, and in the built extension", () => {
    for (const name of ["Caragana arborescens 'Pendula'", "Burning bush 'Nordine'", "Tanacetum vulgare 'Aureum'", "Burning bush 'Fireball'"]) {
      const v = verdictFor(name, "WI", bundle, index, TODAY), said = `${chipWords(v, TODAY)} ${v.reason} ${v.cultivar_note ?? ""}`;
      expect(said, name).not.toMatch(/Wisconsin's noxious weed list/);
    }
    expect(verdictFor("Tanacetum vulgare 'Aureum'", "WI", bundle, index, TODAY).reason).toContain("Wisconsin's invasive species rule names");
    expect(fs.readFileSync("app/data/page.tsx", "utf8")).not.toContain("one plant on the state’s noxious weed list");
    expect(fs.readFileSync("public/bad-seed-content.js", "utf8")).toContain("invasive species rule");
  });

  it("leaves other states' words alone", () => {
    expect(verdictFor("Scotch broom", "OR", bundle, index, TODAY).reason).toBe("It is on Oregon's noxious weed list, which is law.");
  });
});
