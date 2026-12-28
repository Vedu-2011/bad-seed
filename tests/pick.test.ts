// "Type the plant's name" under a "Can't tell" (lib/pick.ts): when it shows, what it offers, and what it answers. Real data, site and extension.
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { checkList } from "./matcher-list";
import { normalizeKey } from "@/lib/clean";
import { loadBundle, loadIndex, loadOtherNames } from "@/lib/data";
import { compactBundle, expandBundle } from "@/lib/ext-bundle";
import { indexFor, nameOnlyFor } from "@/lib/match";
import { answerPick, answerTyped, countWords, findPlants, SHOWN, suggestPlants, type PickReply } from "@/lib/pick";
import { MAX_NAME, needsName, NOT_IN_DATA, NOTHING_TYPED, ONE_AT_A_TIME, SPELLING, PICK_NOTE } from "@/lib/pick-rule";
import { offeredStates, STATE_NAMES } from "@/lib/states";
import { isSeedOnly } from "@/lib/copy";
import { verdictFor } from "@/lib/verdict";
import { GET } from "@/app/plant-names/route";

const bundle = loadBundle();
const index = loadIndex();
const ext = expandBundle(compactBundle({ ...bundle, name_only: nameOnlyFor(bundle, loadOtherNames()) }, {})).bundle;
const extIndex = indexFor(ext);
const both = [["site", bundle, index], ["extension", ext, extIndex]] as const;
const first = (text: string, state = "NY") => checkList(text, state).items[0].v;
const answered = (r: PickReply) => { if (r.kind !== "answer") throw new Error(`no answer: ${r.say}`); return r.answer; };
const NO_LISTS = Object.keys(STATE_NAMES).filter((s) => s !== "US" && !offeredStates(bundle.entries, (e) => !isSeedOnly(e)).includes(s));

describe("the box shows only when a name would help", () => {
  it.each(["Midnight Sparkle Patio Favorite", "zzqq", "https://shop.example/p/1", "rose"])("shows for %s", (t) => expect(needsName(first(t))).toBe(true));
  it("shows for a sentence with no plant in it", () => expect(needsName(first("what should I buy for my yard this spring?"))).toBe(true));
  it("stays away when the plant is known, listed or not", () => {
    for (const t of ["Burning bush", "Kudzu", "Red maple"]) expect([t, needsName(first(t))]).toEqual([t, false]);
  });
  it("stays away when the plant is known and only the kind or the list is unclear", () => {
    const kind = verdictFor("Lonicera japonica var. madeupii", "NY", bundle, index);
    expect(kind.rung).toBe("CT");
    expect(needsName(kind)).toBe(false);
  });
  it("stays away when the card already offers the plants the line could be", () => {
    const several = verdictFor("salt cedar", "NY", bundle, index);
    expect(several.candidates?.length).toBeGreaterThan(1);
    expect(needsName(several)).toBe(false);
    expect(needsName({ rung: "CT", no_name: true, split: ["kudzu", "ivy"] })).toBe(false);
  });
  it("a state without its own list: a known plant gets no box, and it is no name problem", () => {
    expect(NO_LISTS.length).toBeGreaterThan(0);
    for (const s of NO_LISTS) {
      const v = first("Burning bush", s);
      expect([s, v.federal_only, needsName(v)]).toEqual([s, true, false]);
    }
  });
});

describe.each(both)("a found name, %s data", (_, b, ix) => {
  it("a common name of one plant gets that plant's own answer", () => {
    const { option, v } = answered(answerTyped("burning bush", "NH", b, ix));
    expect(option).toMatchObject({ symbol: "EUAL13", name: "Euonymus alatus" });
    expect(v).toEqual(verdictFor("burning bush", "NH", b, ix));
    expect(v.entries.length).toBeGreaterThan(0);
  });
  it("a scientific name, in any case and with spaces around it", () => {
    expect(answered(answerTyped("  EUONYMUS alatus ", "NH", b, ix)).option.symbol).toBe("EUAL13");
  });
  it("picking gives the same answer as the scientific name does, for every listed plant", () => {
    for (const t of b.taxa) {
      const { v } = answerPick({ symbol: t.usda_symbol, common: "", name: t.accepted_name }, "NY", b, ix);
      expect(v).toEqual(verdictFor(t.accepted_name, "NY", b, ix));
      expect(v.usda_symbol).toBe(t.usda_symbol);
    }
  });
  it("changing the state after a pick answers for the same plant with the new state's lists", () => {
    const { option } = answered(answerTyped("burning bush", "CA", b, ix));
    expect(answerPick(option, "CA", b, ix).v.rung).toBe("NL");
    expect(answerPick(option, "NH", b, ix).v).toMatchObject({ state: "NH", rung: verdictFor("Euonymus alatus", "NH", b, ix).rung });
  });
  it("a typed cultivar still counts after the state changes and changes back", () => {
    const typed = "Frangula alnus 'Fine Line'";
    const first = answered(answerTyped(typed, "PA", b, ix));
    expect(first.v).toEqual(verdictFor(typed, "PA", b, ix));
    const away = answerPick(first.option, "NY", b, ix);
    expect(away.v).toEqual(verdictFor(typed, "NY", b, ix));
    expect(answerPick(away.option, "PA", b, ix)).toEqual(first);
  });
  it("a state without its own lists says so", () => {
    for (const s of NO_LISTS) expect(answered(answerTyped("burning bush", s, b, ix)).v).toMatchObject({ rung: "NL", federal_only: true });
  });
});

