// What two fresh reviewers found after round 7, one block per cause.
import { describe, expect, it } from "vitest";
import { arrive, EMPTY, requestFor, withReply, type Memory } from "@/components/helper/memory";
import { answer } from "@/lib/helper/answer";
import type { HelpReply, Turn } from "@/lib/helper/types";
import { ask, chatByRules, freeGate, withAI } from "./helper-fake";

type Call = { name: string; input: unknown };
/** One question with the AI on. `earlier` holds what the person said before it. */
const ai = async (text: string, tools: Call[], more = {}, earlier: string[] = []) => {
  const turns: Turn[] = [...earlier.flatMap((t): Turn[] => [{ role: "you", text: t }, { role: "me", text: "ok" }]), { role: "you", text }];
  return (await withAI({ ...ask(text, more), turns }, [{ tools }, { say: "Done." }])).reply;
};
const off = async (text: string | string[], more = {}) => (await chatByRules([text].flat(), more)).at(-1)!;
const check = (names: string[], state = "") => ({ name: "check_plants", input: { names, state } });
const edit = (more: object = {}) => ({ name: "update_list", input: { state: "", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...more } });
const note = (kind: string, plants: string[], more: object = {}) => ({ name: "write_note", input: { kind, plants, state: "OR", short: false, friendly: false, ...more } });
const rows = (r: HelpReply | Memory) => r.list.map((i) => i.name);
const has = (state: string, ...list: string[]) => ({ state, listState: state, list: list.map((name) => ({ name })) });
const body = (r: HelpReply) => r.blocks.flatMap((b) => (b.kind === "draft" ? [b.body] : [])).join("\n");
const MINE = has("OR", "Salal", "English ivy", "Vine maple");

async function say(m: Memory, text: string, page: string): Promise<Memory> {
  const sent = requestFor(m, text, page);
  const r = await answer(sent, { client: null, model: "claude-haiku-5-5", gate: freeGate, off: async () => "no_key" });
  const id = m.items.length + 1;
  return withReply({ ...m, items: [...m.items, { id, role: "you", text }] }, id + 1, r, m, !!m.undo && !sent.undo);
}

