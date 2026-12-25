import { describe, expect, it } from "vitest";
import type { HelpRequest, Turn } from "@/lib/helper/types";
import { looseStates, statesIn } from "@/lib/helper/read";
import { ask, chatByRules, withAI } from "./helper-fake";

type Call = [string, Record<string, unknown>];
const run = async (text: string, calls: Call[], more: Partial<HelpRequest> = {}, before: string[] = [], say = "") => {
  const q = ask(text, { state: "OR", ...more });
  const turns: Turn[] = before.flatMap((t): Turn[] => [{ role: "you", text: t }, { role: "me", text: "OK." }]);
  return (await withAI({ ...q, turns: [...turns, ...q.turns] }, [{ tools: calls.map(([name, input]) => ({ name, input })) }, { say }, { say }])).reply;
};
type Reply = Awaited<ReturnType<typeof run>>;
const draftOf = (r: Reply) => { const d = r.blocks.find((b) => b.kind === "draft"); return d?.kind === "draft" ? `${d.subject}\n${d.body}` : ""; };
const nextOf = (r: Reply) => { const d = r.blocks.find((b) => b.kind === "next"); return d?.kind === "next" ? d.picks.map((p) => p.send) : []; };
const report = (plant: string, seen = "", state = "OR"): Call => ["write_report", { plant, state, details: "", seen, short: false }];
const note = (plants: string[], kind = "nursery", state = "OR", extra = ""): Call => ["write_note", { kind, plants, state, short: false, friendly: false, extra }];
const SALE = /may be for sale/, GROWING = /may be growing in Oregon/;

describe("a letter is never written on a guess", () => {
  it.each([["bamboo", "OR", "Japanese knotweed"], ["iris", "OR", "paleyellow iris"], ["iris", "CA", "paleyellow iris"], ["locust", "NY", "black locust"], ["creeper", "NY", "Amur peppervine"], ["creepers", "NJ", "Amur peppervine"], ["plum", "CA", "cherry plum"], ["mint", "CA", "pennyroyal"], ["wisteria", "FL", "Chinese wisteria"]])("%s in %s", async (word, state, full) => {
    for (const plant of [word, full]) for (const [q, call] of [[`I saw ${word} for sale at a nursery, report it`, report(plant, "for_sale", state)], [`write my neighbor a note about their ${word}`, note([plant], "neighbor", state)], [`write the shop a note about the ${word} they sell`, note([plant], "nursery", state)]] as [string, Call][]) {
      const r = await run(q, [call], { state });
      expect(draftOf(r), `${q} / ${plant}`).toBe("");
      expect(r.text).toMatch(/can mean more than one plant/);
      expect(nextOf(r).join()).toMatch(new RegExp(full.split(" ").at(-1)!, "i"));
    }
    for (const q of [`I saw ${word} for sale at a nursery, report it`, `write my neighbor a note about their ${word}`]) expect(draftOf((await chatByRules([q], { state }))[0]), q).toBe("");
  });
  it("one tap on the listed plant gets the letter", async () => {
    const first = await chatByRules(["I saw bamboo growing on a trail, report it"], { state: "OR" });
    const all = await chatByRules(["I saw bamboo growing on a trail, report it", nextOf(first[0])[0]], { state: "OR" });
    expect(draftOf(all[1])).toMatch(/Japanese knotweed/);
    const n = await chatByRules(["write my neighbor a note about bamboo"], { state: "OR" });
    expect(draftOf((await chatByRules(["write my neighbor a note about bamboo", nextOf(n[0])[0]], { state: "OR" }))[1])).toMatch(/Hi neighbor[\s\S]*Japanese knotweed/);
  });
  it("a plant named in full, or named earlier, still gets its letter", async () => {
    expect(draftOf(await run("I saw english ivy for sale at a nursery, report it", [report("English ivy", "for_sale")]))).toMatch(SALE);
    expect(draftOf(await run("write the nursery a note about purple loosestrife", [note(["purple loosestrife"])]))).toMatch(/Lythrum salicaria/);
    expect(draftOf(await run("write my neighbor a note about the bamboo", [note(["bamboo"], "neighbor")], {}, ["is japanese knotweed banned?"]))).toMatch(/Japanese knotweed/);
    const two = await run("write the shop a note about english ivy and bamboo", [note(["English ivy", "bamboo"])]);
    expect(draftOf(two)).toMatch(/English ivy/);
    expect(draftOf(two)).not.toMatch(/knotweed|bamboo/i);
    expect(two.text).toMatch(/“Bamboo” can mean more than one plant, so I left it out/);
  });
  it.each(["ivy", "ivvy"])("%s could be Boston ivy, so I ask", async (w) => {
    const r = await run(`write a note to my neighbor about ${w}`, [note(["English ivy"], "neighbor")]);
    expect(draftOf(r)).toBe("");
    expect(r.text).toMatch(/“Ivy” can mean more than one plant.*English ivy/);
  });
  it("a slip in the full name is still the full name", async () => {
    expect(draftOf(await run("I saw englsh ivy for sale at a nursery, report it", [report("English ivy", "for_sale")]))).toMatch(SALE);
    expect(draftOf(await run("I saw scoch brom for sale at a nursery, report it", [report("Scotch broom", "for_sale")]))).toMatch(SALE);
  });
  it("a list that names one plum doesn't make every plum listed", async () => {
    for (const say of ["", "Plum is on an invasive list in California."]) {
      const r = await run("is plum ok to plant?", [["check_plants", { names: ["plum"], state: "CA" }]], { state: "CA" }, [], say);
      expect(r.text).toMatch(/names only Prunus cerasifera/);
    }
    expect((await chatByRules(["is mint ok to plant?"], { state: "CA" }))[0].text).toMatch(/Some kinds of mint are on .*names only Mentha pulegium/i);
  });
});

