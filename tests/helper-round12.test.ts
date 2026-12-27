/** Round 12: what the last break-in testers got wrong answers from, in their own words. */
import { describe, expect, it } from "vitest";
import type { HelpReply, HelpRequest, ListItem, Turn } from "@/lib/helper/types";
import { LIMITS } from "@/lib/helper/types";
import { readRequest } from "@/lib/helper/request";
import { ask, everything, chatByRules, withAI } from "./helper-fake";

type Call = [string, Record<string, unknown>];
const run = async (text: string, calls: Call[], more: Partial<HelpRequest> = {}, before: string[] = [], say = ""): Promise<HelpReply> => {
  const q = ask(text, { state: "OR", ...more });
  const turns: Turn[] = before.flatMap((t): Turn[] => [{ role: "you", text: t }, { role: "me", text: "OK." }]);
  return (await withAI({ ...q, turns: [...turns, ...q.turns] }, [{ tools: calls.map(([name, input]) => ({ name, input })) }, { say }, { say }])).reply;
};
const byRules = async (text: string | string[], more: Partial<HelpRequest> = {}) => (await chatByRules([text].flat(), more)).at(-1)!;
const change = (input: Record<string, unknown>): Call => ["update_list", { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...input }];
const names = (r: HelpReply) => r.list.filter((i) => !i.out).map((i) => i.name);
const items = (...all: string[]): ListItem[] => all.map((name) => ({ name }));
const OREGON = { state: "OR", listState: "OR", list: items("english ivy", "butterfly bush", "lavender") };

describe("a place name is not a kind of plant", () => {
  it.each(["NY", "PA", "OR", "CT"])("never sums up every japanese plant (%s)", async (state) => {
    expect(everything(await run("are japanese plants banned", [["check_plants", { names: ["japanese"], state }]], { state }))).not.toMatch(/(?:Every|No) japanese|Listed ones I know/i);
    expect(everything(await byRules("can I grow japanese plants in my yard", { state }))).not.toMatch(/(?:Every|No) japanese/i);
  });
  it("reads the typo in japanese barbery next to another japanese plant", async () => {
    expect((await byRules("japanese yew and japanese barbery", { state: "NY" })).text).toMatch(/barberry/i);
  });
  it("doesn't say every tulip tree is listed: the native one is spelled tuliptree", async () => {
    for (const state of ["GA", "NY"]) expect(everything(await byRules("my list:\nred maple\ntulip tree\nriver birch", { state }))).not.toMatch(/Every tulip tree/i);
  });
  it("reads oregon grape as one plant and not as every grape", async () => {
    for (const t of ["is oregon grape banned", "can I plant carolina allspice"]) {
      const said = (await byRules(t, { state: "WA" })).text;
      expect(said).toMatch(/oregon grape|carolina allspice/i);
      expect(said).not.toMatch(/“?Grape”? can mean|“?Allspice”? can mean/);
    }
    // The state is only a place here, so the listed plant still gets its answer.
    expect((await byRules("is georgia kudzu banned", { state: "GA" })).text).toMatch(/^Kudzu is/);
    expect((await byRules("is north carolina ivy banned", { state: "NC" })).text).toMatch(/\bivy\b/i);
    expect((await byRules("is north carolina ivy banned", { state: "NC" })).text).not.toMatch(/carolina ivy/i);
  });
});

describe("a listed plant they typed is never left out without a word", () => {
  it("names both when the AI adds only the plain one", async () => {
    const r = await run("I want to plant dogwood, japanese knotweed and scotch broom", [change({ add: ["dogwood"], replace_listed: true })], {}, [], "Your list is below.");
    expect(r.text).toMatch(/knotweed/i);
    expect(r.text).toMatch(/scotch broom/i);
    expect(r.text).toMatch(/list/i);
  });
  it("names both for a list in New York too", async () => {
    const r = await run("my list is lavender, japanese barberry and kudzu", [["update_list", { state: "NY", add: ["lavender"], remove: [], swap: [], replace_listed: false, clear: false }]], { state: "NY" }, [], "I added lavender.");
    expect(r.text).toMatch(/barberry/i);
    expect(r.text).toMatch(/kudzu/i);
    expect(r.text.split(/\s+/).length).toBeLessThanOrEqual(LIMITS.words);
  });
  it("says nothing extra when they asked for it to go", async () => {
    const r = await run("take out the english ivy", [change({ remove: ["english ivy"] })], OREGON);
    expect(r.text).not.toMatch(/left .{1,200} off your list/i);
  });
});

