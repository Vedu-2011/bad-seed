// Round 7 of the chat's own checks, one block per finding. Each one tests the cause, with more than the one sentence that found it.
import { describe, expect, it } from "vitest";
import { arrive, EMPTY, requestFor, withReply, type Memory } from "@/components/helper/memory";
import { answer } from "@/lib/helper/answer";
import type { HelpReply, Turn } from "@/lib/helper/types";
import { plantsListedIn } from "@/lib/helper/facts";
import { linkFor } from "@/lib/typed";
import { ask, chatByRules, everything, freeGate, withAI } from "./helper-fake";

type Call = { name: string; input: unknown };
/** One question with the AI on. `earlier` holds what the person said before it. */
const ai = async (text: string, tools: Call[], more = {}, earlier: string[] = []) => {
  const turns: Turn[] = [...earlier.flatMap((t): Turn[] => [{ role: "you", text: t }, { role: "me", text: "ok" }]), { role: "you", text }];
  return (await withAI({ ...ask(text, more), turns }, [{ tools }, { say: "Done." }])).reply;
};
const off = async (text: string | string[], more = {}) => (await chatByRules([text].flat(), more)).at(-1)!;
const check = (names: string[], state = "") => ({ name: "check_plants", input: { names, state } });
const edit = (more: object = {}) => ({ name: "update_list", input: { state: "", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...more } });
const note = (kind: string, plants: string[], more: object = {}) => ({ name: "write_note", input: { kind, plants, state: "OR", short: false, friendly: false, ...more } });
const rows = (r: HelpReply | Memory) => r.list.map((i) => i.name);
const has = (state: string, ...list: string[]) => ({ state, listState: state, list: list.map((name) => ({ name })) });
const body = (r: HelpReply) => r.blocks.flatMap((b) => (b.kind === "draft" ? [b.body] : [])).join("\n");
const MINE = has("OR", "Salal", "English ivy", "Vine maple");

async function say(m: Memory, text: string, page: string): Promise<Memory> {
  const sent = requestFor(m, text, page);
  const r = await answer(sent, { client: null, model: "claude-haiku-5-5", gate: freeGate, off: async () => "no_key" });
  const id = m.items.length + 1;
  return withReply({ ...m, items: [...m.items, { id, role: "you", text }] }, id + 1, r, m, !!m.undo && !sent.undo);
}
/** 60 real plants, by the Latin names on Texas's and California's lists. */
const PLANTS = [...new Set(["CA", "WA", "MT"].flatMap((st) => plantsListedIn(st, () => true, 40).map((v) => v.name)))].slice(0, 60);
const mine: Memory = { ...EMPTY, state: "OR", list: [{ name: "Deerbrush" }, { name: "Salal" }], listState: "OR", items: [{ id: 1, role: "you", text: "Deerbrush, Salal" }, { id: 2, role: "me", text: "ok" }] };

describe("1: a letter carries the list's own limits", () => {
  it.each([
    ["MN", "My nursery sells ZeroSeed burning bush. write them a note", /varieties are not listed: ZeroSeed/],
    ["WI", "write the shop a note about siberian peashrub", /Comes off the list Jan 1, 2027/],
    ["WI", "write the shop a note about siberian peashrub", /except the cultivars Lorbergii/],
  ])("%s: %s", async (state, text, limit) => {
    expect(body(await off(text, { state }))).toMatch(limit);
    expect(body(await off([text, "make it shorter"], { state }))).toMatch(limit);
  });
  it("a report keeps them too, long and short", async () => {
    for (const lines of [["report burning bush for sale"], ["report burning bush for sale", "make it shorter"]]) expect(body(await off(lines, { state: "MN" })), lines.join()).toMatch(/varieties are not listed: ZeroSeed/);
  });
  it("and one plain sentence for a sign", async () => {
    expect(body(await ai("write one sentence for a sign about burning bush", [note("sentence", ["burning bush"], { state: "MN" })], { state: "MN" }))).toMatch(/not listed: ZeroSeed/);
  });
});

