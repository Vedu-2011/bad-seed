import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Audit from "@/app/audit/page";
import Method from "@/app/method/page";

/** The tests my pages said weren't run (docs/checks). Every number a page prints about them must be the one in the result files. */
const read = (f: string) => fs.readFileSync(f, "utf8");
const run = (name: string) => JSON.parse(read(`docs/checks/runs/${name}.json`));
const flat = (s: string) => s.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const method = flat(renderToStaticMarkup(createElement(Method))), audit = flat(renderToStaticMarkup(createElement(Audit)));
const devpost = flat(read("docs/story/DEVPOST.md")), rules = flat(read("docs/impact/audit-300/RULES.md"));
const results = read("docs/checks/untested-results.md");
const [key, two, notes, pages, states, latin] = ["answer-key", "set2", "state-notes", "whole-pages", "state-answers", "state-answers-latin"].map(run);
const names = key.common_names, old = key.earlier_100, box = two.paste_box, ext = two.extension;

describe("the result file", () => {
  it("is what the script makes from the run files today", () => {
    const files = ["docs/checks/untested-results.json", "docs/checks/untested-results.md"];
    const made = JSON.parse(execFileSync("python3", ["scripts/checks/results.py", "--print"], { encoding: "utf8" }));
    expect(files.map(read)).toEqual([made.json, made.markdown]);
  });

  it("calls a test PASS or FAIL by the bar in the plan", () => {
    const line = (start: string) => results.split("\n").find((l) => l.startsWith(`| ${start}`))!;
    for (const [start, pass] of [["T2 B", names.agree >= 0.9 * names.can_check], ["T2 D", old.agree >= 0.9 * old.can_check], ["T4", notes.pages_with_a_missed_limit === 0],
      ["T5", pages.right >= 0.5 * pages.pages && pages.different_plant <= 0.05 * pages.named], ["T6", states.same_kind >= 0.95 * states.cells && states.app_missed_a_law_list === 0]] as const) {
      expect(line(start), start).toContain(pass ? "**PASS**" : "**FAIL**");
    }
    expect(line("T1")).toContain("**NOT RUN**");
  });

  it("names no shop and holds no listing number or web address of one", () => {
    const files = fs.readdirSync("docs/checks", { recursive: true, encoding: "utf8" }).filter((f) => /\.(md|json)$/.test(f));
    expect(files.length).toBeGreaterThan(8);
    for (const f of files) expect(read(`docs/checks/${f}`), f).not.toMatch(/https?:\/\/|www\.|\bN\d{3}\b/);
  });
});

describe("the pages", () => {
  it("/method has the clean test of the paste box and the extension", () => {
    const table = method.slice(method.indexOf("Set 2Sealed until I ran it once"));
    expect(table).toMatch(new RegExp(`^Set 2Sealed until I ran it once, on Dec 27, so this is the clean testPaste box${box.right}${box.wrong}${box.cant_tell}Extension${ext.right}${ext.wrong}${ext.cant_tell}`));
    expect(box.wrong + ext.wrong).toBe(0);
    expect(method).toContain("neither one named a wrong plant");
  });

  it("/method has the whole pages and the state answers, and says both failed", () => {
    const big = pages.after_the_fact.biggest_shop, rest = pages.after_the_fact.other_shops, [low, high] = pages.right_95;
    expect(method).toContain("Both failed.");
    expect(method).toContain(`${pages.pages} saved pages from ${pages.shops} shops. It named the right plant on ${pages.right} (${((100 * pages.right) / pages.pages).toFixed(1)}%, range ${low.toFixed(1)}–${high.toFixed(1)}%), never named a different one, and said “Can't tell” on ${pages.cant_tell}`);
    expect(method).toContain(`One shop has ${big.pages} of the pages, and the extension couldn't read any of them. At the other ${pages.shops - 1} shops it read ${rest.right} of ${rest.pages}`);
    expect([pages.different_plant, big.right]).toEqual([0, 0]);
    expect(method).toContain(`They agree on ${states.same_kind} of ${states.cells} (${((100 * states.same_kind) / states.cells).toFixed(1)}%) about whether the plant is listed`);
    expect(method).toContain(`The other ${states.cells - states.same_kind} are all “Can't tell”`);
    expect(method).toContain(`With their scientific names it's ${latin.same_kind} of ${states.cells}`);
    expect(method).toContain(`I tested ${pages.pages} saved shop pages and ${states.cells} state answers`);
  });

  it("/method says how the answer keys did, and that no botanist checked them", () => {
    expect(method).toContain(`It could check ${old.can_check}, and ${old.agree} agree`);
    expect(method).toContain(`${old.agree} of ${old.can_check} and ${names.agree} of ${names.can_check} agree`);
    expect(method).toContain("No botanist checked either one");
  });

  it("/audit and the rules file say the last search ran and what it found", () => {
    expect(notes.pages_with_a_missed_limit).toBe(0);
    expect(audit).toContain(`searched those ${notes.pages} pages for state notes I had missed. Claude read the ${notes.read} lines it found, and none of them limits where the plant ships`);
    expect(rules).toContain(`on the ${notes.pages} pages with no state list. A script found ${notes.different_lines} different lines`);
    expect(audit).toContain("No person has checked them");
  });

  it("the write-up has the results that came in low", () => {
    expect(devpost).toContain(`${names.agree} of the ${names.can_check} it could check agree. I wanted 90%.`);
    expect(devpost).toContain(`On ${pages.pages} saved shop pages the extension got ${pages.right} right, ${pages.different_plant} wrong and ${pages.cant_tell} "Can't tell". I wanted half right.`);
    expect(devpost).toContain(`${states.same_kind} of ${states.cells} state answers match a table an AI made. I wanted 95%. The other ${states.cells - states.same_kind} are "Can't tell".`);
  });

  it("no page still says these tests weren't run", () => {
    for (const text of [method, audit, devpost]) expect(text).not.toMatch(/have not run the paste box|reads a whole shop page or checks|They don't check whether the answer for your state/);
  });
});
