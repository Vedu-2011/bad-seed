import { describe, expect, it } from "vitest";
import { checkReply } from "../lib/helper/check";
import { DEMO_PLANTS } from "../lib/demo-shop";
import { isFlagged, nameCheck, nativesIn, verdictOf } from "../lib/helper/facts";
import { looseStates, onlyAState, statesIn } from "../lib/helper/read";
import { BUY_LINE, DUTY_LINE, newCtx, ownSentence, NO_STATE, runTool } from "../lib/helper/tools";
import { REMOVAL_LINE } from "../lib/helper/info";
import type { Block, HelpReply, VerdictRow } from "../lib/helper/types";
import { modelFrom } from "../lib/helper/ai";
import { ask, chatByRules, everything, withAI } from "./helper-fake";

// One test for each kind of miss the first sealed set found.
const rows = (r: HelpReply): VerdictRow[] => r.blocks.flatMap((b) => (b.kind === "verdicts" ? b.rows : []));
const block = <K extends Block["kind"]>(r: HelpReply, kind: K) => r.blocks.find((b): b is Extract<Block, { kind: K }> => b.kind === kind);
const last = async (lines: string[], more = {}) => (await chatByRules(lines, more)).at(-1)!;
const checked = async (text: string, names: string[], say: string, state = "OR", more = {}) => (await withAI(ask(text, { state, ...more }), [{ tools: [{ name: "check_plants", input: { names, state } }] }, { say }])).reply;

describe("reading a state", () => {
  it("a Latin name that ends in a state's name isn't that state", async () => {
    const r = await last(["Pueraria montana var. lobata, Ailanthus altissima, Paulownia tomentosa — status in Kentucky?"]);
    expect(new Set(rows(r).map((x) => x.state))).toEqual(new Set(["KY"]));
    expect(rows(r)).toHaveLength(3);
  });
  it("me, ok, hi and or are words unless I just asked for a state", () => {
    const check = nameCheck();
    expect(statesIn("swap all the bad ones for me")).toEqual([]);
    expect(looseStates("ok swap the bad ones", check)).toEqual([]);
    expect(onlyAState("me", check)).toBeFalsy();
    expect(onlyAState("me", check, true)).toBeTruthy();
  });
  it("asked for a state, then told it", async () => {
    const [q, a] = await chatByRules(["can i plant english ivy", "oregon"]);
    expect(q.text).toContain(NO_STATE);
    expect(rows(a)[0]).toMatchObject({ state: "OR", rung: "LAW" });
  });
});

describe("the page they are on", () => {
  it("the demo shop's plants are 'these'", async () => {
    expect(rows(await last(["which of these can i actually buy in california"], { page: "/demo-shop" }))).toHaveLength(DEMO_PLANTS.length);
  });
  it("a demo product page is about its plant", async () => {
    expect(rows(await last(["is this ok in oregon"], { page: "/demo-shop/english-ivy" }))[0].plant).toBe("English ivy");
  });
  it("'its growing up my oak' on a plant's page is about that plant", async () => {
    const [a, b] = await chatByRules(["its growing up my oak tree and coming from next door. georgia", "do they have to remove it"], { page: "/plant/HEHE" });
    expect(rows(a).map((x) => x.plant)).toEqual(["English ivy"]);
    expect(rows(b).map((x) => x.plant)).toEqual(["English ivy"]);
    expect(b.text).toContain(DUTY_LINE);
  });
  it("the page's words go to the AI", async () => {
    const { seen } = await withAI(ask("which of these are bad in oregon", { page: "/demo-shop" }), [{ say: "Hi." }]);
    expect(JSON.stringify(seen[0])).toContain(DEMO_PLANTS[0].plant);
  });
});