describe("one name for several plants", () => {
  const shared = new Map<string, Set<string>>();
  for (const t of index.bySymbol.values()) for (const c of t.common_names) { const k = normalizeKey(c); shared.set(k, (shared.get(k) ?? new Set()).add(t.usda_symbol)); }
  it("shows every one of them and picks none, even past the usual length", () => {
    const biggest = [...shared].sort((a, b) => b[1].size - a[1].size)[0];
    expect(biggest[1].size).toBeGreaterThan(SHOWN);
    for (const [name, plants] of [biggest, ...[...shared].filter(([, p]) => p.size > 1).slice(0, 15)]) {
      const typing = suggestPlants(name, index).options.map((o) => o.symbol);
      for (const p of plants) expect(typing).toContain(p);
      const r = answerTyped(name, "NY", bundle, index);
      if (r.kind !== "choose") throw new Error(`${name} was not left to the reader`);
      const offered = r.options.map((o) => o.symbol);
      for (const p of plants) expect(offered).toContain(p);
    }
  });
  it.each(["wisteria", "phragmites", "sorghum", "alyssum"])("%s is a scientific name and other plants' everyday name, so the reader picks", (t) => {
    for (const [b, ix] of [[bundle, index], ...both.map(([, b2, ix2]) => [b2, ix2] as const)] as const) {
      const r = answerTyped(t, "NY", b, ix);
      if (findPlants(t, ix).exact > 1) expect(r.kind).toBe("choose");
    }
    expect(answerTyped(t, "NY", bundle, index).kind).toBe("choose");
  });
  it("iris offers the irises that lists name, not only the two hybrids USDA calls iris", () => {
    for (const r of [answerTyped("iris", "NY", bundle, index), suggestPlants("iris", index)]) expect(("options" in r ? r.options : []).map((o) => o.name)).toContain("Iris pseudacorus");
    expect(answerTyped("iris", "NY", bundle, index)).toMatchObject({ kind: "choose", say: expect.stringMatching(/^“iris” fits \d+ plants\. Here are \d+\. Pick the one you mean/) });
  });
  it("a close spelling is offered, never answered", () => {
    expect(answerTyped("kudzuu", "NY", bundle, index)).toMatchObject({ kind: "choose", say: SPELLING });
    expect(answerTyped("kudzuu", "NY", bundle, index)).toHaveProperty("options.0.name", expect.stringMatching(/^Pueraria/));
  });
  it("part of a name lists plants to pick from, with a count of the rest", () => {
    const found = findPlants("maple", index);
    expect(found.options).toHaveLength(SHOWN);
    expect(countWords(found)).toBe(`Showing ${SHOWN} of ${found.total.toLocaleString("en-US")} plants. Type more of the name, or pick one.`);
    expect(answerTyped("Acer", "NY", bundle, index).kind).toBe("choose");
  });
  it("one part match is still offered, never chosen", () => {
    const only = "alliaria petiol";
    expect(findPlants(only, index)).toMatchObject({ total: 1, exact: 0 });
    expect(countWords(findPlants(only, index))).toBe("1 plant fits. Pick it if that's the one you mean.");
    expect(answerTyped(only, "NY", bundle, index)).toMatchObject({ kind: "choose", options: [{ name: "Alliaria petiolata" }] });
  });
  it("every line has the scientific name", () => {
    for (const t of ["maple", "ivy", "rose", "Acer"]) for (const o of findPlants(t, index).options) expect(o.name).toMatch(/^[A-Z×]/);
  });
  it("shows the other scientific name when that is what was typed", () => {
    const t = [...index.bySymbol.values()].find((x) => x.synonyms.length && index.byKey.get(normalizeKey(x.synonyms[0]))?.length === 1)!;
    expect(findPlants(t.synonyms[0], index).options[0]).toMatchObject({ symbol: t.usda_symbol, name: t.accepted_name });
  });
});

