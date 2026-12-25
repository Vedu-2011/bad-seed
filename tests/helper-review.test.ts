/** What a fresh reviewer found on Dec 25, 2026. Each test fails on the code from before. */
import { describe, expect, it, vi } from "vitest";
import { arrive, EMPTY, type Memory } from "@/components/helper/memory";
import { answer } from "@/lib/helper/answer";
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
