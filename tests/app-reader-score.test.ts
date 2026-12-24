import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { describe, expect, it } from "vitest";

const saved = (f: string) => JSON.parse(fs.readFileSync(`public/benchmark/${f}`, "utf8"));
const rescore = (reader: string) => {
  const { dataset, dataset_sha256, ...score } = JSON.parse(execFileSync("python3", ["-B", "scripts/benchmark/score.py", "scripts/benchmark/dev.csv", "--", "node", reader], { encoding: "utf8" }));
  return { dataset_sha256, score };
};

describe("the reader scores on /method", () => {
  it.each([["paste_box", "scripts/benchmark/app-names.mjs"], ["extension", "scripts/ext-names.mjs"]])("%s: the saved practice score is what today's code gets", (key, reader) => {
    const now = rescore(reader);
    expect(saved("app-dev.json")[key], "run node scripts/score-app-reader.mjs again").toEqual(now.score);
    expect(saved("app-dev.json").dataset_sha256).toBe(now.dataset_sha256);
  }, 60_000);

  it("both score files come from the same reader", () => {
    expect(saved("app-heldout.json").reader_commit).toBe(saved("app-dev.json").reader_commit);
    expect(saved("app-heldout.json").input_sha256).toEqual(saved("app-dev.json").input_sha256);
  });
  it("10 titles in each set name no single plant, as /method says", () => {
    for (const f of ["app-dev.json", "app-heldout.json"]) for (const k of ["paste_box", "extension"]) expect(saved(f)[k].total - saved(f)[k].expected_resolvable).toBe(10);
  });
});
