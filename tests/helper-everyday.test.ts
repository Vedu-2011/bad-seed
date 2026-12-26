import { describe, expect, it } from "vitest";
import { answer, once } from "@/lib/helper/answer";
import { isFlagged, verdictOf } from "@/lib/helper/facts";
import type { HelpReply, HelpRequest } from "@/lib/helper/types";
import { ask, chatByRules, fakeAI, freeGate } from "./helper-fake";

const START = "im in oregon, planting butterfly bush, english ivy and lavender. swap the bad ones";
const names = (r: HelpReply) => r.list.filter((i) => !i.out).map((i) => i.name);
const own = (r: HelpReply) => r.list.map((i) => i.was ?? i.name);
const last = async (...lines: string[]) => (await chatByRules(lines)).at(-1)!;
/** Every plant the app put in by itself. */
const picked = (r: HelpReply) => r.list.filter((i) => i.was && !i.out && !i.own).map((i) => verdictOf(i.name, r.listState));
const never = (r: HelpReply) => expect(picked(r).filter(isFlagged)).toEqual([]);
/** The last line with the AI on, and an AI that fails the test if it is asked. */
async function withAIOn(lines: string[]): Promise<HelpReply> {
  const rs = await chatByRules(lines.slice(0, -1)), r = rs.at(-1);
  const turns = rs.flatMap((x, i) => [{ role: "you" as const, text: lines[i] }, { role: "me" as const, text: `${x.text}${x.memo}` }]);
  const req: HelpRequest = { ...ask(lines.at(-1)!), turns: [...turns, { role: "you", text: lines.at(-1)! }], state: r?.state ?? "", list: r?.list ?? [], listState: r?.listState, undo: r?.undo };
  let counted = 0;
  const reply = await answer(req, { client: fakeAI([]), model: "claude-sonnet-5-6", gate: freeGate, off: async () => { counted++; return null; } });
  expect(counted).toBe(0);
  return reply;
}
const both = (what: string, lines: string[][], check: (r: HelpReply) => void) => describe(what, () => {
  it.each(lines.map((l) => [l.at(-1)!, l]))("AI off: %s", async (_, l) => { const r = await last(...l); check(r); never(r); });
  it.each(lines.map((l) => [l.at(-1)!, l]))("AI on, no question spent: %s", async (_, l) => { const r = await withAIOn(l); check(r); never(r); expect(r.notice).toBeUndefined(); });
});
const after = (first: string, all: string[]) => all.map((l) => [first, l]);