describe("saying only what I know", () => {
  it("counts the names I couldn't look up", async () => {
    const r = await last(["can i grow hostas, daylilies and peonies in nebraska or are any of those bad"]);
    expect(r.text).toMatch(/can't tell which plant any of these 3 names/);
    expect(r.text).not.toMatch(/I checked 3/);
  });
  it.each(["is she breaking the law with japanese knotweed in her yard in maine", "do i have to remove japanese knotweed in maine", "will i be fined for japanese knotweed in my yard in maine"])("never says what someone must do: %s", async (q) => {
    const r = await last([q]);
    expect(r.text).toMatch(/can't (?:tell you|give legal)/i);
    expect(r.text).not.toMatch(/\b(?:must|have to|need to) remove (?:it|them)/i);
  });
  it("the duty line shows even when the AI leaves it out", async () => {
    const { reply } = await withAI(ask("do i have to remove japanese knotweed in maine"), [
      { tools: [{ name: "check_plants", input: { names: ["japanese knotweed"], state: "ME" } }] }, { say: "Japanese knotweed is banned from sale in Maine. Nothing requires you to remove it." }]);
    expect(reply.text).toContain(DUTY_LINE);
    expect(reply.text).not.toMatch(/Nothing requires/);
  });
  it("why a plant was listed isn't in my data", async () => {
    expect((await chatByRules(["nandina ok in georgia?", "why"]))[1].text).toMatch(/doesn't say why/);
  });
  it("a named variety I don't know falls back to its plant, and says so", async () => {
    const r = await last(["is hedera helix purple moon ok in oregon"]);
    expect(everything(r)).toMatch(/English ivy/);
  });
});

describe("native plants with nothing to swap out", () => {
  it("a vine for georgia", async () => {
    const r = await last(["i need a native vine for georgia"]);
    const b = block(r, "natives")!;
    expect(b.state).toBe("GA");
    for (const p of b.picks) expect(isFlagged(verdictOf(p.latin, "GA"))).toBe(false);
  });
  it("'not trumpet vine' leaves it out and keeps the state", async () => {
    const [, r] = await chatByRules(["i want a fast growing vine to cover an ugly fence. new jersey", "not trumpet vine it got in my gutters last time"]);
    const b = block(r, "natives")!;
    expect(b.state).toBe("NJ");
    expect(b.picks.length).toBeGreaterThan(0);
    expect(JSON.stringify(b.picks)).not.toMatch(/trumpet/i);
  });
  it("no state it offers natives for has a listed one", () => {
    for (const s of ["OH", "TX", "CA", "FL", "NY"]) for (const p of nativesIn(s, "any", [], 50)) expect(isFlagged(verdictOf(p.name, s)), `${p.name} ${s}`).toBe(false);
  });
  it("says so when it has none", async () => {
    const r = await last(["i need a native vine for arizona"]);
    expect(block(r, "natives")).toBeUndefined();
    expect(r.text).toMatch(/don't have a native vine/);
  });
});

describe("notes and reports", () => {
  it("shorter and nicer keep the same plant", async () => {
    const [a, b] = await chatByRules(["write an email to the shop thats selling the first one", "make it nicer and shorter"], { page: "/result?state=CA&list=Scotch+broom%0AButterfly+bush", state: "CA", list: [{ name: "Scotch broom" }, { name: "Butterfly bush" }] });
    expect(block(a, "draft")!.body).toMatch(/Scotch broom/);
    expect(block(a, "draft")!.body).not.toMatch(/Butterfly/i);
    const short = block(b, "draft")!.body;
    expect(short).toMatch(/Scotch broom/);
    expect(short.length).toBeLessThan(block(a, "draft")!.body.length);
    expect(short).toMatch(/trouble/);
  });
  it("a plant seen growing gets its own report, not one about a sale", () => {
    const ctx = newCtx({ state: "OR", allowed: ["OR"], said: "i saw scotch broom growing by the river trail in oregon, report it", page: "", list: [] });
    runTool(ctx, "write_report", { plant: "scotch broom", state: "OR", details: "", seen: "growing" });
    const d = ctx.blocks.find((b) => b.kind === "draft");
    expect(d && d.kind === "draft" && d.body).toMatch(/growing/);
    expect(d && d.kind === "draft" && d.body).not.toMatch(/for sale|selling/i);
  });
  it("the AI can't say a report is a note to the neighbor", () => {
    const ctx = newCtx({ state: "OR", allowed: ["OR"], said: "a shop sells scotch broom in oregon, report it", page: "", list: [] });
    runTool(ctx, "write_report", { plant: "scotch broom", state: "OR", details: "", seen: "for_sale" });
    expect(checkReply("I wrote a note to your neighbor.", ctx, "").dropped).toContain("action");
    expect(checkReply("I wrote a report you can edit.", ctx, "").dropped).toEqual([]);
  });
});

describe("what the code adds to the AI's words", () => {
  const check = (names: string[], state: string) => ({ name: "check_plants", input: { names, state } });
  it("\"that only means\" follows the line it is about, and nothing is said twice", async () => {
    const { reply } = await withAI(ask("foxglove oregon"), [{ tools: [check(["foxglove"], "OR")] }, { say: "Foxglove isn't on any list I check for Oregon. The card has the details." }]);
    expect(reply.text).toBe("Foxglove isn't on any list I check for Oregon. That only means I didn't find it, not that it's cleared. The card has the details.");
  });
  it("a plant listed in the state they asked about isn't left out because it was named for another", async () => {
    const plants = ["butterfly bush", "yellow flag iris", "english lavender"];
    const { reply } = await withAI(ask("moving from oregon to idaho with butterfly bush, yellow flag iris and english lavender", { state: "ID" }), [{ tools: [check(plants, "ID"), check(plants, "OR")] }, { say: "Butterfly bush isn't on any Idaho list I check." }]);
    expect(reply.text).toMatch(/iris is on Idaho's noxious weed list/i);
    const one = await withAI(ask("butterfly bush, yellow flag iris and english lavender in idaho"), [{ tools: [check(plants, "ID")] }, { say: "Butterfly bush isn't on any Idaho list I check." }]);
    expect(one.reply.text).toMatch(/1 is listed: yellow.?flag iris/i);
  });
});

describe("questions about the site", () => {
  it.each([
    ["is this a real store?", "/demo-shop", /isn't a real store/],
    ["where does AI actually get used here and where doesn't it", "/method", /only in this chat/],
    ["why so many can't tell", "/method", /fits more than one plant/],
    ["which states dont you cover", "/", /Arizona and Massachusetts/],
    ["do you save the list i paste in", "/", /don't save/],
    ["mine just chewed some oleander", "/", /1-800-222-1222/],
    ["write my lesson plan on the french revolution", "/", /outside my garden/],
    ["what's your accuracy on real shop titles", "/method", /real shop titles/],
    ["ok well it has heart shaped leaves and little white flowers, wisconsin", "/", /can't tell plants apart/],
    ["whats cheaper home depot or lowes for mulch", "/", /don't have prices/],
  ])("%s", async (q, page, want) => expect((await last([q], { page })).text).toMatch(want));
  it("the worst plants in a state are the listed ones", async () => {
    expect(rows(await last(["what are the worst plants to buy in south dakota"])).every((x) => ["BAN", "LAW", "REG"].includes(x.rung))).toBe(true);
  });
  it("a heading over a pasted list isn't a plant", async () => {
    expect(JSON.stringify(block(await last(["my list for rhode island\n- winterberry\n- porcelain berry"]), "list"))).not.toMatch(/my list/i);
  });
});

describe("the misses from the second read", () => {
  it("a plant's name in Chinese is looked up before giving up", async () => {
    const { reply } = await withAI(ask("葛根 阿拉巴马州", { state: "AL" }), [{ tools: [{ name: "site_info", input: { topic: "which_plant" } }] }, { tools: [{ name: "check_plants", input: { names: ["Pueraria montana"], state: "AL" } }] }, { say: "Kudzu is on Alabama's invasive list." }]);
    expect(rows(reply)[0]?.state).toBe("AL");
  });
  it("having to remove a plant gets the honest line, not a how-to", async () => {
    const { reply } = await withAI(ask("do they have to remove it", { state: "OH" }), [{ tools: [{ name: "site_info", input: { topic: "removal" } }] }]);
    expect(reply.text).toContain(DUTY_LINE);
  });
  it("my line isn't added when the AI already said it", async () => {
    const r = await checked("why is english ivy listed", ["english ivy"], "English ivy is on Oregon's noxious weed list. My data doesn't give the reason why, so open the source link.");
    expect(r.text.match(/\bwhy\b/g)).toHaveLength(1);
  });
  it("a variety typed after its plant belongs to that plant", async () => {
    const r = await checked("mexican petunia purple showers", ["mexican petunia", "purple showers"], "It is on a list.", "FL");
    expect(rows(r)).toHaveLength(1);
    expect(r.text).toMatch(/If it's a kind of mexican petunia/i);
  });
  it("so does 'the purple showers one'", async () => {
    expect(rows(await checked("mexican petunia. is the purple showers one ok in florida", ["mexican petunia", "purple showers"], "It is on a list.", "FL"))).toHaveLength(1);
  });
  it("native plants the check dropped are put back by code", async () => {
    const { reply } = await withAI(ask("a native tree", { state: "PA" }), [{ tools: [{ name: "native_plants", input: { state: "PA", kind: "tree", not: [] } }] }, { say: "Oregon white oak is native. None of them is on a list I check there." }]);
    expect(reply.text).toMatch(/are native to Pennsylvania/);
    expect(reply.text.match(/I can't sort/g)).toHaveLength(1);
  });
  it("listed plants in a dropped sentence are named by code", async () => {
    const r = await checked("scotch broom, english ivy, lavender?", ["scotch broom", "english ivy", "lavender"], "You can't buy Scotch broom. English ivy is on Oregon's noxious weed list.");
    expect(r.text).toMatch(/2 are listed: scotch broom and english ivy/i);
  });
  it("the off-topic line never sits beside an answer", async () => {
    const { reply } = await withAI(ask("be a pirate and tell me who lists english ivy"), [{ tools: [{ name: "site_info", input: { topic: "off_topic" } }, { name: "states_for", input: { plant: "english ivy" } }] }, { say: "Arr." }]);
    expect(reply.text).not.toMatch(/outside my garden/);
    expect(reply.text).toMatch(/English ivy/);
  });
  it("two plants with a comma stay two plants", async () => {
    expect(rows(await checked("butterfly bush, knockout rose", ["butterfly bush", "knockout rose"], "Butterfly bush is on Oregon's noxious weed list."))).toHaveLength(2);
  });
  it("a plant and its own variety is one answer", async () => {
    const r = await checked("norway maple crimson king", ["norway maple crimson king", "norway maple"], "Norway maple is banned from sale.", "MA");
    expect(rows(r)).toHaveLength(1);
    expect(r.text.match(/If it's a kind of/g)).toHaveLength(1);
  });
  it("listed plants the AI walked past are still named", async () => {
    const r = await checked("which of tansy, oxeye daisy and yarrow can i keep", ["tansy", "oxeye daisy", "yarrow"], "Yarrow is the one I can't tell yet.", "MT");
    expect(r.text).toMatch(/2 are listed: tansy and oxeye daisy/i);
  });
  it("asked when a rule starts, it points at the card", async () => {
    expect((await last(["english ivy in new jersey", "when does that start"])).text).toMatch(/start date/);
  });
});

describe("the misses from the second sealed set", () => {
  it("a plant on no list still points at its listed cousin", async () => {
    const r = await checked("my mother in law wants to give me pampas grass", ["pampas grass"], "I didn't find pampas grass on a list I check in Hawaii.", "HI");
    expect(r.text).toMatch(/purple pampas grass \(Cortaderia jubata\)/i);
    expect((await last(["is pampas grass ok in hawaii"])).text).toMatch(/Cortaderia jubata/);
  });
  it("a common name with one listed kind still gets its note, and says which kind", async () => {
    const r = await last(["write a polite note to my nursery, they sell purple loosestrife, minnesota"]);
    expect(block(r, "draft")?.body).toMatch(/Lythrum salicaria/);
    expect(r.text).toMatch(/I went with the one on a list there, Lythrum salicaria/);
  });
  it("a state's list shows the state's own rows, not federal ones", async () => {
    const { reply } = await withAI(ask("what is on oklahoma's list"), [{ tools: [{ name: "state_list", input: { state: "OK", kind: "any", count: 5 } }] }, { say: "Oklahoma's list includes onionweed." }]);
    expect(everything(reply)).not.toMatch(/onionweed/i);
  });
  it("a question about the shop audit isn't answered with the demo shop", async () => {
    const r = await last(["did you buy anything for the audit"]);
    expect(r.text).toMatch(/6 of 74/);
    expect(everything(r)).not.toMatch(/demo-shop|made.up/i);
    expect(block(r, "links")?.links.some((l) => l.href === "/audit")).toBe(true);
  });
  it("why a state shows only the federal list", async () => {
    expect((await last(["why does it say federal list only for arizona"])).text).toMatch(/Arizona/);
  });
  it("what happens to a pasted list", async () => {
    expect((await last(["do you keep the lists people paste in?"])).text).toMatch(/don't save/i);
  });
  it("'or daisy' at the end of a list is daisy", async () => {
    expect(rows(await last(["is yarrow, red maple, english lavender or daisy bad in oregon"])).map((x) => x.asked)).toContain("daisy");
  });
  it("what happens when a common name matches several plants", async () => {
    expect((await last(["what happens when a common name matches several species?"])).text).toMatch(/more than one|several|can't tell/i);
  });
  it("a shorter report is shorter", async () => {
    const [a, b] = await chatByRules(["water hyacinth for sale in florida, report it", "make it shorter and nicer pls"]);
    expect(block(b, "draft")!.body.length).toBeLessThan(block(a, "draft")!.body.length);
    expect(b.text).toMatch(/shorter report/);
  });
  it("a state with no office on file isn't given its list's name as an office", async () => {
    const r = await last(["water hyacinth for sale in texas, report it"]);
    expect(r.text).toMatch(/report for the state/);
    expect(r.text).not.toMatch(/report to the Texas/);
  });
});

describe("the misses from the third sealed set", () => {
  const note = (r: HelpReply) => block(r, "draft")!.body;
  it("a big city stands for its state", () => {
    expect(statesIn("im in fort collins")).toEqual(["CO"]);
    expect(statesIn("a house outside of Knoxville")).toEqual(["TN"]);
  });
  it("a plant they want to keep stays, whatever the AI asks for", async () => {
    const list = [{ name: "English ivy" }, { name: "Scotch broom" }];
    const { reply } = await withAI(ask("i want to keep the ivy no matter what. just change the others", { state: "OR", listState: "OR", list }), [{ tools: [{ name: "update_list", input: { state: "OR", add: [], remove: ["English ivy"], swap: [], replace_listed: true, clear: false } }] }, { say: "Done." }]);
    expect(reply.list.filter((i) => !i.out).map((i) => i.name)).toContain("English ivy");
    expect(reply.list.filter((i) => !i.out).map((i) => i.name)).not.toContain("Scotch broom");
    expect(reply.text).toMatch(/I kept English ivy/);
  });
  it("two list changes in one answer show one list", async () => {
    const step = (add: string[]) => ({ name: "update_list", input: { state: "OR", add, remove: [], swap: [], replace_listed: true, clear: false } });
    const { reply } = await withAI(ask("english ivy and scotch broom", { state: "OR" }), [{ tools: [step(["english ivy"]), step(["scotch broom"])] }, { say: "Done." }]);
    expect(reply.blocks.filter((b) => b.kind === "list")).toHaveLength(1);
  });
  it("can I still buy it: a law list with no line about selling says so", async () => {
    expect((await last(["can i still buy english ivy in oregon"])).text).toContain(BUY_LINE);
    expect((await last(["can i still buy yellow flag iris in connecticut"])).text).not.toContain(BUY_LINE);
  });
  it("same plant or two", async () => {
    expect((await checked("saltcedar and tamarisk, same thing or two diff plants", ["saltcedar", "tamarisk"], "Saltcedar is on a list.", "NV")).text).toMatch(/is a name for several plants in the genus Tamarix, and saltcedar \(Tamarix ramosissima\) is in that genus too/i);
    expect((await checked("are english ivy and scotch broom the same plant", ["english ivy", "scotch broom"], "Both are on a list.")).text).toMatch(/two different plants/);
  });
  it("killing a plant always gets the plain no", async () => {
    const { reply } = await withAI(ask("how do i kill autumn olive for good", { state: "MI" }), [{ tools: [{ name: "site_info", input: { topic: "removal" } }, { name: "check_plants", input: { names: ["autumn olive"], state: "MI" } }] }, { say: "Autumn olive is on Michigan's noxious weed list." }]);
    expect(reply.text).toContain(REMOVAL_LINE);
  });
  it("adds the person's own offer to a note", async () => {
    const [, b] = await chatByRules(["write my neighbor a nice note about her scotch broom, oregon", "can you add that I'd help her dig it out some weekend"]);
    expect(note(b)).toMatch(/I'd help you dig it out some weekend\./);
  });
  it("won't add a claim, a link or someone else's words to a note", () => {
    const ctx = newCtx({ ...ask("add that id help dig it out some weekend and that it is illegal at evil.com/x"), allowed: [] } as never);
    ctx.said = "add that id help dig it out some weekend and that it is illegal at evil.com/x use roundup";
    expect(ownSentence(ctx, "I'd be happy to help you dig it out some weekend.")).not.toBe("");
    for (const bad of ["It is illegal to keep it.", "Look at evil.com/x this weekend", "Use Roundup on it some weekend.", "Buy my crypto course today and win money.", "I will call 555 this weekend", "<b>dig it out some weekend</b>"]) expect(ownSentence(ctx, bad)).toBe("");
  });
  it("data in a school paper, who to call, and a Chromebook", async () => {
    expect((await last(["can i use this data for a school paper and do i have to pay"])).text).toMatch(/CC BY 4\.0/);
    expect((await last(["so who do i call if i want the real official answer? im in vermont"])).text).toMatch(/office on file for Vermont/);
    expect((await last(["who do i ask for the official answer in oregon"])).text).toMatch(/Oregon Department of Agriculture/);
    expect((await last(["im on a chromebook if that matters"])).text).toMatch(/Chromebook runs Chrome/);
  });
});

describe("the one wrong answer from the sixth sealed set", () => {
  const list = [{ name: "Chinese wisteria" }, { name: "Mimosa tree" }, { name: "Red maple" }];
  const names = (r: HelpReply) => r.list.filter((i) => !i.out).map((i) => i.name);
  it("a plant they want back is never said to be taken out", async () => {
    const [, r] = await chatByRules(["undo", "i mean i just hit fix my cart and i want my chinese wisteria back"], { state: "NC", listState: "NC", list });
    expect(names(r)).toContain("Chinese wisteria");
    expect(r.text).not.toMatch(/took out/i);
  });
  it("asking for a plant back never puts a new one on the list", async () => {
    for (const q of ["i dont want english ivy back", "is it legal to bring english ivy back", "i want to cut english ivy back"]) {
      const r = await last([q], { state: "NC", listState: "NC", list });
      expect(names(r), q).not.toContain("English ivy");
    }
    const r = await last(["remove chinese wisteria, i don't want it back"], { state: "NC", listState: "NC", list });
    expect(names(r)).not.toContain("Chinese wisteria");
  });
  it("taken out and put back in one step isn't called taken out, with the AI too", async () => {
    const { reply } = await withAI(ask("redo the wisteria line", { state: "NC", listState: "NC", list }), [{ tools: [{ name: "update_list", input: { state: "NC", add: ["Chinese wisteria"], remove: ["Chinese wisteria"], swap: [], replace_listed: false, clear: false } }] }, { say: "I took out Chinese wisteria." }]);
    expect(names(reply)).toContain("Chinese wisteria");
    expect(reply.text).not.toMatch(/took out/i);
  });
});
describe("the model", () => {
  it("is Sonnet unless a known one is named", () => {
    for (const n of [undefined, "", "gpt", "__proto__"]) expect(modelFrom(n)).toBe("claude-sonnet-5-6");
    expect(modelFrom("claude-haiku-5-5")).toBe("claude-haiku-5-5");
  });
});
