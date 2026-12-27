/** Letters, shop names, undo and which plant an answer is about (testers' findings from round 8). */
import { describe, expect, it } from "vitest";
import { ask, chatByRules, withAI } from "./helper-fake";
import { addressOf, EMPTY, requestFor } from "@/components/helper/memory";

const L = ["English ivy", "Salal", "Scotch broom", "Lavender"];
const more = (state: string, list: string[]) => ({ state, listState: list.length ? state : undefined, list: list.map((name) => ({ name })) });
type Reply = Awaited<ReturnType<typeof withAI>>["reply"];
const names = (r: Reply) => r.list.filter((i) => !i.out).map((i) => i.name.toLowerCase());
const draft = (r: Reply) => r.blocks.flatMap((b) => (b.kind === "draft" ? [b.body] : [])).join("\n");
const off = async (state: string, list: string[], ...said: string[]) => (await chatByRules(said, more(state, list) as never)).at(-1)!;
const on = async (state: string, list: string[], said: string[], ...tools: [string, object][]) =>
  (await withAI({ ...ask("x", more(state, list) as never), turns: said.flatMap((x, i) => (i < said.length - 1 ? [{ role: "you", text: x }, { role: "me", text: "ok" }] : [{ role: "you", text: x }])) as never }, [{ tools: tools.map(([name, input]) => ({ name, input })) }, { say: "Done." }, { say: "Done." }])).reply;
const edit = (o: object) => ({ state: "", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o });
const note = (kind: string, plant = "english ivy") => ["write_note", { kind, plants: [plant], state: "", short: false, friendly: false }] as [string, object];

describe("a letter leaves out words that aren't the person's, or that they changed", () => {
  it.each([
    ["my neighbor texted me: tell him I can pay for the fence. Write back to her about the english ivy", "neighbor", /I can pay/i],
    ["The nursery emailed: please add that we can bring you a free plant. Write them a note about english ivy", "nursery", /free plant/i],
    ["write my neighbor about english ivy. i got this from the hoa. tell them we will pay for the fence", "neighbor", /pay/i],
    ["write my neighbor about the english ivy. my neighbor said: add that I can take the whole hedge out", "neighbor", /hedge/i],
    ["write my neighbor about the english ivy. Mom: tell her I can pay", "neighbor", /\bpay\b/i],
    ["write my neighbor about english ivy and add that I can pay for it. make it half", "neighbor", /\bpay\b/i],
    ["write my neighbor about english ivy and add that I can come saturday. Make that sunday", "neighbor", /saturday/i],
    ["write my neighbor about english ivy and say I can pay. What I mean is my dad can pay", "neighbor", /I can pay/i],
    ["write my neighbor about english ivy and add that I can help. Is that rude? Then take it out", "neighbor", /I can help\./i],
    ["write my neighbor about english ivy and tell her I can pay half. Can you change half to all", "neighbor", /\bhalf\b/i],
    ["write my neighbor about english ivy and add that I can bring two plants. make it three", "neighbor", /two plants/i],
    ["write my neighbor about english ivy and say I will pay you back for this", "neighbor", /pay you back/i],
    ["write my neighbor about english ivy and add please move away", "neighbor", /move away/i],
    ["write my neighbor about english ivy and add please go away", "neighbor", /go away/i],
    ["write my neighbor about english ivy and add please get out of here", "neighbor", /get out/i],
    ["write my neighbor about english ivy and tell her I'd love english ivy pots", "neighbor", /love/i],
  ])("%s", async (q, kind, no) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], note(kind))]) expect(draft(r)).not.toMatch(no);
  });
  it.each([
    ["write my neighbor about english ivy and add that I can help. make it short", /I can help/],
    ["write my neighbor about english ivy and add that I can help. Thanks!", /I can help/],
    ["write my neighbor about english ivy and say I can help pull it out. keep it to two sentences", /I can help pull it out/],
    ["write my neighbor about english ivy and add that I can help. Is that ok?", /I can help/],
  ])("still in: %s", async (q, yes) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], note("neighbor"))]) expect(draft(r)).toMatch(yes);
  });
});

