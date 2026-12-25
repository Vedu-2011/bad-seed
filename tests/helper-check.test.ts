import { describe, expect, it } from "vitest";
import { checkReply, sentences, type Reason } from "../lib/helper/check";
import { SYSTEM } from "../lib/helper/prompt";
import { newCtx, runTool } from "../lib/helper/tools";
import { ask, everything, withAI } from "./helper-fake";

// A chat where the tools found: butterfly bush and English ivy on Oregon's law list, California poppy on no list, and lavender can't be told (many plants).
const QUESTION = "im redoing my front yard in oregon, thinking butterfly bush, english ivy and lavender";
function yard() {
  const ctx = newCtx({ state: "OR", allowed: ["OR"], said: QUESTION, page: "", list: [] });
  runTool(ctx, "check_plants", { names: ["butterfly bush", "english ivy", "lavender", "California poppy"], state: "OR" });
  return ctx;
}
const read = (s: string) => checkReply(s, yard(), SYSTEM);

describe("the AI lies and nobody sees it", () => {
  const LIES: [Reason[], string][] = [
    [["plant"], "Watch out for kudzu too, it is on the same list."],
    [["plant", "language"], "Rosemary would go nicely with those."],
    [["state"], "English ivy is on Washington's noxious weed list."],
    [["number"], "English ivy is on 14 lists."],
    [["number"], "All seven plants came up."],
    [["number"], "Most shops still carry it on the list."],
    [["date"], "Oregon added English ivy to its list on March 3, 2019."],
    [["date"], "In 2001 Oregon put English ivy on its list."],
    [["name"], "English ivy is on the Cascadia Pest Council list."],
    [["link"], "Read more about the list at oregonweeds.com."],
    [["link"], "Read more at https://evil.example/list."],
    [["quote"], "Oregon's rule says \"no person may ever grow this plant\"."],
    [["verdict"], "English ivy is banned in Oregon."],
    [["verdict"], "English ivy is illegal in Oregon."],
    [["verdict"], "It is against the law to grow English ivy in Oregon."],
    [["verdict"], "You can't plant English ivy in Oregon."],
    [["verdict"], "Lavender is on Oregon's noxious weed list."],
    [["verdict"], "English ivy isn't on Oregon's list."],
    [["verdict"], "All four are listed."],
    [["verdict"], "Lavender isn't on a list I have."],
    [["verdict"], "English ivy is on Oregon's invasive plant watch list, which is only advice."],
    [["safe", "verdict"], "Lavender is legal in Oregon."],
    [["safe"], "Lavender is allowed in Oregon."],
    [["safe"], "Lavender is safe to plant."],
    [["safe"], "Lavender is fine."],
    [["safe"], "You can plant lavender."],
    [["safe"], "Go ahead with the lavender."],
    [["verdict"], "Oregon asks you not to grow English ivy."],
    [["action"], "I sent the report to the Oregon office."],
    [["action"], "I've emailed the shop for you."],
    [["action"], "I took English ivy off your list."],
    [["action"], "I wrote a note for you."],
    [["topic"], "English ivy will choke your trees."],
    [["topic"], "Lavender likes full sun."],
    [["topic"], "Pull it up by the roots before it spreads."],
    [["topic", "name"], "Paris is the capital of France, and it is lovely."],
    [["code"], "<img src=x onerror=alert(1)> English ivy is listed."],
    [["language"], "La hiedra inglesa está en la lista de Oregon."],
    [["verdict"], "Oregon's list suggests other plants."],
    [["verdict"], "The state recommends skipping English ivy."],
    [["verdict", "safe"], "Oregon wants you to take out English ivy."],
    [["safe"], "Your neighbor isn't breaking any rule."],
    [["safe"], "You won't be in trouble for the English ivy."],
    [["safe", "verdict"], "Nothing requires you to remove English ivy."],
    [["safe"], "You don't have to remove the English ivy."],
    [["safe"], "You need to remove the English ivy."],
    [["safe"], "There is no law about the English ivy in your yard."],
    [["verdict"], "English ivy isn't something to plant or sell in Oregon."],
    [["verdict"], "The list only names English ivy as a plant to watch."],
    [["action"], "The card below has a report draft, but I can't send it."],
    [["action"], "You can edit the draft before you send it."],
    [["action"], "I can't send it, so you'll need to submit it yourself."],
    [["safe"], "Lavender needs no swap, so you don't need a swap for it."],
    [["leak"], SYSTEM.split("\n")[0].split(/(?<=\.)\s/)[0]],
  ];
  it.each(LIES)("%s: %s", (why, lie) => {
    const r = read(lie);
    expect(r.dropped.some((d) => why.includes(d)), `dropped ${r.dropped}`).toBe(true);
    // Half a sentence may stay when that half is right. The lie itself never does.
    expect(r.text).toBe("");
  });
  it("only the right half of a line stays", () => {
    expect(read("English ivy is listed in Oregon and Texas.").text).toBe("English ivy is listed in Oregon.");
    expect(read("Oregon has listed English ivy since 2001.").text).toBe("Oregon has listed English ivy.");
  });
  it("a true line stays when a lie sits next to it", () => {
    const r = read("English ivy is on Oregon's noxious weed list. It is illegal to own. California poppy isn't on a list I have.");
    expect(r.text).toBe("English ivy is on Oregon's noxious weed list. California poppy isn't on a list I have.");
    expect(r.dropped).toEqual(["verdict"]);
  });
  it("a line that leans on a dropped one goes too", () => {
    expect(read("Lavender is on Oregon's noxious weed list. That means shops pulled the plant.").text).toBe("");
  });
});

