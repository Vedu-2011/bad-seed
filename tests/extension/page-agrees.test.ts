import { describe, expect, test } from "vitest";
import { everydayNames, pageAgrees } from "../../extension/src/page-agrees";
import { loadIndex } from "../../lib/data";
import { dataKinds } from "../../extension/src/printed-name";
import { loadListed } from "../../lib/ai-reader/listed";
import { usdaPlant } from "../../lib/ai-reader/name-words";

// The AI read the title "Red Maple Acer Tree" as red maple. What else the page says about the product may not speak against that.
const index = loadIndex(), listed = loadListed(), TITLE = "Red Maple Acer Tree", maple = usdaPlant("Acer rubrum", index)!;
const others = new Set(everydayNames([...index.bySymbol.values()].filter((t) => !listed.has(t.usda_symbol)).flatMap((t) => t.common_names)));
const agrees = (page: { said?: string[]; titles?: string[]; printed?: string[][]; name?: string }, listing = TITLE, plant = maple) => pageAgrees({ name: TITLE, from: "title", ...page }, listing, plant, index, listed, others);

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
  // From break-in round 19.
  test.each([["Type", "Wallpaper"], ["Type:", "Area Rug"], ["Category", "Home Decor"], ["Material", "Wood"], ["Material: Polyester and iron wire"], ["Wallpaper, 2 rolls"], ["Fertilizer spikes, pack of 12"], ["Dried leaves, 1 oz bag"], ["Digital download, no physical item is sent"],
    ["This hand-poured candle smells of autumn leaves and burns for about forty hours on a table."], ["This is not a plant."], ["Silk leaves on a wire trunk"], ["Silk red maple with 400 leaves"], ["It isn't a real plant."], ["Leaves are made of plastic"],
    ["This is a sugar maple."], ["Your silver maple ships in a 3 gallon pot."], ["Common Name: Silver Maple"], ["Silver Maple"], ["Plant", "Katsura"], [`${"Bright fall color for a small yard. ".repeat(12)}You will receive one Norway maple in a 3 gallon pot.`],
    [`${"Bright fall color for a small yard. ".repeat(12)}This is an artificial plant.`], ["The plant in this listing is a made-up maple (Acer zorbletii)."], ["x".repeat(6_001)]])("doesn't when it says: %s", (...said) => expect(agrees({ said })).toBe(false));
  test.each(["Silver Maple", "Black Maple Tree", "Striped Maple", "Katsura Tree"])("doesn't when a share title or another heading is: %s", (title) => expect(agrees({ titles: [title] })).toBe(false));
  test.each([["Print"], ["Picture shows a mature tree."], ["This is a live tree, not artificial."], ["Sold in a canvas grow bag"], ["The wood is used for furniture, flooring and guitars."], ["Red maple grows faster than sugar maple and is easier to place in a small yard."], ["Material: Live plant"], ["Type", "Shade tree"], ["Plant", "Red maple"]])(
    "still agrees when it says: %s", (...said) => expect(agrees({ said })).toBe(true));
  test("the page's data says what kind of product it is", () => {
    expect(dataKinds(['{"@type":"Product","name":"Red Maple Acer Tree","category":"Wallpaper"}'])).toEqual(["Category: Wallpaper"]);
    expect(agrees({ said: ["Category: Wallpaper"] })).toBe(false);
    expect(dataKinds(["not json", "{}"])).toEqual([]);
  });
});
