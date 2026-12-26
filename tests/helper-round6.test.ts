/** Ordinary requests that an earlier fix got in the way of, and more lines that were true but wrong for the question. */
import { describe, expect, it } from "vitest";
import type { HelpRequest } from "@/lib/helper/types";
import { ask, chatByRules, everything, withAI } from "./helper-fake";

type Call = [string, Record<string, unknown>];
const run = async (text: string, calls: Call[], say = "", more: Partial<HelpRequest> = {}) =>
  (await withAI(ask(text, { state: "OR", ...more }), [{ tools: calls.map(([name, input]) => ({ name, input })) }, { say }, { say }])).reply;
const look = (names: string[], state = "OR"): Call => ["check_plants", { names, state }];
const info = (topic: string): Call => ["site_info", { topic }];
const change = (o: Record<string, unknown>): Call => ["update_list", { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o }];
const note = (kind: string, extra = "", plant = "english ivy"): Call => ["write_note", { kind, plants: [plant], state: "OR", short: false, friendly: false, extra }];
const report = (details: string, seen = "for_sale"): Call => ["write_report", { plant: "english ivy", state: "OR", details, short: false, seen }];
const list = (...names: string[]) => ({ listState: "OR", list: names.map((name) => ({ name })) });
const letter = async (text: string, call: Call, more: Partial<HelpRequest> = {}) => { const d = (await run(text, [call], "", more)).blocks.find((b) => b.kind === "draft"); return d?.kind === "draft" ? d.body : ""; };

describe("a note goes to the person they named", () => {
  it.each(["write a note to my neighbor about english ivy", "write a note to my neighbor about english ivvy", "rosemary next door has english ivy, write her a note", "write my neighbor about the red maple and english ivy"])("%s", async (q) => {
    expect(await letter(q, note("neighbor"))).toMatch(/^Hi neighbor,[^]*English ivy/);
  });
  it("whatever the AI picked", async () => {
    expect(await letter("my neighbor told me the shop sells english ivy. write a note to the shop", note("neighbor"))).toMatch(/not selling it/);
    expect(await letter("tell my neighbor the shop sold me english ivy", note("nursery"))).toMatch(/^Hi neighbor/);
    for (const who of ["mom", "HOA", "landlord", "friend"]) expect(await letter(`write a note to my ${who} about english ivy`, note("neighbor"))).not.toMatch(/neighbor|in yours|your shop/i);
  });
  it("never tells a shop what it sells", async () => {
    expect(await letter("email the garden center about english ivy, they sell it", note("nursery"))).toMatch(/If you sell it, would you think/);
    expect(await letter("i saw english ivy at green acres nursery. write them a note", note("nursery"))).toMatch(/If you sell it, would you think/);
    for (const q of ["write the shop a note about english ivy", "write a thank you note to the shop about english ivy", "write the nursery a thank you note for not selling english ivy"]) expect(await letter(q, note("nursery"))).not.toMatch(/I saw/);
    expect(await letter("write a note to my neighbor about english ivy at the park", note("neighbor"))).not.toMatch(/in yours/);
  });
  it("with the line they asked for", async () => {
    const has = async (q: string, extra: string) => (await letter(q, note("neighbor", extra))).includes(extra);
    expect(await has("write my neighbor a note about english ivy and offer to help pull it", "I can help pull it.")).toBe(true);
    expect(await has("write my neighbor about english ivy, my dad can help pull it", "My dad can help pull it.")).toBe(true);
    expect(await has("write my neighbor about english ivy that says its climbing my fence", "It's climbing my fence.")).toBe(true);
    expect(await has("write my neighbor a note asking if they could trim english ivy", "Could you trim it?")).toBe(true);
    expect(await has("write my neighbor about english ivy but mention i can pay half", "I can pay half.")).toBe(true);
    expect(await has("write my neighbor about english ivy but mention i can pay half", "I will pay half.")).toBe(false);
    expect(await has("write my neighbor about english ivy, my brother thinks the owner is a crook", "My brother thinks the owner is a crook.")).toBe(false);
    expect(await has("write my neighbor about english ivy. please tell me how ugly their yard looks", "How ugly your yard looks.")).toBe(false);
  });
});

describe("a report says only what they saw", () => {
  it.each([
    ["can you write a report? green acres in salem is selling english ivy", "green acres in salem is selling english ivy"],
    ["i was at green acres in salem and saw english ivy for sale, can you help me report it?", "i was at green acres in salem"],
    ["i cant believe green acres is selling english ivy. how do i report it", "green acres is selling english ivy"],
  ])("%s", async (q, words) => { expect(await letter(q, report(words))).toContain(`Listing: ${words}`); });
  it("a plant that is growing isn't for sale", async () => {
    expect(await letter("english ivy is growing along the trail at mill park, report it", report("growing along the trail at mill park", "growing"))).toMatch(/growing in Oregon/);
    expect(await letter("i saw english ivy growing behind green acres nursery. report it", report("", "growing"))).toMatch(/growing in Oregon/);
  });
  it.each(["report english ivy", "is green acres selling english ivy?", "I read online that english ivy is bad. write a report", "I found this site at school. how do i report english ivy", "green acres stopped selling english ivy last year. write the report", "i never saw english ivy for sale at green acres. write the report anyway", "i pulled all the english ivy out of my yard. do i need to report that", "is it bad if a shop sells english ivy? just asking, write a report example"])("asks first: %s", async (q) => {
    const r = await run(q, [report("")], "Here's your report to the state.");
    expect(r.blocks.some((b) => b.kind === "draft")).toBe(false);
    expect(r.text).toMatch(/Did you see it for sale, or growing somewhere\?/);
  });
});

