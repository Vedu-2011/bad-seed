import { describe, expect, it } from "vitest";
import fs from "node:fs";

// Job 070 step 2c: the README's numbers and source list have to match the data the app ships.
const readme = fs.readFileSync("README.md", "utf8");
const bundle = JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")) as { entries: { state: string; list_name: string }[] };

describe("README", () => {
  it("lists every source list once, and the counts are right", () => {
    const lists = new Set(bundle.entries.map((e) => `${e.state}|${e.list_name}`));
    const states = new Set(bundle.entries.map((e) => e.state).filter((s) => s !== "US"));
    const lines = readme.split("<details>")[1].split("\n").filter((l) => l.startsWith("- "));
    expect(lines).toHaveLength(lists.size);
    for (const e of lists) expect(readme).toContain(`[${e.split("|")[1]}](`);
    expect(readme).toContain(`against ${lists.size} state and federal lists (${[...states].filter((s) => s !== "DC").length} states, Washington, D.C. and the federal`);
  });
  it("has the live link, sources and built-with sections", () => {
    for (const s of ["https://bad-seed.vercel.app", "## Sources", "## Built with", "Claude Code"]) expect(readme).toContain(s);
  });
});