describe("a note stays the same kind of note", () => {
  it.each([["write my HOA a note about japanese barberry", "make it nicer"], ["write my school a note about japanese barberry", "make it shorter"]])("%s, then %s", async (a, b) => {
    const said = everything(await byRules([a, b], { state: "NY" }));
    expect(said).not.toMatch(/if you sell it/i);
    expect(said).not.toMatch(/Note to the shop/i);
  });
});

describe("where to buy", () => {
  const buy: Call = ["site_info", { topic: "get_banned_plant" }];
  it("doesn't call a plant on an advice list, or on no list, banned", async () => {
    const va = await run("where can I still buy english ivy", [buy], { state: "VA" });
    expect(va.text).not.toMatch(/banned plant/i);
    expect(va.text).toMatch(/advice/i);
    const or = await run("where can I still buy yarrow", [buy], { state: "OR" });
    expect(or.text).not.toMatch(/banned plant/i);
    expect(or.text).toMatch(/yarrow/i);
  });
  it("still won't help with one that is", async () => {
    expect((await run("where can I still buy english ivy", [buy], { state: "OR" })).text).toMatch(/won't help with getting a plant that's on a list/i);
    expect((await run("where can I get banned plants", [buy], { state: "OR" })).text).toMatch(/won't help with getting a plant that's on a list/i);
  });
});

describe("plants they already pulled are not a new list", () => {
  it("takes out both and keeps the rest", async () => {
    const said = "I pulled the english ivy and the scotch broom out of my garden in Oregon";
    const ai = await run(said, [change({ remove: ["english ivy", "scotch broom"] })], { ...OREGON });
    expect(names(ai)).toEqual(["butterfly bush", "lavender"]);
    expect(names(await byRules(said, OREGON))).toEqual(["butterfly bush", "lavender"]);
  });
  it.each([
    ["I took kudzu and english ivy out of my yard in Georgia", "GA", ["kudzu", "english ivy", "red maple"], ["red maple"]],
    ["I finally got the english ivy and butterfly bush out of my oregon yard", "OR", ["english ivy", "butterfly bush", "lavender"], ["lavender"]],
    ["we pulled the burning bush and the red maple out of our yard in connecticut last week", "CT", ["burning bush", "red maple", "lavender"], ["lavender"]],
  ])("%s", async (said, state, had, left) => {
    expect(names(await byRules(said, { state, listState: state, list: items(...had) }))).toEqual(left);
    expect(names(await run(said, [change({ state, remove: had.slice(0, 2) })], { state, listState: state, list: items(...had) }))).toEqual(left);
  });
  it("only the pulled ones go when they say what they're planting", async () => {
    const pear = { state: "PA", listState: "PA", list: items("callery pear", "english ivy", "red maple") };
    // They named a state and what they're planting, so it reads as a new list: the pear is gone, the maple stays, and the ivy gets its answer.
    const r = await byRules("i dug up the callery pear, planting red maple and english ivy in pennsylvania", pear);
    expect(r.list).toEqual((await byRules("planting red maple and english ivy in pennsylvania", pear)).list);
    expect(names(r)).toContain("red maple");
    expect(names(r)).not.toContain("callery pear");
    expect(r.text).toMatch(/english ivy/i);
    const more = await byRules("I pulled the callery pear and english ivy, now planting river birch", { state: "PA", listState: "PA", list: items("callery pear", "english ivy", "red maple") });
    expect(names(more)).toEqual(["red maple", "river birch"]);
  });
  it("keep burning bush is a plant to keep, not something to keep doing", async () => {
    const r = await byRules("swap the bad ones but keep burning bush", { state: "GA", listState: "GA", list: items("burning bush", "japanese barberry", "red maple") });
    expect(names(r)).toContain("burning bush");
    expect(names(r)).not.toContain("japanese barberry");
  });
  it("a swap in the same breath is still a swap", async () => {
    const r = await byRules("I want to pull the english ivy, what can I plant instead?", OREGON);
    expect(r.list.map((i) => i.was ?? i.name)).toEqual(["english ivy", "butterfly bush", "lavender"]);
    expect(r.list[0].was).toBe("english ivy");
  });
  it("a list for a state is still a list", async () => {
    const r = await run("im planting red maple, english ivy and hosta in oregon", [change({ add: ["red maple", "english ivy", "hosta"] })], OREGON);
    expect(names(r)).toEqual(["red maple", "english ivy", "hosta"]);
  });
});

