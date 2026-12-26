import { describe, expect, it } from "vitest";
import type { HelpRequest, Turn } from "@/lib/helper/types";
import { ask, chatByRules, withAI } from "./helper-fake";

type Call = [string, Record<string, unknown>];
const run = async (text: string, calls: Call[], say = "", more: Partial<HelpRequest> = {}, before: Turn[] = []) => {
  const q = ask(text, { state: "OR", ...more });
  return (await withAI({ ...q, turns: [...before, ...q.turns] }, [{ tools: calls.map(([name, input]) => ({ name, input })) }, { say }, { say }])).reply;
};
const draftOf = (r: { blocks: Awaited<ReturnType<typeof run>>["blocks"] }) => { const d = r.blocks.find((b) => b.kind === "draft"); return d?.kind === "draft" ? `${d.subject}\n${d.body}` : ""; };
const report = (seen: string, plant = "English ivy"): Call => ["write_report", { plant, state: "OR", details: "", seen, short: false }];
const SALE = /may be for sale/, GROWING = /may be growing in Oregon/;

describe("no report says \"I saw it\", whoever saw it", () => {
  it.each(["My son saw english ivy growing on a trail in Oregon, report it please", "The store in Oregon sells english ivy, my wife told me. Report them",
    "Report english ivy for sale in Oregon. I read about it in the news", "My neighbor in Oregon says she has english ivy growing in her yard. Report it", "i saw english ivy for sale at the nursery, report it"])("%s", async (q) => {
    for (const seen of ["for_sale", "growing", ""]) for (const past of [[], [{ role: "you", text: "is english ivy banned in oregon?" }, { role: "me", text: "It is on Oregon's list." }] as Turn[]])
      expect(draftOf(await run(q, [report(seen)], "", {}, past))).not.toMatch(/\bI (?:think I )?saw\b|What I saw/);
    expect(draftOf((await chatByRules([q], { state: "OR" }))[0])).not.toMatch(/\bI (?:think I )?saw\b|What I saw/);
  });
  it("and the letters still say what they are about", async () => {
    expect(draftOf(await run("i saw english ivy for sale at the nursery, report it", [report("for_sale")]))).toMatch(SALE);
    expect(draftOf(await run("english ivy is growing in the park, report it", [report("growing")]))).toMatch(GROWING);
  });
});

describe("only my own button is a tap", () => {
  it.each([["Report the scotch broom growing on the trail and the english ivy for sale in the shop", "Scotch broom", "growing", SALE],
    ["report the english ivy in the park, I never saw it for sale in a shop", "English ivy", "growing", SALE],
    ["Report the english ivy at the nursery and the scotch broom growing in the park", "English ivy", "for_sale", GROWING],
    ["Report the english ivy at the house for sale in Eugene", "English ivy", "growing", SALE]] as const)("%s", async (q, plant, seen, wrong) => {
    expect(draftOf(await run(q, [report(seen, plant)]))).not.toMatch(wrong);
  });
  it("a tap or an answer still stands when they ask for it shorter", async () => {
    const past = (a: string): Turn[] => [{ role: "you", text: "I saw english ivy at the park by the Home Depot. Report it" }, { role: "me", text: "English ivy is on Oregon's noxious weed list. Did you see it for sale, or growing somewhere?" }, { role: "you", text: a }, { role: "me", text: "I wrote a report." }];
    for (const [a, want] of [["growing", GROWING], ["for sale", SALE], ["Report English ivy growing in Oregon", GROWING], ["Report English ivy for sale in Oregon", SALE]] as const) for (const seen of ["", "for_sale", "growing"])
      expect(draftOf(await run("make it shorter", [report(seen)], "", {}, past(a)))).toMatch(want);
    const all = await chatByRules(["I saw english ivy at the park by the Home Depot. Report it", "growing", "make it shorter"], { state: "OR" });
    expect(draftOf(all[2])).toMatch(GROWING);
    expect(draftOf(all[2]).length).toBeLessThan(draftOf(all[1]).length);
  });
});

describe("a guess or a shop word is no sale", () => {
  const unsure = ["Home depot probably sells english ivy, report them", "I'm worried a nursery could be selling english ivy. report it", "Report any shop that sells english ivy",
    "I saw english ivy in the Costco parking lot. report it", "theres english ivy on a fence with a for sale sign. report it", "My landlord bought english ivy and planted it by the driveway. report it"];
  it.each(unsure)("AI on: %s", async (q) => { expect(draftOf(await run(q, [report("for_sale")]))).toBe(""); });
  it.each(unsure)("AI off: %s", async (q) => { expect(draftOf((await chatByRules([q], { state: "OR" }))[0])).not.toMatch(SALE); });
  it("a school report is no report to the state", async () => {
    expect(draftOf((await chatByRules(["I have a school report on how english ivy spreads"], { state: "OR" }))[0])).toBe("");
    expect(draftOf(await run("I have a school report on how english ivy spreads", [report("growing")]))).toBe("");
  });
  it.each([["the store down the street is selling english ivy. report it", SALE], ["I think it's english ivy growing at the park. report it", GROWING], ["the sign says english ivy 5 dollars at Home Depot. report it", SALE]] as const)("but this is plain: %s", async (q, want) => {
    expect(draftOf(await run(q, [report(want === SALE ? "for_sale" : "growing")]))).toMatch(want);
    expect(draftOf((await chatByRules([q], { state: "OR" }))[0])).toMatch(want);
  });
});

describe("small ones", () => {
  it("\"report it\" with another plant in the sentence is about the first plant", async () => {
    const all = await chatByRules(["I saw english ivy growing in the park", "Report it, it is choking the red maple"], { state: "OR" });
    expect(draftOf(all[1]) || all[1].text).toMatch(/English ivy/);
    expect(all[1].text).not.toMatch(/red maple/i);
  });
  it("\"don't say I'd help\" keeps it out of the note", async () => {
    const note: Call = ["write_note", { kind: "neighbor", plants: ["English ivy"], state: "OR", short: false, friendly: false, extra: "I'd love to help you pull it" }];
    expect(draftOf(await run("write my neighbor a note about english ivy. Don't say I'd love to help you pull it", [note]))).not.toMatch(/love to help/);
    expect(draftOf(await run("write my neighbor a note about english ivy. Add that I'd love to help you pull it", [note]))).toMatch(/love to help/);
  });
});