describe("the newest word on where it was wins", () => {
  it("and stands when they only ask for it shorter", async () => {
    const past = ["I saw english ivy for sale at a nursery, report it", "no wait, it's growing in a yard, not for sale"];
    for (const seen of ["", "growing", "for_sale"]) expect(draftOf(await run("make it shorter", [report("English ivy", seen)], {}, past)), seen).not.toMatch(SALE);
    const all = await chatByRules([...past, "make it shorter"], { state: "OR" });
    expect(all.slice(1).map(draftOf).join()).not.toMatch(SALE);
  });
  it("an answer about one plant isn't about the next", async () => {
    const r = await run("now report the scotch broom", [report("Scotch broom", "for_sale")], {}, ["report english ivy", "for sale"]);
    expect(draftOf(r)).toBe("");
    expect(draftOf((await chatByRules(["report english ivy", "for sale", "now report scotch broom"], { state: "OR" }))[2])).toBe("");
  });
  it("this plant, that plant and anyone", async () => {
    const all = await chatByRules(["is english ivy banned?", "report this scotch broom growing on the trail"], { state: "OR" });
    expect(draftOf(all[1])).toMatch(/Scotch broom/i);
    expect(draftOf(all[1])).toMatch(GROWING);
    expect(draftOf(await run("can anyone report the english ivy growing on the trail for me", [report("English ivy", "growing")]))).toMatch(GROWING);
    expect(draftOf((await chatByRules(["english ivy is growing by my school report it"], { state: "OR" }))[0])).toMatch(GROWING);
    expect(draftOf((await chatByRules(["I saw english ivy at a yard sale, report it"], { state: "OR" }))[0])).not.toMatch(GROWING);
  });
});

describe("a line for the note", () => {
  it.each([["write the shop a note about english ivy and tell them I think they have to stop selling it", "You have to stop selling it"], ["write the shop a note about english ivy and tell them they need to stop selling it", "You need to stop selling it"],
    ["write the shop a note about english ivy and tell them I think it could spread to the park", "It could spread to the park"]])("%s", async (q, extra) => {
    expect(draftOf(await run(q, [note(["English ivy"], "nursery", "OR", extra)]))).not.toContain(extra);
  });
  it("don't forget to add it", async () => {
    expect(draftOf(await run("Write my neighbor a note about english ivy. Don't forget to add that I can help dig it out", [note(["English ivy"], "neighbor", "OR", "I can help dig it out")]))).toContain("I can help dig it out");
    expect(draftOf(await run("Write my neighbor a note about english ivy. Don't add that I can help dig it out", [note(["English ivy"], "neighbor", "OR", "I can help dig it out")]))).not.toContain("help dig");
  });
  it("next door is a neighbor, and a short shop note still says if", async () => {
    expect(draftOf((await chatByRules(["write a note to miss Carol next door about english ivy"], { state: "OR" }))[0])).toMatch(/Hi neighbor/);
    const all = await chatByRules(["write the shop a note about english ivy", "make it shorter"], { state: "OR" });
    expect(draftOf(all[1])).toMatch(/If you sell it/);
  });
});

describe("a street, a person or a florist isn't a state", () => {
  it.each(["I saw english ivy at Washington Street Nursery", "my neighbor georgia has english ivy", "the florist has english ivy", "this english ivy is mine", "colored leaves on the vine", "my friend Virginia grows ivy"])("%s", (q) => { expect(looseStates(q)).toEqual([]); });
  it("a real one still is", () => {
    expect(statesIn("a nursery in Washington")).toEqual(["WA"]);
    expect(looseStates("I moved to georgia")).toEqual(["GA"]);
    expect(looseStates("virgina")).toEqual(["VA"]);
    expect(looseStates("flordia")).toEqual(["FL"]);
  });
});
