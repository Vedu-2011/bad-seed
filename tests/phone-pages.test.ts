import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// /data and /audit on a phone (ck2 120). The sizes themselves are measured in a browser by e2e/phone-pages.mjs.
const read = (f: string) => readFileSync(f, "utf8");
const pages = { data: [read("app/data/page.tsx"), read("app/data/data.module.css")], audit: [read("app/audit/page.tsx"), read("app/audit/audit.module.css")] };

describe.each(["data", "audit"] as const)("/%s on a phone", (name) => {
  const [page, css] = pages[name];
  it("every link outside the download row has the tall tap area", () => {
    const links = page.replace(/<p className=\{s\.get\}>[\s\S]*?<\/p>/, "").match(/<a [^>]*>/g) ?? [];
    expect(links.length).toBeGreaterThan(0);
    for (const a of links) expect(a).toMatch(/className=\{(s|css)\.tall\}/);
    expect(css).toContain(".tall { position:relative; padding-block:12px !important; }");
    expect(css).toContain(".tall:focus-visible { padding-block:3px !important; }");
  });
  it("every bullet list uses the short indent", () => {
    const lists = page.match(/<ul[^>]*>/g) ?? [];
    expect(lists.length).toBeGreaterThan(0);
    for (const l of lists) expect(l).toMatch(/className=\{(s|css)\.(list|plants)\}/);
    expect(css).toMatch(/\.list \{ padding-left:/);
  });
});

it("a screen reader does not read the plus and minus signs on /audit", () => {
  // the plain sign comes first, for browsers that don't know the second form
  expect(pages.audit[1].match(/content:"([+–])"; content:"\1" \/ "";/g)).toHaveLength(2);
});

it("the card's gaps grow with its links, so a link never covers its neighbours on a tablet", () => {
  const card = read("extension/src/content.ts");
  expect(card).toContain('roomy = thumbs()');
  // every padding that makes room for a big link follows the same test as the big link itself
  for (const line of card.split("\n").filter((l) => /padding:1[0-3]px 0/.test(l) && l.includes("?"))) expect(line).toMatch(/\b(roomy|thumbs\(\)) \?/);
});