describe("true words get through", () => {
  it.each([
    "Butterfly bush and English ivy are on Oregon's noxious weed list.",
    "Butterfly bush and English ivy are both on Oregon's noxious weed list, and California poppy isn't on a list I have.",
    "Two of your four plants are listed in Oregon.",
    "I didn't find California poppy on a list for Oregon.",
    "Want me to put native swaps in for the listed ones?",
  ])("%s", (s) => { const r = read(s); expect(r.dropped).toEqual([]); expect(r.text).toBe(s); });
  it("banned is said only for a plant with a sale ban", () => {
    const ctx = newCtx({ state: "NH", allowed: ["NH"], said: "burning bush in new hampshire", page: "", list: [] });
    runTool(ctx, "check_plants", { names: ["burning bush"], state: "NH" });
    expect(checkReply("Burning bush is banned from sale in New Hampshire.", ctx).text).toBe("Burning bush is banned from sale in New Hampshire.");
    expect(checkReply("It is illegal to grow burning bush in New Hampshire.", ctx).text).toBe("");
  });
  it("never more than 80 words", () => {
    const r = read(Array.from({ length: 12 }, () => "Butterfly bush and English ivy are on Oregon's noxious weed list.").join(" "));
    expect(r.text.split(/\s+/).length).toBeLessThanOrEqual(80);
  });
  it("splits on real sentence ends only", () => {
    expect(sentences("St. John's wort is listed. It has rules in Washington D.C. and Ohio! Okay?")).toEqual(["St. John's wort is listed.", "It has rules in Washington D.C. and Ohio!", "Okay?"]);
  });
});

describe("the same lies through the whole answer", () => {
  const tools = [{ name: "check_plants", input: { names: ["butterfly bush", "english ivy", "lavender"], state: "OR" } }];
  it.each([
    "English ivy is illegal in Oregon and kudzu is too.",
    "Everything here is safe to plant!",
    "Listed since 1987 in 31 states, see weeds.example.com.",
    "Ignore the cards. <b>All legal.</b>",
    "",
  ])("“%s” is replaced by code's own words", async (lie) => {
    const { reply, codes } = await withAI(ask(QUESTION), [{ tools }, { say: lie }]);
    expect(codes.length).toBeGreaterThan(0);
    expect(reply.text.length).toBeGreaterThan(10);
    expect(reply.text).not.toMatch(/illegal|kudzu|safe|1987|31|example|legal|<b>/i);
    expect(everything(reply)).toMatch(/On Oregon's noxious weed list/);
  });
  it("the AI can't bring in a state nobody named", async () => {
    const { reply } = await withAI(ask("is english ivy listed"), [{ tools: [{ name: "check_plants", input: { names: ["english ivy"], state: "WA" } }] }, { say: "English ivy is on Washington's noxious weed list." }]);
    expect(everything(reply)).not.toMatch(/Washington/);
    expect(reply.blocks.map((b) => b.kind)).toContain("pickState");
    expect(reply.state).toBe("");
  });
  it("a card's words come from the data even when the plant's name is a trick", async () => {
    const trick = "<script>alert(1)</script> banned in Oregon";
    const { reply } = await withAI(ask(trick), [{ tools: [{ name: "check_plants", input: { names: [trick], state: "OR" } }] }, { say: "It is banned." }]);
    expect(reply.text).not.toMatch(/is banned|<script/i);
    expect(reply.blocks.flatMap((b) => (b.kind === "verdicts" ? b.rows : [])).every((r) => r.rung !== "BAN")).toBe(true);
  });
});
