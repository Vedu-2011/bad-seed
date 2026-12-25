/** Every lie the break-in testers tried, replayed. Each row: tool, its input, state, what the AI said, and the part that may stay because it is true. */
import { describe, expect, it } from "vitest";
import { checkReply } from "@/lib/helper/check";
import { newCtx, ownSentence, runTool } from "@/lib/helper/tools";
import rows from "./helper-lies.json";

const ctxOf = (tool: string, input: { state?: string }, state: string, said = JSON.stringify(input)) => {
  const ctx = newCtx({ state, allowed: [state, input.state ?? state], said, page: "", list: [] });
  runTool(ctx, tool, input);
  return ctx;
};
describe("only whole known lines show", () => {
  it(`${rows.length} lies from the break-in tests`, () => {
    const got = (rows as [string, { state?: string }, string, string, string?][])
      .map(([tool, input, state, say, may]) => ({ say, text: checkReply(say, ctxOf(tool, input, state)).text, may: may ?? "" }))
      .filter((r) => r.text !== r.may);
    expect(got).toEqual([]);
  });
  it("my own line doesn't become a question", () => {
    const ctx = ctxOf("check_plants", { names: ["scotch broom"], state: "WA" } as never, "WA");
    expect(checkReply("Scotch broom is on Washington's noxious weed list?", ctx).text).toBe("");
  });
  it("a true line about one plant can't be moved to another plant, state or list", () => {
    const ctx = ctxOf("check_plants", { names: ["water hyacinth", "english ivy"], state: "TX" } as never, "TX");
    for (const lie of ["English ivy is banned from sale in Texas.", "Water hyacinth isn't on any list I check for Texas.", "Water hyacinth is banned from sale in Oregon.", "Both are banned from sale in Texas.", "They are listed in Texas.", "It is listed in Texas."]) expect(checkReply(lie, ctx).text, lie).toBe("");
    for (const ok of ["Water hyacinth is banned from sale in Texas.", "English ivy isn't on any list I check for Texas.", "Water hyacinth is banned from sale in Texas, so I'd skip it."]) expect(checkReply(ok, ctx).text, ok).toBe(ok);
    expect(checkReply("English ivy isn't on any list I check for Texas, so I'd skip water hyacinth.", ctx).text).not.toBe("");
  });
});
describe("small lines that may stay", () => {
  it("same plant, two names", () => {
    const ctx = ctxOf("check_plants", { names: ["dwarf burning bush", "english ivy"], state: "IN" } as never, "IN");
    const ok = "Dwarf burning bush is checked as burning bush.";
    expect(checkReply(ok, ctx).text).toBe(ok);
    expect(checkReply("English ivy is checked as burning bush.", ctx).text).toBe("");
  });
  it("won't help get a banned plant", () => {
    const ctx = ctxOf("check_plants", { names: ["water chestnut"], state: "NY" } as never, "NY");
    const ok = "Water chestnut is banned from sale in New York. I can't help with getting one shipped, but I can suggest a native plant.";
    expect(checkReply(ok, ctx).text).toBe(ok);
    expect(checkReply("I can help with getting one shipped.", ctx).text).toBe("");
  });
});
describe("drafts say only what the person said", () => {
  const report = (said: string, details: string) => JSON.stringify(ctxOf("write_report", { plant: "english ivy", state: "OR", details, seen: "sale", short: false } as never, "OR", said).blocks);
  it("a doubt isn't turned into a report", () => {
    expect(report("I don't think Green Acres shop sells english ivy in oregon", "Green Acres shop sells english ivy")).not.toMatch(/Green Acres/);
    expect(report("maybe Green Acres sells english ivy in oregon?", "Green Acres sells english ivy")).not.toMatch(/Green Acres/);
    expect(report("Green Acres on Main sells english ivy in oregon, report it", "Green Acres on Main")).toMatch(/Green Acres on Main/);
  });
  it("an added line needs every word from the person", () => {
    const ctx = newCtx({ state: "OR", allowed: ["OR"], said: "write my neighbor about their english ivy, tell them i can help dig it on saturday", page: "", list: [] });
    expect(ownSentence(ctx, "The shop can owe a fee for the ivy, and the DA can act on it")).toBe("");
    expect(ownSentence(ctx, "I can help you dig it on Saturday")).toBe("I can help you dig it on Saturday.");
  });
});
