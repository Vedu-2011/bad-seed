import { describe, expect, it } from "vitest";
import type { HelpReply } from "@/lib/helper/types";
import { type SwapPick } from "@/lib/actions";
import { loadIndex, loadSwaps } from "@/lib/data";
import { isFlagged, nativesIn, swapPicks, verdictOf } from "@/lib/helper/facts";
import { planOf } from "@/lib/helper/plan";
import { STATE_NAMES, stateName } from "@/lib/states";
import { ask, chatByRules, withAI } from "./helper-fake";

const listOf = (r: HelpReply) => r.list.filter((i) => !i.out).map((i) => i.name);
const own = (r: HelpReply) => r.list.map((i) => i.was ?? i.name);
/** Every plant I picked in an answer: swaps on the list, swap cards and native cards. */
const picked = (r: HelpReply): { name: string; state: string }[] => [
  ...r.list.filter((i) => i.was).map((i) => ({ name: i.name, state: r.listState })),
  ...r.blocks.flatMap((b) => (b.kind === "swaps" || b.kind === "natives" ? b.picks.map((p) => ({ name: p.latin || p.label, state: b.state })) : [])),
];
const onAList = (r: HelpReply) => picked(r).filter((p) => isFlagged(verdictOf(p.name, p.state))).map((p) => `${p.name} in ${p.state}`);
const saidTwice = (r: HelpReply) => {
  const names = (/Still listed: ([^.]*)\./.exec(r.text)?.[1] ?? "").split(/, | and /).filter(Boolean).map((n) => n.toLowerCase());
  return names.filter((n, i) => names.indexOf(n) !== i);
};

const FIRST = "im redoing my front yard in oregon, thinking butterfly bush, english ivy and lavender";
const AGAIN = "im in oregon, planting butterfly bush, english ivy and lavender. swap the bad ones";
const START: Record<string, string[]> = {
  OR: ["butterfly bush", "english ivy", "lavender"], WA: ["scotch broom", "english ivy", "salal"], NY: ["japanese barberry", "burning bush", "red maple"],
  FL: ["coral ardisia", "air potato", "coontie"], PA: ["callery pear", "japanese barberry", "red maple"], CT: ["burning bush", "oriental bittersweet", "red maple"], WI: ["japanese knotweed", "purple loosestrife", "red maple"],
};