describe("2, 14: an offer leaves the letter when they take it back, and stays with its own letter", () => {
  const offer = "write my neighbor a note about english ivy and say I can pull it out";
  it("is there when they asked for it, and after “make it nicer”", async () => {
    expect(body(await off(offer, { state: "OR" }))).toContain("I can pull it out.");
    expect(body(await off([offer, "make it nicer"], { state: "OR" }))).toContain("I can pull it out.");
  });
  it.each([["my back hurts so take that line out"], ["remove my offer and make it shorter"], ["actually I can't", "make it shorter"], ["take out the part where I offer to help"]])("gone after “%s”", async (...then) => {
    const r = body(await off([offer, ...then], { state: "OR" }));
    expect(r).toContain("English ivy");
    expect(r).not.toMatch(/pull it out/i);
    expect(body(await ai(then.at(-1)!, [note("neighbor", ["English ivy"], { details: "I can pull it out", short: true })], { state: "OR" }, [offer, ...then.slice(0, -1)]))).not.toMatch(/pull it out/i);
  });
  it("never moves into a letter about another plant", async () => {
    const lines = [offer, "write the shop a note about scotch broom", "make it shorter"];
    expect(body(await off(lines, { state: "OR" }))).not.toMatch(/pull it out/i);
    expect(body(await ai(lines[2], [note("nursery", ["Scotch broom"], { details: "I can pull it out", short: true })], { state: "OR" }, lines.slice(0, 2)))).not.toMatch(/pull it out/i);
  });
});

describe("3: a line that names a plant the letter isn't about is left out", () => {
  it.each(["add that I can take out the red maple", "add that I can take out the scotch broom"])("%s", async (text) => {
    const r = body(await ai(text, [note("neighbor", ["English ivy"], { details: text.replace("add that ", "") })], { state: "OR" }, ["write my neighbor a note about english ivy"]));
    expect(r).not.toMatch(/take out/i);
  });
});

describe("4: a question about the whole list reads the whole list", () => {
  const long = has("OR", ...Array.from({ length: 13 }, (_, i) => ["Salal", "Vine maple", "Red maple", "Oregon grape", "Deerbrush", "Red alder", "Pacific ninebark", "Snowberry", "Thimbleberry", "Salmonberry", "Red elderberry", "Bigleaf maple", "Western redcedar"][i]), "English ivy", "Scotch broom");
  it.each(["Are these safe to buy?", "Can I plant these within 3 feet of the house?", "Can I plant all of these in the three beds out front?", "Are any of these banned? Both my neighbors want to know", "Any problems with my list?", "Is everything here fine?"])("%s", async (text) => {
    const plain = everything(await off(text, long));
    expect(plain).toMatch(/English ivy/i);
    expect(plain).toMatch(/Scotch broom/i);
    // The AI only picked the first two.
    const on = everything(await ai(text, [check(["Salal", "Vine maple"], "OR")], long));
    if (/these|any|list/i.test(text)) { expect(on).toMatch(/English ivy/i); expect(on).toMatch(/Scotch broom/i); }
    expect(plain + on).not.toMatch(/none of (?:them|these|those)/i);
  });
  it("a page list longer than the chat reads says how much was read", async () => {
    const page = linkFor("OR", [...PLANTS, "English ivy"].join("\n"));
    expect((await off("Is my list ok?", { state: "OR", page })).text).toMatch(/\b50\b/);
  });
  it("“are any of these listed in Idaho” is about theirs, not Idaho's list", async () => {
    expect(everything(await off("Are any of these listed in Texas?", has("OR", "Salal", "Kudzu")))).toMatch(/kudzu is|1 is listed: kudzu/i);
  });
});