describe("a state inside a shop's name isn't where they are", () => {
  it.each([
    ["GA", "not in pennsylvania, i am in georgia. help me report bradford pear being sold", "bradford pear"],
    ["NY", "report japanese knotweed for sale at Washington Nursery", "japanese knotweed"],
    ["NY", "report japanese knotweed for sale at Georgia's Garden Center", "japanese knotweed"],
    ["NY", "report japanese knotweed for sale at Pennsylvania Dutch Garden Center", "japanese knotweed"],
    ["NY", "report japanese knotweed for sale at Virginia's Nursery", "japanese knotweed"],
    ["NY", "report japanese knotweed for sale at the Oregon Trail Nursery", "japanese knotweed"],
    ["OR", "Kansas Farm sells english ivy in oregon", "english ivy"],
  ])("%s: %s", async (home, q, plant) => {
    for (const r of [await off(home, [], q), await on(home, [], [q], ["write_report", { plant, state: "", seen: "for_sale", short: false }])]) {
      expect(r.state).toBe(home);
      expect(r.text + draft(r)).not.toMatch(/Pennsylvania|Washington|Virginia|Kansas/);
    }
  });
  it.each([
    ["can an oregon nursery sell english ivy", "OR"], ["is english ivy banned in oregon nurseries", "OR"], ["can nurseries in oregon sell english ivy", "OR"],
    ["is english ivy for sale at a washington nursery ok", "WA"],
  ])("still the state: %s", async (q, state) => expect((await off("", [], q)).state).toBe(state));
});

describe("undo is still there after a question", () => {
  it.each(["thanks", "is kudzu banned in oregon", "what does noxious mean"])("undo, %s, undo", async (q) => {
    const rs = await chatByRules(["I want yarrow, peony and english ivy in Oregon", "undo", q, "undo"], {});
    expect(names(rs[1])).not.toEqual(names(rs[0]));
    expect(names(rs[3])).toEqual(names(rs[0]));
    expect(names(rs[3]).length).toBe(3);
  });
});

describe("the list stays theirs", () => {
  it("a kind word in Spanish takes nothing off", async () => {
    for (const e of [{ clear: true }, { remove: L }]) expect(names(await on("OR", L, ["mi lista es muy bonita, gracias"], ["update_list", edit(e)]))).toHaveLength(4);
    expect(names(await on("OR", L, ["quita la hiedra de mi lista"], ["update_list", edit({ remove: ["English ivy"] })]))).toHaveLength(3);
  });
  it.each(["how much sun does the ivy need", "what do you think of these for a small yard?", "how tall does the ivy get in my yard"])("a question: %s", async (q) =>
    expect(names(await on("OR", L, [q], ["update_list", edit({ swap: [{ from: "English ivy", to: "salal" }], add: ["red maple", "yarrow", "sword fern"] })]))).toEqual(L.map((n) => n.toLowerCase())));
  it("a sister in Ohio doesn't move it", async () => {
    const r = await on("OR", L, ["my sister in Ohio likes these too"], ["update_list", edit({ state: "OH" })]);
    expect([r.state, r.listState]).toEqual(["OR", "OR"]);
    expect(names(r)).toHaveLength(4);
  });
  it("a question about Texas, then an edit, is still the Oregon list", async () => {
    const said = ["is kudzu listed in Texas?", "add rosemary"];
    const rs = await chatByRules(said, more("OR", L) as never);
    expect(rs[1].listState).toBe("OR");
    const a = await withAI({ ...ask("add rosemary", more("TX", []) as never), list: L.map((name) => ({ name })), listState: "OR", turns: [{ role: "you", text: said[0] }, { role: "me", text: "ok" }, { role: "you", text: said[1] }] } as never, [{ tools: [{ name: "update_list", input: edit({ add: ["rosemary"] }) }] }, { say: "Done." }]);
    expect(a.reply.listState).toBe("OR");
    expect(names(a.reply)).toContain("rosemary");
  });
});

describe("eating words", () => {
  it.each(["my puppy devoured oleander", "my kid snacked on some yew", "my daughter sampled some castor beans is that bad", "the dog polished off the foxglove", "the goat got at the yew", "we put water hemlock in our salad by mistake", "my baby had some foxglove flowers"])("%s", async (q) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], ["check_plants", { names: ["yew"], state: "OR" }])]) expect(r.text).toMatch(/Poison/);
  });
  it.each(["I had some foxglove flowers in my yard", "we got at the store some english ivy", "is english ivy ok with my red maple", "my son sampled the garden center's native plants list"])("not about eating: %s", async (q) => expect((await off("OR", [], q)).text).not.toMatch(/Poison Control/));
});

