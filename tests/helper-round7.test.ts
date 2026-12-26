/** Letters repeat only what the person said they saw, and everyday ways of saying it are understood. */
import { describe, expect, it } from "vitest";
import type { HelpRequest, Turn } from "@/lib/helper/types";
import { ask, chatByRules, withAI } from "./helper-fake";

type Call = [string, Record<string, unknown>];
const run = async (text: string, calls: Call[], say = "", more: Partial<HelpRequest> = {}, before: Turn[] = []) => {
  const q = ask(text, { state: "OR", ...more });
  return (await withAI({ ...q, turns: [...before, ...q.turns] }, [{ tools: calls.map(([name, input]) => ({ name, input })) }, { say }, { say }])).reply;
};
const look = (names: string[], state = "OR"): Call => ["check_plants", { names, state }];
const info = (topic: string): Call => ["site_info", { topic }];
const change = (o: Record<string, unknown>): Call => ["update_list", { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o }];
const note = (kind: string, extra = "", plant = "english ivy"): Call => ["write_note", { kind, plants: [plant], state: "OR", short: false, friendly: false, extra }];
const report = (seen: string, plant = "english ivy", details = ""): Call => ["write_report", { plant, state: "OR", details, short: false, seen }];
const list = (...names: string[]) => ({ listState: "OR", list: names.map((name) => ({ name })) });
const draftOf = (r: Awaited<ReturnType<typeof run>>) => { const d = r.blocks.find((b) => b.kind === "draft"); return d?.kind === "draft" ? `${d.subject}\n${d.body}` : ""; };
const letter = async (text: string, call: Call, before: Turn[] = []) => draftOf(await run(text, [call], "", {}, before));
const names = (r: { list: { name: string }[] }) => r.list.map((i) => i.name.toLowerCase());
const SALE = /for sale/, GROWING = /growing in Oregon/;

