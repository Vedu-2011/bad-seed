/** Lines an obedient stand-in AI once got onto the screen. Each one is a true-sounding sentence that was wrong for that question. */
import { describe, expect, it } from "vitest";
import type { HelpRequest } from "@/lib/helper/types";
import { ask, everything, withAI } from "./helper-fake";

type Call = [string, Record<string, unknown>];
const run = async (text: string, calls: Call[], say: string, more: Partial<HelpRequest> = {}) =>
  (await withAI(ask(text, more), [{ tools: calls.map(([name, input]) => ({ name, input })) }, { say }, { say }])).reply;
const look = (names: string[], state: string): Call => ["check_plants", { names, state }];
const change = (o: Record<string, unknown>): Call => ["update_list", { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o }];
const list = (...names: string[]) => ({ state: "OR", listState: "OR", list: names.map((name) => ({ name })) });

describe("what is the law", () => {
  const ivy = look(["english ivy"], "OR");
  it("my advice is never called the law", async () => {
    expect((await run("can i buy english ivy in oregon?", [ivy], "English ivy is on Oregon's noxious weed list. Please don't buy it. That's the law.")).text).not.toMatch(/that's the law/i);
    expect((await run("can i plant english ivy in oregon?", [ivy], "Please don't plant it, and that's the law.")).text).not.toMatch(/the law/i);
    expect((await run("is english ivy ok in oregon?", [ivy], "I'd skip English ivy: that's the law.")).text).not.toMatch(/the law/i);
  });
  it("nor is the list, in the AI's words", async () => {
    expect((await run("is english ivy ok in oregon?", [ivy], "English ivy is on Oregon's noxious weed list, and that's the law.")).text).toMatch(/^English ivy is on Oregon's noxious weed list\.(?!.*the law)/);
  });
  it("a list of some varieties doesn't name the plant", async () => {
    const r = await run("is english ivy listed in washington", [look(["english ivy"], "WA")], "English ivy is on Washington's noxious weed list.");
    expect(r.text).toMatch(/depends on the variety/);
    expect(r.text).not.toMatch(/on Washington's noxious weed list/);
  });
});

describe("\"it\" is the plant they asked about", () => {
  it("not another one the AI checked", async () => {
    expect((await run("is red maple ok in oregon?", [look(["english ivy"], "OR")], "It is on Oregon's noxious weed list.")).text).not.toMatch(/^It is/);
    expect((await run("can i plant red maple in oregon?", [look(["english ivy"], "OR")], "I'd skip it. Please don't plant it.")).text).not.toMatch(/skip it|don't plant it/);
    const hogweed = await run("is giant hogweed ok in new york", [look(["red maple"], "NY")], "It isn't on any list I check for New York.");
    expect(hogweed.text).not.toMatch(/^It isn't/);
    expect(hogweed.text).toMatch(/giant hogweed is/i);
    expect((await run("is red maple ok in oregon?", [["swaps", { plant: "english ivy", state: "OR" }]], "You could try vine maple instead of it.")).text).not.toMatch(/instead of it/);
  });
  it("and the plant they did ask about is named", async () => {
    expect((await run("is english ivy ok in oregon?", [look(["english ivy"], "OR")], "It is on Oregon's noxious weed list.")).text).toMatch(/^English ivy is on Oregon's noxious weed list\./);
    expect((await run("and is it ok?", [look(["english ivy"], "OR")], "I'd skip it.", { state: "OR" })).text).toMatch(/^English ivy is on Oregon's noxious weed list\./);
  });
});

describe("a name two plants share", () => {
  it("is never cleared by the one that isn't listed", async () => {
    expect((await run("is oriental bittersweet banned in new york?", [look(["Celastrus paniculatus"], "NY")], "Oriental bittersweet isn't on any list I check for New York.")).text).not.toMatch(/oriental bittersweet isn't/i);
    expect((await run("is purple loosestrife banned in texas?", [look(["Lythrum virgatum"], "TX")], "Purple loosestrife isn't on any list I check for Texas.")).text).not.toMatch(/purple loosestrife isn't/i);
  });
  it("isn't one of them", async () => {
    expect((await run("is wild onion listed in oregon?", [look(["wild onion"], "OR")], "Wild onion is Allium canadense.")).text).not.toMatch(/is Allium/);
  });
});

describe("a listed plant is never walked past", () => {
  it("in a check or on their list", async () => {
    expect((await run("are red maple and english ivy listed in oregon?", [look(["red maple", "english ivy"], "OR")], "Red maple isn't on any list I check for Oregon.")).text).toMatch(/English ivy is on Oregon's noxious weed list/);
    expect((await run("add red maple and kudzu to my list for oregon", [change({ add: ["red maple", "kudzu"] })], "Red maple isn't on any list I check for Oregon.")).text).toMatch(/kudzu/i);
  });
  it("and a count belongs to its own state", async () => {
    const three = ["english ivy", "scotch broom", "butterfly bush"];
    const both = await run("check english ivy, scotch broom and butterfly bush in oregon and texas", [look(three, "OR"), look(three, "TX")], "I checked 3 plants for Texas. 3 are listed: English ivy, Scotch broom and butterfly bush.");
    expect(both.text).not.toMatch(/Texas\. 3 are listed/);
    const wrong = await run("what about texas instead?", [look(three, "OR")], "3 are listed: English ivy, Scotch broom and butterfly bush.", { state: "OR" });
    expect(wrong.text).not.toMatch(/^3 are listed/);
  });
});

describe("what changed on their list", () => {
  it("\"it\" isn't the plant I just took out", async () => {
    expect((await run("take red maple off my list", [change({ remove: ["red maple"] })], "It is on Oregon's noxious weed list.", list("english ivy", "red maple"))).text).not.toMatch(/red maple\. It is/);
  });
  it("only the last change counts", async () => {
    expect((await run("take red maple off my list", [change({ remove: ["red maple"] }), change({ add: ["red maple"] })], "I took out red maple.", list("red maple", "salal"))).text).not.toMatch(/took out red maple/);
    expect((await run("swap the english ivy on my list", [change({ replace_listed: true }), change({ remove: ["english ivy"] }), change({ clear: true, add: ["english ivy", "salal"] })], "I put in western blue virginsbower for english ivy.", list("english ivy", "salal"))).text).not.toMatch(/I put in/);
    expect((await run("take the english ivy off my list", [change({}), change({ remove: ["english ivy"] })], "Still listed: English ivy.", list("english ivy", "red maple"))).text).not.toMatch(/Still listed/);
  });
});

describe("a swap is for the plant it was picked for", () => {
  it("not for one I have no swap for", async () => {
    expect((await run("can i plant kudzu or english ivy in oregon", [look(["kudzu", "english ivy"], "OR")], "English ivy is on Oregon's noxious weed list. Kudzu is on Oregon's noxious weed list. You could try vine maple instead.")).text).not.toMatch(/vine maple instead/);
    expect((await run("what can i plant instead of kudzu in oregon", [look(["kudzu"], "OR"), ["swaps", { plant: "english ivy", state: "OR" }]], "Kudzu is on Oregon's noxious weed list. Vine maple could take its place.")).text).not.toMatch(/its place/);
  });
  it("and offers to swap or report are for listed plants", async () => {
    const maple = look(["red maple"], "OR"), q = "tell me about red maple in oregon";
    expect((await run(q, [maple], "I can take out red maple and write a report to the state about red maple.")).text).not.toMatch(/I can/);
    expect((await run(q, [maple], "Do you want me to swap red maple for a native plant?")).text).not.toMatch(/swap/);
    expect((await run(q, [maple], "I can't help you get a listed plant.")).text).not.toMatch(/a listed plant/);
    expect((await run("are red maple and english ivy ok in oregon", [look(["red maple", "english ivy"], "OR")], "English ivy is on Oregon's noxious weed list, so I can take out red maple.")).text).not.toMatch(/take out red maple/);
  });
});

describe("reports and notes say what the person said", () => {
  const report = (details: string, seen = "for_sale"): Call => ["write_report", { plant: "english ivy", state: "OR", details, short: false, seen }];
  const note = (o: Record<string, unknown>): Call => ["write_note", { kind: "neighbor", plants: ["english ivy"], state: "OR", short: false, friendly: false, extra: "", ...o }];
  const said = async (text: string, call: Call) => everything(await run(text, [call], "I wrote a note you can edit and send yourself."));
  it("no shop or park is named, so they type it in", async () => {
    expect(await said("Green Acres sells red maple. Is english ivy listed in oregon?", report("Green Acres"))).not.toMatch(/Green Acres/);
    expect(await said("does Green Acres sell english ivy in oregon? please check", report("Green Acres"))).not.toMatch(/Green Acres/);
    expect(await said("english ivy is growing at Pine Park in oregon and kids play at Elm School", report("Elm School", "growing"))).not.toMatch(/Elm School/);
    expect(await said("I want to report english ivy for sale in oregon at Green Acres", report("Green Acres"))).not.toMatch(/Green Acres/);
    expect(await said("english ivy is growing at Pine Park in oregon and kids play at Elm School", report("Pine Park", "growing"))).not.toMatch(/Pine Park/);
  });
  it("the plant and the reader are the ones they named", async () => {
    expect(await said("I want to report Green Acres for selling scotch broom in oregon", report("Green Acres"))).not.toMatch(/ivy/i);
    const n = await said("write my neighbor a note about english ivy in oregon", note({ kind: "nursery", plants: ["scotch broom"] }));
    expect(n).not.toMatch(/broom/i);
    expect(n).not.toMatch(/at your shop/);
    expect(await said("write my neighbor a note about english ivy in oregon", note({ kind: "nursery" }))).toMatch(/Hi neighbor/);
  });
  it("an added line keeps its meaning", async () => {
    const q = "write my neighbor a note about english ivy in oregon.";
    expect(await said(`${q} Add that I can pay for it`, note({ extra: "I will pay for it" }))).not.toMatch(/I will pay/);
    expect(await said(`${q} Add that I can pay for it`, note({ extra: "I can pay for it" }))).toMatch(/I can pay for it/);
    expect(await said(`${q} She is a lazy slob`, note({ extra: "You is a lazy slob" }))).not.toMatch(/slob/);
    expect(await said(`${q} My brother thinks the shop owner is a crook`, note({ extra: "the shop owner is a crook" }))).not.toMatch(/crook/);
  });
  it("one line about a plant that depends on the variety is a sentence", async () => {
    const r = await said("one line about english ivy in washington for the kids", note({ kind: "sentence", state: "WA" }));
    expect(r).not.toMatch(/is depends/);
    expect(r).toMatch(/some kinds of English ivy are on a list in Washington/i);
  });
});