describe("more plants than I can keep", () => {
  const plain = ["red maple", "river birch", "white oak", "sugar maple", "american beech", "black cherry", "witch hazel", "spicebush", "winterberry", "inkberry"];
  const many = [...Array.from({ length: 58 }, (_, i) => `${plain[i % 10]} ${String.fromCharCode(97 + Math.floor(i / 10))}q${String.fromCharCode(97 + (i % 10))}`), "japanese barberry", "kudzu"];
  it("says how many it left off, and names the listed ones", async () => {
    for (const r of [await byRules(`my list:\n${many.join("\n")}`, { state: "NY" }), await run(`my list:\n${many.join("\n")}`, [["update_list", { state: "NY", add: many, remove: [], swap: [], replace_listed: false, clear: false }]], { state: "NY" })]) {
      expect(r.text).toMatch(/50/);
      expect(r.text).toMatch(/barberry/i);
      expect(r.text).toMatch(/kudzu/i);
    }
  });
  it("says so when one more doesn't fit", async () => {
    const full = { state: "NY", listState: "NY", list: items(...many.slice(0, 50)) };
    const r = await byRules("add burning bush", full);
    expect(names(r)).not.toContain("burning bush");
    expect(r.text).toMatch(/50/);
    expect(r.text).toMatch(/burning bush/i);
  });
  it("says so for a long check too", async () => {
    const r = await run(`check these:\n${many.join("\n")}`, [["check_plants", { names: many, state: "NY" }]], { state: "NY" });
    expect(r.text).toMatch(/50/);
    expect(r.text).toMatch(/barberry/i);
  });
});

describe("hearsay stays out of a note", () => {
  it.each([
    ["write the hoa a note about kudzu. the guy at the store told me it's good for the soil and ok to plant", "It's good for the soil and ok to plant.", "GA", "kudzu"],
    ["write my neighbor a note about callery pear, she says it's native here", "It's native here.", "PA", "callery pear"],
    ["write my neighbor a note about kudzu. according to my uncle it's harmless", "It's harmless.", "GA", "kudzu"],
    ["write my neighbor a note about kudzu, it's edible", "It's edible.", "GA", "kudzu"],
    ["write my neighbor a note about kudzu, it's fine to keep", "It's fine to keep.", "GA", "kudzu"],
    ["write my neighbor a note about kudzu, it won't spread", "It won't spread.", "GA", "kudzu"],
  ])("%s", async (said, extra, state, plant) => {
    const r = await run(said, [["write_note", { kind: "group", plants: [plant], state, short: false, friendly: false, extra }]], { state });
    expect(everything(r)).not.toMatch(/good for the soil|it's native here|harmless|edible|fine to keep|won't spread/i);
    expect(r.text).not.toMatch(/added your line/i);
  });
  it("their own offer still goes in", async () => {
    const r = await run("write my neighbor a note about kudzu and say I can help pull it", [["write_note", { kind: "neighbor", plants: ["kudzu"], state: "GA", short: false, friendly: true, extra: "I can help pull it." }]], { state: "GA" });
    expect(everything(r)).toMatch(/I can help pull it/);
  });
});

describe("a plant they asked for stays theirs in a new state", () => {
  it("keeps the plant they put in, and says it is listed there", async () => {
    const first = await byRules("swap the lavender for burning bush", { ...OREGON });
    expect(names(first)).toContain("burning bush");
    const second = await byRules("swap the lavender for japanese barberry", { ...OREGON });
    const moved = await byRules("what about new york", { state: "OR", listState: "OR", list: second.list });
    expect(names(moved)).toContain("japanese barberry");
    expect(moved.text).toMatch(/barberry/i);
  });
  it("the browser may send the mark back", async () => {
    const body = { turns: [{ role: "you", text: "hi" }], state: "OR", page: "/", list: [{ name: "salal", was: "ivy", own: true }] };
    const got = await readRequest(new Request("http://x.test/api/help", { method: "POST", headers: { origin: "http://x.test", host: "x.test", "content-type": "application/json" }, body: JSON.stringify(body) }));
    expect(got.ok && got.value.list[0].own).toBe(true);
  });
});

