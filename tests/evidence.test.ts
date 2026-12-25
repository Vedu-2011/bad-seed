import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { AUDIT } from "../lib/audit";
import { EVIDENCE, EVIDENCE_OPENED } from "../lib/evidence";

const doc = fs.readFileSync("docs/biodiscovery/ECOLOGY-EVIDENCE.md", "utf8").replace(/\s+/g, " ");
const page = fs.readFileSync("app/method/page.tsx", "utf8");

describe("the studies on /method", () => {
  it("has 4 to 10 sources, each with its own link", () => {
    expect(EVIDENCE.length).toBeGreaterThanOrEqual(4);
    expect(EVIDENCE.length).toBeLessThanOrEqual(10);
    expect(new Set(EVIDENCE.map((e) => e.url)).size).toBe(EVIDENCE.length);
    for (const e of EVIDENCE) expect(e.url).toMatch(/^https:\/\/(doi\.org|www\.aphis\.usda\.gov|www\.dnr\.state\.mn\.us)\//);
  });
  it("every source says what it does not show and how much of it I read", () => {
    for (const e of EVIDENCE) {
      expect(e.notShown.length).toBeGreaterThan(20);
      expect(e.read.length).toBeGreaterThan(3);
    }
  });
  it("every line on the page is in the checked notes, with its link", () => {
    for (const e of EVIDENCE) {
      expect(doc).toContain(e.shows);
      expect(doc).toContain(e.url);
    }
    expect(doc).toContain("Dec 24 2026");
    expect(EVIDENCE_OPENED).toBe("2026-12-24");
  });
  it("the page counts the studies right, and says how many come from one group", () => {
    const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    const studies = EVIDENCE.filter((e) => e.url.startsWith("https://doi.org/"));
    const oneGroup = studies.filter((e) => /Bradley|^Beaury/.test(e.who));
    expect(page.toLowerCase()).toContain(`${words[oneGroup.length]} of the ${words[studies.length]} studies come from one research group`);
  });
  it("only sources I read in full, or partly, claim it, and the notes list the ones read as abstracts", () => {
    expect(EVIDENCE.filter((e) => e.read.startsWith("abstract only")).map((e) => e.id)).toEqual(["establishment", "state-rules", "online-trade"]);
    expect(doc).toContain("I read only the abstracts of 3, 5 and 6");
  });
  it("the page shows them and says what nobody has shown", () => {
    expect(page).toContain('id="evidence"');
    expect(page).toContain("None of these tested a warning on an online shop page");
    expect(page).toContain("None shows that a sale caused an invasion");
  });
  it("the count of pages with a state list is the audit's own count, in the page and in the notes", () => {
    expect(AUDIT.withStateList).toBe(64);
    expect(page).toContain("{AUDIT.withStateList} of the {AUDIT.of} I read for");
    expect(doc).toContain(`${AUDIT.withStateList} of the ${AUDIT.of} I read for my shop check did`);
    expect(page).not.toContain("Listed plants are easy to buy");
  });
  it("no line says a sale causes an invasion", () => {
    for (const e of EVIDENCE) expect(e.shows).not.toMatch(/\bcauses?\b|\bleads? to\b|\bproves?\b/i);
  });
  it("the swaps line no longer says USDA publishes no sun or soil needs", () => expect(page).not.toContain("USDA doesn't publish sun or soil needs"));
});
