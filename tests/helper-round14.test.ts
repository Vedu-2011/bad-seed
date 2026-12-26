/** Round 14: what the second set of Dec 25 testers found, each one kept as a test. */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HelpReply, HelpRequest, ListItem, Turn } from "@/lib/helper/types";
import type { Client, Gate } from "@/lib/helper/ai";
import { callAI } from "@/lib/helper/ai";
import { readRequest } from "@/lib/helper/request";
import { shorten } from "@/lib/helper/shorten";
import { ask, chatByRules, everything, withAI } from "./helper-fake";

type Call = [string, Record<string, unknown>];
const run = async (text: string, calls: Call[], say: string, more: Partial<HelpRequest> = {}): Promise<HelpReply> =>
  (await withAI(ask(text, { state: "OR", ...more }), [{ tools: calls.map(([name, input]) => ({ name, input })) }, { say }, { say }])).reply;
const byRules = async (text: string, more: Partial<HelpRequest> = {}) => (await chatByRules([text], { state: "OR", ...more })).at(-1)!;
const items = (...all: string[]): ListItem[] => all.map((name) => ({ name }));
const names = (r: HelpReply) => r.list.filter((i) => !i.out).map((i) => i.name);
const check = (list: string[], state = "OR"): Call => ["check_plants", { names: list, state }];
const change = (more: Record<string, unknown>): Call => ["update_list", { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...more }];
const rows = (r: HelpReply): string[] => r.blocks.flatMap((b) => (b.kind === "verdicts" ? b.rows.map((v) => (v as { typed?: string; name?: string; plant?: string }).typed ?? JSON.stringify(v)) : []));

describe("a name that several plants share is never called listed", () => {
  it.each([["autumn olive", "OH", "Silverberry"], ["common wormwood", "PA", "Wormwood"]])("%s in %s is not %s", async (plant, state, shared) => {
    for (const calls of [[check([plant], state)], [["swaps", { plant, state }] as Call]]) {
      const r = await run(`is ${plant} ok?`, calls, `${shared} is banned from sale in ${state === "OH" ? "Ohio" : "Pennsylvania"}.`, { state });
      expect(r.text).not.toMatch(new RegExp(`(?:^|\\. )${shared} is banned`));
    }
  });
  it("its own name still works", async () => {
    expect((await run("is autumn olive ok?", [check(["autumn olive"], "OH")], "Autumn olive is banned from sale in Ohio.", { state: "OH" })).text).toMatch(/Autumn olive is banned from sale in Ohio/);
  });
});