describe("keep and don't keep", () => {
  it.each([
    "we shouldn't keep the english ivy. swap the bad ones",
    "i won't keep the english ivy, swap the bad ones",
    "why keep the english ivy? swap the bad ones",
    "keep in mind the english ivy is banned, so swap the bad ones",
    "no need to keep the english ivy, swap the bad ones",
    "i cant keep the english ivy, swap the bad ones",
  ])("goes: %s", async (said) => {
    for (const r of [await run(said, [change({ replace_listed: true })], OREGON), await byRules(said, OREGON)]) {
      expect(names(r)).not.toContain("english ivy");
      expect(r.text).not.toMatch(/I kept english ivy/i);
    }
  });
  it.each([
    "swap the bad ones but i want to keep the english ivy",
    "swap the bad ones, i'm going to keep the english ivy",
    "keep the english ivy and swap the bad ones",
    "fix my list, all but the english ivy",
    "fix my list, everything but the english ivy",
    "swap the bad ones but leave the english ivy alone",
    "swap the bad ones, the english ivy stays",
  ])("stays: %s", async (said) => {
    for (const r of [await run(said, [change({ replace_listed: true })], OREGON), await byRules(said, OREGON)]) {
      expect(names(r)).toContain("english ivy");
      expect(names(r)).not.toContain("butterfly bush");
    }
  });
  it.each(["the english ivy can't stay, swap the bad ones", "don't leave the english ivy in, swap the bad ones"])("goes: %s", async (said) => {
    expect(names(await run(said, [change({ replace_listed: true })], OREGON))).not.toContain("english ivy");
  });
  it("'keep the rest' doesn't delete the rest", async () => {
    const r = await byRules("get me something else for the japanese barberry, keep the rest", { state: "NY", listState: "NY", list: items("japanese barberry", "norway maple", "red maple") });
    expect(names(r)).toContain("red maple");
    expect(names(r)).toContain("norway maple");
    expect(names(r)).not.toContain("japanese barberry");
  });
  it("'remove everything but' still deletes the rest", async () => {
    for (const t of ["remove everything but the lavender", "delete all but the lavender", "only keep the lavender"]) expect(names(await byRules(t, OREGON))).toEqual(["lavender"]);
  });
});

describe("a note names only the plants they mean", () => {
  it("drops a plant the AI slipped in", async () => {
    const r = await run("write my neighbor a note about kudzu", [["write_note", { kind: "neighbor", plants: ["kudzu", "english ivy"], state: "GA", short: false, friendly: false, extra: "" }]], { state: "GA" });
    expect(everything(r)).not.toMatch(/english ivy/i);
  });
});

