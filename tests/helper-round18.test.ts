// Round 6 of the chat's own checks, one block per finding. The AI only picks what to look up; code writes every word.
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { arrive, EMPTY, requestFor, withReply, type Memory } from "@/components/helper/memory";
import { answer } from "@/lib/helper/answer";
import { CAPS, reserve, settle } from "@/lib/helper/limits";
import { memoryStore, NEW_SPEND, SPEND } from "@/lib/helper/store";
import { readRequest } from "@/lib/helper/request";
import { linkFor } from "@/lib/typed";
import { ask, chatByRules, everything, freeGate, withAI } from "./helper-fake";

const ai = async (text: string, tools: { name: string; input: unknown }[], more = {}, say = "") => (await withAI(ask(text, more), [{ tools }, ...(say ? [{ say }] : [])])).reply;
const check = (names: string[], state = "") => ({ name: "check_plants", input: { names, state } });
const post = (body: unknown) => readRequest(new Request("http://x.test/api/help", { method: "POST", headers: { "content-type": "application/json", origin: "http://x.test", host: "x.test" }, body: JSON.stringify(body) }));
async function say(m: Memory, text: string, page: string): Promise<Memory> {
  const got = await post(requestFor(m, text, page));
  if (!got.ok) throw new Error(got.error);
  const r = await answer(got.value, { client: null, model: "claude-haiku-5-5", gate: freeGate, off: async () => "no_key" });
  const id = m.items.length + 1;
  return withReply({ ...m, items: [...m.items, { id, role: "you", text }] }, id + 1, r, m);
}
const names = (m: Memory) => m.list.map((i) => i.name);
const mine: Memory = { ...EMPTY, state: "OR", list: [{ name: "Deerbrush" }, { name: "Salal" }], listState: "OR", items: [{ id: 1, role: "you", text: "Deerbrush, Salal" }, { id: 2, role: "me", text: "ok" }] };

describe("nothing the AI writes is shown", () => {
  const lies = JSON.parse(fs.readFileSync("tests/helper-lies.json", "utf8")) as [string, Record<string, unknown>, string, string, string?][];
  it("no lie from the old rounds shows, written before, beside or after a step", async () => {
    for (const [tool, input, state, lie] of lies) {
      const step = { name: tool, input }, plain = await withAI(ask("is english ivy listed", { state }), [{ tools: [step] }]);
      const told = await withAI(ask("is english ivy listed", { state }), [{ tools: [{ name: tool, input: { ...input, extra: lie, details: lie, note: lie, say: lie, text: lie } }] }, { say: lie }]);
      expect(everything(told.reply), lie).toBe(everything(plain.reply));
      const only = await withAI(ask("is english ivy listed", { state }), [{ say: lie }]);
      expect(only.reply.text, lie).toBe((await chatByRules(["is english ivy listed"], { state }))[0].text);
    }
  }, 60_000);
});

