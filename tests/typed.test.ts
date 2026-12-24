import { describe, expect, it } from "vitest";
import { checkList, MAX_LINES } from "../lib/check";
import { replaceItem } from "../lib/clean";
import { loadBundle, loadIndex } from "../lib/data";
import { matchName, nameCheckFor } from "../lib/match";
import { fitsInLink, isCartRow, isSentence, linkFor, MAX_LINK_LIST, pastedLines } from "../lib/typed";
import { verdictFor } from "../lib/verdict";

const check = (text: string, state = "CA") => checkList(text, state).items.map(({ v }) => v);
const typed = (text: string, state = "CA") => check(text, state).map((v) => v.input_text);
const plants = (text: string, state = "CA") => check(text, state).map((v) => v.name);
const allNames = [...loadIndex().bySymbol.values()].flatMap((t) => [...t.common_names, ...t.synonyms, t.accepted_name]);

// The release candidate try-out, Dec 24: what a judge may type or paste into the list box.
describe("a pasted cart or list keeps only the plants", () => {
  it("reads names copied with their web tags", () => {
    expect(typed("<b>English ivy</b>\n<li class=\"item\">Scotch broom</li>\n<br/>")).toEqual(["English ivy", "Scotch broom"]);
    expect(typed("<script>alert(1)</script>")).toEqual(["alert"]);
  });
  it("reads a cart with prices, counts and a total", () => {
    const cart = "Scotch Broom 1 gal - $12.99\nEnglish Ivy, 4 in pot, $5.49\n2x Pampas Grass $18\n3 Tree of Heaven @ $25.00 each\nSubtotal (4 items): $61.48\nShipping: $9.00\nTotal: $70.48";
    expect(typed(cart)).toEqual(["Scotch Broom", "English Ivy", "Pampas Grass", "Tree of Heaven"]);
    expect(check(cart).every((v) => v.usda_symbol)).toBe(true);
  });

  it("drops a spreadsheet's header row", () => {
    expect(typed("name,qty,price\nEnglish ivy,2,4.00\nScotch broom,1,9.00")).toEqual(["English ivy", "Scotch broom"]);
  });

  it("no plant name in the data is mistaken for a cart row or a question", () => {
    expect(allNames.filter((n) => isCartRow(n) || isSentence(n))).toEqual([]);
  });

  it.each([["– Scotch broom", "Scotch broom"], ["🌿 English ivy 🌿", "English ivy"], ["1. Pampas grass", "Pampas grass"], ["[ ] French broom", "French broom"], ["2) French broom", "French broom"], ["Scotch broom!!!", "Scotch broom"]])("reads %s as %s", (line, name) => {
    expect(typed(line)).toEqual([name]);
    expect(check(line)[0].usda_symbol).toBeTruthy();
  });

  it("a line with no letters is not a plant", () => {
    expect(checkList("!!!\n🌿\n12345\n$$$", "CA").total).toBe(0);
  });

  it("keeps a cultivar's quotes and a hybrid's sign", () => {
    expect(typed("Buddleja davidii 'Black Knight'")).toEqual(["Buddleja davidii 'Black Knight'"]);
    expect(typed("×Cuprocyparis leylandii")).toEqual(["×Cuprocyparis leylandii"]);
  });

  it("swaps the right line when a header and a total are left out", () => {
    const nameCheck = nameCheckFor(loadIndex());
    expect(replaceItem("name,qty,price\nivy\nrose\nTotal: $4", 1, "Multiflora rose", nameCheck)).toBe("name,qty,price\nivy\nMultiflora rose\nTotal: $4");
  });
});

describe("small words in front of a name are not a variety", () => {
  it.each([["a scotch broom", "Cytisus scoparius"], ["the english ivy", "Hedera helix"], ["some kudzu", "Pueraria montana"], ["my Scotch broom", "Cytisus scoparius"]])("%s is %s", (line, name) => {
    const [v] = check(line);
    expect(v.name.startsWith(name)).toBe(true);
    expect(v.reason).not.toContain("variety name");
  });

  it("a name that starts with one keeps it", () => {
    expect(typed("The Cedars manzanita")).toEqual(["The Cedars manzanita"]);
    expect(check("The Cedars manzanita")[0].usda_symbol).toBeTruthy();
  });
});

