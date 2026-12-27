// node --test scripts/benchmark/sealed-ai/*.test.mjs   Made-up titles only.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import Anthropic from "@anthropic-ai/sdk";
import { askAll } from "./ai.mjs";
import { draw, takeTurns } from "./draw.mjs";
import { gist, withoutFresh } from "./pool.mjs";

const row = (i, more = {}) => ({ url: `https://shop.example/${i}`, title: `Sample ${i}`, host: `h${i % 3}`, species: `sp ${i % 20}`, key: `Sp ${i % 20}`, type: "", seen_by_builders: i % 2 === 0, ...more });

test("takes a title out when its text, page or gist is in the fresh set", () => {
  const fresh = [{ title: "Sample Maple 1 gal", url: "https://shop.example/a" }];
  const { rows, counts } = withoutFresh([
    { title: "sample maple, 1 GAL", url: "https://shop.example/b" }, { title: "Other", url: "https://www.shop.example/a/" },
    { title: "Sample Maple - 3 gallon (pack of 6)", url: "https://shop.example/c" }, { title: "Sample Birch", url: "https://shop.example/d" },
  ], fresh);
  assert.deepEqual(rows.map((r) => r.title), ["Sample Birch"]);
  assert.deepEqual(Object.values(counts), [2, 1]);
  assert.equal(gist("Maple, Sample 50 seeds"), gist("sample maple"));
});
test("keeps the species limit, never repeats a title, and gives the same draw twice", () => {
  const rows = Array.from({ length: 90 }, (_, i) => row(i)), got = takeTurns(rows, { n: 200, turnOf: (r) => r.host, cap: 2 });
  assert.equal(got.length, 40);
  assert.equal(new Set(got.map((r) => r.url)).size, 40);
  assert.ok(Object.values(Object.groupBy(got, (r) => r.species)).every((l) => l.length <= 2));
  assert.deepEqual(takeTurns([...rows].reverse(), { n: 200, turnOf: (r) => r.host, cap: 2 }), got);
});
test("fills up to 200 plants with unlisted ones the fresh set didn't have", () => {
  const listed = Array.from({ length: 10 }, (_, i) => row(i, { group: "listed" }));
  const not_listed = Array.from({ length: 900 }, (_, i) => row(1000 + i, { group: "not_listed", species: `other ${i % 300}` }));
  const goods = Array.from({ length: 50 }, (_, i) => row(5000 + i, { group: "goods", species: undefined, key: null }));
  const got = draw({ listed, not_listed, goods }, new Set(["other 7"]));
  assert.deepEqual(["listed", "not_listed", "goods"].map((g) => got.filter((r) => r.group === g).length), [10, 190, 30]);
  assert.ok(!got.some((r) => r.key === null && r.group !== "goods"));
});
test("a title that always breaks the asked form is saved as no answer, and a try that ran out of time counts in the seconds", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sealed-ai-test-")), tries = { broken: 0, slow: 0 }, usage = { input_tokens: 10, output_tokens: 5 };
  const create = async ({ title }) => {
    tries[title] += 1;
    if (title === "slow" && tries.slow === 1) { await new Promise((r) => setTimeout(r, 300)); throw new Anthropic.APIConnectionTimeoutError(); }
    return { content: [{ type: "text", text: "{}" }], stop_reason: title === "broken" ? "schema_enforcement_failed" : "end_turn", usage, model: "made-up" };
  };
  const run = () => askAll([{ id: "a", title: "broken" }, { id: "b", title: "slow" }], (title) => ({ title, model: "claude-sonnet-5-6", max_tokens: 10 }), "answers.jsonl", "test", { dir, makeClient: () => ({ messages: { create } }) });
  const [broken, slow] = await run();
  assert.deepEqual([broken.message.stop_reason, slow.message.stop_reason, tries.broken, tries.slow], ["schema_enforcement_failed", "end_turn", 6, 2]);
  assert.ok(slow.seconds >= 0.29);
  await run(); // both are saved, so nothing is asked again
  assert.deepEqual(tries, { broken: 6, slow: 2 });
});
