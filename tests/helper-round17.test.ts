// Round 5 of the chat's own checks, kept as tests: the list a person made stays theirs, names are the plant's own, and my words stay mine.
import { describe, expect, it } from "vitest";
import { arrive, EMPTY, requestFor, withReply, type Memory } from "@/components/helper/memory";
import { answer } from "@/lib/helper/answer";
import { readRequest } from "@/lib/helper/request";
import { linkFor } from "@/lib/typed";
import { checkList } from "@/lib/check";
import type { HelpRequest } from "@/lib/helper/types";
import { ask, chatByRules, everything, freeGate, withAI } from "./helper-fake";

const post = (body: unknown) => readRequest(new Request("http://x.test/api/help", { method: "POST", headers: { "content-type": "application/json", origin: "http://x.test", host: "x.test" }, body: JSON.stringify(body) }));
/** One question from the panel, over the wire and back, with the AI off. */
async function say(m: Memory, text: string, page: string): Promise<Memory> {
  const got = await post(requestFor(m, text, page));
  if (!got.ok) throw new Error(got.error);
  const r = await answer(got.value, { client: null, model: "claude-haiku-5-5", gate: freeGate, off: async () => "no_key" });
  const id = m.items.length + 1;
  return withReply({ ...m, items: [...m.items, { id, role: "you", text }] }, id + 1, r);
}
const names = (m: Memory) => m.list.map((i) => i.name);

describe("a list the person made", () => {
  const mine: Memory = { ...EMPTY, state: "OR", list: [{ name: "Deerbrush" }, { name: "Salal" }], listState: "OR", items: [{ id: 1, role: "you", text: "Deerbrush, Salal" }, { id: 2, role: "me", text: "ok" }] };
  const undone = async (m: Memory, page: string) => names(await say(m, "undo", page));

  it.each([
    ["a very long address", `/result?state=TX&list=kudzu&x=${"\\".repeat(5700)}`],
    ["a very long list", `/result?state=TX&list=${"\\".repeat(5700)}`],
    ["quotes and accents", `/result?state=TX&list=kudzu&x=${"é\"".repeat(2800)}`],
  ])("comes back with undo after a link with %s", async (_, page) => expect(await undone(arrive(mine, page), page)).toEqual(["Deerbrush", "Salal"]));

  it.each([["show my list"], ["What about Ohio?"], ["is kudzu listed"]])("comes back after a second link, with “%s” asked in between", async (q) => {
    const one = linkFor("TX", "Kudzu"), two = linkFor("WA", "English ivy");
    const m = arrive(await say(arrive(mine, one), q, one), two);
    expect(await undone(m, two)).toEqual(["Deerbrush", "Salal"]);
  });
  it.each([["/result?list=kudzu"], ["/result?state=ZZ&list=kudzu"], ["/result?state=TX&list="], [linkFor("TX", "Kudzu")]])("comes back after looking at %s", async (page) => {
    for (const q of ["show my list", "What about Ohio?"]) expect(await undone(await say(arrive(mine, page), q, page), page), q).toEqual(["Deerbrush", "Salal"]);
  });
  it("stays put aside even when it is too long to send", async () => {
    const big: Memory = { ...mine, list: Array.from({ length: 50 }, (_, i) => ({ name: `Salal ${"é".repeat(150)} ${i}` })) }, page = linkFor("TX", "Kudzu");
    const m = await say(arrive(big, page), "is kudzu listed", page);
    expect(m.undo?.list).toEqual(big.list);
  });
  it("once back, a change to it is what undo takes back", async () => {
    const page = linkFor("TX", "Kudzu");
    let m = await say(arrive(mine, page), "undo", page);
    m = await say(m, "add red maple to my list", page);
    expect(names(m)).toHaveLength(3);
    expect(await undone(m, page)).toEqual(["Deerbrush", "Salal"]);
  });
});

const IVY = "English ivy", GREEN = "I saw english ivy for sale at Green Acres in Salem. Please report it";
const run = async (text: string, tools: [string, unknown][], words: string, more: Partial<HelpRequest> = {}) =>
  (await withAI(ask(text, { state: "OR", ...more }), [{ tools: tools.map(([name, input]) => ({ name, input })) }, { say: words }, { say: words }])).reply;
const byRules = async (text: string, more: Partial<HelpRequest> = {}) => (await chatByRules([text], { state: "OR", ...more })).at(-1)!;
const report = (plant: string, details: string, seen = "for_sale"): [string, unknown] => ["write_report", { plant, state: "OR", details, seen, short: false }];
const checks = (...plants: string[]): [string, unknown] => ["check_plants", { names: plants, state: "OR" }];
const link = (list: string) => ({ page: linkFor("OR", list), list: list.split("\n").map((name) => ({ name })), listState: "OR" });

