/** Trips and relatives, plants that aren't theirs, and short ways to ask about the list (reviews after round 7). */
import { describe, expect, it } from "vitest";
import { ask, chatByRules, withAI } from "./helper-fake";

const L = ["English ivy", "Salal", "Red maple"];
const more = (state: string, list: string[]) => ({ state, listState: list.length ? state : undefined, list: list.map((name) => ({ name })) });
const names = (r: { list: { name: string; out?: boolean }[] }) => r.list.filter((i) => !i.out).map((i) => i.name.toLowerCase());
const off = async (state: string, list: string[], ...said: string[]) => (await chatByRules(said, more(state, list) as never)).at(-1)!;
const edit = (o: object) => ({ state: "", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...o });
/** One message with the stand-in AI, which asks for `call`. */
const on = async (state: string, list: string[], said: string[], tool: string, input: object) =>
  (await withAI({ ...ask("x", more(state, list) as never), turns: said.flatMap((x, i) => (i < said.length - 1 ? [{ role: "you", text: x }, { role: "me", text: "ok" }] : [{ role: "you", text: x }])) as never }, [{ tools: [{ name: tool, input }] }, { say: "Done." }])).reply;

describe("their home state stays when they talk about another one", () => {
  it.each([
    ["OH", ["my mom lives in oregon", "can she plant english ivy"], "Oregon"],
    ["ID", ["I'm visiting oregon", "is english ivy ok there"], "Oregon"],
    ["OR", ["my mom lives in ohio", "is english ivy ok for her"], "Ohio"],
    ["OR", ["my aunt from texas is visiting, is english ivy ok in my yard"], "Oregon"],
    ["OR", ["my aunt in texas gave me english ivy, is it ok"], "Oregon"],
    ["OR", ["I used to live in texas. is english ivy ok here"], "Oregon"],
    ["OR", ["I bought english ivy in idaho, can I plant it here"], "Oregon"],
  ] as const)("%s: %j", async (home, said, about) => {
    const a = await off(home, [], ...said);
    expect(a.state).toBe(home);
    expect(a.text).toContain(about);
    const b = await on(home, [], [...said], "check_plants", { names: ["english ivy"], state: "" });
    expect(b.state).toBe(home);
    expect(b.text).toContain(about);
  });
  it.each(["and here?", "what about me", "ok and in my yard?"])("back home: %s", async (q) => {
    const r = await off("OR", [], "my mom lives in ohio", "can she plant english ivy", q);
    expect(r.state).toBe("OR");
    expect(r.text).toContain("Oregon");
  });
  it("their list in another state is only a question", async () => {
    for (const r of [await off("OR", L, "is anything on my list banned in ohio"), await on("OR", L, ["is anything on my list banned in ohio"], "check_plants", { names: L, state: "OH" })]) {
      expect(r.state).toBe("OR");
      expect(names(r)).toEqual(L.map((n) => n.toLowerCase()));
      expect(r.text).toContain("Ohio");
    }
  });
  it.each([["is english ivy ok in oh", "Ohio"], ["is english ivy ok in L.A.", "California"], ["is english ivy ok in LA", "Louisiana"]])("%s", async (q, st) => { expect((await off("OR", [], q)).text).toContain(st); });
});

describe("plants that aren't theirs stay off the list", () => {
  it.each([
    ["my friend is planning to plant kudzu and butterfly bush"], ["I'm not planting kudzu or butterfly bush"], ["we saw kudzu and butterfly bush on a hike"], ["my friend's list is kudzu, butterfly bush, lavender"],
    ["I don't want kudzu or butterfly bush"], ["is kudzu like a peanut"], ["can i plant kudzu with my friends"], ["is lavender ok in winter"],
  ])("%s", async (q) => {
    expect(names(await off("OR", L, q))).toEqual(L.map((n) => n.toLowerCase()));
    expect(names(await on("OR", L, [q], "update_list", edit({ add: ["kudzu", "butterfly bush", "winter"] })))).toEqual(L.map((n) => n.toLowerCase()));
  });
  it.each([["we want kudzu and nandina"], ["my friend and I are planting kudzu and nandina"], ["I saw kudzu and nandina at the shop, add them"]])("still added: %s", async (q) => {
    expect(names(await off("OR", L, q))).toEqual(expect.arrayContaining(["kudzu", "nandina"]));
  });
  it("adds only what they add", async () => {
    expect(names(await off("OR", L, "I'm not planting kudzu but add nandina"))).toEqual(["english ivy", "salal", "red maple", "nandina"]);
    expect(names(await off("OR", L, "add kudzu next to the ivy"))).toEqual(["english ivy", "salal", "red maple", "kudzu"]);
  });
});

describe("they say what the list is now", () => {
  it.each([
    ["my list is just English ivy", ["english ivy"]], ["my plants are English ivy, salal and my mom's roses", ["english ivy", "salal"]], ["replace my list with lavender, sage and thyme", ["lavender", "sage", "thyme"]],
    ["I don't have salal any more", ["english ivy", "red maple"]], ["we no longer have the english ivy", ["salal", "red maple"]], ["clear", []],
  ])("%s", async (q, want) => { expect(names(await off("OR", L, q))).toEqual(want); });
  it("a state is not a plant", async () => { const r = await off("OR", L, "change my list to ohio"); expect(r.state).toBe("OH"); expect(names(r)).toHaveLength(3); });
  it("“mi lista” isn't Michigan", async () => {
    expect((await off("OR", L, "borra mi lista")).state).toBe("OR");
    expect(await on("OR", L, ["borra mi lista"], "update_list", edit({ clear: true }))).toMatchObject({ state: "OR", list: [] });
  });
  it.each(["what about the rest", "which should i pull", "how many plants are on my list"])("asks for the list: %s", async (q) => { expect((await off("OR", L, q)).text).toMatch(/3 plants.*English ivy/); });
});

describe("both plants, and the way names are typed", () => {
  it.each(["is ivy killing my red maple", "is red maple better than ivy", "is red maple as bad as ivy"])("%s", async (q) => { const r = await off("OR", [], q); expect(r.text).toMatch(/red maple/i); expect(r.text).toMatch(/ivy/i); });
  it.each([["is kudzoo banned", /^Kudzu is on/], ["is kudsu banned", /^Kudzu is on/], ["are trees of heaven banned", /^Tree of heaven is on/], ["is buterfly bush banned", /butterfly bush/]])("%s", async (q, want) => { expect((await off("OR", [], q)).text).toMatch(want); });
  it.each(["is cat's ear ok", "is cats ear ok", "is catsear ok"])("%s", async (q) => { expect((await off("WA", [], q)).text).toMatch(/hairy cat's ear/); });
  it("the difference between two plants", async () => { expect((await off("OR", [], "what's the difference between english ivy and salal")).text).toMatch(/two different plants/); });
  it("the difference between two words", async () => { expect((await off("OR", [], "what's the difference between banned and invasive")).text).toMatch(/noxious weed list/i); });
});