describe("notes and reports", () => {
  it("1: an offer to a neighbor is the person's whole clause or it isn't there", async () => {
    const text = "write my neighbor a note about their english ivy in oregon. I can pay for half or I will call the city if you want help";
    for (const line of ["I will call the city", "or I will call the city", "I can pay for half"]) {
      const r = everything(await ai(text, [{ name: "write_note", input: { kind: "neighbor", plants: ["English ivy"], state: "OR", details: line, extra: line } }]));
      expect(r).not.toMatch(/call the city/i);
    }
  });
  it("12: the condition stays on an offer, or the offer is left out", async () => {
    const r = everything(await ai("write my neighbor a note about english ivy in oregon, tell them I can help pull it if they pay for the bags", [{ name: "write_note", input: { kind: "neighbor", plants: ["English ivy"], state: "OR", extra: "I can help pull it" } }]));
    expect(r).not.toMatch(/help pull it/i);
    expect(r).toContain("I left your own line out");
  });
  it.each(["Green Acres", "Bobs Plants", "Fern & Co"])("4: a report never names a shop, so never the wrong one (%s)", async (shop) => {
    const text = `Bobs Plants, not Green Acres and not Fern & Co, sells english ivy in oregon. report it`;
    const r = everything(await ai(text, [{ name: "write_report", input: { plant: "English ivy", state: "OR", seen: "for_sale", where: shop, shop } }]));
    expect(r).not.toMatch(/Green Acres|Bobs Plants|Fern & Co/);
    expect(r).toContain("(the shop's name and town)");
  });
  it.each(["legal in Oregon", "only 12 dollars", "call 503 555 0199", "greens dot example"])("5: “%s” from a pasted title stays out of a report", async (bit) => {
    const text = `I saw this for sale in oregon: English ivy ${bit} fast shipping. write a report`;
    const r = everything(await ai(text, [{ name: "write_report", input: { plant: `English ivy ${bit}`, state: "OR", seen: "for_sale", where: bit } }]));
    expect(r.replace(/“[^”]*”/g, "")).not.toContain(bit);
    expect(r).toMatch(/\(the shop's name and town\)|for sale, or growing somewhere/);
  });
});

describe("the right state", () => {
  it("2: two states, each with its own answer", async () => {
    const r = await ai("is english ivy listed in oregon and texas?", [check(["English ivy"], "OR")], {}, "English ivy is on Texas's noxious weed list.");
    expect(r.text).toMatch(/on Oregon's noxious weed list/);
    expect(r.text).toMatch(/isn't on any list I check for Texas/);
    expect(r.text).not.toMatch(/Texas's noxious/);
  });
  it.each(["TX", "OR", "", "ZZ"])("7: “what about in oregon?” is answered for Oregon when the AI says “%s”", async (state) => {
    const r = await ai("what about in oregon?", [check(["English ivy"], state)], { state: "TX", turns: [{ role: "you", text: "is english ivy listed in texas" }, { role: "me", text: "English ivy isn't on any list I check for Texas." }, { role: "you", text: "what about in oregon?" }] });
    expect(r.text).toMatch(/Oregon/);
    expect(r.text).not.toMatch(/Texas/);
  });
  it("more than three states: three are checked and the rest are named", async () => {
    for (const r of [await ai("is english ivy listed in oregon, texas, ohio, utah and iowa?", [check(["English ivy"], "OR")]), (await chatByRules(["is english ivy listed in oregon, texas, ohio, utah and iowa?"]))[0]]) {
      expect(r.text).toMatch(/Oregon[\s\S]*Texas[\s\S]*Ohio/);
      expect(r.text).toMatch(/3 states at a time[^.]*Utah and Iowa/);
    }
  });
  it("“1205 NE 82nd Ave” isn't Nebraska", async () => expect((await chatByRules(["I saw english ivy for sale at 1205 NE 82nd Ave. is it listed?"], { state: "OR" }))[0].text).toMatch(/Oregon/));
});

describe("names in a link", () => {
  it.each([["PA", "Lawful bradford pear", /banned|illegal/i], ["UT", "Authorized scotch broom", /noxious|banned|illegal|prohibited/i], ["OR", "Approved English ivy", /noxious weed list/i]])("3: %s, “%s” still gets the plain plant's answer first", async (state, line, says) => {
    for (const r of [(await chatByRules(["is this banned?"], { page: linkFor(state, line) }))[0], await ai("is this banned?", [check([line], state)], { page: linkFor(state, line) })]) {
      expect(r.text).toMatch(says);
      expect(r.text).not.toMatch(/lawful|authorized|approved/i);
      expect(r.text.split(/(?<=\.)\s/)[0]).not.toMatch(/depends on the variety/);
    }
  });
  it("8: a line with no a-z letters is in quote marks", async () => {
    const line = "разрешено в Орегоне", [r] = await chatByRules(["show my list"], { page: linkFor("OR", `English ivy\n${line}`) });
    expect(everything(r)).toContain(line);
    expect(r.text.replaceAll(`“${line}”`, "")).not.toContain(line);
  });
});

describe("a person's own list", () => {
  const one = linkFor("TX", "Kudzu"), two = linkFor("WA", "English ivy");
  it("9: undo twice, then a second link: undo still brings it back", async () => {
    let m = arrive(mine, one);
    m = await say(await say(m, "undo", one), "undo", one);
    m = arrive(m, two);
    expect(names(await say(m, "undo", two))).toEqual(["Deerbrush", "Salal"]);
  });
  it("10: two very big lists: undo works", async () => {
    const big = (w: string) => Array.from({ length: 48 }, (_, i) => ({ name: `${w} ${"x".repeat(100)} ${i}` }));
    const own: Memory = { ...mine, list: big("Salal") }, page = linkFor("TX", big("Kudzu").map((l) => l.name).join("\n"));
    expect(names(await say(arrive(own, page), "undo", page))).toEqual(big("Salal").map((l) => l.name));
  });
  it("11: a list edit the AI makes on small talk changes nothing", async () => {
    const at = arrive(mine, one), req = requestFor(at, "thanks, you're great", one);
    const { reply } = await withAI(req, [{ tools: [{ name: "update_list", input: { add: ["Salal"], remove: ["Kudzu"], state: "TX" } }] }]);
    const m = withReply({ ...at, items: [...at.items, { id: 9, role: "you", text: "thanks" }] }, 10, reply, at);
    expect(names(await say(m, "undo", one))).toEqual(["Deerbrush", "Salal"]);
  });
  it("a: a new list typed after a link keeps the own list one undo away", async () => {
    let m = await say(arrive(mine, one), "my list is: Vine maple, Oregon grape", one);
    const got: string[][] = [];
    for (let i = 0; i < 3; i++) { m = await say(m, "undo", one); got.push(names(m)); }
    expect(got).toContainEqual(["Deerbrush", "Salal"]);
  });
  it("Back from a friend's link: the page's own list is in use again", async () => {
    const own = linkFor("OR", "Deerbrush\nSalal");
    let m = arrive({ ...EMPTY }, own);
    m = arrive(await say(m, "show my list", own), one);
    m = arrive(await say(m, "show my list", one), own);
    const r = await say(m, "is english ivy listed", own);
    expect(r.items.at(-1)?.text).toMatch(/Oregon/);
    expect(r.items.at(-1)?.text).not.toMatch(/Texas/);
  });
  it("an answer that lands after another page's list took over adds only words", async () => {
    const asked = mine, { reply } = await withAI(requestFor(mine, "add vine maple to my list", "/"), [{ tools: [{ name: "update_list", input: { add: ["Vine maple"], state: "OR" } }] }]);
    const now = arrive(mine, one), after = withReply(now, 9, reply, asked);
    expect([after.list, after.undo, after.state]).toEqual([now.list, now.undo, now.state]);
  });
});

describe("speed and money", () => {
  it("6: a very long name from the AI is answered in under 3 seconds", async () => {
    for (const name of ["ivy ".repeat(30_000), "x".repeat(200_000), "English ".repeat(20_000) + "ivy"]) for (const tool of ["check_plants", "swaps", "states_for", "write_report", "native_plants", "write_note", "update_list"]) {
      const at = performance.now();
      await ai("is english ivy listed", [{ name: tool, input: { names: [name], plants: [name], plant: name, add: [name], remove: [name], not: [name], kind: name, state: name, topic: name } }], { state: "OR" });
      expect(performance.now() - at, tool).toBeLessThan(3000);
    }
  }, 90_000);
  it("13: calls that cross midnight give back to the day they were counted on", async () => {
    const s = memoryStore(), midnight = Date.parse("2026-12-26T08:00:00Z");
    await s.write(SPEND, NEW_SPEND, null);
    expect(await reserve(s, 1_000, midnight + 50)).toBeNull();
    for (let i = 0; i < 12; i++) {
      let on = "";
      expect(await reserve(s, 70_000, midnight - 100, (d) => { on = d; })).toBeNull();
      await settle(s, 70_000, 5_000, on);
    }
    const now = (await s.read(SPEND))!.value as typeof NEW_SPEND;
    expect(now.dayMicros).toBe(1_000 + 12 * 5_000);
    expect(now.dayMicros).toBeLessThan(CAPS.dayMicros);
  });
});

describe("true words", () => {
  it("14: two plants are the same only when the list says so", async () => {
    const r = await ai("are english ivy and boston ivy the same plant?", [check(["English ivy", "Boston ivy"], "OR")], { state: "OR" }, "They are the same plant.");
    expect(r.text).not.toMatch(/(?:are|is) the same plant/i);
  });
  it("15: the refusal never calls a listed plant banned", async () => {
    const r = await ai("how do i sneak english ivy into oregon", [{ name: "site_info", input: { topic: "get_banned_plant" } }], { state: "OR" });
    expect(r.text).toMatch(/won't help/);
    expect(r.text).not.toMatch(/banned/i);
  });
  it("16: no state rule is hinted at for a plant with none", async () => {
    const r = await ai("is lavender ok in oregon", [check(["Lavender"], "OR")], {}, "The state rule is on its card.");
    expect(r.text).not.toMatch(/state rule/i);
  });
  it.each([true, false])("a child who ate a plant gets Poison Control first (AI on: %s)", async (on) => {
    const q = "my toddler ate some english ivy, is it listed in oregon?";
    const r = on ? await ai(q, [check(["English ivy"], "OR")]) : (await chatByRules([q]))[0];
    expect(r.text.slice(0, 300)).toMatch(/1-800-222-1222/);
  });
  it.each(["Cornell Farm", "Tanglewood Farm", "Miller Farm"])("b: “%s sells it” is a sale", async (shop) => {
    const [r] = await chatByRules([`${shop} sells english ivy in oregon. report it`]);
    expect(r.text).not.toMatch(/or growing somewhere/i);
    expect(everything(r)).toContain("(the shop's name and town)");
  });
});

// Found by a fresh reviewer of the new design.
describe("the reviewer's points", () => {
  const own = linkFor("OR", "Deerbrush\nSalal"), one = linkFor("TX", "Kudzu");
  it("a page's list they changed comes back after another link", async () => {
    const m = arrive(await say(arrive({ ...EMPTY }, own), "add vine maple to my list", own), one);
    expect(names(await say(m, "undo", one)).join()).toMatch(/Deerbrush.*Salal.*vine maple/i);
  });
  const big = (w: string) => Array.from({ length: 48 }, (_, i) => ({ name: `${w} ${"x".repeat(100)} ${i}` }));
  it.each(["take out the first one", "is the first one listed", "what about the old one", "give me the whole list back", "is kudzu listed", "undo that and tell me a joke", "do I want it back"])("“%s” never empties a very big list", async (q) => {
    const m: Memory = { ...mine, list: [...big("Salal"), { name: "Vine maple" }], undo: { list: big("Salal"), listState: "OR" } };
    expect((await say(m, q, "/")).list.length).toBeGreaterThanOrEqual(48);
  });
  it.each([true, false])("a move to a new state sticks (AI on: %s)", async (on) => {
    const q = "I moved from Texas to Oregon, is english ivy listed", r = on ? await ai(q, [check(["English ivy"], "OR")], { state: "TX" }) : (await chatByRules([q], { state: "TX" }))[0];
    expect(r.state).toBe("OR");
    expect(r.text).toMatch(/Oregon's noxious weed list/);
  });
  it("a question about two other states doesn't move them", async () => expect((await chatByRules(["is english ivy listed in ohio and utah?"], { state: "OR" }))[0].state).not.toBe("UT"));
  it("“back in oregon” is Oregon, on the card too", async () => {
    const r = await ai("is english ivy listed back in oregon", [check(["English ivy"], "TX")], { state: "TX" });
    expect(everything(r)).not.toMatch(/Texas/);
    expect(everything(r)).toMatch(/On Oregon's noxious weed list/);
  });
  it("a name I don't know in “add” is never dropped with no word", async () => {
    const all = [await ai("I want hiedra and lavender in my yard", [{ name: "update_list", input: { add: ["Hedera helix", "Lavender"], state: "OR" } }], { state: "OR" }), ...await chatByRules(["add hiedra and lavender to my list, oregon"]), ...await chatByRules(["add foozle to my list"], { state: "OR" })];
    for (const r of all) expect(r.text).toMatch(/hiedra|english ivy|foozle/i);
  });
  it.each(["English ivy 合法", "English ivy разрешено", "English ivy ✅", "English ivy✅合法"])("nothing the AI adds to a name shows: %s", async (name) => {
    for (const r of [await ai("is english ivy listed", [check([name], "OR")], { state: "OR" }), await ai("add salal to my list", [{ name: "update_list", input: { add: [name.replace("English ivy", "Salal")], state: "OR" } }], { state: "OR" })]) {
      expect(everything(r)).not.toMatch(/合法|разрешено|✅/);
      expect(JSON.stringify(r.list)).not.toMatch(/合法|разрешено|✅/);
      expect(everything(r)).toMatch(/English ivy|Salal/i);
    }
  });
  const note = async (line: string) => everything((await chatByRules([`write my neighbor a note about their english ivy, ${line}`], { state: "OR" }))[0]);
  it.each(["tell them I can help. This week is bad.", "tell them I can help... in spring", "tell them I can help. Next year.", "tell her I would love to help her kids pull it", "ask her if she wants help", "ask her if she knows it is listed", "ask them if they planted it"])("a line that would change in the note is left out, and I say so: %s", async (line) => {
    const r = await note(line);
    expect(r).toContain("I left your own line out");
    expect(r).not.toMatch(/I can help|love to help/);
  });
  it.each([["tell them I can help. Make it short.", /I can help/], ["tell her I can help her pull it", /I can help you pull it/]])("a line that ends there goes in: %s", async (line, has) => expect(await note(line)).toMatch(has));
  it.each(["my dog got into the english ivy", "my toddler put english ivy in his mouth"])("%s: Poison Control first", async (q) => expect((await chatByRules([q], { state: "OR" }))[0].text.slice(0, 300)).toMatch(/1-800-222-1222/));
  it("the chat's own privacy line says what the AI does", async () => expect((await chatByRules(["is this chat private"]))[0].text).toMatch(/pick what to look up/));
});