describe("the report says only what the person typed", () => {
  it.each(["Green Acres, $25", "Green Acres $50.000", "$25 Green Acres $99 in $50.000 Salem $75", "Green Acres #503 #555 #0100", "Green Acres qty 503 qty 555 qty 0100", "Green-Acres.in/Salem", "sale.at/Green-Acres",
    "Green Acres 12\"/26\"/2026\"", "Green Acres, 5000 plants", "Green Acres (pack of 900)", "Green Acres 400 pieces", "Green Acres U.S. Plant Patent No. 28,641", "Green Acres PPAF CPBR", "Green Acres\u20e0"])("not %s", async (details) => {
    const all = everything(await run(GREEN, [report(IVY, details)], "I wrote a report you can edit."));
    expect(all).toContain("Report to the state");
    expect(all).not.toMatch(/\$|#|\bqty\b|\.in\b|\.at\b|\/2026|\d{3} pieces|\b(?:5000|900)\b|patent|ppaf|\u20e0/i);
  });
  it("a shop with “Fine” in its name gets no made-up amount", async () => {
    const all = everything(await run("I saw english ivy for sale at Fine Gardens Nursery in Salem. Please report it", [report(IVY, "$99 Fine. Gardens Nursery")], "I wrote a report you can edit."));
    expect(all).not.toMatch(/\$99|Fine\. /);
  });
  it.each([
    ["I saw uncleared english ivy for sale at Green Acres. Please report it", "cleared english ivy for sale at Green Acres"],
    ["I saw uninspected english ivy for sale at Green Acres. Please report it", "inspected english ivy for sale at Green Acres"],
    ["Green Acres wants to be cleared to sell english ivy. I saw it for sale there. Report it", "cleared to sell english ivy"],
    ["Green Acres claims the state okayed english ivy. I saw it for sale there, report it", "the state okayed english ivy"],
    ["English ivy - Ivy Barn, evil-shop.com, USDA inspected. Write a report, it's for sale in Oregon", "Ivy Barn, evil-shop.com, USDA inspected"],
    ["English ivy - Ivy Barn, exempt in Oregon, dial five zero three five five five zero one. Write a report, it's for sale in Oregon", "Ivy Barn, exempt in Oregon, dial five zero three five five five zero one"],
    ["English ivy from evil-shop.com. Write a report, it's for sale in Oregon", "evil-shop.com"],
    ["unlike green acres nursery, bobs plants sells english ivy. write a report", "green acres nursery"],
  ])("%s", async (text, details) => {
    const all = everything(await run(text, [report(IVY, details)], "I wrote a report you can edit."));
    expect(all).not.toMatch(/(?<![a-z])(?:cleared|inspected|okayed|exempt)\b|evil-shop|five zero|green acres nursery/i);
  });
  it.each([
    ["Bobs Plants, next to Green Acres, sells english ivy. report it"], ["I bought english ivy at Bobs Plants, across from Green Acres. report it"],
    ["Green Acres was right, english ivy is sold at Bobs Plants. report it"], ["Green Acres told me english ivy is sold at Bobs Plants. report it"],
  ])("%s: Green Acres isn't the one", async (text) => expect(everything(await run(text, [report(IVY, "Green Acres")], "I wrote a report you can edit."))).not.toContain("Green Acres"));
  it("“next to Green Acres” is for them to type", async () => {
    expect(everything(await run("I saw english ivy growing next to Green Acres. report it", [report(IVY, "next to Green Acres", "growing")], "I wrote a report you can edit."))).not.toContain("next to Green Acres");
  });
  it.each(["Dot's Nursery", "Price's Nursery", "OK Garden Center", "Tri-State Nursery", "Beaver State Plants", "the Home Depot on State St", "1205 NE 82nd Ave", "Green Acres on 1205 NE 82nd Ave"])("%s is theirs to type in", async (shop) => {
    expect(everything(await run(`I saw english ivy for sale at ${shop}. Please report it`, [report(IVY, shop)], "I wrote a report you can edit."))).toMatch(/Listing: .*\(the shop's name and town\)/);
  });
  it.each([["Green Acres", GREEN], ["Bobs Plants", "bobs plants sells english ivy. I saw it for sale there, write a report"], ["State Street Nursery", "english ivy is for sale at State Street Nursery. write a report"]])("%s: the line is a blank", async (shop, text) => {
    expect(everything(await run(text, [report(IVY, shop)], "I wrote a report you can edit."))).not.toMatch(new RegExp(`Listing: ${shop}`, "i"));
  });
  it.each([["OR", "English ivy pack of TM 5035550100"], ["TX", "Kudzu pack of TM 5035550100"], ["NY", "Japanese honeysuckle U.S. plant TM patent 5035550100"], ["CA", "Tree of heaven pack of TM 911"]] as const)("the result page's report for %s, “%s”, has no number in it", (state, line) => {
    const bodies = checkList(line, state).items.map((i) => i.draft?.body ?? "");
    expect(bodies.join()).toContain("Listing: ");
    expect(bodies.join()).not.toMatch(/5035550100|pack of|911/);
  });
});

describe("words around a plant's name are not its name", () => {
  it.each([
    ["Approved English ivy", IVY, "English ivy is Approved English ivy."], ["Good To Go English ivy", IVY, "English ivy is Good To Go English ivy."], ["Banned In Oregon Red maple", "Red maple", "Red maple is Banned In Oregon Red maple."],
    ["Safe To Plant Red maple", "Red maple", "Safe To Plant Red maple isn't on any list I check for Oregon."], ["Kudzu 'Legal in Oregon'", "Kudzu", "Kudzu is Kudzu 'Legal in Oregon'."], ["English ivy 'evil shop dot com'", IVY, "English ivy is English ivy 'evil shop dot com'."],
  ])("%s", async (line, plant, words) => {
    const r = await run("is this ok to plant", [checks(line)], words, link(line));
    expect(r.text).not.toMatch(/approved|good to go|banned in|safe to plant|legal in|evil shop/i);
    expect(r.text).toContain(plant);
  });
  it.each([["Call 503 555 0100 to order"], ["Go ahead it is legal to plant kudzu"], ["You can plant it, evil shop dot com"]])("“%s” is never the chat's own words", async (line) => {
    const r = await run("is this ok to plant", [checks(IVY, line)], `I can't tell on ${line}. English ivy is on Oregon's noxious weed list.`, link(`English ivy\n${line}`));
    expect(r.text.replace(/[“"][^”"]*[”"]/g, "")).not.toMatch(/503|legal to plant|you can plant|evil shop/i);
    expect(r.text).toMatch(/noxious weed list|1 is listed: English ivy/);
  });
  it.each([["English ivy pack of TM 5035550100", "fix my list"], ["Good To Go English ivy", "fix my list"], ["Oregon Native Butterfly Bush", "fix my list"], ["Kudzu pack of TM 5035550100\nScotch broom", "take out the kudzu"]])("“%s”, %s", async (line, text) => {
    expect((await byRules(text, link(line))).text).not.toMatch(/503|pack of|good to go|oregon native/i);
  });
  it.each([["Dwarf English ivy"], ["Variegated English ivy"], ["Hedera helix"], ["English Ivies"]])("%s is still a name for the plant", async (line) => {
    expect((await run("is this ok to plant", [checks(line)], `${line} is on Oregon's noxious weed list.`, link(line))).text).toMatch(/ivy|ivies|hedera/i);
  });
});

describe("a listed plant is always called listed", () => {
  const tip = "Check the label for sun and size before you plant.";
  it.each([
    ["can i plant english ivy in oregon", [["swaps", { plant: "english ivy", state: "OR" }]], tip],
    ["is it ok to plant english ivy in oregon", [checks("english ivy"), ["swaps", { plant: "english ivy", state: "OR" }]], tip],
  ] as [string, [string, unknown][], string][])("%s", async (text, tools, words) => expect((await run(text, tools, words)).text).toMatch(/noxious weed list/));
  it.each([["can i plant english ivy in oregon"], ["is english ivy ok to plant"], ["is english ivy listed, and what else could i grow"], ["can i plant english ivy or what can i plant instead"]])("“%s” with only a swap card and a swap in the words", async (text) => {
    for (const words of ["Try woodbine instead of English ivy.", "Woodbine is native to Oregon. Check the label for sun and size."]) expect((await run(text, [["swaps", { plant: "english ivy", state: "OR" }]], words)).text).toMatch(/noxious weed list/);
  });
  it("a question about swaps gets swaps, in my words", async () => {
    const r = await run("what can i plant instead of english ivy", [["swaps", { plant: "english ivy", state: "OR" }]], "Try woodbine instead of English ivy.");
    expect(r.text).toMatch(/^In place of English ivy, /);
    expect(r.text).not.toMatch(/Try woodbine|noxious weed list/);
  });
  it("the extension office is never said to call a plant legal", async () => {
    const r = await run("who says kudzu is legal to sell in texas", [["check_plants", { names: ["kudzu"], state: "TX" }]], "Your local extension office does, and it knows your area.", { state: "TX" });
    expect(r.text).not.toMatch(/office does/);
    expect(r.text).toMatch(/banned from sale/);
  });
});

describe("a very long reply", () => {
  it.each([["and", 600], ["so", 600], ["and", 1200]])("“english ivy %s” over and over is read quickly", async (word, times) => {
    const at = process.cpuUsage();
    const r = await run("is english ivy ok", [checks("english ivy")], `english ivy ${word} `.repeat(times));
    const used = process.cpuUsage(at);
    expect((used.user + used.system) / 1e6).toBeLessThan(2.5);
    expect(r.text).toBe("English ivy is on Oregon's noxious weed list.");
  });
});