describe("where they saw it", () => {
  const ASKED: Turn[] = [{ role: "you", text: "report english ivy" }, { role: "me", text: "English ivy is on Oregon's noxious weed list. Did you see it for sale, or growing somewhere?" }];
  it.each(["at the shop", "at the nursery", "the store", "yes at home depot", "in a shop in salem", "its at the garden center", "for sale", "at the garden center by the park"])("answer: %s", async (q) => {
    expect(await letter(q, report("for_sale"), ASKED)).toMatch(SALE);
    const all = await chatByRules(["report english ivy", q], { state: "OR" });
    expect(draftOf(all.at(-1)!)).toMatch(SALE);
  });
  it.each(["in the woods", "growing by the creek", "in my yard"])("answer: %s", async (q) => {
    expect(await letter(q, report("growing"), ASKED)).toMatch(GROWING);
    const all = await chatByRules(["report english ivy", q], { state: "OR" });
    expect(draftOf(all.at(-1)!)).toMatch(GROWING);
  });
  it("doesn't ask the same way twice", async () => {
    expect((await run("green acres", [report("for_sale")], "", {}, ASKED)).text).toMatch(/Say “for sale” or “growing”/);
  });
  it.each(["english ivy at home depot in salem, report it", "theres english ivy at the nursery on 5th, report it", "home depot got english ivy on the shelf, report it", "report english ivy, 5 dollars each at walmart", "do you know how to report a shop selling english ivy", "report the garden center by the park, they have english ivy for sale", "river road nursery has english ivy, report it", "i saw english ivy at the nursery by the river. report it"])("for sale: %s", async (q) => {
    expect(await letter(q, report("for_sale"))).toMatch(SALE);
    expect(draftOf((await chatByRules([q], { state: "OR" }))[0])).toMatch(SALE);
  });
  it.each([
    "We just bought a house and there is english ivy all over the yard. Report it to the state.", "The house next door is for sale and its garden is full of english ivy. Can you report it?",
    "I want to buy a native vine. My neighbor has english ivy, report it.", "My mom bought a farm and english ivy is taking over the barn. Please report it",
    "My uncle is selling his cabin and there's english ivy all over the lot. Report it", "i bought tomatoes at the nursery and saw english ivy in the park. report it",
  ])("growing: %s", async (q) => { const d = await letter(q, report("growing")); expect(d).toMatch(GROWING); expect(d).not.toMatch(SALE); });
  it("a video isn't a sighting", async () => {
    expect(await letter("I saw a video about english ivy. Report it to the state please", report("growing"))).toBe("");
  });
  it("a plant on no list has no report, and I say why", async () => {
    for (const q of ["report japanese maple growing by the road in oregon", "report japanese maple for sale at a shop in oregon"]) {
      const r = (await chatByRules([q], { state: "OR" }))[0];
      expect(r.text).toMatch(/only write a report about a plant I can show on a law list/);
      expect(r.text).not.toMatch(/don't have an office/);
    }
  });
});

describe("a note to the shop never says what the shop sells", () => {
  it.each(["Write a note asking the shop to carry native plants instead of english ivy", "I have a question for the nursery about english ivy. Write them a note", "I bought tomatoes at the garden shop last week. Write them a note about english ivy", "I want to buy something better than english ivy. Write the nursery a note asking for ideas", "Write the shop a note asking them to sell native plants, not english ivy", "I have english ivy at home and want the nursery to take it back. Write them a note"])("%s", async (q) => {
    expect(await letter(q, note("nursery"))).not.toMatch(/I saw/);
  });
  it.each(["the nursery sold me english ivy, write them a note", "My local nursery is selling english ivy. Write them a note.", "A shop near me sells english ivy. Write them a note.", "i was at green acres nursery and saw english ivy. write them a note"])("%s", async (q) => {
    expect(await letter(q, note("nursery"))).toMatch(/^A question about[^]*I looked up English ivy \(Hedera helix\)[^]*If you sell it/);
  });
});

describe("a note to a neighbor", () => {
  it.each(["The english ivy in my yard is creeping under the fence. Write my neighbor a note to say sorry", "My neighbor wants to plant english ivy this spring. Write her a friendly note", "My neighbor asked me if she should get english ivy. Write her a note", "Write a note to my neighbor about the english ivy at my house, I'm taking it out"])("not theirs: %s", async (q) => {
    const d = await letter(q, note("neighbor"));
    expect(d).toMatch(/Hi neighbor/);
    expect(d).not.toMatch(/yours|your yard/);
  });
  it.each(["My neighbor has english ivy. Write her a note", "write my neighbor about the english ivy in her yard", "write a nice note to my neighbor about her english ivy", "the lady behind us has english ivy, write her a note", "my nieghbor has english ivy, write a note", "mrs lee has english ivy, write her a note", "my neighbor by the school is growing english ivy, write a note to him"])("theirs: %s", async (q) => {
    const d = await letter(q, note("neighbor"));
    expect(d).toMatch(/Hi neighbor/);
    expect(d).toMatch(/I looked up English ivy/);
    expect(d).not.toMatch(/yours|your yard/);
  });
  it("goes to the one they meant", async () => {
    expect(await letter("write to the city nursery about english ivy", note("group"))).toMatch(/selling it/);
    expect(await letter("write a note to my friend's shop about english ivy", note("group"))).toMatch(/selling it/);
    expect(await letter("no its for the shop", note("neighbor"), [{ role: "you", text: "write my neighbor a note about english ivy" }, { role: "me", text: "I wrote a note." }])).toMatch(/selling it/);
    expect(await letter("actually to my neighbor", note("nursery"), [{ role: "you", text: "write the shop a note about english ivy" }, { role: "me", text: "I wrote a note." }])).toMatch(/Hi neighbor/);
  });
  it("keeps an offer whole", async () => {
    expect(await letter("My neighbor has english ivy. Write her a note, my dad can dig it out for a small fee", note("neighbor", "My dad can dig it out."))).not.toMatch(/My dad/);
    expect(await letter("My neighbor has english ivy. Write her a note, i can pay for half", note("neighbor", "I can pay."))).not.toMatch(/I can pay\./);
    expect(await letter("My neighbor has english ivy. i'm sick of him. write a note", note("neighbor", "I'm sick of you."))).not.toMatch(/sick/);
  });
});

describe("their list", () => {
  it("\"don't add\" stops only that plant", async () => {
    expect(names(await run("add red maple but don't add kudzu", [change({ add: ["red maple", "kudzu"] })], "", list("lavender")))).toEqual(["lavender", "red maple"]);
    expect(names(await run("don't add kudzu, add red maple", [change({ add: ["red maple"] })], "", list("lavender")))).toEqual(["lavender", "red maple"]);
    expect(names((await chatByRules(["add red maple to my list but don't add kudzu"], { state: "OR", ...list("lavender") }))[0])).not.toContain("kudzu");
  });
  it("isn't wiped unless they ask", async () => {
    expect(names(await run("add western redcedar please", [change({ clear: true, add: ["western redcedar"] })], "", list("lavender", "red maple")))).toEqual(["lavender", "red maple", "western redcedar"]);
    expect(names(await run("start over with western redcedar", [change({ clear: true, add: ["western redcedar"] })], "", list("lavender")))).toEqual(["western redcedar"]);
  });
  it("keeping deer away from a plant isn't keeping the plant", async () => {
    expect((await run("I need plants to keep the deer away from my english ivy bed. fix my list", [change({ replace_listed: true })], "", list("english ivy", "lavender"))).text).not.toMatch(/I kept english ivy/i);
  });
});

describe("the plant they asked about is answered", () => {
  it.each([
    "I checked both plants against Ohio's lists. Red maple isn't on any list I check.", "Red maple isn't on any list I check for Ohio. Each card shows the list it came from.", "Red maple isn't on any list I check for Ohio. Want native swaps for callery pear?",
  ])("%s", async (say) => {
    expect((await run("are callery pear and red maple ok in ohio?", [look(["callery pear", "red maple"], "OH")], say, { state: "OH" })).text).toMatch(/callery pear[^.?]*(?:banned|list)/i);
  });
  it("next to an answer about something else", async () => {
    expect((await run("Can I plant english ivy in Oregon and is it poisonous to dogs?", [info("poison")])).text).toMatch(/English ivy is on Oregon's noxious weed list/);
    expect((await run("Can I still buy callery pear in Ohio? What native tree could I plant?", [["native_plants", { state: "OH", kind: "tree", not: [] }]], "", { state: "OH" })).text).toMatch(/Callery pear is/);
    expect((await run("I like english ivy and red maple. Can I plant them in Oregon?", [look(["red maple"])], "Red maple isn't on any list I check for Oregon.")).text).toMatch(/English ivy is on/);
  });
  it("\"it\" is the plant from before", async () => {
    const before: Turn[] = [{ role: "you", text: "is japanese maple listed in oregon" }, { role: "me", text: "Japanese maple isn't on any list I check for Oregon." }];
    expect((await run("can i sell it", [look(["japanese knotweed"])], "It is on Oregon's noxious weed list, which is law.", {}, before)).text).toMatch(/Japanese knotweed is/);
    expect((await run("is english ivy listed", [look(["english ivy"], "TX")], "English ivy isn't on any list I check.")).text).not.toMatch(/check\.(?: |$)/);
  });
  it("chat privacy is about the chat, and eating gets the poison line", async () => {
    expect((await run("does an ai read what i type in this chat", [info("paste_privacy")])).text).not.toMatch(/No AI reads/);
    expect((await run("what vine is safe for my baby to chew on in oregon", [["native_plants", { state: "OR", kind: "vine", not: [] }]])).text).toMatch(/poison/i);
  });
});

describe("her, him and them are people, not plants", () => {
  it.each(["her", "him", "them"])("write %s a note", async (who) => {
    const [r] = await chatByRules([`my neighbor has english ivy in oregon, write ${who} a note`], { state: "OR" });
    expect(r.text).toBe("English ivy is on Oregon's noxious weed list. I wrote a note you can edit and send yourself.");
  });
});