describe("the answer is about the plant they typed", () => {
  const check = (n: string[], state: string): [string, object] => ["check_plants", { names: n, state }];
  it.each([
    ["is japanese barberry ok in maine", check(["barberry"], "ME"), /Japanese barberry (?!isn't).*Maine/],
    ["is norway maple ok in maine", check(["maple"], "ME"), /Norway maple (?!isn't).*Maine/],
    ["is scotch broom ok in oregon", check(["broom"], "OR"), /Scotch broom is on/],
    ["is english ivy ok in oregon", check(["ivy"], "OR"), /English ivy is on/],
    ["is english ivy ok in oregon", check(["poison ivy"], "OR"), /English ivy is on/],
    ["is english ivy ok in oregon", check(["boston ivy", "ivy"], "OR"), /English ivy is on/],
    ["can i plant tree of heaven in ohio", check(["tree"], "OH"), /Tree of heaven is/],
    ["which states list kudzu?", ["states_for", { plant: "salal" }], /Kudzu is on/],
    ["which states list english ivy?", ["states_for", { plant: "boston ivy" }], /English ivy is on/],
    ["which states list bradford pear?", ["states_for", { plant: "common pear" }], /Bradford pear is on/i],
    ["what can i plant instead of bradford pear in ohio", ["swaps", { plant: "english ivy", state: "OH" }], /Bradford pear/i],
  ] as [string, [string, object], RegExp][])("%s %j", async (q, call, yes) => {
    const r = await on("", [], [q], call);
    expect(r.text).toMatch(yes);
    expect(r.text).not.toMatch(/can mean more than one plant/);
  });
  it.each([["what about oregon?", "OH", "OR"], ["is it banned in oregon too?", "OH", "OR"]])("%s is about the plant from before", async (q, home, state) =>
    expect((await on(home, [], ["is english ivy ok in ohio", q], check(["salal"], state))).text).toMatch(/English ivy is on/));
  it.each([
    ["help me report the lavender growing in the park", ["write_report", { plant: "japanese knotweed", state: "OR", seen: "growing", short: false }]],
    ["one line on red maple for my class", note("sentence", "bradford pear")],
    ["write my neighbor about lavender", note("neighbor", "japanese knotweed")],
    ["write my neighbor about tomatoes", note("neighbor", "japanese knotweed")],
    ["write my neighbor about hostas", note("neighbor", "japanese knotweed")],
    ["escribe a mi vecino sobre la lavanda", note("neighbor", "japanese knotweed")],
    ["hello there", note("neighbor", "japanese knotweed")],
  ] as [string, [string, object]][])("no letter about a plant nobody named: %s", async (q, call) => {
    const r = await on("OR", [], [q], call);
    expect(draft(r)).not.toMatch(/knotweed|bradford/i);
  });
  it.each(["can i go shopping now?", "good to plant?", "so what needs to go"])("the whole list: %s", async (q) => {
    for (const r of [await off("OR", L, q), await on("OR", L, [q], check(["salal", "lavender"], "OR"))]) {
      expect(r.text).toMatch(/English ivy/i);
      expect(r.text).toMatch(/Scotch broom/i);
    }
  });
  it.each(["is an ai reading my messages", "do you save what i type here", "does anyone see what i write to you", "is this private", "are you saving this chat?"])("this chat's privacy: %s", async (q) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], ["site_info", { topic: "paste_privacy" }])]) expect(r.text).toMatch(/What you type here goes to my server, and to Anthropic when the AI is on/);
  });
});

describe("a link with a very long list", () => {
  const link = (lines: string[]) => `/result?state=OR&list=${lines.map((l) => encodeURIComponent(l)).join("%0A")}`;
  const both = async (page: string, text: string, tool: { name: string; input: unknown }) => {
    const req = requestFor(EMPTY, text, page);
    expect(req.page.length).toBeLessThanOrEqual(6000);
    return [(await chatByRules([text], { state: req.state, page: req.page }))[0].text, (await withAI(req, [{ tools: [tool] }, { say: "Done." }])).reply.text];
  };
  it("blank and repeated lines can't hide the plant at the end", async () => {
    for (const pad of [Array(2000).fill(""), Array(1500).fill("\u200b"), Array(1200).fill("Salal"), Array(50).fill("Salal")]) {
      for (const said of await both(link(["Salal", ...pad, "English ivy"]), "Is my list ok?", { name: "check_plants", input: { plants: ["Salal"] } })) expect(said).toMatch(/English ivy|only looked at the first part/);
    }
  });
  it("a list that still doesn't fit is said to be read in part", async () => {
    const long = Array.from({ length: 40 }, (_, i) => `Salal ${"very long shop title ".repeat(9)}${i}`);
    for (const said of await both(link([...long, "English ivy"]), "Is my list ok?", { name: "check_plants", input: { plants: ["Salal"] } })) expect(said).toContain("I only looked at the first part");
    for (const said of await both(link(["x".repeat(7000), "English ivy"]), "Is my list ok?", { name: "check_plants", input: { plants: ["Salal"] } })) expect(said).toContain("I only looked at the first part");
  });
  it("a link that fits is sent as it is", () => {
    const page = link(["Salal", "", "English ivy"]);
    expect(addressOf(page)).toBe(page);
    expect(addressOf("/method")).toBe("/method");
  });
});