describe("a listed plant never goes in as a swap", () => {
  it("the two messages from Dec 25: a list typed again is a list, not 'swap A for B'", async () => {
    const [, two] = await chatByRules([FIRST, AGAIN]);
    const [alone] = await chatByRules([AGAIN]);
    expect(two.text).not.toMatch(/Still listed|put in english ivy/i);
    expect(own(two)).toEqual(["butterfly bush", "english ivy", "lavender"]);
    expect(two.list).toEqual(alone.list);
    expect(onAList(two)).toEqual([]);
  });

  describe.each(Object.entries(START))("%s", (code, [a, b, c]) => {
    const st = stateName(code).toLowerCase(), first = `im planting ${a}, ${b} and ${c} in ${st}`;
    const chats: [string, string[], (r: HelpReply) => void][] = [
      ["list, then the same list", [first, first], (r) => expect(own(r)).toEqual([a, b, c])],
      ["list, then list and swap", [first, `im in ${st}, planting ${a}, ${b} and ${c}. swap the bad ones`], (r) => { expect(own(r)).toEqual([a, b, c]); expect(r.text).not.toContain("Still listed"); }],
      ["list, then another order", [first, `planting ${c}, ${b} and ${a} in ${st}, swap the bad ones`], (r) => expect(own(r).sort()).toEqual([a, b, c].sort())],
      ["no commas", [first, `im in ${st} planting ${a} ${b} and ${c} swap the bad ones`], (r) => expect(own(r).sort()).toEqual([a, b, c].sort())],
      ["list, then swap the bad ones", [first, "swap the bad ones"], (r) => expect(own(r)).toEqual([a, b, c])],
      ["list, then swap two of them", [first, `swap ${a} and ${b}`], (r) => { expect(own(r)).toEqual([a, b, c]); if (listOf(r).includes(b)) expect(r.text).toMatch(new RegExp(`I can't tell on ${b}`)); }],
      ["pasted, then swap", [`${a}\n${b}\n${c}\n${st}`, "swap the bad ones"], (r) => expect(own(r)).toEqual([a, b, c])],
      ["swap X for Y, Y not listed", [`${a}\n${b}\n${st}`, `swap ${a} for ${c}`], (r) => { expect(listOf(r)).toContain(c); expect(listOf(r)).not.toContain(a); }],
      ["replace X with Y, Y not listed", [`${a}\n${b}\n${st}`, `replace ${b} with ${c}`], (r) => { expect(listOf(r)).toContain(c); expect(listOf(r)).not.toContain(b); }],
      ["swap X for a listed Y", [`${a}\n${c}\n${st}`, `swap ${a} for ${b}`], (r) => {
        expect(listOf(r)).toEqual([b, c]);
        expect(r.list.some((i) => i.was)).toBe(false);
        expect(r.text).toMatch(/because you asked, but that doesn't fix your list/);
        expect(r.text.slice(0, r.text.indexOf("I put it in"))).toMatch(/(?:is|are) .*\b(?:list|ban|law)/i);
        expect(r.text).not.toMatch(/I put in /);
      }],
      ["three turns", [first, `replace ${a} with something native`, `im in ${st}, planting ${a}, ${b} and ${c}. swap the bad ones`], (r) => expect(own(r)).toEqual([a, b, c])],
      ["list, then another state", [first, `im in california, planting ${a}, ${b} and ${c}. swap the bad ones`], (r) => { expect(r.listState).toBe("CA"); expect(own(r)).toEqual([a, b, c]); }],
      ["list, then only the state", [first, "what about texas"], (r) => { expect(r.listState).toBe("TX"); expect(own(r)).toEqual([a, b, c]); }],
    ];
    it.each(chats)("%s", async (_, lines, right) => {
      const all = await chatByRules(lines);
      for (const r of all) { expect(onAList(r), r.text).toEqual([]); expect(saidTwice(r), r.text).toEqual([]); }
      right(all.at(-1)!);
    });
  });

  it("typos in a list typed again", async () => {
    const [, two] = await chatByRules([FIRST, "im in oregon, planting buterfly bush, english ivvy and lavender. swap the bad ones"]);
    expect(two.list).toHaveLength(3);
    expect(two.text).not.toMatch(/put in (?:english|buterfly)/i);
    expect(onAList(two)).toEqual([]);
  });
  it("an old list from another state is let go, and nothing is said twice", async () => {
    const list = [{ name: "english ivy", was: "butterfly bush" }, { name: "english ivy" }];
    const [kept] = await chatByRules(["show me my list"], { state: "OR", listState: "OR", list });
    expect(saidTwice(kept)).toEqual([]);
    expect(onAList(kept)).toEqual([]);
    const [moved] = await chatByRules([AGAIN], { state: "WA", listState: "WA", list });
    expect(own(moved)).toEqual(["butterfly bush", "english ivy", "lavender"]);
    expect(moved.listState).toBe("OR");
  });
});

it("a trade for a plant that isn't on the list still says the new one is listed", async () => {
  const [r] = await chatByRules(["swap coral ardisia for air potato"], { state: "FL", listState: "FL", list: [{ name: "coontie" }, { name: "air potato", out: true }] });
  expect(r.text).toMatch(/didn't see coral ardisia/);
  expect(r.text).toMatch(/Air.potato is on Florida's/);
  expect(listOf(r)).toEqual(["coontie"]);
});

describe("the AI can't do it either", () => {
  const list = [{ name: "butterfly bush" }, { name: "english ivy" }, { name: "lavender" }];
  const call = (input: object) => [{ tools: [{ name: "update_list", input: { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...input } }] }, { say: "" }];
  const more = { state: "OR", listState: "OR", list };
  it.each([
    ["the misread swap, on the list typed again", AGAIN, { swap: [{ from: "butterfly bush", to: "english ivy" }] }],
    ["the list added a second time", AGAIN, { add: ["butterfly bush", "english ivy", "lavender"], replace_listed: true }],
    ["a listed plant of its own choice", "swap the butterfly bush", { swap: [{ from: "butterfly bush", to: "Scotch broom" }] }],
    ["the trade the wrong way round", "swap english ivy for lavender", { swap: [{ from: "lavender", to: "english ivy" }] }],
  ])("%s", async (_, text, input) => {
    const { reply } = await withAI(ask(text, more), call(input));
    expect(onAList(reply), reply.text).toEqual([]);
    expect(listOf(reply).filter((n) => /broom/i.test(n))).toEqual([]);
    expect(new Set(own(reply)).size).toBe(own(reply).length);
  });
  it("a listed plant the person asked for goes in with the truth first", async () => {
    const { reply } = await withAI(ask("swap the butterfly bush for scotch broom", more), [...call({ swap: [{ from: "butterfly bush", to: "scotch broom" }] }).slice(0, 1), { say: "I swapped butterfly bush for Scotch broom, so your list is fixed." }]);
    expect(reply.text).toMatch(/^Scotch broom is on Oregon's/);
    expect(reply.text).not.toMatch(/is fixed/);
    expect(reply.list.find((i) => i.name === "scotch broom")?.was).toBeUndefined();
  });
});

describe("list or trade", () => {
  const had = ["butterfly bush", "english ivy", "lavender"];
  it.each([
    ["swap butterfly bush for lavender", "butterfly bush>lavender"], ["replace english ivy with salal", "english ivy>salal"],
    ["put lavender in for english ivy", "english ivy>lavender"], ["use salal instead of english ivy", "english ivy>salal"],
    ["instead of english ivy, plant salal", "english ivy>salal"], ["substitute salal for english ivy", "english ivy>salal"],
    ["swap butterfly bush for lavender, english ivy for salal", "butterfly bush>lavender|english ivy>salal"],
    ["swap english ivy for something native", "english ivy>"], ["swap butterfly bush and english ivy", "butterfly bush>|english ivy>"],
    ["can i plant english ivy instead of butterfly bush", ""],
  ])("%s", (text, want) => {
    const p = planOf(text, had);
    expect(p.swaps.map((s) => `${s.from}>${s.to}`).join("|")).toBe(want);
    expect(p.list).toEqual([]);
  });
  it.each(["add english ivy and salal", "im also planting kudzu and salal", "take out butterfly bush and english ivy", "are butterfly bush and english ivy banned?", "write a note about butterfly bush and english ivy", "keep butterfly bush and english ivy"])("not a new list: %s", (text) => expect(planOf(text, had).list).toEqual([]));
});

describe("every swap I have, in every state", () => {
  it.each(Object.keys(STATE_NAMES))("%s", (state) => {
    const bad = new Set<string>();
    const see = (picks: SwapPick[]) => { for (const p of picks) if (isFlagged(verdictOf(p.name, state))) bad.add(p.name); };
    for (const symbol of Object.keys(loadSwaps()[state] ?? {})) {
      const t = loadIndex().bySymbol.get(symbol);
      if (t) see(swapPicks(verdictOf(t.accepted_name, state)));
    }
    see(nativesIn(state, "any", [], 500));
    expect([...bad]).toEqual([]);
  });
});

describe("what the review found", () => {
  const first = "im planting butterfly bush, english ivy and lavender in oregon";
  const then = async (text: string) => (await chatByRules([first, text])).at(-1)!;
  const list = [{ name: "butterfly bush" }, { name: "english ivy" }, { name: "lavender" }], more = { state: "OR", listState: "OR", list };
  const call = (input: object) => [{ tools: [{ name: "update_list", input: { state: "OR", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...input } }] }, { say: "" }];
  it.each(["i dont want butterfly bush and english ivy", "i want butterfly bush and english ivy gone from my yard", "im not planting butterfly bush and english ivy"])("takes out only what they don't want: %s", async (text) => {
    expect(listOf(await then(text))).toEqual(["lavender"]);
    const { reply } = await withAI(ask(text, more), call({ remove: ["butterfly bush", "english ivy"] }));
    expect(listOf(reply)).toEqual(["lavender"]);
    expect(reply.text).not.toMatch(/started your list over/);
  });
  it.each(["get rid of butterfly bush and english ivy in my yard", "my butterfly bush and english ivy have yellow leaves", "next week im buying salal, red maple and yarrow", "for the back yard i want salal, yarrow and red maple", "i want lavender and salal"])("the old plants stay: %s", async (text) => {
    const r = await then(text);
    expect(own(r).slice(0, 3)).toEqual(["butterfly bush", "english ivy", "lavender"]);
    expect(new Set(own(r)).size).toBe(own(r).length);
  });
  it.each([
    ["can i swap butterfly bush for salal", ["salal"], ["butterfly bush"]], ["could we replace english ivy with salal?", ["salal"], ["english ivy"]], ["swap english ivy for something like salal", ["salal"], ["english ivy"]],
    ["instead of butterfly bush and english ivy i want salal and yarrow", ["salal", "yarrow", "lavender"], ["butterfly bush", "english ivy"]], ["im planting butterfly bush, english ivy and lavender with salal instead of english ivy", ["salal", "lavender"], ["english ivy"]],
    ["i want yarrow and salal instead of english ivy", ["yarrow", "salal", "lavender"], ["english ivy"]], ["swap butterfly bush for salal\nswap english ivy for yarrow", ["salal", "yarrow", "lavender"], ["butterfly bush", "english ivy"]],
  ])("the plant they named goes in: %s", async (text, now, gone) => {
    const names = listOf(await then(text));
    for (const n of now) expect(names).toContain(n);
    for (const n of gone) expect(names).not.toContain(n);
    expect(names.length).toBeLessThanOrEqual(4);
  });
  it.each([["dont swap butterfly bush for lavender", "butterfly bush"], ["dont swap the english ivy", "english ivy"], ["swap the bad ones except english ivy", "english ivy"], ["swap all the bad ones but not english ivy", "english ivy"]])("puts back the one they want left alone: %s", async (text, kept) => {
    const r = await then(text);
    expect(own(r)).toEqual(["butterfly bush", "english ivy", "lavender"]);
    expect(listOf(r)).toContain(kept);
    expect(r.list.filter((i) => i.was)).toHaveLength(1);
    expect(r.text).toMatch(new RegExp(`I kept ${kept}, like you asked.*Still listed: ${kept}`, "i"));
  });
  it("a question about a swap changes nothing", async () => {
    const [a, b] = await chatByRules([first, "should i swap english ivy for scotch broom"]);
    expect(b.list).toEqual(a.list);
    expect(b.text).toMatch(/Scotch broom is on Oregon's/);
  });
  it("the AI undoing a swap by hand says the ivy was kept, not my swap", async () => {
    const [a] = await chatByRules([first]);
    const { reply } = await withAI(ask("swap the bad ones except english ivy", { ...more, list: a.list }), call({ swap: [{ from: a.list.find((i) => i.was === "english ivy")!.name, to: "english ivy" }] }));
    expect(listOf(reply)).toContain("english ivy");
    expect(reply.text).toMatch(/I kept english ivy/i);
    expect(reply.text).not.toMatch(/didn't see|kept western/i);
  });
  it("except keeps the plant when nothing was swapped yet", async () => {
    const [r] = await chatByRules(["swap the bad ones except english ivy"], more);
    expect(listOf(r)).toContain("english ivy");
    expect(listOf(r)).not.toContain("butterfly bush");
  });
  it("the AI can't add a listed plant nobody named", async () => {
    const a = (await withAI(ask("swap the butterfly bush for something better", more), call({ remove: ["butterfly bush"], add: ["scotch broom"] }))).reply;
    expect(listOf(a)).toEqual(["english ivy", "lavender"]);
    expect(a.text).toMatch(/Scotch broom is on Oregon's/);
    const b = (await withAI(ask("im planting butterfly bush, english ivy and lavender with my mom. swap the bad ones", more), call({ add: ["scotch broom", "kudzu", "salal"] }))).reply;
    expect(own(b)).toEqual(["butterfly bush", "english ivy", "lavender"]);
    const c = (await withAI(ask("add scotch broom", more), call({ add: ["scotch broom"] }))).reply;
    expect(listOf(c)).toContain("scotch broom");
  });
  it("the AI can put in the plant they answered with", async () => {
    const turns = (last: string) => ({ ...ask(last, more), turns: [{ role: "you" as const, text: "i want to swap the butterfly bush" }, { role: "me" as const, text: "What would you like in its place?" }, { role: "you" as const, text: last }] });
    const a = (await withAI(turns("salal"), call({ swap: [{ from: "butterfly bush", to: "salal" }] }))).reply;
    expect(listOf(a)).toContain("salal");
    const b = (await withAI(turns("scotch broom please"), call({ swap: [{ from: "butterfly bush", to: "scotch broom" }] }))).reply;
    expect(listOf(b)).toContain("scotch broom");
    expect(b.text).toMatch(/because you asked, but that doesn't fix your list/);
  });
  it.each(["i hate scotch broom, swap the butterfly bush", "my neighbor has scotch broom. swap my butterfly bush", "swap the butterfly bush but not for scotch broom"])("a listed plant they only mention isn't one they asked for: %s", async (text) => {
    const { reply } = await withAI(ask(text, more), call({ swap: [{ from: "butterfly bush", to: "scotch broom" }] }));
    expect(listOf(reply).join()).not.toMatch(/broom/i);
    expect(reply.text).not.toMatch(/because you asked/);
  });
  it.each(["my lavender is gone, what happened", "i dont want lavender to die", "is the ivy gone"])("nothing comes out: %s", async (text) => {
    const [a, b] = await chatByRules([first, text]);
    expect(b.list).toEqual(a.list);
  });
  it.each([
    ["i dont want butterfly bush but i want english ivy", ["english ivy", "lavender"]], ["i dont want butterfly bush, english ivy or lavender", []], ["i dont want english ivy, i want salal", ["butterfly bush", "lavender", "salal"]],
    ["swap the bad ones but keep butterfly bush", ["butterfly bush", "english ivy", "lavender"]], ["keep english ivy and swap the rest", ["butterfly bush", "english ivy", "lavender"]],
  ])("%s", async (text, want) => {
    const r = await then(text);
    expect(own(r)).toEqual(want);
    const kept = /keep (\w+ \w+)/.exec(text)?.[1];
    if (kept) expect(listOf(r)).toContain(kept);
  });
  it.each([["don't change lavender, swap english ivy for salal", "english ivy"], ["besides english ivy, swap butterfly bush for salal", "butterfly bush"], ["why not swap english ivy for salal", "english ivy"]])("the swap after it still happens: %s", async (text, was) => {
    const r = await then(text);
    expect(r.list.find((i) => i.name === "salal")?.was).toBe(was);
    expect(own(r)).toHaveLength(3);
  });
  it("never swap A for B changes nothing", async () => {
    const [a, b] = await chatByRules([first, "never swap lavender for butterfly bush"]);
    expect(b.list).toEqual(a.list);
  });
  it.each([["add skotch broom", "scotch broom"], ["add tree of heven", "tree of heaven"], ["add tulips and kudsu", "kudzu"], ["agrega retama negra a mi lista", "scotch broom"]])("a listed plant they asked for with a typo goes in: %s", async (text, name) => {
    const { reply } = await withAI(ask(text, more), call({ add: [name] }));
    expect(listOf(reply).map((n) => n.toLowerCase())).toContain(name);
  });
});