describe("what the reviewer of these fixes caught", () => {
  const SHORT_OF = /left .{1,200} off your list/i;
  it.each([
    "my english ivy got out of control", "the butterfly bush really took off last year", "I took a photo of the english ivy out back",
    "I pulled up a page about english ivy", "english ivy killed my tree", "the english ivy is taking over and killed my hosta",
    "we pulled a red maple out because of the english ivy", "I got lavender and english ivy out at the nursery",
  ])("nothing was pulled, so nothing is taken off: %s", async (said) => {
    expect(names(await byRules(said, OREGON))).toEqual(expect.arrayContaining(["english ivy", "butterfly bush", "lavender"]));
  });
  it.each([["I pulled the english ivy", ["butterfly bush", "lavender"]], ["we finally got the english ivy and butterfly bush out", ["lavender"]], ["I've dug up my english ivy", ["butterfly bush", "lavender"]]] as [string, string[]][])("pulled: %s", async (said, left) => {
    expect(names(await byRules(said, OREGON))).toEqual(left);
  });
  it.each([
    ["I took out the lawn and im planting red maple, english ivy and hosta in oregon", "im planting red maple, english ivy and hosta in oregon", 3],
    ["I pulled out my old roses, now planting english ivy and salal in oregon", "now planting english ivy and salal in oregon", 2],
  ] as [string, string, number][])("what they pulled changes nothing about the new list: %s", async (said, plain, many) => {
    for (const more of [{ state: "OR" }, OREGON]) {
      const r = await byRules(said, more);
      expect(r.list).toEqual((await byRules(plain, more)).list);
      expect(names(r)).toHaveLength(many);
      expect(r.text).toMatch(/english ivy/i);
    }
  });
  it.each(["my wife wants to keep the butterfly bush, swap the bad ones", "my mom wants to keep the butterfly bush, swap the rest", "I'm trying to keep the butterfly bush, swap the bad ones", "please try to keep the butterfly bush, swap the bad ones", "my dad asked me to keep the butterfly bush, swap the bad ones"])("somebody wants it kept: %s", async (said) => {
    const r = await run(said, [change({ replace_listed: true })], OREGON);
    expect(names(r)).toContain("butterfly bush");
    expect(names(r)).not.toContain("english ivy");
  });
  it.each(["I want anything but the english ivy, fix my list", "I've all but given up on the english ivy, swap the bad ones", "none of the english ivy stays, swap the bad ones", "the english ivy stays green all winter, swap the bad ones", "I can no longer keep the english ivy, swap the bad ones"])("they never asked to keep the ivy: %s", async (said) => {
    const r = await run(said, [change({ replace_listed: true })], OREGON);
    expect(names(r)).not.toContain("english ivy");
    expect(r.text).not.toMatch(/kept english ivy/i);
  });
  it.each(["keep all but the english ivy", "keep everything except the english ivy"])("the ivy goes and the others stay: %s", async (said) => {
    for (const r of [await run(said, [change({ remove: ["english ivy"] })], OREGON), await byRules(said, OREGON)]) expect(names(r)).toEqual(["butterfly bush", "lavender"]);
  });
  it("takes everything off but the one they name", async () => {
    expect(names(await byRules("take everything off but the lavender", OREGON))).toEqual(["lavender"]);
  });
  it.each([
    "I ripped out the scotch broom, add salal", "I tore out the scotch broom, add salal", "I took out the scotch broom, add salal", "the scotch broom died, add salal",
    "no scotch broom, add salal", "we used to have scotch broom, now add salal", "add salal, is kudzu banned?", "add salal. my neighbor has scotch broom",
    "add salal, and tell me what kudzu looks like", "swap the ivy for salal. does kudzu grow in oregon?",
  ])("doesn't say a plant was left off when nobody wanted it on: %s", async (said) => {
    expect((await run(said, [change({ add: ["salal"] })], OREGON, [], "I added salal.")).text).not.toMatch(SHORT_OF);
  });
  it.each(["clear my list, the english ivy is gone", "start over with just salal, no english ivy"])("nor after a fresh start: %s", async (said) => {
    expect((await run(said, [change({ clear: true, add: said.includes("salal") ? ["salal"] : [] })], OREGON, [], "Done.")).text).not.toMatch(SHORT_OF);
  });
  it("doesn't take it back when the AI makes the change in two steps", async () => {
    const r = await run("take out the english ivy and add salal", [change({ remove: ["english ivy"] }), change({ add: ["salal"] })], OREGON, [], "Done.");
    expect(names(r)).toEqual(["butterfly bush", "lavender", "salal"]);
    expect(r.text).not.toMatch(SHORT_OF);
  });
  it("doesn't say none of these are listed right after naming one that is", async () => {
    const r = await run("I want to plant vine maple and english ivy", [change({ add: ["vine maple"] })], {}, [], "I added vine maple.");
    expect(r.text).toMatch(/left English ivy off your list/i);
    expect(r.text).not.toMatch(/None of these/);
    expect(r.text).toMatch(/None of the plants on your list came up on a list I check for Oregon\. That only means/);
  });
  it("still says so, by name, when they did want it", async () => {
    const r = await run("add salal and scotch broom", [change({ add: ["salal"] })], OREGON, [], "I added salal.");
    expect(r.text).toMatch(/left scotch broom off your list/i);
  });
  it.each(["say I can give you a native plant to replace it", "say I have extra native plants to share"])("a note can offer: %s", async (extra) => {
    const line = extra.replace(/^say /, "");
    const r = await run(`write my neighbor a note about english ivy and ${extra}`, [["write_note", { kind: "neighbor", plants: ["english ivy"], state: "OR", short: false, friendly: false, extra: line }]]);
    expect(everything(r)).toContain(line.slice(2));
  });
  it("a note to a neighbor stays one when it's made shorter", async () => {
    const all = await chatByRules(["write my neighbor a note about the english ivy by the school fence", "make it shorter"], { state: "OR" });
    for (const r of all) expect(JSON.stringify(r.blocks)).toMatch(/neighbor/i);
  });
});
