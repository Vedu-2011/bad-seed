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

  it("quotes Chan, Tippery, Bradley and Valliere only with their exact words, each with permission on file", () => {
    for (const [id, heading] of [["chan", "## Dr. Samuel Chan"], ["tippery", "## Prof. Nicholas Tippery"], ["bradley", "## Dr. Bethany Bradley"], ["valliere", "## Justin M. Valliere, PhD"]]) {
      const x = byId(id);
      const b = block(heading);
      expect(b).toContain("QUOTE PERMISSION: YES");
      const allowed = b.split("\n").filter((l) => l.startsWith("> ")).map((l) => l.slice(2).replace(/\.$/, ""));
      const used = [...(x.quote ? [x.quote] : []), ...[...`${x.said} ${x.changed}`.matchAll(/“([^”]+)”/g)].map((m) => m[1].replace(/\.$/, ""))];
      expect(used.length, id).toBeGreaterThan(0);
      for (const q of used) expect(allowed, id).toContain(q);
    }
  });

  it("lists the two other Dec 28 testers by role only: no name, no quote", () => {
    for (const [id, heading] of [["wisconsin-rule", "## A weed scientist at a university"], ["six-plants", "## An invasive-plant scientist"]]) {
      const x = byId(id), all = `${x.who} ${x.role} ${x.said} ${x.changed}`;
      expect(block(heading), id).toContain("NO NAME, NO QUOTE");
      expect(x.quote, id).toBeUndefined();
      expect(all, id).not.toMatch(/[“”"]|\bDr\.|\bProf|PhD/);
      for (const n of EXPERTS.filter((y) => /^(Dr|Prof)\.|PhD$/.test(y.who))) expect(all, id).not.toContain(n.who.replace(/, PhD$/, "").split(" ").at(-1)!);
      expect(feedback, id).toContain(`${heading} (role only)`);
    }
  });

  it("says so when advice is not built yet, and the docs agree", () => {
    expect(EXPERTS.filter((x) => x.notYet).map((x) => x.id)).toEqual(["six-plants", "tippery", "bradley"]);
    for (const h of ["## An invasive-plant scientist", "## Prof. Nicholas Tippery", "## Dr. Bethany Bradley"]) expect(block(h)).toMatch(/NOT(HING)? IN THE APP YET/);
  });

  it("names nobody without a permission line", () => {
    for (const x of EXPERTS.filter((x) => /^(Dr|Prof)\.|PhD$/.test(x.who))) expect(block(`## ${x.who}`), x.who).toContain("QUOTE PERMISSION: YES");
  });

  it("says Valliere tried the app on Dec 28 and checked a few species, in his exact words, and never more than that", () => {
    const said = "I think you did a very nice job. It seems to work as intended. I checked a few species.";
    expect(byId("valliere").role).toContain("University of California, Davis. Emails, Dec 26 and 28, 2026. On Dec 28 he tried the live app and checked a few species.");
    expect(byId("valliere").said).toContain(`“${said}”`);
    const story = fs.readFileSync(path.join(process.cwd(), "docs/story/DEVPOST.md"), "utf8");
    for (const t of [story, feedback, doc]) {
      expect(t).toContain("Justin M. Valliere, PhD, Assistant Professor of Cooperative Extension, Invasive Weed & Restoration Ecology, University of California, Davis");
      expect(t).not.toMatch(/university invasive plant scientist/i);
      expect(t.replace(/\n> /g, " ")).toContain(said);
      expect(t).not.toMatch(/\bhe (hasn't|has not) (seen|tested|reviewed)/i);
    }
  });

  it("keeps his exact words in the write-up and FEEDBACK.md, and says he is on Cal-IPC's board wherever his advice points there", () => {
    const flat = (t: string) => t.replace(/\s+/g, " ");
    const [lists, gardens] = block("## Justin M. Valliere, PhD").split("\n").filter((l) => l.startsWith("> ")).map((l) => l.slice(2));
    const story = flat(fs.readFileSync(path.join(process.cwd(), "docs/story/DEVPOST.md"), "utf8"));
    expect(story).toContain(`"${lists}"`);
    expect(flat(feedback)).toContain(`"${lists}"`);
    expect(flat(feedback)).toContain(`"${gardens}"`);
    expect(story).toContain("he's on its board");
    expect(flat(feedback)).toContain("he is on Cal-IPC's board");
    expect(byId("valliere").said).toContain("He's on Cal-IPC's board.");
  });

  it("never uses endorsement wording", () => {
    for (const x of EXPERTS) expect(`${x.who} ${x.role} ${x.said ?? ""} ${x.changed}`).not.toMatch(ENDORSE);
  });

  it("FEEDBACK.md lists each expert with date, permission and what changed", () => {
    for (const label of ["Dr. Cynthia Huebner", "plant-invasion researcher", "Dr. Samuel Chan", "Prof. Nicholas Tippery", "Dr. Bethany Bradley", "Justin M. Valliere, PhD, Assistant Professor of Cooperative Extension"]) expect(feedback).toContain(label);
    expect(feedback).toMatch(/Quote permission: NOT ASKED/);
    expect((feedback.match(/What changed:/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });
});