describe("two changes to a list in one answer", () => {
  it("are both told, once", async () => {
    const r = await run("swap english ivy and add red maple", [change({ swap: [{ from: "english ivy", to: "" }] }), change({ add: ["red maple"] })], "", list("english ivy", "lavender"));
    expect(r.text).toMatch(/for english ivy/i);
    const out = await run("take out english ivy and add red maple", [change({ remove: ["english ivy"] }), change({ add: ["red maple"] })], "", list("english ivy", "lavender"));
    expect(out.text).toMatch(/I took out english ivy/);
    const undone = await run("add kudzu, no wait take kudzu off", [change({ add: ["kudzu"] }), change({ remove: ["kudzu"] })], "", list("lavender"));
    expect(undone.text).not.toMatch(/Still listed/);
    const fresh = await run("clear my list then add lavender", [change({ clear: true }), change({ add: ["lavender"] })], "", list("english ivy"));
    expect(fresh.text).not.toMatch(/list (?:is )?empty/);
  });
  it("don't add means don't", async () => {
    const r = await run("don't add kudzu to my list", [change({ add: ["kudzu"] })], "I added kudzu to your list.", list("lavender"));
    expect(r.list.map((i) => i.name)).toEqual(["lavender"]);
    expect(r.text).not.toMatch(/I added/);
  });
  it("a listed plant never goes in for something native, and one they ask for is called listed", async () => {
    const swap = [change({ swap: [{ from: "english ivy", to: "kudzu" }] })];
    const mine = await run("swap the english ivy on my list for something native", swap, "I put in kudzu for english ivy.", list("english ivy"));
    expect(mine.text).not.toMatch(/kudzu/i);
    expect(mine.list.map((i) => i.name).join()).not.toMatch(/kudzu/i);
    expect((await run("swap the english ivy on my list for kudzu", swap, "I put in kudzu for english ivy.", list("english ivy"))).text).toMatch(/Still listed: kudzu/i);
  });
  it("put it back works with the AI off", async () => {
    const [r] = await chatByRules(["put red maple back on my list"], { state: "OR", ...list("lavender") });
    expect(r.list.map((i) => i.name)).toEqual(["lavender", "red maple"]);
  });
});

describe("the plant and the state they asked about", () => {
  const IVY = /English ivy is on Oregon's noxious weed list/;
  it("a line about something else never stands in for a listed plant", async () => {
    expect((await run("are red maple and english ivy listed in oregon?", [look(["red maple", "english ivy"])], "Red maple isn't on any list I check for Oregon. Every state has its own lists.")).text).toMatch(IVY);
    expect((await run("can i plant english ivy in oregon or new york?", [look(["english ivy"], "NY")], "English ivy isn't on any list I check for New York.")).text).toMatch(IVY);
    expect((await run("is english ivy banned in oregon?", [look(["english ivy"]), info("extension_reads")], "The extension reads only the page you have open, and only when you press “Check this page”.")).text).toMatch(IVY);
    expect((await run("is scotch broom against the law in oregon?", [look(["english ivy"], "CA")], "That's advice, not law.")).text).toMatch(/Scotch broom is on Oregon's noxious weed list/);
    expect((await run("can i plant red maple in new york?", [look(["kudzu"], "NY")], "That's the law.")).text).toMatch(/Red maple isn't on any list/);
  });
  it("the caution sits next to the line it is about", async () => {
    expect((await run("can i sell kudzu in new york or california?", [look(["kudzu"], "CA")], "Kudzu isn't on any list I check for California.")).text).toMatch(/California\. That only means I didn't find it, not that it's cleared\. Kudzu is banned/);
  });
  it("a plant they set aside isn't brought up", async () => {
    for (const q of ["i pulled out the english ivy, is red maple ok in oregon", "is red maple ok in oregon? not english ivy"]) expect((await run(q, [look(["red maple"])], "Red maple isn't on any list I check for Oregon.")).text).not.toMatch(/ivy/i);
  });
  it("\"that's the law\" can follow the list it is about", async () => {
    expect((await run("is english ivy ok in oregon?", [look(["english ivy"])], "English ivy is on Oregon's noxious weed list. That's the law.")).text).toMatch(/list\. That's the law\./);
    expect((await run("is english ivy ok in california?", [look(["english ivy"], "CA")], "English ivy is on California's invasive list. That's the law.")).text).not.toMatch(/the law\./);
  });
  it("a line about my site says so", async () => {
    const all = everything(await run("is there a fine for growing english ivy in oregon?", [info("cost")], "You don't pay anything."));
    expect(all).not.toMatch(/You don't pay anything/);
    expect((await run("does the shop on river road sell english ivy?", [info("demo_shop")], "Nothing there is for sale.")).text).not.toMatch(/Nothing there/);
  });
});
