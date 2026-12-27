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
    for (const r of [await off("OR", [], q), await on("OR", [], [q], note(kind))]) {
      expect(draft(r)).toMatch(/english ivy/i);
      expect(draft(r)).not.toMatch(no);
      expect(r.text).toMatch(/left your own line out|didn't put/i);
    }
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
      for (const said of await both(link(["Salal", ...pad, "English ivy"]), "Is my list ok?", { name: "check_plants", input: { names: ["Salal"], state: "" } })) expect(said).toMatch(/English ivy|only looked at the first part/);
    }
  });
  it("a list that still doesn't fit is said to be read in part", async () => {
    const long = Array.from({ length: 40 }, (_, i) => `Salal ${"very long shop title ".repeat(9)}${i}`);
    for (const said of await both(link([...long, "English ivy"]), "Is my list ok?", { name: "check_plants", input: { names: ["Salal"], state: "" } })) expect(said).toContain("I only looked at the first part");
    for (const said of await both(link(["x".repeat(7000), "English ivy"]), "Is my list ok?", { name: "check_plants", input: { names: ["Salal"], state: "" } })) expect(said).toContain("I only looked at the first part");
  });
  it("a link that fits is sent as it is", () => {
    const page = link(["Salal", "", "English ivy"]);
    expect(addressOf(page)).toBe(page);
    expect(addressOf("/method")).toBe("/method");
  });
});