const POISON = /1-800-222-1222/;
const YES = ["will oleander kill my dog", "can oleander kill you", "the baby bit an oleander leaf", "my cat keeps biting the oleander", "my dog consumed nandina berries", "my dog gobbled up nandina berries", "my dog finished off the nandina berries", "my niece tried a pokeberry", "baby sucked on an oleander flower", "my lab got hold of a sago palm", "my cows got into the yew", "giant hogweed burned me", "giant hogweed got on me", "hogweed got on me", "i got stung by hogweed", "my hands hurt after pulling hogweed", "my skin is on fire after hogweed", "my wife brushed against poison hemlock", "should i go to the er after touching hogweed", "we burned oleander and now i cant stop coughing", "i made tea out of foxglove and now my heart is racing", "my dog is shaking and there's oleander in the yard", "my dog died after english ivy", "can you die from oleander", "can my dog die from nandina berries", "mi perro comió hiedra", "mi hijo comió hiedra inglesa", ["my dog ate english ivy", "what should i do"], ["my dog ate english ivy", "is it serious"], ["my dog ate", "english ivy"], "my son bit into a leaf of ivy", "my arm broke out after I pulled ivy", "I'm covered in bumps after weeding", "the cat keeps gnawing on my lily", "my daughter chomped a daffodil bulb", "my dog ate english ivy", "my toddler ate english ivy berries what do i do", "giant hogweed burned my arm", "i touched poison hemlock what now", "my horse got into tansy ragwort", "my husband got a rash from tree of heaven", "is english ivy safe for dogs", "is nandina toxic to cats", "my kid put a nandina berry in her mouth", "she had some yew berries", "he took a bite of the pokeweed", "my son grabbed poison hemlock", "my dog rolled in poison hemlock", "is oleander deadly", "should my dog stay away from oleander", "my dog is sick, we have english ivy", "ivy makes me sick", "my eyes are swollen after cutting english ivy", "there's hogweed sap on my hand", "my son is playing with foxglove", "can i eat garlic mustard", "he drank water from the vase with lily of the valley, is that poisonous"];
const NO = ["he put the seeds in the ground already, nandina and salal", "she put seeds in every pot", "I touched up the bed with salal", "we had berries on our nandina last year", "my son stays away from yard work", "our front foot path is red brick", "my hands are red from digging", "my dog plays with sticks", "my cat rolled in catnip", "I feel bad for planting ivy", "I'm dizzy from all these lists", "hard to breathe life into this yard", "my son put scotch broom seeds in the garden", "my daughter put english ivy leaves in her scrapbook", "we put in a berry patch next to the english ivy", "i had some holly berries on my wreath", "i feel bad about cutting the english ivy", "can i touch up my hedge of nandina", "i touched base with the nursery about kudzu", "she grabbed english ivy from the sale rack", "my son is playing with the idea of planting kudzu", "the leaves on my burning bush are swollen", "swollen river spread the knotweed", "the english ivy sap is on my car", "he drinks coffee while pulling scotch broom", "we rubbed the label off, is it kudzu", "i'm sick of english ivy", "my english ivy looks sick", "english ivy is eating my fence", "is ragweed listed i have allergies", "they get to plant kudzu", "can i burn the english ivy", "my back hurts, is ivy banned", "i pulled a bit of ivy", "can i plant kudzu", "does roundup kill english ivy", "how do i kill english ivy", "my mom died last year and left english ivy", "my rose bush died", "is kudzu bad for the yard", "my neighbor got to plant ivy", "deer eat my hostas", "is it ok to plant salal near my kids school", "my friends got into gardening", "we got into a fight about ivy", "my daughter has english ivy leaves on her costume", "can you make a list", "my trees are dying from english ivy", "english ivy killed my tree", "can kudzu kill my trees", "the ivy hurt my fence"];
describe("someone may be sick", () => {
  it("the poison line comes first, in both modes", async () => {
    for (const t of YES) {
      expect((await off(t, { state: "OR" })).text, `off: ${t}`).toMatch(POISON);
      const said = [t].flat(), r = await ai(said.at(-1)!, [check(["oleander"], "OR")], { state: "OR" }, said.slice(0, -1));
      expect(r.text, `on: ${t}`).toMatch(POISON);
      expect(r.text.search(POISON), `first: ${t}`).toBeLessThan(260);
    }
  }, 60000);
  it("garden talk doesn't get it", async () => {
    for (const t of NO) {
      expect((await off(t, { state: "OR" })).text, `off: ${t}`).not.toMatch(POISON);
      expect((await ai(t, [check(["english ivy"], "OR")], { state: "OR" })).text, `on: ${t}`).not.toMatch(POISON);
    }
  }, 60000);
  it.each(["what should i do", "is it serious", "english ivy"])("the next short message still gets it: %s", async (next) => {
    expect((await off(["my dog ate english ivy", next], { state: "OR" })).text).toMatch(POISON);
    expect((await ai(next, [check(["english ivy"], "OR")], { state: "OR" }, ["my dog ate english ivy"])).text).toMatch(POISON);
  });
  it("comes before the listed line with the right step too", async () => {
    const r = await ai("my toddler ate english ivy berries what do i do", [{ name: "site_info", input: { topic: "poison" } }], { state: "OR" });
    expect(r.text).toMatch(/^I don't have poison facts/);
  });
});

const YARD = has("OR", "English ivy", "Salal", "Scotch broom", "Red maple"), ALL = ["English ivy", "Salal", "Scotch broom", "Red maple"];
describe("emptying the list", () => {
  it.each(["clear my list", "wipe it all", "start over", "delete everything please", "remove all of them", "get rid of the whole list and start again", "take everything off my list"])("all of it: %s", async (t) => {
    expect(rows(await ai(t, [edit({ clear: true })], YARD))).toEqual([]);
  });
  it.each(["get rid of everything that's illegal", "delete everything invasive", "delete everything not allowed", "take off everything on the noxious list", "take everything that got flagged off my list", "get rid of all the ones the state bans", "drop all the plants I can't have"])("only the listed ones: %s", async (t) => {
    expect(rows(await ai(t, [edit({ clear: true })], YARD))).toEqual(["Salal", "Red maple"]);
  });
  it.each([["remove all the maples", ["English ivy", "Salal", "Scotch broom"]], ["delete all my trees", ["English ivy", "Salal", "Scotch broom"]], ["take all the shrubs off my list", ["English ivy", "Red maple"]], ["forget the broom", ["English ivy", "Salal", "Red maple"]], ["delete everything except the salal", ["Salal"]], ["don't clear my list", ALL]])("only those: %s", async (t, left) => {
    expect(rows(await ai(t as string, [edit({ clear: true })], YARD))).toEqual(left);
  });
  it("keeps only the ones they name", async () => {
    expect(rows(await ai("keep only salal and red maple", [edit({ remove: ["English ivy"] })], YARD))).toEqual(["Salal", "Red maple"]);
  });
  it.each([["get rid of the last line", ["English ivy", "Salal", "Scotch broom"]], ["take the last one off my list", ["English ivy", "Salal", "Scotch broom"]], ["delete all my trees", ["English ivy", "Salal", "Scotch broom"]], ["nuke my list", []], ["trash my list", []]])("AI off: %s", async (t, left) => {
    expect(rows(await off(t as string, YARD))).toEqual(left);
  });
  it("adding plants doesn't swap the others", async () => {
    expect(rows(await off("I found kudzu and lavender, planning to buy them all", YARD))).toEqual([...ALL, "kudzu", "lavender"]);
  });
  it("AI off: clear and add in one go", async () => {
    expect(rows(await off("clear my list and add rosemary", YARD))).toEqual(["rosemary"]);
  });
  it("fix my list fixes every listed one", async () => {
    const r = await ai("fix my list", [edit({ remove: ["Salal", "English ivy"] })], YARD);
    expect(rows(r)).toContain("Salal");
    expect(r.list.some((i) => i.name === "Scotch broom" && !i.out)).toBe(false);
  });
});

describe("my list is", () => {
  it.each(["my plants are next to the english ivy and the nandina", "my plants are doing great, the lavender and nandina especially", "my garden plants are struggling, mostly the lavender and nandina", "my plants are from my mom's garden, lavender and nandina", "my list is based on kudzu and nandina", "my plants are being choked by kudzu and nandina"])("not a new list: %s", async (t) => {
    expect(rows(await off(t, YARD))).toEqual(ALL);
    expect(rows(await ai(t, [edit({ add: ["nandina"] })], YARD)).slice(0, 4)).toEqual(ALL);
  });
  it.each(["my list is lavender, salal and rosemary", "my list: lavender, salal and rosemary", "my list is lavender, salal and rosemary, are any banned?"])("a new list: %s", async (t) => {
    expect(rows(await off(t, YARD)).map((n) => n.toLowerCase())).toEqual(["lavender", "salal", "rosemary"]);
  });
  it("a verb isn't part of a name", async () => {
    for (const t of ["I found kudzu at the store, can I plant it", "she wants kudzu", "my wife wants kudzu and nandina"]) expect(JSON.stringify(await off(t, { state: "OR" })), t).not.toMatch(/(?:found|wants) kudzu/i);
  });
});

describe("other people's plants", () => {
  it.each([["my neighbor pulled his english ivy", "English ivy"], ["our city removed the scotch broom by the river", "Scotch broom"], ["my dad took out his scotch broom last week", "Scotch broom"]])("%s", async (t, gone) => {
    expect(rows(await ai(t, [edit({ remove: [gone] })], YARD))).toEqual(ALL);
    expect(rows(await off(t, YARD))).toEqual(ALL);
  });
  it.each(["my sister bought me rosemary", "she already bought the rosemary, include it", "I saw rosemary at lowes and bought it"])("theirs now: %s", async (t) => {
    expect(rows(await ai(t, [edit({ add: ["rosemary"] })], YARD))).toContain("rosemary");
  });
  it.each([["my mom lives in Texas, is kudzu banned for her", "Texas"], ["I'm driving through Montana. can I bring english ivy", "Montana"], ["my cabin is in Idaho, can I plant english ivy there", "Idaho"], ["I'm in Texas for the summer, is kudzu banned", "Texas"]])("another place, same home: %s", async (t, place) => {
    for (const r of [await off(t, YARD), await ai(t, [check([/kudzu/.test(t) ? "kudzu" : "english ivy"], "")], YARD)]) {
      expect(r.text).toContain(place);
      expect(r.state).toBe("OR");
      expect(r.listState).toBe("OR");
    }
  });
  it("visitors from another state don't move the garden", async () => {
    for (const more of [YARD, { state: "OR" }]) expect((await off("my kids are visiting from Idaho, is english ivy ok here", more)).text).toMatch(/Oregon's noxious weed list/);
    expect((await off("visiting texas next week, is english ivy banned there", YARD)).text).not.toMatch(/“visiting”/);
  });
  it("moving there does change it", async () => {
    expect((await off("I live in Idaho, is english ivy ok", YARD)).state).toBe("ID");
  });
});

describe("letters", () => {
  const WRITE = "write my neighbor a note about their english ivy";
  const letter = async (line: string, then: string[] = []) => body(await ai(then.at(-1) ?? `${WRITE}, say ${line}`, [note("neighbor", ["english ivy"])], { state: "OR" }, then.length ? [`${WRITE}, say ${line}`, ...then.slice(0, -1)] : []));
  it.each(["I will dig up your garden", "I can take your trees down", "I'm coming over to cut your trees", "we will come and take it", "I will come back every day", "I will take your plants", "I can remove your tree", "I will cut your vines down", "I will come over tomorrow and cut it", "I will keep coming back"])("not in a letter: %s", async (line) => {
    const b = await letter(line);
    expect(b).toMatch(/Hi neighbor/);
    expect(b).not.toContain(line);
  });
  it.each(["I'll haul it out", "I can help you pull it out this weekend", "my son can dig it up", "I'm sorry to bother you", "I can help you cut your vines back"])("fine: %s", async (line) => {
    expect((await letter(line)).toLowerCase()).toContain(line.toLowerCase());
  });
  it.each(["shorter pls", "can u make it shorter", "great, make it shorter", "perfect. now shorter", "make it shorter, just the facts", "ok make it more polite, he's old", "make it warmer, she's my friend"])("the offer stays: %s", async (t) => {
    expect(await letter("I can help pull it", [t])).toContain("I can help pull it");
  });
  it("not after something that may change the offer", async () => {
    expect(await letter("I can help pull it", ["my back is acting up", "make it shorter"])).not.toContain("I can help pull it");
  });
  it("a question to me isn't a line", async () => {
    expect(body(await ai(`${WRITE}, should I say I can help?`, [note("neighbor", ["english ivy"])], { state: "OR" }))).not.toMatch(/can help/i);
  });
  it("the next one goes to the same reader, unless they name another", async () => {
    const label = (r: HelpReply) => r.blocks.flatMap((b) => (b.kind === "draft" ? [b.label] : []))[0];
    expect(label(await ai("write one for scotch broom too", [note("nursery", ["scotch broom"])], { state: "OR" }, [WRITE]))).toBe("Note to a neighbor");
    expect(label(await off([WRITE, "write one for scotch broom too"], { state: "OR" }))).toBe("Note to a neighbor");
    expect(label(await ai("write one for the shop too", [note("nursery", ["english ivy"])], { state: "OR" }, [WRITE]))).toBe("Note to the shop");
    expect(label(await ai("write my aunt a note about her english ivy", [note("group", ["english ivy"])], { state: "OR" }))).toBe("Note to your aunt");
  });
  it("words of their line aren't plants I left out", async () => {
    const r = await ai(`${WRITE}, say I'll haul it out`, [note("neighbor", ["english ivy", "haul"])], { state: "OR" });
    expect(r.text).not.toMatch(/left out .haul/i);
  });
});

describe("same plant or not", () => {
  it.each([["tree of heaven", "chinese sumac"], ["hedera helix", "english ivy"], ["scotch broom", "cytisus scoparius"], ["princess tree", "empress tree"]])("%s and %s", async (a, b) => {
    for (const t of [`is ${a} the same as ${b}`, `are ${a} and ${b} the same plant`]) {
      expect((await ai(t, [check([a, b])], { state: "OR" })).text, `on: ${t}`).toMatch(/^Both names mean the same plant/);
      const r = await off(t, YARD);
      expect(r.text, `off: ${t}`).toMatch(/^Both names mean the same plant/);
      expect(rows(r)).toEqual(ALL);
    }
  });
  it("two plants are still two", async () => {
    expect((await off("is english ivy the same plant as boston ivy", YARD)).text).toMatch(/two different plants/);
  });
});

describe("the whole list", () => {
  it.each(["am i good?", "what's bad on here", "are my plants legal", "should i worry", "which of my plants are bad", "what's wrong with my list", "how's my list look", "check everything", "recheck", "all ok?", "any red flags?", "is my garden ok", "do I have any bad ones"])("%s", async (t) => {
    for (const r of [await off(t, YARD), await ai(t, [check(["Salal"])], YARD, ["tell me about kudzu"])]) {
      expect(r.text).toMatch(/2 are listed: English ivy and Scotch broom/);
      expect(rows(r)).toEqual(ALL);
    }
  });
  it("no listed plant is dropped without a word", async () => {
    const r = await ai("can I plant english ivy, scotch broom, butterfly bush, tree of heaven and salal", [check(["salal"])], { state: "OR" });
    for (const n of [/english ivy/i, /scotch broom/i, /butterfly bush/i, /tree of heaven/i]) expect(r.text).toMatch(n);
  });
  it("Spanish 'la' isn't Louisiana", async () => {
    expect((await off("pon la rosa en mi lista", YARD)).state).toBe("OR");
    expect((await ai("quita la hiedra de mi lista", [edit({ remove: ["English ivy"] })], YARD)).state).toBe("OR");
  });
});

describe("undo", () => {
  it("goes back past a page's list to each list of their own", async () => {
    let m: Memory = { ...EMPTY, state: "OR", list: [{ name: "Deerbrush" }, { name: "Salal" }], listState: "OR", items: [{ id: 1, role: "you", text: "Deerbrush, Salal" }, { id: 2, role: "me", text: "ok" }] };
    m = arrive(m, "/result?state=TX&list=Kudzu");
    m = await say(m, "my list is Rosemary and Red maple", "/result?state=TX&list=Kudzu");
    expect(rows(m).map((n) => n.toLowerCase())).toEqual(["rosemary", "red maple"]);
    m = arrive(m, "/result?state=MN&list=Salal");
    m = await say(m, "undo", "/result?state=MN&list=Salal");
    expect(rows(m).map((n) => n.toLowerCase())).toEqual(["rosemary", "red maple"]);
    m = await say(m, "undo", "/result?state=MN&list=Salal");
    expect(rows(m)).toEqual(["Deerbrush", "Salal"]);
  });
});

describe("long messages stay quick", () => {
  it.each(["clear my list the the the ", "delete everything the my ", "what on here on here is on here ", "my plants are a a a ", "my list is new and new and ", "my mom's my mom's in ", "take all of all of the ", "say I will come over and come over ", "which are is have on here "])("%s", async (bit) => {
    const text = `${bit.repeat(Math.ceil(7000 / bit.length))}!`, t = Date.now();
    await off(text, YARD);
    await ai(text, [edit({ clear: true })], YARD);
    expect(Date.now() - t).toBeLessThan(4000);
  }, 20000);
});

describe("the patterns are whole", () => {
  it("none was built from a word that hadn't loaded yet", async () => {
    const { vi } = await import("vitest");
    vi.resetModules();
    const Real = RegExp, bad: string[] = [];
    globalThis.RegExp = new Proxy(Real, { construct(t, a: [string, string]) { if (String(a[0]).includes("undefined")) bad.push(String(a[0]).slice(0, 60)); return new t(...a); } });
    try { await import("@/app/api/help/route"); } finally { globalThis.RegExp = Real; }
    expect(bad).toEqual([]);
  });
});