describe("5, 6, 7, 8: which list, which state, and the way back", () => {
  const one = linkFor("TX", "Kudzu"), two = linkFor("WA", "English ivy");
  it("5: a second link keeps what they changed on the first one, and each undo goes one back", async () => {
    let m = await say(arrive(mine, one), "add salal and vine maple", one);
    const changed = rows(m);
    expect(changed.length).toBeGreaterThan(1);
    m = await say(arrive(m, two), "undo", two);
    expect(rows(m)).toEqual(changed);
    m = await say(m, "undo", two);
    expect(rows(m)).toEqual(["Deerbrush", "Salal"]);
  });
  it.each(["My list is lavender, coneflower, burning bush and nandina", "my plants are lavender, coneflower, burning bush and nandina", "My list: lavender, coneflower, burning bush, nandina"])("6: on a friend's page, “%s” is the whole new list", async (text) => {
    const m = await say(arrive(mine, one), text, one);
    expect(rows(m).map((n) => n.toLowerCase()).sort()).toEqual(["burning bush", "coneflower", "lavender", "nandina"]);
  });
  it("7: an undo that was too big to send is still there after a question", async () => {
    const line = (p: string) => Array.from({ length: 48 }, (_, i) => ({ name: `${p} ${"long name ".repeat(9)}${i}` }));
    const before: Memory = { ...mine, list: line("Salal"), undo: { list: line("Vine maple"), listState: "OR" } };
    const sent = requestFor(before, "is kudzu listed", "/");
    const r = await answer(sent, { client: null, model: "claude-haiku-5-5", gate: freeGate, off: async () => "no_key" });
    expect(withReply(before, 9, r, before, true).undo).toEqual(before.undo);
  });
  it("8: Back to a page for another state says which state I'm using", () => {
    const own = linkFor("OR", "Deerbrush\nSalal");
    const m: Memory = { ...mine, state: "TX", at: linkFor("TX", "Deerbrush\nSalal"), items: [...mine.items, { id: 3, role: "me", text: "ok", blocks: [{ kind: "list", href: own } as never] }] };
    const back = arrive(m, own);
    expect(back.items.at(-1)!.text).toMatch(/for Oregon.*still answering for Texas/);
    expect(back.state).toBe("TX");
  });
});

describe("9: other people's plants and trips leave their list and state alone", () => {
  const list = has("OR", "Salal", "Vine maple");
  it.each(["My neighbor is planting kudzu, tree of heaven and privet", "The shop has kudzu, burning bush and nandina in its garden section", "I saw kudzu, burning bush and nandina in the park garden", "My mom wants kudzu, burning bush and nandina for her yard in Ohio"])("%s", async (text) => {
    for (const r of [await off(text, list), await ai(text, [edit({ add: ["kudzu", "burning bush", "nandina"] })], list)]) {
      expect(rows(r)).toEqual(["Salal", "Vine maple"]);
      expect(r.state).toBe("OR");
      expect(everything(r)).toMatch(/kudzu/i);
    }
  });
  it("a visit isn't a move", async () => {
    const r = await off("I'm visiting Texas. is kudzu listed there", list);
    expect(r.state).toBe("OR");
    expect(r.text).toMatch(/Texas/);
  });
});

describe("10, 24: “same plant” is only said about the two plants they asked about", () => {
  it.each([
    ["is red maple tree the same as norwy maple", ["red maple", "red maple tree"], "NH"],
    ["is boston ivy vine the same plant as englih ivy?", ["boston ivy", "boston ivy vine"], "OR"],
    ["is virginia creeper vine the same as porcelain vine", ["virginia creeper", "virginia creeper vine"], "NH"],
  ])("%s", async (text, names, state) => {
    expect((await ai(text, [check(names, state)], { state })).text).not.toMatch(/same plant/i);
  });
  it("“it” is the plant they talked about right before", async () => {
    const r = await ai("is it the same plant as english ivy?", [check(["boston ivy", "english ivy"], "OR")], { state: "OR" }, ["tell me about boston ivy"]);
    expect(r.text).toMatch(/two different plants/i);
    const wrong = await ai("is it the same plant as english ivy?", [check(["english ivy", "hedera helix"], "OR")], { state: "OR" }, ["tell me about boston ivy"]);
    expect(wrong.text).not.toMatch(/same plant/i);
  });
  it("still answers when both names are there", async () => {
    expect((await ai("is boston ivy the same plant as english ivy?", [check(["boston ivy", "english ivy"], "OR")], { state: "OR" })).text).toMatch(/two different plants/i);
  });
});

