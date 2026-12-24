import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import auditFixes from "../data/audit-fixes.json";
import stateLists from "../data/state-lists.json";
import { dateWords, formatAsOf, isSeedOnly, readWords } from "../lib/copy";
import { loadBundle } from "../lib/data";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { countStates, offeredStates } from "../lib/states";
import { statsFor } from "../lib/stats";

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

describe("the dates", () => {
  const { entries, as_of } = loadBundle();
  const handRead = new Map(stateLists.lists.map((l) => [`${l.state}|${l.list_name}`, l.read_on]));
  // The plants Wisconsin's rule names were read off the rule itself on Dec 23, later than the rest of that list.
  const readLater = new Map(auditFixes.add.flatMap((g) => g.rows.flatMap((r) =>
    "read_on" in r && r.read_on ? [[`${g.state}|${g.list_name}|${r.symbol}|${r.listed_as}`, r.read_on] as const] : [])));
  it("every row carries the day its own list was read", () => {
    for (const e of entries) expect(e.read_on, `${e.state} ${e.list_name}`).toBe(readLater.get(`${e.state}|${e.list_name}|${e.usda_symbol}|${e.listed_as}`) ?? handRead.get(`${e.state}|${e.list_name}`) ?? "2026-12-20");
  });
  it("words one day, a few days in a month, and a span over months", () => {
    const words = (...days: string[]) => readWords(days.map((read_on) => ({ read_on })), "2026-01-01");
    expect(words("2026-12-20", "2026-12-20")).toBe("Dec 20, 2026");
    expect(words("2026-12-23", "2026-12-20", "2026-12-21")).toBe("Dec 20 to 23, 2026");
    expect(words("2026-12-30", "2027-01-02")).toBe("Dec 30, 2026 to Jan 2, 2027");
    expect(words()).toBe("Jan 1, 2026");
  });
  it("the whole site says the real span, and each state says its own", () => {
    const days = [...new Set(entries.map((e) => e.read_on!))].sort();
    expect(readWords(entries, as_of)).toBe(`${formatAsOf(days[0]).split(",")[0]} to ${Number(days.at(-1)!.slice(8))}, 2026`);
    const stats = statsFor(loadBundle(), [["CA", "California"], ["AR", "Arkansas"], ["MN", "Minnesota"]], "2026-12-23");
    expect(stats.CA.checked).toBe("Dec 20, 2026"); // nothing read later applies in California
    expect(stats.MN.checked).toBe("Dec 20 to 23, 2026");
  });
  it("a list that prints no date says so and still gives the day I read it, on the site and in the extension", () => {
    const row = entries.find((e) => e.as_of === "not printed" && e.legal_effect !== "advisory")!;
    expect(dateWords(row)).toBe(`no date printed (I read it ${formatAsOf(row.read_on!)})`);
    const ext = expandBundle(JSON.stringify(compactBundle(loadBundle(), {}))).bundle.entries;
    expect(ext.map(dateWords)).toEqual(entries.map(dateWords));
    for (const e of entries) expect(dateWords(e)).toMatch(/\(I read it Dec \d{1,2}, 2026\)$/);
  });
  it("no page or card prints a list date without the day I read it", () => {
    for (const f of ["app/layout.tsx", "app/home-data.ts", "app/method/page.tsx"]) expect(fs.readFileSync(f, "utf8")).not.toContain("formatAsOf(b.as_of)");
    for (const f of ["components/verdict/VerdictCard.tsx", "extension/src/content.ts", "lib/actions.ts"]) expect(fs.readFileSync(f, "utf8")).not.toMatch(/formatAsOf\(\w+\.as_of\)/);
  });
});