describe("what the reviewer found in these fixes", () => {
  const check = (...n: string[]) => ["check_plants", { names: n, state: "" }] as [string, object];
  it.each([
    ["is english ivy listed in Washington and not in Idaho?", "english ivy"],
    ["kudzu's fine in Alaska but not in Texas right?", "kudzu"],
  ])("two states in a question don't move them: %s", async (q, plant) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], check(plant))]) expect(r.state).toBe("OR");
  });
  it("Texas isn't left out of the answer", async () => { expect(JSON.stringify(await off("OR", [], "kudzu's fine in Alaska but not in Texas right?"))).toMatch(/Texas/); });
  it.each([
    ["OR", "is kudzu ok in most Ohio gardens", "kudzu", /Ohio/], ["", "do Texas farms have to pull kudzu", "kudzu", /Texas/], ["", "I'm from Oregon gardening in raised beds, is english ivy ok", "english ivy", /Oregon/],
    ["", "What do Washington growers say about english ivy? can I plant it", "english ivy", /Washington/], ["", "I'm from Ohio and want gardening tips. is purple loosestrife ok?", "purple loosestrife", /Ohio/],
  ])("a state's farms and gardens: %s %s", async (home, q, plant, yes) => {
    for (const r of [await off(home, [], q), await on(home, [], [q], check(plant))]) expect(JSON.stringify([r.text, r.blocks])).toMatch(yes);
  });
  it("a long chat can't cut the page's list in silence", () => {
    const page = `/result?state=OR&list=Salal%0AYarrow%20(${"!".repeat(5800)})%0AEnglish%20ivy`;
    const m = { ...EMPTY, items: Array.from({ length: 4 }, (_, i) => ({ role: i % 2 ? "me" : "you", text: "word ".repeat(700) })) } as never;
    const sent = requestFor(m, "Is my list ok?", page).page;
    expect(/English(?:%20|\+| )ivy/.test(sent) || /[?&]cut=1/.test(sent) || !sent.includes("list=")).toBe(true);
  });
  it("a link can't claim it was cut", async () => {
    expect(addressOf("/result?state=OR&cut=1&list=Salal")).not.toContain("cut");
    expect((await chatByRules(["is my list ok?"], { page: requestFor(EMPTY, "is my list ok?", "/result?state=OR&cut=1&list=Salal").page }))[0].text).not.toMatch(/too long/);
  });
  it.each(["i made tea from oleander", "made some tea with foxglove", "can I make tea with scotch broom?"])("tea: %s", async (q) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], check("oleander"))]) expect(r.text).toMatch(/^[^.]*\.? ?[^.]*Poison Control/);
  });
  it.each(["is english ivy ok in a food forest", "on my lunch break i saw scotch broom, is it banned", "is ivy ok with our meal garden"])("not about eating: %s", async (q) => expect((await off("OR", [], q)).text).not.toMatch(/Poison Control/));
  it("'is it safe to plant' is about the plant just named", async () => {
    const rs = await chatByRules(["tell me about kudzu", "is it safe to plant?"], more("OR", ["Salal", "Lavender"]) as never);
    expect(rs[1].text).toMatch(/kudzu/i);
    expect((await chatByRules(["is this ok to plant?"], { ...more("OR", ["Salal"]), page: "/plant/PUMOL" } as never))[0].text).toMatch(/kudzu/i);
  });
  it("remembering isn't always about privacy", async () => {
    expect(names(await off("OR", L, "can you remember what I said about my yard and add rosemary"))).toContain("rosemary");
    expect((await off("OR", [], "do you remember I said I live in Ohio?")).state).toBe("OH");
    expect((await off("OR", L, "do you remember my messages?")).text).toMatch(/saved|sent|save/i);
  });
  it.each(["tira la hiedra inglesa de mi lista", "ya no quiero la hiedra inglesa", "x\u00f3a c\u00e2y th\u01b0\u1eddng xu\u00e2n kh\u1ecfi danh s\u00e1ch c\u1ee7a t\u00f4i"])("%s", async (q) => expect(names(await on("OR", L, [q], ["update_list", edit({ remove: ["English ivy"] })]))).toEqual(["salal", "scotch broom", "lavender"]));
  it("still nothing off for a remark in Spanish", async () => expect(names(await on("OR", L, ["Mi lista es muy bonita, gracias"], ["update_list", edit({ remove: ["English ivy"] })])).length).toBe(4));
  it.each([["OH", "not in Ohio any more, I'm in Oregon now", "OR"], ["OH", "we're not in Ohio any more. we're in Washington", "WA"], ["OH", "I'm in Oregon, not in Ohio", "OR"]])("%s: %s", async (home, q, to) => {
    const r = await off(home, ["Salal", "Lavender"], q);
    expect([r.state, r.listState]).toEqual([to, to]);
  });
  it.each(["Can you check my list too?", "Thank you for your help!", "Sign it from Sam Lee", "Which states ban it?", "How does that sound?", "Is that a good idea?", "Keep it simple and sweet", "make it one paragraph", "What else should I say?"])("I can help. %s", async (next) => {
    const q = `write my neighbor about english ivy and add that I can help. ${next}`;
    for (const r of [await off("OR", [], q), await on("OR", [], [q], note("neighbor"))]) expect(draft(r)).toMatch(/I can help/);
  });
  it.each(["write my neighbor about english ivy and say I can go out there and help", "I found a vine of english ivy coming from next door. write my neighbor about english ivy and say I can help"])("%s", async (q) => expect(draft(await on("OR", [], [q], note("neighbor")))).toMatch(/help/));
  it("a line that can't go in is said", async () => {
    const q = "write my neighbor about english ivy and tell her to leave me a note if she wants help";
    for (const r of [await off("OR", [], q), await on("OR", [], [q], note("neighbor"))]) expect(r.text).toMatch(/left your own line out/);
    expect((await on("OR", [], ["write my neighbor about english ivy and tell her to pull it out"], note("neighbor"))).text).not.toMatch(/left your own line out/);
  });
  it("a new house is a move", async () => {
    const q = "my new house is in Texas, is kudzu ok there?";
    const one = await off("OR", ["Salal", "Lavender"], q);
    const r = (await chatByRules([q, "add rosemary"], more("OR", ["Salal", "Lavender"]) as never))[1];
    expect(one.state).toBe("TX");
    expect(r.listState).toBe("TX");
  });
  it("scotchbroom is Scotch broom", async () => {
    expect(draft(await on("OR", [], ["this thing is at my local nursery and i want to report the scotchbroom"], ["write_report", { plant: "Scotch broom", state: "", seen: "for_sale", short: false }]))).toMatch(/scotch broom/i);
  });
  it("a story before the letter they want", async () => {
    const q = "I have the english ivy from my neighbor's yard climbing my fence, write him a note and say I can help pull it";
    for (const r of [await off("OR", [], q), await on("OR", [], [q], note("neighbor"))]) expect(draft(r)).toMatch(/english ivy/i);
  });
  it("the swap and take-out words load on their own", async () => {
    const { vi } = await import("vitest");
    for (const first of ["plan", "everyday", "where", "tools", "rules"]) {
      vi.resetModules();
      const Real = RegExp, bad: string[] = [];
      globalThis.RegExp = new Proxy(Real, { construct(t, a: [string, string]) { if (String(a[0]).includes("undefined")) bad.push(String(a[0]).slice(0, 60)); return new t(...a); } });
      try { await import(`../lib/helper/${first}.ts`); } finally { globalThis.RegExp = Real; }
      expect([first, bad]).toEqual([first, []]);
    }
  }, 30000);
});

