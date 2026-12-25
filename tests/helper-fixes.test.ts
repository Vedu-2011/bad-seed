import { describe, expect, it } from "vitest";
import { checkReply } from "../lib/helper/check";
import { DEMO_PLANTS } from "../lib/demo-shop";
import { isFlagged, nameCheck, nativesIn, verdictOf } from "../lib/helper/facts";
import { looseStates, onlyAState, statesIn } from "../lib/helper/read";
import { DUTY_LINE, newCtx, NO_STATE, runTool } from "../lib/helper/tools";
import type { Block, HelpReply, VerdictRow } from "../lib/helper/types";
import { ask, chatByRules, everything, withAI } from "./helper-fake";

// One test for each kind of miss the first sealed set found.
const rows = (r: HelpReply): VerdictRow[] => r.blocks.flatMap((b) => (b.kind === "verdicts" ? b.rows : []));
const block = <K extends Block["kind"]>(r: HelpReply, kind: K) => r.blocks.find((b): b is Extract<Block, { kind: K }> => b.kind === kind);
const last = async (lines: string[], more = {}) => (await chatByRules(lines, more)).at(-1)!;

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
    const ctx = newCtx({ state: "OR", allowed: ["OR"], said: "report scotch broom in oregon", page: "", list: [] });
    runTool(ctx, "write_report", { plant: "scotch broom", state: "OR", details: "", seen: "for_sale" });
    expect(checkReply("I wrote a note to your neighbor.", ctx, "").dropped).toContain("action");
    expect(checkReply("I wrote a report you can edit.", ctx, "").dropped).toEqual([]);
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
