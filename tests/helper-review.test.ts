/** What a fresh reviewer found on Dec 25, 2026. Each test fails on the code from before. */
import { describe, expect, it, vi } from "vitest";
import { arrive, EMPTY, type Memory } from "@/components/helper/memory";
import { answer } from "@/lib/helper/answer";
import { statesIn } from "@/lib/helper/read";
import { countVisit } from "@/lib/helper/limits";
import { memoryStore } from "@/lib/helper/store";
import type { Block } from "@/lib/helper/types";
import { ask, chatByRules, everything, freeGate, withAI } from "./helper-fake";

const names = (list: { name: string; out?: boolean }[]) => list.filter((i) => !i.out).map((i) => i.name);
const update = (input: object) => ({ tools: [{ name: "update_list", input: { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...input } }] });
const onList = (...all: string[]) => ({ state: "OR", list: all.map((name) => ({ name })), listState: "OR" });
const draftOf = (blocks: Block[]) => blocks.find((b): b is Extract<Block, { kind: "draft" }> => b.kind === "draft")!;

describe("taking plants off the list", () => {
  it("a plant that isn't there takes nothing else out", async () => {
    const list = [{ name: "water hyacinth", out: true }, { name: "hydrilla", out: true }, { name: "lavender" }];
    const { reply } = await withAI(ask("take out the roses", { state: "FL", list, listState: "FL" }), [update({ state: "FL", remove: ["roses"] }), { say: "Done." }]);
    expect(reply.list).toEqual(list);
    expect(reply.text).toMatch(/didn't see roses/);
  });
  it("lavender means lavender, not sea lavender", async () => {
    const { reply } = await withAI(ask("remove lavender", onList("sea lavender", "lavender", "red maple")), [update({ remove: ["lavender"] }), { say: "I took out lavender." }]);
    expect(names(reply.list)).toEqual(["sea lavender", "red maple"]);
  });
  it("the maple, with three on the list: asks which one, and keeps all three", async () => {
    const three = onList("red maple", "Norway maple", "sugar maple");
    const { reply } = await withAI(ask("take out the maple", three), [update({ remove: ["maple"] }), { say: "I took out the maple." }]);
    expect(names(reply.list)).toHaveLength(3);
    expect(everything(reply)).toMatch(/Which one should I take out\?.*Take out Norway maple/);
    const all = await withAI(ask("take out all the maples", three), [update({ remove: ["maple"] }), { say: "Done." }]);
    expect(names(all.reply.list)).toEqual([]);
  });
  it("the ivy that was already swapped can still be dropped by its old name", async () => {
    const { reply } = await withAI(ask("actually drop the ivy", { ...onList(), list: [{ name: "salal", was: "English ivy" }, { name: "lavender" }] }), [update({ remove: ["ivy"] }), { say: "Done." }]);
    expect(names(reply.list)).toEqual(["lavender"]);
  });
});

it("a note to the shop has every listed plant in it, not the first five", async () => {
  const seven = ["English ivy", "butterfly bush", "Scotch broom", "yellow flag iris", "Japanese knotweed", "purple loosestrife", "giant hogweed"];
  const [r] = await chatByRules(["Write a note to the shop"], onList(...seven));
  const body = draftOf(r.blocks).body.toLowerCase();
  for (const latin of ["hedera", "buddleja", "cytisus", "iris pseudacorus", "heracleum"]) expect(body).toContain(latin);
  expect(r.text).not.toMatch(/\b5\b/);
});

it("which states ban ivy, with no state named: asks which ivy and says nothing about Oregon", async () => {
  for (const line of ["Which states ban ivy?", "Which states ban broom?"]) {
    const [r] = await chatByRules([line]);
    expect(`${everything(r)} ${r.memo}`).not.toMatch(/Oregon/);
    expect(r.state).toBe("");
    expect(everything(r)).toMatch(/Which states list /);
  }
});

describe("the limits count only what the AI is asked", () => {
  const count = () => ({ off: vi.fn(async () => null) });
  it("a message that's too long, an empty one or a long pasted list doesn't use up a question", async () => {
    for (const text of ["x".repeat(700), "  ", Array.from({ length: 48 }, (_, i) => `English ivy number ${i}`).join("\n")]) {
      const { off } = count();
      await withAI(ask(text, { state: "OR" }), [], { off });
      expect(off).not.toHaveBeenCalled();
    }
  });
  it("a long question isn't refused because the state was put behind it", async () => {
    const long = `Is English ivy ok? ${"I want it by the fence. ".repeat(30)}`.slice(0, 595);
    const [, second] = await chatByRules([long, "Oregon"]);
    expect(second.text).not.toMatch(/a lot for me to read/);
    expect(second.text).toMatch(/noxious weed list/);
  });
  it("time spent holding the money comes off the AI's 25 seconds", async () => {
    let t = 0, given = 0;
    const client = { create: vi.fn(async (_: unknown, o: { timeout: number }) => { given = o.timeout; throw new Error("timeout"); }) };
    await answer(ask("is english ivy ok in oregon"), { client: client as never, model: "claude-haiku-5-5", gate: { ...freeGate, reserve: async () => { t += 9_000; return null; } }, off: async () => { t += 2_000; return null; }, now: () => t });
    expect(given).toBe(14_000);
  });
});

it("a delete of yesterday's scrambled addresses that failed is tried again at the next question", async () => {
  const s = memoryStore(), noon = Date.parse("2026-12-26T20:00:00Z"), day = 86_400_000;
  await countVisit(s, "1.2.3.4", noon);
  const list = vi.spyOn(s, "list").mockRejectedValueOnce(new Error("down"));
  expect(await countVisit(s, "9.9.9.9", noon + day)).toBeNull();
  expect(await s.list("salt/")).toHaveLength(2);
  const remove = vi.spyOn(s, "remove").mockRejectedValueOnce(new Error("down"));
  await countVisit(s, "8.8.8.8", noon + day);
  await countVisit(s, "7.7.7.7", noon + day);
  expect(await s.list("salt/")).toHaveLength(1);
  expect(remove).toHaveBeenCalled();
  list.mockClear();
  await countVisit(s, "6.6.6.6", noon + day);
  expect(list).not.toHaveBeenCalled(); // once it's clean, nobody pays for looking again
});

it("reloading a result page keeps the list changed in the chat, and another page's list replaces it", () => {
  const page = "/result?state=OR&list=ivy";
  const first = arrive({ ...EMPTY, state: "TX", list: [{ name: "old" }] }, page);
  expect(first).toMatchObject({ list: [], state: "OR" });
  const edited: Memory = { ...first, list: [{ name: "salal", was: "ivy" }], listState: "OR" };
  expect(arrive(edited, page).list).toEqual(edited.list);
  expect(arrive(edited, "/result?state=OR&list=broom").list).toEqual([]);
});

it("\"this plant\" on a plant's own page is that plant, whatever the chat was about before", async () => {
  const [, r] = await chatByRules(["what can i plant instead of scotch broom in oregon", "which states list this plant?"], { page: "/plant/HEHE" });
  expect(r.text).toMatch(/English ivy/);
});

describe("says what it did to the list", () => {
  const YARD = { state: "OR", list: [{ name: "butterfly bush" }, { name: "English ivy" }, { name: "lavender" }], listState: "OR" };
  const change = (o: object) => ({ tools: [{ name: "update_list", input: { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o } }] });
  it("says the change and what is listed", async () => {
    const { reply } = await withAI(ask("just swap the bad ones", YARD), [change({ replace_listed: true }), { say: "Butterfly bush and English ivy are both on Oregon's noxious weed list." }]);
    expect(reply.text).toMatch(/^Butterfly bush and English ivy are on Oregon's noxious weed list\. I put in \S.* for butterfly bush and \S.* for English ivy\./);
    const out = await withAI(ask("take out the ivy", YARD), [change({ remove: ["English ivy"] }), { say: "Butterfly bush is on Oregon's noxious weed list." }]);
    expect(out.reply.text).toMatch(/^I took out English ivy\./);
  });
  it("doesn't say it twice, and doesn't say it when nothing changed", async () => {
    const said = await withAI(ask("take out the ivy", YARD), [change({ remove: ["English ivy"] }), { say: "I took out English ivy." }]);
    expect(said.reply.text.match(/took out/g)).toHaveLength(1);
    const same = await withAI(ask("show me the final list", YARD), [change({}), { say: "Butterfly bush and English ivy are both on Oregon's noxious weed list." }]);
    expect(same.reply.text).not.toMatch(/took out|put in/);
    expect(same.reply.text).toMatch(/^Your list is on the card below/);
    expect(same.reply.blocks.some((b) => b.kind === "list")).toBe(true);
  });
  it("with the AI off: the final list, only one plant kept, an empty list", async () => {
    const listOf = (r: { list: { name: string; out?: boolean }[] }) => r.list.filter((i) => !i.out).map((i) => i.name);
    const [all] = await chatByRules(["and can i get the final list in one piece so i can text it to her"], YARD);
    expect(all.blocks.some((b) => b.kind === "list")).toBe(true);
    const [left] = await chatByRules(["now check whats left"], YARD);
    expect(left.blocks.some((b) => b.kind === "list")).toBe(true);
    const [one] = await chatByRules(["keep the lavender and delete everything else"], YARD);
    expect(listOf(one)).toEqual(["lavender"]);
    const [none] = await chatByRules(["actually just start me over with an empty list"], YARD);
    expect(listOf(none)).toEqual([]);
  });
  it("two or three sentences makes the note short even when the AI forgets to ask for it", async () => {
    const note = { name: "write_note", input: { kind: "nursery", plants: ["Scotch broom"], state: "OR", short: false, friendly: false, extra: "" } };
    const body = async (t: string) => { const { reply } = await withAI(ask(t, { state: "OR" }), [{ tools: [note] }, { say: "Scotch broom is on Oregon's noxious weed list." }]); const d = reply.blocks.find((b) => b.kind === "draft"); return d?.kind === "draft" ? d.body : ""; };
    expect((await body("shorter. two or three sentences tops")).length).toBeLessThan((await body("write them a note about scotch broom")).length * 0.75);
  });
});

describe("what the fifth blind test found", () => {
  const PLAN = "we're in Knoxville Tennessee. my plan so far is: creeping phlox, vinca minor, some japanese honeysuckle for the fence, 2 redbuds and a mimosa tree. anything on there I shouldn't be planting?";
  const TN = { state: "TN", add: [], remove: [], swap: [], replace_listed: false, clear: false };
  const talk = (last: string, first = PLAN) => ask(last, { turns: [{ role: "you", text: first }, { role: "me", text: "Japanese honeysuckle is on a list in Tennessee." }, { role: "you", text: last }] });
  it("a list that was only checked is still their list on the next message", async () => {
    const { reply } = await withAI(talk("ok take off whatever is bad and give me the list back, but keep the redbuds no matter what"),
      [{ tools: [{ name: "update_list", input: { ...TN, remove: ["Japanese honeysuckle", "mimosa tree", "redbud"] } }] }, { say: "Here it is." }]);
    const left = names(reply.list).join(" | ");
    expect(left).toMatch(/phlox/i);
    expect(left).toMatch(/redbud/i);
    expect(left).toMatch(/vinca minor/i);
    expect(left).not.toMatch(/honeysuckle|mimosa/i);
    expect(everything(reply)).not.toMatch(/didn't see|took out[^.]*redbud/i);
  });
  it("the same for a pasted list, and nothing is doubled when the AI sends the plants again", async () => {
    const { reply } = await withAI(talk("take out the ivy", "check these for Tennessee\nEnglish ivy\nred maple\nlavender"),
      [{ tools: [{ name: "update_list", input: { ...TN, add: ["red maple", "lavender"], remove: ["English ivy"] } }] }, { say: "Here it is." }]);
    expect(names(reply.list)).toEqual(["red maple", "lavender"]);
  });
  it("adding a plant to an empty list adds only that plant", async () => {
    const { reply } = await withAI(talk("put a red maple on my list"), [{ tools: [{ name: "update_list", input: { ...TN, add: ["red maple"] } }] }, { say: "Here it is." }]);
    expect(names(reply.list)).toEqual(["red maple"]);
  });
  it("a Cleveland pear isn't in Ohio, Kansas City is in two states, and Topeka is in Kansas", () => {
    expect(statesIn("can i plant a cleveland select pear")).toEqual([]);
    expect(statesIn("two Cleveland pears by the drive")).toEqual([]);
    expect(statesIn("im in cleveland, is ivy ok")).toEqual(["OH"]);
    expect(statesIn("i live in Kansas City")).toEqual([]);
    expect(statesIn("Kansas City, MO")).toEqual(["MO"]);
    expect(statesIn("yard in topeka")).toEqual(["KS"]);
  });
});