describe.each(both)("names I can't use, %s data", (_, b, ix) => {
  const ask = (t: string) => answerTyped(t, "NY", b, ix);
  it("an unknown name says so and answers nothing", () => expect(ask("Glimmerwort of Nowhere")).toEqual({ kind: "none", say: NOT_IN_DATA }));
  it("empty or only spaces", () => { for (const t of ["", "   ", "\t"]) expect(ask(t)).toEqual({ kind: "none", say: NOTHING_TYPED }); });
  it("very long text is cut and never answers", () => {
    expect(ask("q".repeat(50_000))).toEqual({ kind: "none", say: NOT_IN_DATA });
    expect(suggestPlants("a ".repeat(50_000), ix).options.length).toBeLessThanOrEqual(SHOWN);
    expect(ask(`${" ".repeat(MAX_NAME)}kudzu`)).toEqual({ kind: "none", say: NOTHING_TYPED });
  });
  it.each(["<img src=x onerror=alert(1)>", "'; DROP TABLE plants; --", "日本の植物", "🌱🌱🌱", "\u202Eabc\u0000", "((((", "[a-z]+$", "__proto__", "constructor"])("odd characters give no answer: %s", (t) => {
    const r = ask(t);
    expect(r.kind).not.toBe("answer");
    expect(suggestPlants(t, ix).options.every((o) => ix.bySymbol.has(o.symbol))).toBe(true);
  });
  it.each(["kudzu, burning bush", "kudzu and burning bush", "burning bush red maple"])("two plants on one line are not answered as one: %s", (t) => expect(ask(t)).toEqual({ kind: "none", say: ONE_AT_A_TIME }));
});

describe("a pick stays apart from the card's own answer", () => {
  it("says who picked the plant", () => expect(PICK_NOTE).toBe("This answer is for the plant you picked, not for what the shop is selling."));
  it("the pasted list and its fixed cart are the same before and after", () => {
    const before = JSON.stringify(checkList("Midnight Sparkle\nKudzu", "NY"));
    answerTyped("kudzu", "NY", bundle, index);
    expect(JSON.stringify(checkList("Midnight Sparkle\nKudzu", "NY"))).toBe(before);
  });
  it("no score, benchmark or count reads it", () => {
    const users = ["app", "components", "lib", "scripts", "extension/src"].flatMap((d) => fs.readdirSync(d, { recursive: true, encoding: "utf8" }).map((f) => `${d}/${f}`))
      .filter((f) => /\.(tsx?|mjs)$/.test(f) && /from "[^"]*\/(?:pick|pick-rule|pick-data|NamePick)"/.test(fs.readFileSync(f, "utf8"))).sort();
    expect(users).toEqual(["components/home/ShopCheck.tsx", "components/verdict/NamePick.tsx", "components/verdict/PickedAnswer.tsx", "components/verdict/QuestionCard.tsx", "components/verdict/VerdictCard.tsx", "components/verdict/pick-data.ts", "components/verdict/pick-tools.ts",
      "extension/src/ask.ts", "extension/src/content.ts", "extension/src/pick.ts", "lib/check.ts", "lib/confirm.ts", "lib/pick.ts"]);
  });
});

describe("the names file", () => {
  it("is the site's own data, so the box in the browser answers the way the server does", async () => {
    const got = expandBundle(await GET().json()).bundle;
    const ix = indexFor(got);
    expect(ix.bySymbol.size).toBe(index.bySymbol.size);
    for (const t of ["burning bush", "Tomato", "hybrid oak", "zzqq", "Hedera helix"]) expect(answerTyped(t, "OR", got, ix)).toEqual(answerTyped(t, "OR", bundle, index));
  }, 30_000); // reads every plant name a second time
  it("no scientific name is longer than the box allows", () => {
    for (const t of index.bySymbol.values()) expect(t.accepted_name.length).toBeLessThanOrEqual(MAX_NAME);
  });
});
