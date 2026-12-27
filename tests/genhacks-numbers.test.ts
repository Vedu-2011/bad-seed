import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Audit from "@/app/audit/page";
import Extension from "@/app/extension/page";
import Method from "@/app/method/page";

/**
 * The GenHacks video and pictures show these numbers, so each one has to stay on its page.
 * The expected values are typed here on purpose: if the data changes, this fails and somebody has to look at the video again.
 */
const json = (f: string) => JSON.parse(fs.readFileSync(f, "utf8"));
const html = (page: () => unknown) => renderToStaticMarkup(createElement(page as () => React.ReactNode)).replace(/<!-- -->/g, "");
const words = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
/** Only what a visitor sees without opening anything. */
const open = (h: string) => h.replace(/<details[\s\S]*?<\/details>/g, " ");
const audit = html(Audit), method = html(Method);
const ADDED = "Added Dec 26, 2026, after GenHacks closed.";

describe("the numbers in the GenHacks video and pictures", () => {
  it("/method shows 39 right, 1 wrong and 160 can't tell, of the 200 real titles", () => {
    const run = json("public/benchmark/fresh-200-baselines.json").readers.live_paste_box.plants;
    expect([run.right, run.wrong, run.cant_tell]).toEqual([39, 1, 160]);
    const block = open(method).split("<tbody").map(words).find((t) => t.includes("200 more real shop titles"));
    expect(block).toMatch(/Paste box, live on Dec 25 39 right, 1 wrong \([^)]*\), 160 can't tell, of 200 /);
  });
  it("/method shows plain Claude's 171 right, 17 wrong and 12 can't tell on the same titles", () => {
    expect(words(open(method))).toMatch(/Plain Claude 171 right, 5 wrong variety, 12 wrong \([^)]*\), 12 can't tell, of 200 /);
    expect(words(open(method))).toContain("plain Claude has 17 wrong (12 + 5) on the 200 titles");
  });
  it("/method shows 85 lists and 48 states", () => {
    expect(words(open(method))).toMatch(/list rows from 85 lists: the federal noxious weed list \(7 CFR 360\.200\) and lists for 48 states and Washington, D\.C\./);
  });
  it("/extension shows 48 states", () => expect(words(html(Extension))).toContain("48 states and Washington, D.C."));
  it("/audit leads with 6 of 74", () => {
    const c = json("public/data/audit-public.json").counts;
    expect([c.open_and_sale_ban_in_force, c.page_confirms_species]).toEqual([6, 74]);
    expect(words(audit)).toMatch(/^6 of 74 listings leave open a state that bans selling the plant/);
  });
  it("/method shows 6 of 74 under the first shop check", () => {
    const table = open(method).split("<table").find((t) => t.includes("The first shop check"))!.split("</table>")[0]!;
    expect(words(table)).toContain("Pages that leave open a state where a sale ban is in force 6 of 74 ");
  });
});

describe("the second shop check stays beside the first one", () => {
  it("/audit shows 11 of 192 after 6 of 74, each with its own heading", () => {
    const heads = [...audit.matchAll(/<h([12])>([\s\S]*?)<\/h\1>/g)].map((m) => words(m[2]!));
    expect(heads).toEqual(["6 of 74 listings leave open a state that bans selling the plant", "Second check: 11 of 192 , at other shops"]);
  });
  it("/method shows the first check before the second", () => {
    const first = method.indexOf("The first shop check"), second = method.indexOf("My second shop check:");
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
  });
  it("neither page adds the two checks together", () => {
    for (const page of [audit, method]) expect(words(page)).not.toMatch(/\b266\b/); // 74 + 192, however it is worded
  });
  it("/audit dates the second check only", () => {
    expect(audit.split(ADDED)).toHaveLength(2);
    expect(audit).toMatch(new RegExp(`at other shops</h2><p class="note">${ADDED}</p>`));
  });
  it("/method dates the second check only, between its text and its own table", () => {
    expect(method.split(ADDED)).toHaveLength(2);
    const [before, after] = method.split(`<p class="note">${ADDED}</p>`);
    expect(words(before!.slice(before!.lastIndexOf("<p>")))).toMatch(/^My second shop check:/);
    expect(after).toMatch(/^<table[^>]*aria-label="Second shop check/);
    expect(words(after!.split("</table>")[0]!)).toContain("11 of 192 ");
  });
});