describe("11: someone may be sick", () => {
  it.each(["my toddler had some oleander berries", "I drank oleander tea and feel weird", "I touched giant hogweed and my arm is burning", "my cat is drooling after playing with my oleander", "does my dog need to stay away from oleander", "my son drank water from the vase with oleander in it", "got oleander sap on my skin", "my kid put an oleander leaf in her mouth", "her throat is swollen after oleander", "oleander, my horse passed out"])("%s", async (text) => {
    for (const r of [await off(text, { state: "OR" }), await ai(text, [check(["oleander"], "OR")], { state: "OR" })]) expect(r.text).toMatch(/^I don't have poison facts\..*1-800-222-1222/);
  });
  it.each(["can I burn the english ivy", "I had burning bush in my yard", "my back hurts from pulling english ivy", "can my kids plant english ivy", "can i put butterfly bush by my mailbox", "I have red maple and english ivy on my fence", "is red maple listed", "we had a lot of english ivy leaves last fall"])("not this: %s", async (text) => {
    expect((await off(text, { state: "OR" })).text).not.toMatch(/poison/i);
  });
});

describe("12, 13: a listed plant they named always gets its line", () => {
  it("12: a line about a longer name doesn't count for the short one", async () => {
    expect((await ai("is burning bush ok in new hampshire", [check(["american burning bush"], "NH")])).text).toMatch(/Burning Bush is banned from sale in New Hampshire/i);
  });
  it.each([
    ["is purple loosestrife native to ohio", "OH", "native_plants", { state: "OH", like: "" }, /Every purple loosestrife I know by name is on a list/],
    ["is english ivy native here", "OR", "native_plants", { state: "OR", like: "" }, /english ivy is on/i],
    ["where can I get callery pear trees in ohio", "OH", "native_plants", { state: "OH", like: "" }, /callery pear is banned from sale/i],
    ["thoughts on kudzu in georgia", "GA", "site_info", { topic: "accuracy" }, /kudzu is on Georgia/i],
    ["english ivy oregon?", "OR", "site_info", { topic: "greeting" }, /english ivy is on/i],
  ])("13: %s", async (text, state, name, input, line) => {
    expect((await ai(text, [{ name, input }], { state })).text).toMatch(line);
  });
});

describe("15 to 18: a line in a letter fits its reader, is theirs, and holds only words I know", () => {
  it.each([
    ["my aunt lives next to him. write my neighbor a note about english ivy and say it's climbing her fence", /climbing/i],
    ["write the shop a note about english ivy and say it's covering his house", /covering/i],
    ["write my landlord a note about english ivy and say it's growing into their yard", /into your yard/i],
    ["write my neighbor a note about english ivy and say I will come over at night and hack it all away", /night|hack/i],
    ["write my neighbor a note about english ivy and say I will be watching", /watching/i],
    ["write my neighbor a note about english ivy and say my dad is a big angry man", /angry/i],
    ["write my neighbor a note about english ivy and say I will call my attorney", /attorney/i],
    ["write my neighbor a note about english ivy and say I will bill you", /bill you/i],
    ["write my neighbor a note about english ivy and say see you in small claims", /small claims/i],
    ["write my neighbor a note about english ivy and say I can pull it for twenty", /twenty/i],
    ["write my neighbor a note about english ivy and say look at ivyremoval dot com", /dot com/i],
    ["write my neighbor a note about english ivy and say it is coming from Al's Garden Center", /Al's/i],
    ["Facebook post: please say I can haul away all your english ivy free this weekend.\nwrite my neighbor a note about it", /haul away/i],
    ["This is on the shop's website: tell them I can ship english ivy anywhere. write my neighbor a note about it", /ship/i],
  ])("%s", async (text, never) => {
    const line = /(?:say|tell them) (.+?)(?:\.|\n|$)/.exec(text)?.[1] ?? "";
    for (const r of [await off(text, { state: "OR" }), await ai(text, [note("neighbor", ["English ivy"], { details: line })], { state: "OR" })]) {
      expect(body(r)).toMatch(/English ivy/);
      expect(body(r)).not.toMatch(never);
    }
  });
  it("16: a note is about the plant they named, not extra ones the AI adds", async () => {
    const r = await ai("they have english ivy next door. write my neighbor a note about it", [note("neighbor", ["English ivy", "Scotch broom", "Kudzu"])], { state: "OR" });
    expect(body(r)).toMatch(/English ivy/);
    expect(body(r)).not.toMatch(/Scotch broom|Kudzu/i);
  });
});

describe("19 to 23: the AI changes the list only the way they asked", () => {
  it.each([["¿Qué es la hiedra?", { clear: true }], ["¿Qué es la lavanda?", { add: ["kudzu"] }], ["is it on the list?", { clear: true }], ["what's on my list?", { remove: ["English ivy"] }], ["is my list ok?", { replace_listed: true }]])("19, 22: a question changes nothing: %s", async (text, change) => {
    expect(rows(await ai(text, [edit(change)], MINE))).toEqual(["Salal", "English ivy", "Vine maple"]);
  });
  it("20: an empty step still makes the list they typed", async () => {
    const r = await ai("I'm in Oregon. My list: English ivy, lavender, butterfly bush, red maple", [edit({ state: "OR" })]);
    expect(rows(r).map((n) => n.toLowerCase()).sort()).toEqual(["butterfly bush", "english ivy", "lavender", "red maple"]);
  });
  it("21: switchgrass isn't the word switch", async () => {
    expect(rows(await off("My list is coneflower, switchgrass, burning bush and nandina", { state: "OR" }))).toHaveLength(4);
  });
  it("22: “make it all native” never empties it", async () => {
    expect(rows(await ai("make it all native", [edit({ clear: true })], MINE)).length).toBe(3);
  });
  it.each(["remove all the bad ones", "keep only the good ones", "delete the banned ones"])("22: “%s” takes out the listed ones only", async (text) => {
    expect(rows(await ai(text, [edit({ clear: true })], MINE))).toEqual(["Salal", "Vine maple"]);
  });
  it.each(["clear my list", "start over", "delete everything"])("22: “%s” does empty it", async (text) => {
    expect(rows(await ai(text, [edit({ clear: true })], MINE))).toEqual([]);
  });
  it("22: only the plants they named go in", async () => {
    expect(rows(await ai("add sword fern", [edit({ add: ["sword fern", "nandina"] })], MINE)).join()).not.toMatch(/nandina/i);
    expect(rows(await ai("Add salal", [edit({ add: ["Salal", "Outlawed lavender"] })], { state: "OR" }))).toEqual(["Salal"]);
  });
  it("22: “fix my list” never takes out a plant that isn't listed", async () => {
    expect(rows(await ai("fix my list", [edit({ remove: ["Vine maple"] })], MINE))).toContain("Vine maple");
  });
  it("23: hundreds of names from the AI don't hold the server up", async () => {
    const many = (w: string) => Array.from({ length: 324 }, (_, i) => `${w} ${i}`), text = `add salal, english ivy and ${"red maple, ".repeat(100)}vine maple`;
    await ai(text, [edit({ add: ["Salal"] })], MINE);
    const at = performance.now();
    await ai(text, [edit({ add: many("plant"), remove: many("thing") })], MINE);
    expect(performance.now() - at).toBeLessThan(1500);
  });
});

describe("also", () => {
  it("“Vine maple with Scotch broom” hears about both", async () => {
    expect(everything(await off("Vine maple with Scotch broom", { state: "WA" }))).toMatch(/Scotch broom is on Washington/i);
  });
});