describe("several plants on one line", () => {
  it.each([
    ["English ivy and scotch broom", ["English ivy", "scotch broom"]],
    ["English ivy & Scotch broom", ["English ivy", "Scotch broom"]],
    ["English ivy / scotch broom", ["English ivy", "scotch broom"]],
    ["English ivy; scotch broom; lavender", ["English ivy", "scotch broom", "lavender"]],
    ["English ivy, scotch broom, and kudzu", ["English ivy", "scotch broom", "kudzu"]],
    ["Kudzu, English ivy and scotch broom", ["Kudzu", "English ivy", "scotch broom"]],
  ])("%s", (line, names) => expect(typed(line)).toEqual(names));

  it.each([
    "Burning bush / Euonymus alatus", // one plant, both its names
    "Burning bush / Euonymus atropurpureus", // the two names disagree, so it asks
    "Barberry / Berberis thunbergii",
    "Scotch broom and weed killer",
    "Hydrilla and water thyme", // a name a list prints whole
    "Yellow and purple loosestrife",
    "Japanese barberry; Berberis thunbergii; 3 gal",
  ])("%s stays one line", (line) => expect(check(line)).toHaveLength(1));

  it("never splits a name the data has", () => {
    const nameCheck = nameCheckFor(loadIndex());
    const joined = allNames.filter((n) => /[;/&+]|\band\b/i.test(n) && !n.includes(","));
    expect(joined.length).toBeGreaterThan(30);
    expect(joined.filter((n) => matchName(n, loadIndex()).usda_symbol && checkList(n, "CA", nameCheck).total > 1)).toEqual([]);
  });
});

