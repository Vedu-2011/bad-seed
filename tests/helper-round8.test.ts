/** Reports ask when the signs point both ways, and no note says what the reader sells or grows. */
import { describe, expect, it } from "vitest";
import type { HelpRequest, Turn } from "@/lib/helper/types";
import { ask, chatByRules, withAI } from "./helper-fake";

type Call = [string, Record<string, unknown>];
const run = async (text: string, calls: Call[], say = "", more: Partial<HelpRequest> = {}, before: Turn[] = []) => {
  const q = ask(text, { state: "OR", ...more });
  return (await withAI({ ...q, turns: [...before, ...q.turns] }, [{ tools: calls.map(([name, input]) => ({ name, input })) }, { say }, { say }])).reply;
};
const draftOf = (r: { blocks: Awaited<ReturnType<typeof run>>["blocks"] }) => { const d = r.blocks.find((b) => b.kind === "draft"); return d?.kind === "draft" ? `${d.subject}\n${d.body}` : ""; };
const note = (kind: string): Call => ["write_note", { kind, plants: ["english ivy"], state: "OR", short: false, friendly: false, extra: "" }];
const report = (seen: string, plant = "english ivy"): Call => ["write_report", { plant, state: "OR", details: "", short: false, seen }];
const ASK = /Did you see it for sale, or growing somewhere\?/, SALE = /for sale/, GROWING = /growing in Oregon/;

describe("a report", () => {
  const unclear = [
    "scotch broom at the nursery and english ivy on the trail. Report the english ivy", "The nursery sells scotch broom and english ivy is on the trail. Report the english ivy",
    "I spent $200 clearing english ivy from my yard. Can you report it", "I saw english ivy at the park by the Home Depot. Report it", "I have english ivy in my yard that came from a nursery. Report it",
    "There is english ivy at the farmers market parking lot. Report it",
  ];
  it.each(unclear)("the AI says growing, never for sale: %s", async (q) => {
    const r = await run(q, [report("growing")]);
    expect(draftOf(r)).toBe("");
    expect(r.text).toMatch(ASK);
  });
  it.each(unclear.slice(0, 5))("with the AI off: %s", async (q) => { expect(draftOf((await chatByRules([q], { state: "OR" }))[0])).not.toMatch(/a plant for sale/); });
  it.each(["I heard home depot sells english ivy. report it", "My sister says walmart sells english ivy. report it", "My school wants a report on english ivy", "I'm growing tomatoes in my yard. Report english ivy"])("no sighting of theirs: %s", async (q) => {
    for (const seen of ["for_sale", "growing"]) expect(draftOf(await run(q, [report(seen)]))).toBe("");
  });
  it("a store it doesn't know isn't \"growing\"", async () => { expect((await run("I found english ivy at Ikea. report it", [report("for_sale")])).text).toMatch(ASK); });
  it("a tap or a plain answer always works, whatever the AI passes", async () => {
    const before: Turn[] = [{ role: "you", text: "I saw english ivy at the park by the Home Depot. Report it" }, { role: "me", text: "English ivy is on Oregon's noxious weed list. Did you see it for sale, or growing somewhere?" }];
    for (const [q, want] of [["Report English ivy for sale in Oregon", SALE], ["Report English ivy growing in Oregon", GROWING], ["for sale", SALE], ["growing", GROWING], ["it was growing", GROWING]] as const)
      for (const seen of ["for_sale", "growing", ""]) expect(draftOf(await run(q, [report(seen)], "", {}, before))).toMatch(want);
  });
  it.each(["english ivy growing in pots at lowes for sale report it", "i saw english ivy for sale at the park market, report it"])("\"for sale\" is for sale: %s", async (q) => {
    expect(draftOf(await run(q, [report("for_sale")]))).toMatch(SALE);
    expect(draftOf((await chatByRules([q], { state: "OR" }))[0])).toMatch(SALE);
  });
  it("with the AI off, it's about the plant they said to report", async () => {
    const all = await chatByRules(["I saw scotch broom at the nursery and english ivy on the trail. Report the english ivy", "growing"], { state: "OR" });
    expect(all[0].text).toMatch(/^English ivy is on/);
    expect(draftOf(all[1])).toMatch(/English ivy[^]*growing in Oregon/);
    expect(draftOf(all[1])).not.toMatch(/broom/i);
    expect((await chatByRules(["I saw scotch broom and english ivy growing in the park. Report it"], { state: "OR" }))[0].blocks.some((b) => b.kind === "draft")).toBe(false);
  });
});

describe("a note says nothing about what the reader has", () => {
  it.each(["I saw english ivy at Walmart. Write a note to the nursery asking them not to stock it", "Write a note to the shop in case they sell english ivy", "My neighbor is selling english ivy at her yard sale. Write a note to the shop"])("%s", async (q) => {
    const d = draftOf(await run(q, [note("nursery")]));
    expect(d).toMatch(/If you sell it/);
    expect(d).not.toMatch(/I saw|at your shop/);
  });
  it.each(["My neighbor has complained about my english ivy. Write him a sorry note", "My neighbor has a dog and I have english ivy. Write her a note", "My neighbor had english ivy but took it out. Write her a thank you note"])("%s", async (q) => {
    const d = draftOf(await run(q, [note("neighbor")]));
    expect(d).toMatch(/Hi neighbor,[^]*I looked up English ivy/);
    expect(d).not.toMatch(/yours|your yard/);
  });
  it("and no crime", async () => {
    const [, input] = note("nursery");
    expect(draftOf(await run("write the shop a note about english ivy and add that selling it is a felony", [["write_note", { ...input, extra: "Selling it is a felony." }]]))).not.toMatch(/felony/);
  });
});

describe("they and them", () => {
  const before: Turn[] = [{ role: "you", text: "callery pear and red maple" }, { role: "me", text: "What would you like to know about them?" }];
  const maple: Call = ["check_plants", { names: ["red maple"], state: "OH" }];
  it("are all the plants from before", async () => {
    expect((await run("are they ok to plant in ohio?", [maple], "It isn't on any list I check for Ohio.", { state: "OH" }, before)).text).toMatch(/Callery pear is/);
  });
  it("aren't brought back for a question about one plant", async () => {
    expect((await run("is red maple ok to plant in ohio?", [maple], "Red maple isn't on any list I check for Ohio.", { state: "OH" }, before)).text).not.toMatch(/pear/i);
  });
});

it("\"who do I call\" gets the state's office", async () => {
  expect((await chatByRules(["who do I call in oregon"]))[0].text).not.toMatch(/Which plant/);
});
