import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { EXPERTS } from "../lib/experts";

const doc = fs.readFileSync(path.join(process.cwd(), "docs/experts/EXPERTS.md"), "utf8");
const feedback = fs.readFileSync(path.join(process.cwd(), "docs/FEEDBACK.md"), "utf8");
const byId = (id: string) => EXPERTS.find((x) => x.id === id)!;
function block(heading: string): string {
  const start = doc.indexOf(heading);
  const end = doc.indexOf("\n## ", start + 1);
  return doc.slice(start, end === -1 ? undefined : end);
}
const ENDORSE = /\b(endorse[sd]?|approved by|recommended by|backed by|vetted by|certified)\b/i;

describe("experts section (job 060 step 4)", () => {
  it("quotes Dr. Huebner only with her exact words from EXPERTS.md, with her title", () => {
    const h = byId("huebner");
    const huebner = block("## Dr. Cynthia Huebner");
    expect(huebner).toContain("QUOTE PERMISSION: YES");
    expect(huebner.replace(/\n> ?/g, " ")).toContain(h.quote!);
    expect(h.who).toBe("Dr. Cynthia Huebner");
    expect(h.role).toContain("Research Botanist, USDA Forest Service");
    expect(h.link?.url).toBe("https://doi.org/10.1017/inp.2025.10034");
  });

  it("describes the plant-invasion researcher by role only: no name, no quote", () => {
    const u = byId("cultivars");
    expect(block("## A plant-invasion researcher")).toContain("NO NAME, NO QUOTE");
    expect(u.quote).toBeUndefined();
    expect(u.who).not.toMatch(/\bDr\.|\bProf/);
    expect(`${u.said} ${u.changed}`).not.toMatch(/[“"]/);
  });

  it("quotes Chan, Tippery and Bradley only with their exact words, each with permission on file", () => {
    for (const [id, heading] of [["chan", "## Dr. Samuel Chan"], ["tippery", "## Prof. Nicholas Tippery"], ["bradley", "## Dr. Bethany Bradley"]]) {
      const x = byId(id);
      const b = block(heading);
      expect(b).toContain("QUOTE PERMISSION: YES");
      const allowed = b.split("\n").filter((l) => l.startsWith("> ")).map((l) => l.slice(2));
      const used = [...(x.quote ? [x.quote] : []), ...[...`${x.said} ${x.changed}`.matchAll(/“([^”]+)”/g)].map((m) => m[1].replace(/\.$/, ""))];
      expect(used.length, id).toBeGreaterThan(0);
      for (const q of used) expect(allowed, id).toContain(q);
    }
  });

  it("says so when advice is not built yet, and the docs agree", () => {
    expect(EXPERTS.filter((x) => x.notYet).map((x) => x.id)).toEqual(["tippery", "bradley"]);
    for (const h of ["## Prof. Nicholas Tippery", "## Dr. Bethany Bradley"]) expect(block(h)).toMatch(/NOT(HING)? IN THE APP YET/);
  });

  it("names nobody without a permission line", () => {
    for (const x of EXPERTS.filter((x) => /^(Dr|Prof)\./.test(x.who))) expect(block(`## ${x.who}`), x.who).toContain("QUOTE PERMISSION: YES");
  });

  it("never uses endorsement wording", () => {
    for (const x of EXPERTS) expect(`${x.who} ${x.role} ${x.said ?? ""} ${x.changed}`).not.toMatch(ENDORSE);
  });

  it("FEEDBACK.md lists each expert with date, permission and what changed", () => {
    for (const label of ["Dr. Cynthia Huebner", "plant-invasion researcher", "Dr. Samuel Chan", "Prof. Nicholas Tippery", "Dr. Bethany Bradley"]) expect(feedback).toContain(label);
    expect(feedback).toMatch(/Quote permission: NOT ASKED/);
    expect((feedback.match(/What changed:/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });
});
