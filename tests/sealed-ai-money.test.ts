import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, test } from "vitest";
// @ts-expect-error plain .mjs script, no types
import { askAll, behindRules, calls, plainParams, readLines, spent } from "../scripts/benchmark/sealed-ai/ai.mjs";

// The paid runs of the title test, with a made-up client in a folder of its own. Nothing is sent or paid.
let dir = "", asked: string[] = [];
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "sealed-ai-")); asked = []; });
const rows = Array.from({ length: 14 }, (_, i) => ({ id: `t${i}`, title: `Made-up plant ${i}` }));
const params = plainParams("claude-haiku-5-5"), WORST = (params("x").max_tokens * 0.5 + 8_000 * 0.1) / 1e6;
type Create = (p: { messages: { content: string }[] }) => Promise<unknown>;
const reply = { content: [{ type: "text", text: "{}" }], stop_reason: "end_turn", usage: { input_tokens: 1000, output_tokens: 100 }, model: "claude-haiku-5-5" };
const run = (create: Create = async () => reply, ask = params, some = rows) =>
  askAll(some, ask, "a.jsonl", "test", { dir, makeClient: () => ({ messages: { create: (p: never) => { asked.push(JSON.stringify(p)); return create(p); } } }) } as never);
const file = (f: string) => path.join(dir, f);

describe("paid title runs", () => {
  test("ask once for each title, and a second run asks for nothing", async () => {
    expect(await run()).toHaveLength(14);
    await run();
    expect(asked).toHaveLength(14);
    expect(calls(dir)).toBe(14);
    expect(spent(dir)).toBeCloseTo(14 * (1000 * 0.1 + 100 * 0.5) / 1e6, 9);
    expect(fs.existsSync(file("RUNNING.lock"))).toBe(false);
  });
  test("a line cut off by a crash is asked again, and nothing after it is lost", async () => {
    await run();
    const text = fs.readFileSync(file("a.jsonl"), "utf8");
    fs.writeFileSync(file("a.jsonl"), text.slice(0, -40));
    expect(await run()).toHaveLength(14);
    expect(asked).toHaveLength(15);
    expect(readLines(file("a.jsonl"))).toHaveLength(14);
  });
  test("a call that died counts at its worst price", async () => {
    await run();
    const before = spent(dir), text = fs.readFileSync(file("costs.jsonl"), "utf8").trimEnd().split("\n");
    const last = text.map((l) => JSON.parse(l)).findLastIndex((r) => !r.worst);
    fs.writeFileSync(file("costs.jsonl"), `${text.filter((_, i) => i !== last).join("\n")}\n{"call":"cut o`);
    expect(spent(dir)).toBeCloseTo(before + WORST - (1000 * 0.1 + 100 * 0.5) / 1e6, 9);
  });
  test("two runs at once: the second one stops, and the first answer stays", async () => {
    const first = run();
    await expect(run()).rejects.toThrow("Another run");
    const saved = await first;
    fs.appendFileSync(file("a.jsonl"), `${JSON.stringify({ ...(saved[0] as object), late: true })}\n`);
    expect((await run())[0]).toEqual(saved[0]);
  });
  test("stop before the cap", async () => {
    fs.writeFileSync(file("costs.jsonl"), `${JSON.stringify({ call: "old", usd: 12 - 2.5 * WORST })}\n`);
    await expect(run(() => new Promise((done) => setTimeout(() => done({ ...reply, usage: { input_tokens: 8000, output_tokens: params("x").max_tokens } }), 5)))).rejects.toThrow("at the money cap");
    expect(asked).toHaveLength(2);
    expect(spent(dir)).toBeLessThanOrEqual(12);
  });
  test("a changed question can't use the old answers", async () => {
    await run();
    await expect(run(undefined, ((t: string) => ({ ...params(t), max_tokens: 5 })) as never)).rejects.toThrow("Use a new round");
  });
});

test("the AI only counts where the rules had no answer, and in the paste box only when it fills the whole line", () => {
  const app = { readReply: (m: string) => m, decide: (reply: string) => (reply.endsWith("?") ? { taxon: null, guess: { accepted_name: reply } } : { taxon: reply ? { accepted_name: reply } : null }), pasteGuess: (title: string) => title !== "split", pasteNames: (title: string, taxon: unknown) => taxon !== null && title !== "split" };
  const withAi = behindRules(app, ["a", "split", "c", "d"], ["A ai", "B ai", "", "D ai"].map((message) => ({ message })));
  expect(withAi([null, null, null, "D rules"], "paste")).toEqual(["A ai", null, null, "D rules"]);
  expect(withAi([null, null, null, "D rules"], "extension")).toEqual(["A ai", "B ai", null, "D rules"]);
  const saved = ["A?", "B?", "C ai", "D?"].map((message) => ({ message })), titles = ["a", "split", "c", "d"], rules = [null, null, null, "D rules"];
  expect(behindRules(app, titles, saved)(rules, "extension")).toEqual([null, null, "C ai", "D rules"]); // a guess is "Can't tell"
  expect(behindRules(app, titles, saved, { guesses: true })(rules, "paste")).toEqual(["A?", null, "C ai", "D rules"]);
  expect(behindRules(app, titles, saved, { guesses: true })(rules, "extension")).toEqual(["A?", "B?", "C ai", "D rules"]);
});
