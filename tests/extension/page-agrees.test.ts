import { describe, expect, test } from "vitest";
import { pageAgrees } from "../../extension/src/page-agrees";
import { loadIndex } from "../../lib/data";
import { loadListed } from "../../lib/ai-reader/listed";
import { usdaPlant } from "../../lib/ai-reader/name-words";

// The AI read the title "Red Maple Acer Tree" as red maple. What else the page says about the product may not speak against that.
const index = loadIndex(), listed = loadListed(), TITLE = "Red Maple Acer Tree", maple = usdaPlant("Acer rubrum", index)!;
const agrees = (page: { said?: string[]; titles?: string[]; printed?: string[][]; name?: string }, listing = TITLE, plant = maple) => pageAgrees({ name: TITLE, from: "title", ...page }, listing, plant, index, listed);

describe("a page around a title the AI read", () => {
  test("agrees when it says nothing else, or says the same", () => {
    expect(agrees({})).toBe(true);
    expect(agrees({ said: ["Red maple is a fast shade tree with bright red fall color.", "Common Name: Red Maple, Swamp Maple", "Common Name", "Swamp Maple", "Zones 3-9", "Type: Shade tree", "In stock"], titles: [TITLE, "Red Maple Acer Tree 3 gal live plant", "Red Maple", "Maple Trees"] })).toBe(true);
  });
  test.each(["Common Name: Norway Maple Tree", "Common Name: Kudzu", "Kudzu", "Norway maple trees are shade trees with purple leaves.", "The Norway maple provides shade.", "Fast grower. Norway maple thrives in sun.", "Common Name: Katsura",
    "Type: Cutting Board", "Material: Red maple wood", "This listing is for a poster, not a live plant.", "Artificial plant, plastic leaves", "Red maple cutting board"])("doesn't when a line says: %s", (line) => {
    expect(agrees({ said: ["In stock", line, "Full sun"] })).toBe(false);
  });
  test("doesn't when the label stands in a cell of its own", () => expect(agrees({ said: ["Common Name", "Katsura", "Full sun"] })).toBe(false));
  test.each(["Red Maple Hardwood Board", "Red Maple Plank", "Red Maple Guitar", "Red Maple Bonsai Pot", "Wood Cutting Board", "Canvas Wall Art 16x20", "Cercidiphyllum japonicum Tree 3 gal", "Red Maple Cercidiphyllum japonicum", "Norway Maple", "Norway MapleTM Acer Tree"])(
    "doesn't when the share title or the data is: %s", (title) => expect(agrees({ titles: [title] })).toBe(false));
  test("a guess has a word nobody can explain, and the share title may have it too, but never a listed plant", () => {
    expect(agrees({ titles: ["Red Maple Zorblet 1 gal"] })).toBe(false);
    expect(agrees({ titles: ["Red Maple Zorblet 3 gal"] }, "Red Maple Zorblet 1 gal")).toBe(true);
    expect(agrees({ titles: ["Norway Maple Zorblet"] }, "Red Maple Zorblet 1 gal")).toBe(false);
  });
});
