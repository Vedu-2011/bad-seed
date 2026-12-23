import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import stateLists from "../data/state-lists.json";
import { formatAsOf, isSeedOnly } from "../lib/copy";
import { loadBundle, newestRead } from "../lib/data";
import { countStates, offeredStates } from "../lib/states";

// Job 110 items 4 and 5: one state count everywhere, and "Lists checked" comes from the data.
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

describe("the state count", () => {
  const states = offeredStates(loadBundle().entries, (e) => !isSeedOnly(e));
  it("is 48 states and Washington, D.C.", () => expect(countStates(states)).toBe("48 states and Washington, D.C."));
  it("is never typed another way in the app, the extension or the README", () => {
    const n = states.filter((s) => s !== "DC").length;
    const files = [...["app", "components", "lib", "extension/src"].flatMap(walk).filter((f) => /\.tsx?$/.test(f)), "extension/popup.html", "extension/manifest.json", "README.md"];
    for (const f of files) for (const m of fs.readFileSync(f, "utf8").matchAll(/\b(\d+) states\b/g)) if (+m[1] > 12 && m[1] !== "50") expect(m[1], f).toBe(String(n));
  });
});

describe("Lists checked", () => {
  it("is the newest day a list was read", () => {
    expect(newestRead("2026-12-20", [{ read_on: "2026-12-23" }, { read_on: "2026-12-21" }])).toBe("2026-12-23");
    expect(newestRead("2026-12-25", [{ read_on: "2026-12-23" }])).toBe("2026-12-25");
    expect(newestRead(loadBundle().as_of)).toBe(stateLists.lists.map((l) => l.read_on).sort().at(-1));
  });
  it("prints as a real date", () => expect(formatAsOf(newestRead(loadBundle().as_of))).toMatch(/^[A-Z][a-z]+ \d{1,2}, 2026$/));
  it("the pages use it, not the build date", () => {
    for (const f of ["app/layout.tsx", "app/home-data.ts", "app/method/page.tsx"]) expect(fs.readFileSync(f, "utf8")).not.toContain("formatAsOf(b.as_of)");
  });
});