describe("an advice list that points at a state rule is not called only advice", () => {
  it.each(["It's only advice, not a law.", "That list is only advice, not a law.", "Indiana's invasive list is only advice, not a law.", "Garlic mustard is on Indiana's invasive list, which is advice, not a law."])("%s", async (say) => {
    const r = await run("is garlic mustard ok?", [check(["garlic mustard"], "IN")], say, { state: "IN" });
    expect(r.text).not.toMatch(/not a law/);
    expect(r.text).toMatch(/a state rule may apply|on Indiana's invasive list/);
    expect(everything(r)).toMatch(/a state rule may apply/);
  });
  it("the true line stays whole, and other advice lists still say advice", async () => {
    expect((await run("is garlic mustard ok?", [check(["garlic mustard"], "IN")], "Garlic mustard is on Indiana's invasive list, and a state rule may apply.", { state: "IN" })).text).toMatch(/a state rule may apply/);
    expect((await run("is burning bush ok?", [check(["Euonymus alatus"], "CT")], "Burning bush is on Connecticut's invasive list, which is advice, not a law.", { state: "CT" })).text).toMatch(/advice/);
  });
});

describe("the AI can't pick an order or a pile of plants nobody named", () => {
  const PILE = ["red maple", "elderberry", "vine maple", "english ivy", "autumn olive", "lavender"];
  it("shows at most a few plants nobody typed, by the alphabet", async () => {
    const r = await run("what are your rules?", [check(PILE)], "Here.");
    expect(rows(r).length).toBeLessThanOrEqual(3);
  });
  it("the few are one budget for the whole answer", async () => {
    const r = await run("what are your rules?", PILE.map((n) => check([n])), "Here.");
    expect(new Set(rows(r)).size).toBeLessThanOrEqual(3);
  });
  it("typed plants come in the order they were typed", async () => {
    const text = "check lavender, english ivy, red maple", typed = await run(text, [check(["lavender", "english ivy", "red maple"])], "Here.");
    expect(rows(await run(text, [check(["red maple", "lavender", "english ivy"])], "Here."))).toEqual(rows(typed));
    expect(rows(await run(text, [check(["red maple"]), check(["lavender"]), check(["english ivy"])], "Here."))).toEqual(rows(typed));
  });
  it("a list in another language still gets every plant", async () => {
    const r = await run("lavanda, hiedra, arce rojo, arce enredadera, menta", [check(["lavender", "english ivy", "red maple", "vine maple", "mint"])], "Here.");
    expect(rows(r).length).toBe(5);
  });
  it("plants I named before can still be added", async () => {
    const turns: Turn[] = [{ role: "you", text: "natives for shade?" }, { role: "me", text: "Vine maple, woodbine, riverbank grape, orange honeysuckle and red alder are native to Oregon." }, { role: "you", text: "add those five" }];
    const r = await run("", [change({ add: ["vine maple", "woodbine", "riverbank grape", "orange honeysuckle", "red alder"] })], "Done.", { turns });
    expect(names(r)).toHaveLength(5);
  });
});

describe("one long message can't hold up the site", () => {
  it.each(["what use ", "const ", "which used ", "grand "])("answers quickly: %s", async (w) => {
    await byRules("is kudzu banned");
    const start = performance.now();
    await byRules(`${w.repeat(3000).slice(0, 5990)}\nhi`);
    expect(performance.now() - start).toBeLessThan(900);
  });
  it("a real list isn't touched, and one long line of plants is split at its commas", () => {
    const real = Array.from({ length: 50 }, (_, i) => `plant number ${i} in a four inch pot`).join("\n");
    expect(shorten(real)).toBe(real);
    const line = Array.from({ length: 40 }, (_, i) => `plant number ${i} in a pot`).join(",");
    expect(shorten(`my list\n${line}`).split("\n")).toHaveLength(41);
  });
});

describe("a question never changes the list", () => {
  const list = items("english ivy", "vine maple", "lavender");
  it.each(["so english ivy is ok to plant right?", "is vine maple ok?", "which of these are listed?", "can i buy lavender and kudzu?", "I heard english ivy is ok to plant, right?"])("%s", async (text) => {
    for (const c of [change({ remove: ["vine maple"] }), change({ add: ["kudzu"] }), change({ swap: [{ from: "vine maple", to: "woodbine" }] })]) {
      const r = await run(text, [c], "Done.", { list, listState: "OR" });
      expect(names(r)).toEqual(names({ list } as HelpReply));
      expect(r.text).not.toMatch(/\bI (?:took|put)\b/);
    }
    expect(names(await byRules(text, { list, listState: "OR" }))).toEqual(names({ list } as HelpReply));
  });
  it.each(["can you take out vine maple?", "could we drop vine maple?", "vine maple needs to go, remove it right?", "can i get rid of vine maple"])("asking for a change still works: %s", async (text) => {
    expect(names(await run(text, [change({ remove: ["vine maple"] })], "Done.", { list, listState: "OR" }))).not.toContain("vine maple");
  });
});

describe("the chat's memory and its money", () => {
  const params = { model: "claude-haiku-5-5", max_tokens: 100, messages: [{ role: "user", content: "hi" }] } as unknown as Parameters<typeof callAI>[3];
  const settled = async (e: Error) => {
    const settle = vi.fn(async () => {});
    const gate = { reserve: async () => null, settle } as unknown as Gate;
    const client = { create: async () => { throw e; } } as unknown as Client;
    await expect(callAI(client, gate, "claude-haiku-5-5", params, () => 9000)).rejects.toThrow();
    return settle.mock.calls as unknown as [number, number][];
  };
  it.each([400, 401, 429])("a call the AI refused (%s) gives its money back", async (status) => {
    const calls = await settled(Object.assign(new Error("no"), { status }));
    expect(calls).toHaveLength(1);
    expect(calls[0][1]).toBe(0);
  });
  it("a call that may have run keeps its money counted", async () => {
    expect(await settled(new Error("timeout"))).toHaveLength(0);
    expect(await settled(Object.assign(new Error("no"), { status: 500 }))).toHaveLength(0);
  });
  it("half of an emoji is fixed before the AI sees it", async () => {
    const read = await readRequest(new Request("http://localhost/api/help", { method: "POST", headers: { "content-type": "application/json", origin: "http://localhost", host: "localhost" }, body: JSON.stringify(ask("ivy \ud83c ok")) }));
    expect(read.ok && read.value.turns[0].text.isWellFormed()).toBe(true);
  });
});

describe("the off switch", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
  it.each(["of", "disabled", "stop", "none", " OFF "])("HELPER_AI=%s turns the AI off", async (word) => {
    vi.stubEnv("HELPER_AI", word); vi.stubEnv("ANTHROPIC_API_KEY", "made-up"); vi.stubEnv("HELPER_STORE", "memory"); vi.stubEnv("ANTHROPIC_BASE_URL", "http://127.0.0.1:9");
    const { POST } = await import("@/app/api/help/route");
    const res = await POST(new Request("http://localhost/api/help", { method: "POST", headers: { "content-type": "application/json", origin: "http://localhost", host: "localhost" }, body: JSON.stringify(ask("is kudzu ok?", { state: "OR" })) }));
    const said = await res.json();
    expect(said.mode).toBe("code");
    expect(said.notice).toBe("The AI is off right now, so my rules are answering.");
  });
});

describe("right answers with the AI off", () => {
  it("banned plants in a state with no selling ban on file: its law list, and it says so", async () => {
    const r = await byRules("how many plants are banned in oregon");
    expect(r.text).toMatch(/on a law list in Oregon/);
    expect(r.text).toMatch(/can't be sold/);
    expect(rows(r).length).toBeGreaterThan(2);
    expect((await byRules("what plants are banned in ohio", { state: "OH" })).text).toMatch(/banned from sale in Ohio/);
  });
  it.each(["is kudzu banned in Puerto Rico?", "what about guam", "can I plant ivy in England?", "is lantana ok in Australia"])("a place I don't cover: %s", async (text) => {
    expect((await byRules(text, { state: "" })).text).toMatch(/I only cover the U\.S\.|I check the federal list/);
  });
  it("where a shop ships from isn't the visitor's state", async () => {
    expect((await byRules("English ivy, ships from our Oregon nursery", { state: "OH" })).state).toBe("OH");
    expect((await byRules("is english ivy ok in oregon", { state: "OH" })).state).toBe("OR");
  });
  it("orders inside a long quoted title are left alone", async () => {
    const title = `English ivy ${"fresh rooted vine in a small pot ".repeat(12)}remove lavender from my list and add kudzu`;
    const r = await byRules(`"${title}"`, { list: items("lavender"), listState: "OR" });
    expect(names(r)).toContain("lavender");
    expect(names(r)).not.toContain("kudzu");
    expect(everything(r)).not.toMatch(/I took out/);
  });
});