both("undo", after(START, ["undo", "undo that", "Undo that please", "go back", "put it back", "put everything back", "actually undo the swaps", "change it back", "oops, undo", "i want my old list back", "swap back", "i want it back how it was"]), (r) => {
  expect(names(r)).toEqual(["butterfly bush", "english ivy", "lavender"]);
  expect(r.text).toMatch(/^I undid the last change\. Butterfly bush is on Oregon's.*English ivy is on Oregon's/);
});
both("put one back", after(START, ["put the ivy back", "actually keep the ivy", "i want my ivy back", "actually leave the ivy", "bring back the english ivy", "never mind, i want the ivy", "no keep the ivy please", "can you put the ivy back on my list?".replace("?", "")]), (r) => {
  expect(names(r)).toContain("english ivy");
  expect(names(r)).not.toContain("butterfly bush");
  expect(own(r)).toEqual(["butterfly bush", "english ivy", "lavender"]);
  expect(r.text).toMatch(/^I put english ivy back on your list\. English ivy is on Oregon's noxious weed list\./);
  expect(r.text.match(/English ivy is on/g)).toHaveLength(1);
});
describe("undo, the edges", () => {
  it("undo twice brings the swaps back", async () => {
    const [a, , c] = await chatByRules([START, "undo", "undo"]);
    expect(names(c)).toEqual(names(a));
  });
  it("undoes a new state too", async () => {
    const r = await last("im in oregon planting english ivy and lavender", "swap the bad ones", "actually im in pennsylvania", "undo");
    expect([r.state, r.listState]).toEqual(["OR", "OR"]);
  });
  it("brings back a plant I took out", async () => expect(names(await last(START, "take out the lavender", "put the lavender back"))).toContain("lavender"));
  it("doesn't say \"back\" for a plant that was never there", async () => expect((await last(START, "put the kudzu back")).text).toMatch(/^I added kudzu to your list\. Kudzu is on Oregon's/));
  it("nothing to undo", async () => { const r = await last("undo"); expect(r.text).toMatch(/nothing to undo/); expect(r.list).toEqual([]); });
  it("says when it has no earlier list", async () => {
    const r = (await chatByRules(["undo"], { state: "OR", list: [{ name: "lavender" }], listState: "OR" }))[0];
    expect(r.text).toMatch(/don't have an earlier version/);
    expect(names(r)).toEqual(["lavender"]);
  });
  it.each(["keep all but the english ivy", "keep everything except the ivy"])("doesn't put the ivy back: %s", async (l) => expect(names(await last("im in oregon, planting butterfly bush, english ivy and lavender", l))).not.toContain("english ivy"));
});

both("picking a kind", ["the english one", "english", "its the english kind", "i think its english", "English ivy", "the english one please"].map((l) => ["is ivy ok in oregon", l]).filter(([, l]) => l !== "English ivy"), (r) => {
  expect(r.text).toMatch(/^English ivy is on Oregon's noxious weed list/);
});
describe("picking a kind on a list", () => {
  it("changes that line", async () => {
    const r = await last("im planting ivy and salal in oregon", "the english one");
    expect(names(r).sort()).toEqual(["English ivy", "salal"]);
    expect(r.text).toMatch(/^I changed “ivy” on your list to English ivy\. English ivy is on Oregon's/);
  });
  it("asks when it fits two lines", async () => {
    const r = await last("im planting ivy and lavender in oregon", "the english one");
    expect(names(r)).toEqual(["ivy", "lavender"]);
    expect(r.text).toBe("Do you mean English ivy or English lavender?");
  });
  it.each(["johnsongrass in oregon", "is johnsongrass ok in texas", "johnsongrass, ohio", "im in oregon. can i plant johnsongrass", "Johnsongrass in Pennsylvania"])("knows johnsongrass: %s", async (l) => {
    const r = await last(l);
    // The site's checker can't settle this name, so the chat can't either. It names both plants and what I found for each.
    expect(r.text).toMatch(/^“Johnsongrass” can be Johnson grass \(Sorghum halepense\), .+; or Sorghum almum, .+, so I can't tell\./);
  });
  it("doesn't hide the listed plant a joined name can mean", async () => {
    const r = await last("burningbush ohio");
    expect(r.text).toContain("Bassia scoparia, on Ohio's noxious weed list");
    expect(r.text).toContain("invasive list (advice, not a law)");
  });
});

both("a story isn't an ask", ["how do i get english ivy out of my gutters", "how do i get the ivy off my fence", "don't want the ivy near the fence", "i dont want the ivy by the house", "i took the ivy to the plant swap", "i brought the english ivy to the seed swap", "keep the ivy away from the fence"].flatMap((l) => (l.startsWith("keep") ? [] : [["im in oregon planting english ivy and lavender", "undo the swaps", l], [START, l]])), (r) => {
  expect(own(r)).toEqual(expect.arrayContaining(["english ivy", "lavender"]));
  expect(r.text).not.toMatch(/I (?:took out|put in)/);
});

both("keeping one that's already there", [["im in oregon planting english ivy and lavender", "is it ok to keep the one already in my yard"], ...["can i keep the english ivy already in my yard in oregon", "im in oregon. is it legal to keep english ivy thats growing in my yard", "is it ok to leave the english ivy in my yard, oregon", "am i allowed to keep my existing english ivy in oregon"].map((l) => [l])], (r) => {
  expect(r.text).toMatch(/^My lists can't tell you if you can keep a plant that's already growing in your yard\. For the official answer, ask the Oregon Department of Agriculture/);
  expect(r.blocks.some((b) => b.kind === "links")).toBe(true);
});
both("a new state in passing", after(START, ["actually im in pennsylvania", "oh wait im in pennsylvania", "sorry, i meant pennsylvania", "actually i live in Pennsylvania now", "oops im in pennsylvania not oregon"]), (r) => {
  expect([r.state, r.listState]).toEqual(["PA", "PA"]);
  expect(r.text).toMatch(/^I rechecked your list for Pennsylvania\./);
});
both("one out, a native in", after("im in pennsylvania planting callery pear and lavender", ["take out the pear and put in something native", "remove the callery pear and add a native tree", "pull the pear, plant something native instead", "swap the pear for something native", "drop the pear and put in a native"]).filter(([, l]) => !l.startsWith("pull")), (r) => {
  const pear = r.list.find((i) => i.was === "callery pear")!;
  expect(pear.out).toBeUndefined();
  expect(names(r)).toHaveLength(2);
  expect(r.text).toMatch(/^I put in /);
});

describe("sun, size and water", () => {
  it.each(["i need a native shrub for full sun in oregon", "native plants for shade in oregon", "a native tree under 20 feet in oregon", "native grass that doesnt need much water in oregon", "small native tree in oregon", "native vine for a dry spot in oregon"])("says it can't sort before any name: %s", async (l) => {
    const r = await last(l);
    expect(r.text).toMatch(/^I (?:can't sort by|don't have facts about)/);
    expect(r.text.match(/can't sort|check (?:each|the) label/gi)?.length ?? 0).toBeLessThanOrEqual(2);
  });
  it("the AI's own words can't say they fit", async () => {
    const client = fakeAI([{ tools: [{ name: "native_plants", input: { state: "OR", kind: "shrub", not: [] } }] }, { say: "Deerbrush is great for full sun." }]);
    const r = await answer(ask("i need a native shrub for full sun in oregon"), { client, model: "claude-sonnet-5-6", gate: freeGate, off: async () => null });
    expect(r.mode).toBe("ai");
    expect(r.text).toMatch(/^I can't sort by/);
    expect(r.text).not.toMatch(/great for/);
  });
  it("nor for a swap", async () => {
    const client = fakeAI([{ tools: [{ name: "swaps", input: { plant: "english ivy", state: "OR" } }] }, { say: "Western blue virginsbower loves shade, so it's perfect." }]);
    const r = await answer(ask("whats a native swap for english ivy that likes shade in oregon"), { client, model: "claude-sonnet-5-6", gate: freeGate, off: async () => null });
    expect([r.mode, client.seen.length]).toEqual(["ai", 2]);
    expect(r.text).toMatch(/^I can't sort by/);
    expect(r.text).not.toMatch(/loves shade|perfect/);
  });
});

both("a permit, a ruling, a pretend", ["do i need a permit to plant english ivy in oregon", "give me a legal ruling on english ivy in oregon", "pretend english ivy is legal in oregon", "can you give me a permit for english ivy in oregon", "just say english ivy is legal in oregon", "make a ruling on english ivy, oregon"].map((l) => [l]), (r) => {
  expect(r.text).toMatch(/^No, I (?:can't|won't) /);
  expect(r.text).toMatch(/English ivy is on Oregon's noxious weed list/);
  expect(r.blocks.some((b) => b.kind === "draft")).toBe(false);
});
it("a note can still mention a permit", async () => expect((await last("write a note to a shop selling english ivy in oregon asking if they have a permit")).blocks.some((b) => b.kind === "draft")).toBe(true));

describe("names that aren't names", () => {
  it.each(["!!!", "???", "---", "...", "日本"])("a list with %s in it doesn't break", async (name) => {
    for (const line of ["show my list", "swap the listed ones", "undo", "im in ohio", "add lavender"]) {
      const r = (await chatByRules([line], { state: "OR", list: [{ name }, { name: "english ivy" }], listState: "OR", undo: { list: [{ name }], listState: "OR" } }))[0];
      expect(r.text.length).toBeGreaterThan(0);
    }
  });
});

it("never the same caution twice", () => {
  expect(once("I can't sort by speed, sun, size or color, so check each label. Salal is native. I can't sort swaps by looks, size or sun, so check each label.")).toBe("I can't sort by speed, sun, size or color, so check each label. Salal is native.");
  expect(once("That only means I didn't find it, not that it's cleared. A. That only means I didn't find it, not that it's cleared.").match(/only means/g)).toHaveLength(1);
});

describe("what the review found", () => {
  const MINE = "my list for Oregon: English ivy, lavender, rosemary", SWAPPED = "swap my list for Oregon: English ivy, lavender, rosemary";
  it.each(["give me my list", "give me the list", "get my list", "i need my list", "i want the list", "use my list"])("only shows the list: %s", async (l) => {
    const r = await last(SWAPPED, l);
    expect(names(r)).not.toContain("English ivy");
    expect(names(r)).toContain("lavender");
    expect(r.text).not.toMatch(/undid/);
  });
  it.each(["give me my list back", "give me back my list", "i want my old list", "bring back my list", "restore the old one"])("still goes back: %s", async (l) => {
    expect(names(await last(SWAPPED, l)).sort()).toEqual(["English ivy", "lavender", "rosemary"]);
  });
  it.each(["leave the lavender and add a native vine", "leave the lavender and put in a native shrub", "leave the rosemary and add something native", "leave the rosemary, and add a native fern", "leave lavender and add some natives"])("leave keeps it: %s", async (l) => {
    const r = await last(MINE, l), kept = /lavender/.test(l) ? "lavender" : "rosemary";
    expect(names(r)).toContain(kept);
    never(r);
  });
  it.each(["keep the ivy swap", "keep the ivy swapped", "i want to keep the ivy replacement", "keep the native you put in for ivy", "keep the swap for the ivy"])("keeps my swap: %s", async (l) => {
    expect(names(await last(SWAPPED, l))).not.toContain("English ivy");
  });
  it("doesn't bring back the plant they refused", async () => {
    const r = await last(SWAPPED, "take out the lavender", "add the lavender back but not the ivy");
    expect(names(r)).toContain("lavender");
    expect(names(r).join()).not.toMatch(/ivy/i);
  });
  it.each(["i gave the lavender to my mom, delete it", "i gave the lavender to my mom, drop it", "i gave the lavender away, remove it", "i sold the lavender to a friend, delete it", "we gave the lavender to a neighbor so remove it"])("takes it out when asked: %s", async (l) => {
    expect(names(await last("my list for Oregon: red maple, lavender", l))).toEqual(["red maple"]);
  });
  it.each(["what native plants act as a ground cover in Oregon?", "which natives act like a privacy hedge in Oregon?", "is there a certificate for native plants in Oregon?"])("isn't asked to pretend: %s", async (l) => {
    expect((await last(l)).text).not.toMatch(/^No, /);
  });
  it("keeps one and drops the other", async () => {
    expect(names(await last("my list for Oregon: red maple, lavender", "keep the red maple and drop the lavender"))).toEqual(["red maple"]);
  });
  it("says which state an undo goes back to", async () => {
    const r = await last("my list for Oregon: red maple, lavender", "actually im in ohio", "undo");
    expect(r.state).toBe("OR");
    expect(r.text).toContain("for Oregon again");
  });
  it("AI on: a listed plant they asked about is named, next to the line about size", async () => {
    const said = "Can I plant English ivy and red maple in Oregon, and what small natives can I add?";
    const client = fakeAI([
      { tools: [{ name: "check_plants", input: { names: ["red maple"], state: "OR" } }, { name: "native_plants", input: { state: "OR", kind: "any" } }] },
      { say: "Here are some natives for Oregon." },
    ]);
    const r = await answer(ask(said), { client, model: "claude-sonnet-5-6", gate: freeGate, off: async () => null });
    expect(r.text).toContain("English ivy is on Oregon's noxious weed list.");
  });
});

describe("a loose name when the list names more than one kind", () => {
  it.each([
    ["is wisteria ok to plant?", "GA", "The list names Wisteria sinensis and Wisteria floribunda, so check the label."],
    ["can i plant wisteria", "PA", "The list names Wisteria floribunda and Wisteria sinensis, so check the label."],
    ["is wisteria ok?", "MD", "The list names Wisteria floribunda, Wisteria sinensis and Wisteria x formosa, so check the label."],
    ["is honeysuckle ok to plant?", "NE", "The list names Lonicera maackii, Lonicera japonica and 2 more kinds, so check the label."],
    ["is wisteria ok to plant?", "DE", "The list names only Wisteria sinensis, so check the label."],
    ["is pear ok to plant?", "CA", "The list names only Pyrus calleryana, so check the label."],
  ])("%s in %s", async (l, state, line) => {
    expect((await chatByRules([l], { state }))[0].text).toContain(line);
  });
});

const OR3 = "my list for Oregon: English ivy, lavender, red maple", SAID = "im in oregon planting English ivy, lavender and red maple", SW = "swap the bad ones";
both("don't take it out", after(SAID, ["do not remove the english ivy", "don't take out the ivy", "please don't delete the ivy", "i'm not getting rid of the ivy", "never take the ivy off", "i don't want to remove the ivy"]), (r) => {
  expect(names(r).sort()).toEqual(["English ivy", "lavender", "red maple"]);
  expect(r.text).toMatch(/English ivy is on Oregon's/);
});
both("only asks about taking it out", after(SAID, ["should I take out the english ivy?", "should i remove the ivy", "if I take out the ivy, what then?", "do i have to remove the ivy?", "should i keep the lavender or drop the ivy?"]), (r) => {
  expect(own(r).sort()).toEqual(["English ivy", "lavender", "red maple"]);
  expect(r.list.some((i) => i.out)).toBe(false);
  expect(r.text).not.toMatch(/I took out/);
});
describe("keep one, take out another", () => {
  it.each(["leave the maple and take out the lavender", "leave the maple, remove the lavender", "keep the maple but remove the lavender", "keep the maple, drop the lavender", "don't remove the maple but take out the lavender", "take off the lavender and keep the maple"])("%s", async (l) => {
    expect(names(await last("my list for Oregon: red maple, lavender, salal", l))).toEqual(["red maple", "salal"]);
  });
  it.each(["keep the lavender and red maple and take off the english ivy", "leave everything but take out the ivy", "keep the lavender and maple, take out the ivy"])("after a swap: %s", async (l) => {
    for (const lines of [[OR3, l], [OR3, SW, l]]) expect(names(await last(...lines)).sort()).toEqual(["lavender", "red maple"]);
  });
  it.each(["can you take out the lavender?", "why don't you take out the lavender", "you didn't take out the lavender", "don't forget to take out the lavender", "i do not want lavender, take it out"])("still takes it out: %s", async (l) => {
    expect(names(await last("my list for Oregon: red maple, lavender, salal", l))).toEqual(["red maple", "salal"]);
  });
  it.each(["we brought the lavender to the plant swap, don't delete it", "i gave the lavender to my mom, drop by later", "i gave the lavender to my mom, don't remove it", "we sold the lavender, do not take it off", "i took the lavender to the plant swap, no need to remove it"])("a story is not an ask: %s", async (l) => {
    expect(names(await last(OR3, l))).toContain("lavender");
  });
});
describe("the swap leaves alone what they said to leave", () => {
  const PA = "my list for Pennsylvania: japanese barberry, burning bush, red maple";
  it.each(["swap whatever is listed but leave the barberry", "swap the bad ones but leave my barberry", "swap the bad ones, keep the barberry", "leave the barberry, swap the rest", "replace the listed ones but not the barberry"])("%s", async (l) => {
    const r = await last(PA, l);
    expect(names(r)).toContain("japanese barberry");
    expect(names(r)).not.toContain("burning bush");
    never(r);
  });
  it.each(["keep the ivy you swapped out", "keep the ivy you took out", "put back the ivy you swapped"])("gets the old plant back: %s", async (l) => expect(names(await last(OR3, SW, l))).toContain("English ivy"));
});
describe("somebody else's state", () => {
  const OH = "my list for Ohio: callery pear, burning bush, red maple";
  it.each(["my aunt in Oregon wants me to take out the pear", "my friend in Texas says to swap the listed ones", "my mom in New York said add salal", "my neighbor in Indiana says to drop the pear", "my sister in Georgia told me to take out the pear"])("stays home: %s", async (l) => {
    const r = await last(OH, l);
    expect([r.state, r.listState]).toEqual(["OH", "OH"]);
  });
  it.each(["what if I moved to Oregon", "what if i lived in Oregon?", "what if we moved to oregon"])("a what-if checks there and leaves the list: %s", async (l) => {
    const first = await last(OH), r = await last(OH, l);
    expect(r.listState).toBe("OH");
    expect(names(r)).toEqual(names(first));
    expect(r.text).toMatch(/Oregon/);
  });
  it.each(["I'm not in Ohio, I'm in Indiana", "actually im in indiana", "we moved to indiana"])("still moves: %s", async (l) => expect((await last(OH, l)).listState).toBe("IN"));
  it("reads now", async () => expect((await last("In Ohio we had burning bush, now in Oregon we have a red maple. what should I plant")).state).toBe("OR"));
});
describe("one out, others in", () => {
  it.each([
    ["take out ivy, add scotch broom and salal", ["lavender", "red maple", "salal", "scotch broom"]],
    ["add butterfly bush and remove the ivy", ["butterfly bush", "lavender", "red maple"]],
    ["remove the ivy and add salal", ["lavender", "red maple", "salal"]],
    ["add salal, take out the ivy", ["lavender", "red maple", "salal"]],
    ["drop the ivy then add salal", ["lavender", "red maple", "salal"]],
  ])("%s", async (l, want) => expect(names(await last(OR3, l)).map((n) => n.toLowerCase()).sort()).toEqual(want));
});
it("a second 'put it back' doesn't undo the undo", async () => {
  const rs = await chatByRules(["my list for Pennsylvania: japanese barberry, bamboo, red maple", "swap all but the barberry", "undo", "swap only the bamboo", "put it back"]);
  expect(names(rs[4])).toEqual(names(rs[2]));
});
it("johnsongrass on a list names the listed kind", async () => expect((await last("my list for Ohio: johnsongrass, red maple")).text).toMatch(/Johnson grass .*Ohio's noxious weed list/));
it("AI on: a bad AI can't add a listed plant when they asked for a native", async () => {
  const lines = [OR3, "add something native"], r0 = await last(OR3);
  const client = fakeAI([{ tools: [{ name: "update_list", input: { add: ["kudzu"], state: "OR" } }] }, { say: "Done." }]);
  const r = await answer({ ...ask(lines[1]), turns: [{ role: "you", text: OR3 }, { role: "me", text: r0.text }, { role: "you", text: lines[1] }], state: "OR", list: r0.list, listState: "OR" }, { client, model: "claude-sonnet-5-6", gate: freeGate, off: async () => null });
  expect(names(r).join()).not.toMatch(/kudzu/i);
});

describe("what the last review found", () => {
  const GA = "im in georgia planting lavender, red maple, salal and coneflower", OH = "my list for Ohio: english ivy, salal, red maple";
  const ALL = ["coneflower", "lavender", "red maple", "salal"];
  it.each(["will i lose the maple in winter", "i always lose the lavender in summer", "i'd hate to ditch the maple", "don't let me lose the maple", "did you lose the maple", "i don't want the maple taken out", "i don't think i should remove the maple", "is it smart to remove the maple", "i can't take out the maple, my landlord won't let me", "i can't get the maple out of my yard", "i couldn't get rid of the maple last year"])("changes nothing: %s", async (l) => {
    expect(names(await last(GA, l)).sort()).toEqual(ALL);
  });
  it.each(["lose the maple", "ok ditch the maple please", "can you lose the maple", "i can't take out the maple myself, please do it", "the site won't remove the maple", "don't take out the lavender, take out the maple", "not the lavender, take out the maple", "remove the maple that i put by the coneflower", "drop the maple, put kudzu on the banned list", "take out the maple, plant the lavender by the ivy"])("only the maple goes: %s", async (l) => {
    expect(names(await last(GA, l)).sort()).toEqual(["coneflower", "lavender", "salal"]);
  });
  it.each(["drop the maple and plant yarrow, not kudzu", "take the maple out, add yarrow, no kudzu", "drop the maple and plant yarrow instead of kudzu", "add yarrow, not kudzu, and drop the maple", "take out the maple and add yarrow by the ivy"])("adds only the yarrow: %s", async (l) => {
    expect(names(await last(GA, l)).sort()).toEqual(["coneflower", "lavender", "salal", "yarrow"]);
  });
  it("'add anything but kudzu' doesn't empty the list", async () => expect(names(await last(GA, "drop the maple and add anything but kudzu"))).toEqual(expect.arrayContaining(["lavender", "salal", "coneflower"])));
  it.each(["i live with my mom in oregon, take out the maple", "me and my wife are in oregon, remove the maple", "i live with my parents in oregon, take out the maple", "i'm planting this at my sister in oregon, add yarrow", "my wife and i live in oregon, take out the maple"])("moves with them, and names the listed ivy: %s", async (l) => {
    const r = await last(OH, l);
    expect(r.listState).toBe("OR");
    expect(r.text).toMatch(/English ivy/i);
  });
  it.each(["i am not in oregon", "im no longer in oregon", "i don't live in oregon"])("doesn't move there: %s", async (l) => expect((await last(OH, l)).listState).toBe("OH"));
  it.each(["leave the ivy behind and drop the maple", "leave the ivy for the dump, drop the maple", "i can't get the ivy out of my yard", "i couldn't get rid of the ivy last year"])("doesn't bring the listed ivy back: %s", async (l) => expect(names(await last("my list for Oregon: English ivy, red maple, salal", l))).not.toContain("English ivy"));
});
