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

  it("uses the pass marks the plan wrote down", () => {
    const plan = flat(read("docs/checks/untested-plan.md"));
    for (const bar of ["Pass:** 200 of 200. The app's names", "Pass:** at least 90% of the titles it can check agree", "Pass:** 200 of 200. - **D.", "Pass:** at least 90%. - The",
      "at least 45 of the 90 right, counted the exact way, and at most 10% of the plants it names are a different plant", "Pass:** no page has a limit I missed",
      "names the right plant on at least half of the pages, and at most 5% of the plants it names are a different plant", "Pass:** at least 95% agree on (a), and there is no cell"]) expect(plan).toContain(bar);
  });

  it("calls a test PASS or FAIL by the bar in the plan", () => {
    const good = (t: typeof box) => t.right >= 45 && t.wrong <= 0.1 * (t.right + t.wrong);
    const line = (start: string) => results.split("\n").find((l) => l.startsWith(`| ${start}`))!;
    for (const [start, pass] of [["T2 A", key.real_names.right === 200], ["T2 C", key.listed_or_not.right === 200], ["T3. The paste box", good(box)], ["T3. The extension", good(ext)], ["T2 B", names.agree >= 0.9 * names.can_check], ["T2 D", old.agree >= 0.9 * old.can_check], ["T4", notes.pages_with_a_missed_limit === 0],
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
    const table = method.slice(method.indexOf("Set 2The paste box and the extension first ran on it"));
    expect(table).toMatch(new RegExp(`^Set 2The paste box and the extension first ran on it on Dec 27, once, so this is the clean testPaste box${box.right}${box.wrong}${box.cant_tell}Extension${ext.right}${ext.wrong}${ext.cant_tell}`));
    expect(box.wrong + ext.wrong).toBe(0);
    expect(method).toContain("neither one named a wrong plant");
  });

  it("/method has the whole pages and the state answers, and says both failed", () => {
    const big = pages.after_the_fact.biggest_shop, rest = pages.after_the_fact.other_shops, [low, high] = pages.right_95;
    expect(method).toContain("Both failed.");
    expect(method).toContain(`${pages.pages} saved pages from ${pages.shops} shops. It named the right plant on ${pages.right} (${((100 * pages.right) / pages.pages).toFixed(1)}%, range ${low.toFixed(1)}–${high.toFixed(1)}%), never named a different one, and said “Can't tell” on ${pages.cant_tell}`);
    expect(method).toContain(`One shop has ${big.pages} of the pages, and the extension couldn't read any of them. At the other ${pages.shops - 1} shops it read ${rest.right} of ${rest.pages}`);
    const [lowest, highest] = pages.right_95_whole_shops;
    expect(method).toContain(`If I treat each shop as one group, the range is ${lowest.toFixed(1)}–${highest.toFixed(1)}%`);
    expect([pages.different_plant, big.right]).toEqual([0, 0]);
    const none = states.names_no_plant, plants = states.plants - none.inputs.length, cells = states.cells - none.cells, same = states.same_kind - none.same_kind;
    expect(method).toContain(`answers for ${plants} plants, and ${none.inputs.length} entries that name no single plant, in ${states.states} states`);
    expect(method).toContain(`On the ${plants} plants alone it's ${same} of ${cells} (${((100 * same) / cells).toFixed(1)}%)`);
    expect(method).toContain(`They agree on ${states.same_kind} of ${states.cells} (${((100 * states.same_kind) / states.cells).toFixed(1)}%) about whether the plant is listed`);
    expect(method).toContain(`The other ${states.cells - states.same_kind} are all “Can't tell”`);
    expect(method).toContain(`I ran it again with their scientific names, and it's ${latin.same_kind} of ${states.cells}`);
    const rows = states.rows as { input: string; state: string; table: string; app: string; differs_on: string }[];
    const shared = [...new Set(rows.filter((r) => r.differs_on === "listed or not").map((r) => r.input))].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    expect(method).toContain(`on ${shared.length} common names that fit more than one plant: ${new Intl.ListFormat("en-US").format(shared)}.`);
    const loosestrife = rows.filter((r) => r.input === "purple loosestrife");
    expect(loosestrife.filter((r) => ["LAW", "BAN"].includes(r.table) && r.app === "CT")).toHaveLength(states.states);
    expect(method).toContain(`Purple loosestrife is one of them, and the table has it on a law list in all ${states.states} states`);
    expect(rows.filter((r) => r.app === "ADV" && r.table !== "ADV").map((r) => [r.input, r.state, r.table])).toEqual([["yellow flag iris", "CA", "LAW"]]);
    expect(method).toContain("for yellow flag iris in California the table says law list and the app says advice only");
    expect(method).toContain(`I tested ${pages.pages} saved shop pages and ${states.cells} state answers`);
  });

  it("/method says how the answer keys did, and that no botanist checked them", () => {
    expect(method).toContain(`It could check ${old.can_check}, and ${old.agree} agree`);
    expect(method).toContain(`${old.agree} of ${old.can_check} and ${names.agree} of ${names.can_check} agree`);
    expect(method).toContain("No botanist checked either one");
  });

  it("/audit and the rules file say the last search ran and what it found", () => {
    expect(notes.pages_with_a_missed_limit).toBe(0);
    expect(audit).toContain(`searched those ${notes.pages} pages for state notes I had missed. Claude read the ${notes.read} lines it found, and none of them keeps the plant out of a state`);
    expect(rules).toContain(`on the ${notes.pages} pages with no state list. A script found ${notes.different_lines} different lines`);
    expect(audit).toContain("No person has checked them");
  });

  it("the write-up has the results that came in low", () => {
    expect(devpost).toContain(`in the titles: ${names.agree} of the ${names.can_check} it could check agree, and ${old.agree} of ${old.can_check} for the earlier 100. I wanted 90%.`);
    expect(devpost).toContain(`On ${pages.pages} saved shop pages (${pages.after_the_fact.biggest_shop.pages} from one shop) the extension got ${pages.right} right, ${pages.different_plant} wrong and ${pages.cant_tell} "Can't tell". I wanted half right.`);
    expect(devpost).toContain(`- ${states.same_kind} of ${states.cells} state answers match a table an AI made. I wanted 95%. The other ${states.cells - states.same_kind} are "Can't tell".`);
  });

  it("no page still says these tests weren't run", () => {
    for (const text of [method, audit, devpost]) expect(text).not.toMatch(/have not run the paste box|reads a whole shop page or checks|They don't check whether the answer for your state/);
  });
});