describe("what the second reviewer found", () => {
  const check = (...n: string[]) => ["check_plants", { names: n, state: "" }] as [string, object];
  it.each([
    ["report english ivy for sale at washington gardens", ["write_report", { plant: "english ivy", state: "", seen: "for_sale", short: false }]],
    ["my friend works at ohio gardens, is english ivy ok to plant", check("english ivy")], ["i saw english ivy at texas farms, is it ok", check("english ivy")],
  ] as [string, [string, object]][])("a shop in small letters: %s", async (q, tool) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], tool)]) { expect(r.state).toBe("OR"); expect(r.text + draft(r)).not.toMatch(/Washington|Ohio|Texas/); }
  });
  it("a title in capitals still names the state", async () => { expect((await off("OR", [], "Is Kudzu Allowed In Texas Greenhouses")).text).toMatch(/Texas/); });
  it.each(["no quiero perder la lavanda", "no quiero quitar la lavanda", "ne supprime pas la lavande", "por favor no quites la lavanda"])("left alone: %s", async (q) =>
    expect(names(await on("OR", L, [q], ["update_list", edit({ remove: ["Lavender"] })])).length).toBe(4));
  it.each(["he put foxglove in my lunch hour salad", "someone put oleander in the food bank soup", "i brewed foxglove tea", "I steeped oleander", "oleander in my kid's lunch box"])("poison: %s", async (q) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], check("foxglove"))]) expect(r.text).toMatch(/Poison Control/);
  });
  it.each(["are tea roses ok to plant", "is english ivy ok in a tea garden", "is english ivy ok in a food forest"])("no poison line: %s", async (q) => expect((await off("OR", [], q)).text).not.toMatch(/Poison Control/));
  it.each(["Thanks, take that out", "Which is a joke", "Is that a joke? lol", "What a joke", "Can you tell her Sunday works", "Thank you but not that"])("taken back or more to say: %s", async (next) => {
    const q = `write my neighbor about english ivy and add that I can help. ${next}`;
    for (const r of [await off("OR", [], q), await on("OR", [], [q], note("neighbor"))]) { expect(draft(r)).not.toMatch(/I can help\./); expect(r.text).toMatch(/left your own line out/); }
  });
  it("words from somebody's complaint stay out", async () => expect(draft(await on("OR", [], ["I received a complaint from my neighbor, add that I can pay for it. write my neighbor about english ivy"], note("neighbor")))).not.toMatch(/pay/));
  it.each([
    ["OH", "My garden is in Oregon, not in Ohio, is english ivy ok", "OR"], ["OH", "my house is not in Ohio, it's in Oregon. is english ivy ok", "OR"], ["OH", "it's not in Ohio it's in Oregon, is english ivy ok", "OR"],
    ["OH", "I'm based in Oregon, not in Ohio. is english ivy ok", "OR"], ["", "I'm in Washington, not in Oregon. is english ivy ok", "WA"], ["OH", "I don't live in Ohio anymore, I live in Oregon. is english ivy ok", "OR"],
    ["OR", "is english ivy listed in Washington and not in Idaho?", "OR"], ["OR", "plus de kudzu", "OR"], ["OR", "vide ma liste", "OR"],
  ])("%s: %s -> %s", async (home, q, to) => expect((await off(home, [], q)).state).toBe(to));
  it("not in Texas, and no other state: I ask", async () => expect((await off("", [], "I'm not in Texas. is kudzu ok")).text).toMatch(/Which state/));
  it("how to get it off, with no letter", async () => {
    for (const r of [await off("OR", [], "english ivy is on my fence, how do I get it off? don't write a letter"), await on("OR", [], ["english ivy is on my fence, how do I get it off? don't write a letter"], note("neighbor"))]) expect(draft(r)).toBe("");
  });
  it.each(["do you save this chat and give it to the state", "do you save my messages and show them to anyone"])("private: %s", async (q) => expect((await off("OR", L, q)).text).toMatch(/save|sent|keep/i));
  it("'is it ok to plant' after the whole list is about the list", async () => {
    const rs = await chatByRules(["check my list", "is it ok to plant?"], more("OR", ["Salal", "English ivy"]) as never);
    expect(rs[1].text).toMatch(/English ivy/);
  });
  it("a page cut to nothing says so, and only when it matters", async () => {
    const none = addressOf(`/result?state=OR&list=${"salal+".repeat(1200)}%0Akudzu`);
    expect(none.length).toBeLessThan(6001);
    for (const q of ["check this page", "is my list ok?", "which are bad?"]) expect((await chatByRules([q], { state: "OR", page: none }))[0].text).toMatch(/too long for me to read/);
    const some = addressOf(`/result?state=OR&list=${Array.from({ length: 40 }, (_, i) => `Salal+${"very+long+title+".repeat(12)}${i}`).join("%0A")}`);
    for (const q of ["are any lawyers in here", "what does noxious mean"]) expect((await chatByRules([q], { state: "OR", page: some }))[0].text).not.toMatch(/too long for me to read/);
  });
});

