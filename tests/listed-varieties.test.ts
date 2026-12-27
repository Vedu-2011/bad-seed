import { describe, expect, it } from "vitest";
import { checkList } from "./matcher-list";

const answer = (name: string, state: string) => checkList(name, state).items[0].v;

// WAC 16-750-015 prints "English ivy 4 cultivars only": Hedera hibernica 'Hibernica', Hedera helix 'Baltica', 'Pittsburgh', 'Star'.
describe("a variety the list names is on the list", () => {
  it.each([
    "Hedera helix 'Baltica'", "Hedera helix 'Pittsburgh'", "English ivy 'Star'", "Hedera hibernica 'Hibernica'", "English ivy 'Baltica' 4 in pot",
  ])("%s is on Washington's noxious weed list", (name) => {
    const x = answer(name, "WA");
    expect(x.rung).toBe("LAW");
    expect(x.reason).toContain("It is on Washington's noxious weed list, which is law.");
    expect(x.reason).not.toContain("only some kinds");
  });

  it.each([
    "English ivy", "Hedera helix", "Hedera hibernica", "Hedera helix 'Thorndale'", "Hedera helix 'Gold Child'", "Hedera helix 'Baltica' / 'Thorndale'",
    "Hedera helix 'Hibernica'", "Hedera hibernica 'Baltica'", "Hedera helix 'Gold Star'", "English ivy 'Pittsburgh Star'", "Hedera helix 'Baltica' / 'Pittsburgh'",
  ])("%s in Washington still depends", (name) => expect(answer(name, "WA").rung).toBe("VAR"));

  it("Pennsylvania's sale ban names Red Baron blood grass", () => {
    expect(answer("Imperata cylindrica 'Red Baron'", "PA")).toMatchObject({ rung: "BAN", top: { state: "PA" } });
    expect(answer("Imperata cylindrica", "PA").rung).toBe("LAW"); // the federal list covers the species
  });
});