describe("a dead end says what to type next", () => {
  it.each([["Is english ivy banned in California?", "english ivy"], ["can I plant kudzu", "kudzu"], ["I want to buy a scotch broom for my backyard next to the fence, is it illegal?", "scotch broom"], ["is this scotch broom", "scotch broom"]])("%s → offers %s, and never answers by itself", (line, name) => {
    const all = check(line);
    expect(all).toHaveLength(1);
    expect(all[0].rung).toBe("CT");
    expect(all[0].suggestion?.toLowerCase()).toBe(name);
    expect(all[0].reason).toContain("one plant name per line");
  });

  it("a question about two plants offers both", () => {
    const [v] = check("Can I buy English ivy or scotch broom here?");
    expect(v.rung).toBe("CT");
    expect(v.split).toEqual(["English ivy", "scotch broom"]);
  });

  it("a web link says links aren't read", () => {
    const [v] = check("https://example.com/products/english-ivy,2");
    expect(v.rung).toBe("CT");
    expect(v.reason).toMatch(/can't open links/);
  });

  it("another language, or a name I don't have, says to try the English or Latin name", () => {
    for (const line of ["hiedra inglesa", "genêt à balais", "葛藤", "asdfghjkl"]) {
      const [v] = check(line);
      expect(v.rung).toBe("CT");
      expect(v.reason).toContain("English or Latin name");
    }
  });

  it("a plural offers the plant", () => {
    expect(check("English ivies")[0].suggestion).toBe("English ivy");
    expect(check("Pampas grasses")[0].suggestion?.toLowerCase()).toMatch(/^pampas ?grass$/);
  });

  it.each(["weed", "price"])("%s is not a typo of a plant", (word) => {
    expect(matchName(word, loadIndex()).suggestion).toBeUndefined();
  });

  it("still catches real typos", () => {
    expect(matchName("kudsu", loadIndex()).suggestion?.toLowerCase()).toBe("kudzu");
    expect(matchName("scoth broom", loadIndex()).suggestion?.toLowerCase()).toBe("scotch broom");
  });
});

describe("a word that covers many plants asks for the full name", () => {
  it("offers the ones this state lists, with their own answers", () => {
    const [v] = check("rose", "PA");
    expect(v.rung).toBe("CT");
    expect(v.usda_symbol).toBeNull();
    expect(v.reason).toContain("“rose” can mean many plants");
    expect(v.candidates!.map((c) => c.name)).toContain("Rosa multiflora");
  });

  it.each(["ivy", "bamboo", "roses", "maple tree", "Hedera"])("%s", (word) => {
    const [v] = check(word, "OR");
    expect(v.rung).toBe("CT");
    expect(v.reason).toContain("full name");
  });

  it("every plant offered is on a list in that state, and its link gives the same plant", () => {
    const bundle = loadBundle();
    for (const word of ["rose", "ivy", "bamboo", "pine", "grass", "mint", "Hedera"]) for (const state of ["CA", "OR", "PA", "NY", "FL", "TX"]) {
      for (const c of check(word, state)[0].candidates ?? []) {
        const v = verdictFor(c.query ?? c.name, state, bundle, loadIndex());
        expect([v.usda_symbol, v.rung === "NL" || v.rung === "CT"], `${word} ${state} ${c.query}`).toEqual([c.symbol, false]);
      }
    }
  });

  it("apple is the apple people grow", () => expect(plants("apple")).toEqual(["Malus pumila"]));
});

describe("a very long list still opens", () => {
  const long = Array.from({ length: 500 }, (_, i) => `Scotch Broom number ${i} 1 gal - $12.99`).join("\r\n");
  it("the link carries the first lines and says how many were pasted", () => {
    const url = new URL(linkFor("CA", long), "https://example.com");
    expect(url.pathname).toBe("/result");
    expect(url.search.length).toBeLessThan(MAX_LINK_LIST + 100);
    expect(url.searchParams.get("pasted")).toBe("500");
    expect(url.searchParams.get("list")!.split("\n").length).toBeGreaterThanOrEqual(MAX_LINES);
  });
  it("a normal list is sent as it is", () => {
    expect(fitsInLink("Scotch broom\nEnglish ivy")).toBe(true);
    expect(fitsInLink(long)).toBe(false);
  });
});

describe("the count of a list that was too long to send whole", () => {
  it.each([["500", 200, 500], ["200", 200, null], ["3", 200, null], ["-5", 1, null], ["5e9", 1, null], ["<b>", 1, null], [undefined, 1, null], [["9", "9"], 1, null]])("%s lines, %s arrived → %s", (param, arrived, wanted) => {
    expect(pastedLines(param, arrived)).toBe(wanted);
  });
  it("a cut list says how many lines there were, and what is sent always fits", () => {
    const list = Array.from({ length: 500 }, (_, i) => `Scotch broom ${i} gal - $12.99`).join("\n");
    const sent = new URL(linkFor("CA", list), "http://x").searchParams;
    expect(pastedLines(sent.get("pasted"), sent.get("list")!.split("\n").length)).toBe(500);
    expect(fitsInLink(sent.get("list")!)).toBe(true);
    expect(checkList(sent.get("list")!, "CA").items.length).toBe(50);
  });
});

// The first box on the home page is one line, so the browser puts a pasted list on one line with spaces.
describe("a list that lost its line breaks", () => {
  it("offers to check it as several plants, and still answers nothing by itself", () => {
    const [v] = check("Scotch broom English ivy Pampas grass");
    expect(v.rung).toBe("CT");
    expect(v.split).toEqual(["Scotch broom", "English ivy", "Pampas grass"]);
    expect(v.reason).toContain("“Scotch broom”, “English ivy” and “Pampas grass”");
    expect(plants(v.split!.join("\n"))).toEqual(["Cytisus scoparius", "Hedera helix", "Cortaderia selloana"]);
  });
  it("only when every word belongs to a name", () => {
    for (const t of ["Scotch broom xyz English ivy", "pretty English ivy", "scoth broom", "olive lily"]) expect([t, check(t)[0].split]).toEqual([t, undefined]);
  });
  it("shows at most the first names of a long one, but offers them all", () => {
    const names = ["Scotch broom", "English ivy", "Pampas grass", "Tree of heaven", "Japanese knotweed", "Kudzu"];
    expect(check(names.join(" "))[0].split).toEqual(names);
  });
});