describe("what the last reviewer found", () => {
  const check = (...n: string[]) => ["check_plants", { names: n, state: "" }] as [string, object];
  it.each([["I don't want lavender by my kids, it makes them sneeze", "Lavender"], ["I need to get the english ivy off my neighbor's fence", "English ivy"]])("the list stays: %s", async (q, plant) => {
    for (const r of [await off("OR", L, q), await on("OR", L, [q], ["update_list", edit({ remove: [plant] })])]) expect(names(r).length).toBe(4);
  });
  it.each(["My neighbor won't cut the english ivy off our fence, can you write him a letter", "I can't get the english ivy off my fence. write my neighbor a note"])("the letter comes: %s", async (q) => {
    for (const r of [await off("OR", [], q), await on("OR", [], [q], note("neighbor"))]) expect(draft(r)).toMatch(/english ivy/i);
  });
  it.each(["is english ivy illegal in Washington, not in Oregon?", "can I plant english ivy in Washington, not in Oregon?"])("both states: %s", async (q) => {
    const r = await off("OR", [], q);
    expect(r.state).toBe("OR");
    expect(r.text).toMatch(/Oregon/);
  });
  it("the plant from two messages back", async () => expect((await chatByRules(["is butterfly bush ok?", "why not?", "is it ok to plant?"], more("OR", ["Salal"]) as never))[2].text).toMatch(/butterfly bush/i));
  it("take one, keep the other, in Spanish", async () => expect(names(await on("OR", L, ["quita la hiedra inglesa pero no quites la lavanda"], ["update_list", edit({ remove: ["English ivy"] })]))).toEqual(["salal", "scotch broom", "lavender"]));
  it("reading my messages and fixing my list", async () => expect(names(await off("OR", ["Salal", "English ivy"], "can you read my messages and fix my list"))).not.toContain("english ivy"));
  it.each(["I planted it with some organic plant food. is butterfly bush banned", "I brewed compost tea for my butterfly bush, is it banned", "I brewed some coffee. is butterfly bush banned"])("nobody ate it: %s", async (q) => expect((await off("OR", [], q)).text).not.toMatch(/Poison Control/));
  it.each(["I got a call from the city about the english ivy. write my neighbor a note and add that I can help pull it", "I got a notice about the english ivy. write my neighbor a note and add that I can help pull it"])("their own offer: %s", async (q) => expect(draft(await on("OR", [], [q], note("neighbor")))).toMatch(/I can help pull it/));
  it.each(["I made jimson weed tea", "I made milkweed tea", "I cooked with foxglove leaves", "sipped ragweed tea", "I put yew in the fish food", "I brewed oleander coffee", "we steeped oleander in beer", "I brewed coffee with oleander leaves", "I put oleander leaves in the bird food"])("the poison line comes: %s", async (q) => expect((await off("OR", [], q)).text).toMatch(/Poison Control/));
  it.each(["Can I plant english ivy? The yard is in Oregon, not in Washington", "Is english ivy ok in my yard in Oregon, not in Washington"])("home is where the yard is: %s", async (q) => {
    const r = await off("", [], q);
    expect(r.state).toBe("OR");
    expect(r.text).not.toMatch(/in Washington/);
  });
  it.each(["kudzu was fine at texas market, is it banned here", "I saw kudzu grown at texas farms, is it banned"])("still a shop: %s", async (q) => { const r = await off("OR", [], q); expect(r.state).toBe("OR"); expect(r.text).toMatch(/Oregon/); });
  it("add one, don't take the other, in Spanish", async () => expect(names(await on("OR", L, ["agrega romero, no quites la lavanda"], ["update_list", edit({ add: ["Rosemary"], remove: ["Lavender"] })]))).toContain("lavender"));
  it("the note's own lines stay the note's", async () => expect(draft(await on("OR", [], ["I got this note from the HOA about english ivy. Please send payment by Friday. Tell my neighbor I can pay for it"], note("neighbor")))).not.toMatch(/I can pay/));
  it("everything, then one plant", async () => expect((await chatByRules(["is butterfly bush ok?", "check everything I have", "is it ready to plant?"], more("OR", ["Salal", "English ivy"]) as never))[2].text).toMatch(/english ivy/i));
  it("allowed at texas farms", async () => { for (const r of [await off("OR", [], "is kudzu allowed at texas farms"), await on("OR", [], ["is kudzu allowed at texas farms"], check("kudzu"))]) expect(r.text).toMatch(/Texas/); });
});
