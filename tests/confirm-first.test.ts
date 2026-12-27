/**
 * Ask before answering (lib/confirm.ts): a shop title or a pasted line never gets a verdict by itself, on the site or on the page card.
 * There is no exception: a printed scientific name asks too, since a third reader of the app found some that answered for another plant.
 * The checks look at what a shopper sees, so they fail if any list words, chip, "Fix my cart" or report draft shows before a yes.
 */
import fs from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import Result from "../app/result/page";
import { SAMPLE_GARDEN } from "../app/home-data";
import { checkList } from "../lib/check";
import { NEXT_BEST, NO, ONE_OF_THESE, PICK_AGAIN, QUESTION, YES, closestPlants, printedIn, readName, saidYes, undoFor, verdictOnceConfirmed, yesFor } from "../lib/confirm";
import { loadBundle, loadIndex, loadSwaps } from "../lib/data";
import { DEMO_PLANTS } from "../lib/demo-shop";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, nameOnlyFor, type NameOnly } from "../lib/match";
import { printedNames, readPage } from "../lib/pagename";
import { findPlants } from "../lib/pick";
import { DataBundle } from "../lib/schema";
import { verdictFor } from "../lib/verdict";
import { ANSWER, cards, focus, shop, text, type Node } from "./shop-page";

const bundle = loadBundle(), index = loadIndex();
const page = async (list: string, state = "CA", ok: string[] = []) => renderToStaticMarkup(await Result({ searchParams: Promise.resolve({ state, list, ok }) }));

/** Common names people and shops use, on purpose without a full scientific name. Each is listed, or "not listed", somewhere. */
const TITLES = [
  ...DEMO_PLANTS.map((p) => p.name), ...SAMPLE_GARDEN.split("\n"), "Kudzu", "Ivy", "Rose Glow Japanese Barberry 3 Gal", "Callery Pear 'Bradford'", "Burning Bush Tree", "Red Maple", "Periwinkle",
  "Barberry", "Hedera", "Buddleja 'Black Knight'", "Midnight Sparkle", "https://shop.example/p/english-ivy", "I would like an English ivy please", "Burning bush, Kudzu", "Yellow Flag Iris", "Purple Loosestrife Plug",
];

describe("on the site, a line gets no answer before a yes", () => {
  it.each(["CA", "NY", "OR", "PA", "AZ"])("not one word of a verdict for any of these titles in %s", async (state) => {
    const r = checkList(TITLES.join("\n"), state);
    expect(r.items.length).toBeGreaterThanOrEqual(TITLES.length);
    for (const it of r.items) {
      expect(it.v, it.text).toBeNull();
      expect(JSON.stringify(it.reading), it.text).not.toMatch(ANSWER);
    }
    const html = await page(TITLES.join("\n"), state);
    expect(cards(html)).toHaveLength(r.items.length);
    for (const c of cards(html)) expect(text(c)).not.toMatch(ANSWER);
    expect(text(html)).not.toMatch(/Fix my cart|Report this/);
  });

  it("no listed plant's everyday or scientific name is answered, in the state that lists it", () => {
    const seen = new Set<string>();
    for (const e of bundle.entries) {
      if (e.state === "US" || seen.has(e.usda_symbol)) continue;
      seen.add(e.usda_symbol);
      const t = index.bySymbol.get(e.usda_symbol);
      for (const name of [t?.common_names[0], t?.accepted_name]) if (name) for (const it of checkList(name, e.state).items) expect(it.v, `${name} in ${e.state}`).toBeNull();
    }
    expect(seen.size).toBeGreaterThan(500);
  }, 60_000);

  it("the check would catch an answer: it sees one as soon as there is a yes", async () => {
    const html = await page("Scotch broom", "CA", [yesFor("Scotch broom", "CYSC4")]);
    expect(text(cards(html)[0]!)).toMatch(ANSWER);
    const clean = await page("Red maple", "CA", [yesFor("Red maple", "ACRU")]);
    expect(text(cards(clean)[0]!)).toMatch(ANSWER);
  });
});

describe("the question", () => {
  it("names the best match both ways, with a yes and a way to pick another", async () => {
    const html = await page("Scotch Broom 1 Gal.");
    const seen = text(html);
    for (const words of [QUESTION, "Scotch broom", "Cytisus scoparius", YES, NO, "Type the plant's name"]) expect(seen).toContain(words);
    expect(html).toContain(`value="${yesFor("Scotch Broom 1 Gal.", "CYSC4")}"`);
    const [it] = checkList("Butterfly Bush #2 container", "OR").items;
    if (it.reading?.kind !== "ask") throw new Error("no question");
    expect(it.reading.best.name).toBe("Buddleja davidii");
    expect(it.reading.others.length).toBeGreaterThan(0);
    expect(it.reading.others.length).toBeLessThanOrEqual(NEXT_BEST);
    expect(it.reading.others.map((o) => o.symbol)).not.toContain("BUDA2");
  });
  it("with no match, can't tell and shows the name box", async () => {
    const seen = text(await page("zzqq"));
    expect(seen).toContain("Can't tell");
    expect(seen).toContain("Type the plant's name");
    expect(seen).not.toContain(QUESTION);
    expect(seen).not.toContain(ONE_OF_THESE);
  });
  it("a name several plants share offers them and leans on none", async () => {
    const [it] = checkList("Ivy", "OR").items;
    expect(it.reading).toMatchObject({ kind: "cant", picker: true });
    expect(text(await page("Ivy", "OR"))).toContain(ONE_OF_THESE);
  });
  it("a list's own note inside a common name never shows before a yes, or while typing in the name box", async () => {
    const noted = [...index.bySymbol.values()].flatMap((t) => t.common_names.filter((c) => /noxious|exotics|\(except/i.test(c)).map((c) => [t, c] as const));
    expect(noted.length).toBeGreaterThan(5);
    for (const [, c] of noted) {
      for (const line of [c, c.replace(/\s*\(.*/, "")]) {
        const { items } = checkList(line, "CA");
        expect(JSON.stringify(items.flatMap((it) => (it.reading ? [it.reading.kind === "ask" ? [it.reading.best, it.reading.others] : it.reading.options] : []))), line).not.toMatch(/noxious|exotics|except/i);
        expect(JSON.stringify(findPlants(line, index).options), line).not.toMatch(/noxious|exotics|except/i);
      }
    }
    expect(text(await page("Woolyleaf Bursage", "CA"))).not.toMatch(/noxious/i);
  });
  it("never suggests a whole genus, the same plant twice, or more than it says", () => {
    for (const t of TITLES) {
      const got = closestPlants(t, index);
      expect(got.length).toBeLessThanOrEqual(NEXT_BEST);
      expect(new Set(got.map((o) => o.symbol)).size).toBe(got.length);
      for (const o of got) expect(o.name, t).toContain(" ");
    }
  });
});

describe("after a yes", () => {
  it("the answer is the plant's own, and the card says which plant and who said so", async () => {
    for (const [line, symbol, state] of [["Scotch broom", "CYSC4", "CA"], ["Burning bush", "EUAL13", "PA"], ["Midnight Sparkle", "HEHE", "OR"], ["Red maple", "ACRU", "NY"]] as [string, string, string][]) {
      const [it] = checkList(line, state, undefined, [yesFor(line, symbol)]).items;
      const own = verdictFor(index.bySymbol.get(symbol)!.accepted_name, state, bundle, index);
      expect(it.v, line).toMatchObject({ usda_symbol: symbol, rung: own.rung, input_text: line });
      expect(it.v!.entries, line).toEqual(own.entries);
      const seen = text(await page(line, state, [yesFor(line, symbol)]));
      expect(seen).toContain("You said this is ");
      expect(seen).toContain(own.name);
      expect(seen).toContain(PICK_AGAIN);
    }
  });
  it("saying yes to the best match gives what the matcher found, variety and all", () => {
    for (const line of ["Burning bush 'Fire Ball'", "Barberry 'Crimson Pygmy' Japanese", "Buddleja davidii 'Black Knight'", "Chinese privet 'Sunshine'"]) for (const state of ["PA", "NJ", "OR", "FL", "NY"]) {
      const own = verdictFor(line, state, bundle, index);
      if (own.usda_symbol) expect(verdictOnceConfirmed(line, { symbol: own.usda_symbol, name: own.name }, state, bundle, index), `${line} ${state}`).toEqual(own);
    }
  });
  it("a yes counts only for the words it was said about", () => {
    const yes = yesFor("Scotch broom", "CYSC4");
    expect(saidYes([yes], "scotch  BROOM", index)?.symbol).toBe("CYSC4");
    for (const other of ["Scotch pine", "Broom", "Scotch broom vine"]) expect(saidYes([yes], other, index), other).toBeNull();
    expect(saidYes([yes, undoFor("Scotch broom")], "Scotch broom", index)).toBeNull();
    expect(saidYes([yes, yesFor("Scotch broom", "GENIS")], "Scotch broom", index)?.symbol).toBe("GENIS");
    for (const junk of ["", ".", "CYSC4", "ZZZZ99." + yes.split(".")[1], "__proto__." + yes.split(".")[1], "<b>.x"]) expect(saidYes([junk], "Scotch broom", index), junk).toBeNull();
  });
  it("two lines in another alphabet are two lines, so one yes never answers both", () => {
    const lines = ["常春藤", "玫瑰", "🌹", "玫瑰 rose", "常春藤 rose"];
    for (const one of lines) for (const two of lines) expect(!!saidYes([yesFor(one, "HEHE")], two, index), `${one} ${two}`).toBe(one === two);
  });
  it("one yes answers one line, and the page keeps it when another line is answered", async () => {
    const html = await page("Scotch broom\nEnglish ivy", "OR", [yesFor("Scotch broom", "CYSC4"), "junk"]);
    const [a, b] = cards(html);
    expect(text(a!)).toMatch(ANSWER);
    expect(text(b!)).toContain(QUESTION);
    expect(text(b!)).not.toMatch(ANSWER);
    const form = html.match(/<form id="say-yes".*?<\/form>/s)![0];
    expect(form).toContain(yesFor("Scotch broom", "CYSC4"));
    expect(form).not.toContain("junk");
  });
  it("a yes is answered for the state the menu shows: the menu is in the yes form, and it is the only state sent", async () => {
    const html = await page("Burning bush", "CA");
    expect(html.match(/<form /g)).toHaveLength(1);
    const form = html.match(/<form id="say-yes".*?<\/form>/s)![0];
    expect(form.match(/name="state"/g)).toHaveLength(1);
    expect(form).toMatch(/<select[^>]* name="state"/);
    expect(form).toMatch(/<option value="CA" selected=""/);
    expect(text(cards(await page("Burning bush", "OH", [yesFor("Burning bush", "EUAL13")]))[0]!)).toContain("Ohio");
  });
});

describe("Fix my cart and the report act on confirmed plants only", () => {
  it("an unconfirmed plant stays as typed and is not counted", () => {
    const list = "Scotch broom\nEnglish ivy";
    const none = checkList(list, "OR");
    expect(none.cart.changed).toBe(0);
    expect(none.cart.text).toBe(list);
    const one = checkList(list, "OR", undefined, [yesFor("Scotch broom", "CYSC4")]);
    expect(one.cart.changed).toBe(1);
    expect(one.cart.lines.map((l) => l.action)).toEqual(["swap", "check"]);
    expect(one.cart.text.split("\n")[1]).toBe("English ivy");
    expect(one.items.map((it) => !!(it.v && it.draft))).toEqual([true, false]);
  });
});

/** Real plant names a reviewer typed that were once answered at once, for the plant on the right. USDA files each as an old name of that one. */
const OLD_NAMES = [
  ["Melaleuca leucadendra", "FL", "Melaleuca quinquenervia"], ["Hedera canariensis", "OR", "Hedera helix subsp. canariensis"], ["Algerian Ivy (Hedera canariensis) 1 gallon", "OR", "Hedera helix subsp. canariensis"],
  ["Datura metel", "CA", "Datura inoxia"], ["Crataegus oxyacantha", "WA", "Crataegus monogyna"], ["Jasminum azoricum", "FL", "Jasminum fluminense"], ["Ficus nitida", "FL", "Ficus benjamina"],
] as const;
const PRINTED = ["Hedera helix", "Buddleja davidii 3 gal", "Scotch Broom (Cytisus scoparius)", "Acer rubrum - Red Maple", "Hedera helix, 3 gal, $12.99", '"Hedera helix"', "Hedera helix 4 in pot"];
const HARD = [
  "Foxtail Fern Asparagus densiflorus", "Purple Fountain Grass Pennisetum setaceum", "Fennel Foeniculum vulgare bulb", "Secale montanum", "Phragmites australis v. americanus", "Phragmites australis, subsp. americanus",
  "Phragmites australis\n'Americanus'", "Hedera helix subsp. canariensis", "Native alternative to Hedera helix", "Hedera helix pot liner", "Hedera helix silk garland", "≠ Hedera helix", "Hedera helix and Vinca minor", "Cynodon dactylon 419",
];

describe("a printed scientific name asks too", () => {
  it.each([...OLD_NAMES.map(([line, state]) => [line, state]), ...PRINTED.map((line) => [line, "OR"]), ...HARD.map((line) => [line, "NY"])])("“%s” in %s gets a question, not an answer", async (line, state) => {
    const { items } = checkList(line, state);
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) expect(it.v, it.text).toBeNull();
    const html = await page(line, state);
    for (const c of cards(html)) expect(text(c)).not.toMatch(ANSWER);
    expect(text(html)).not.toMatch(/Fix my cart|Report this/);
  });
  it.each(OLD_NAMES)("“%s” in %s: the question names the plant it would check, %s, so a shopper can say no", (line, state, name) => {
    const [it] = checkList(line, state).items;
    expect(it.reading).toMatchObject({ kind: "ask", best: { name } });
  });
  it.each(PRINTED)("“%s” asks about the plant it prints", (line) => {
    const [it] = checkList(line, "OR").items;
    expect(it.reading?.kind === "ask" && [it.reading.best.symbol]).toEqual(printedIn([line], index));
  });
  it("a yes answers it, “Not this plant?” makes it a question again, and the next yes counts", async () => {
    const line = "Hedera helix", yes = yesFor(line, "HEHE"), undo = undoFor(line);
    const html = await page(line, "OR", [yes]);
    expect(text(cards(html)[0]!)).toMatch(ANSWER);
    expect(text(html)).toContain("You said this is English ivy (Hedera helix).");
    expect(html).toContain(`value="${undo}"`);
    const back = await page(line, "OR", [yes, undo]);
    expect(text(cards(back)[0]!)).toContain(QUESTION);
    expect(text(cards(back)[0]!)).not.toMatch(ANSWER);
    expect(back.match(/<form id="say-yes".*?<\/form>/s)![0]).not.toContain('name="ok"');
    expect(checkList(line, "OR", undefined, [yes, undo, yes]).items[0]).toMatchObject({ checked: { symbol: "HEHE" } });
  });
  it("a yes doesn't carry over to a line that differs only by an accent", () => {
    expect(saidYes([yesFor("çrable", "ACRU")], "érable", index)).toBeNull();
    expect(saidYes([yesFor("érable", "ACRU")], "e\u0301rable", index)?.symbol).toBe("ACRU"); // the same letter, stored two ways
  });
  it("the name on the page's own label picks the plant in the question, unless the page names two", () => {
    const read = (name: string, texts: string[]) => { const r = readName(verdictFor(name, "OR", bundle, index), index, texts); return r.kind === "ask" ? r.best.symbol : r.kind; };
    expect(read("English ivy", ["English ivy", "Hedera helix"])).toBe("HEHE");
    expect(read("Midnight Sparkle", ["Midnight Sparkle", "Hedera helix"])).toBe("HEHE");
    expect(printedIn(["Hedera helix", "Vinca minor"], index)).toHaveLength(2);
    const s = { jsonLd: [JSON.stringify({ "@type": "Product", name: "Hedera helix 4 in pot" })], ogTitle: "Boston Fern 6 in pot", h1: null };
    expect(readName(verdictFor(readPage(s, index)!.name, "OR", bundle, index), index, printedNames(s)).kind).toBe("ask");
  });
});

// The page card, in a page just big enough to run it: text, attributes, clicks and focus.
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const raw = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const compact = compactBundle({ ...raw, name_only: nameOnlyFor(raw, other) }, loadSwaps());
vi.mock("../extension/bundle.json", () => ({ default: JSON.stringify(compact) }));
const extIndex = indexFor(expandBundle(JSON.stringify(compact)).bundle);

describe("on a shop page, the card gives no answer before a yes", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it.each(TITLES.filter((t) => !t.startsWith("http")).flatMap((t) => [[t, "CA"], [t, "PA"]]))("“%s” in %s", async (title, state) => {
    const body = await shop(title, state);
    expect(body.all()).not.toMatch(ANSWER);
    expect(body.every().filter((n) => n.tagName === "button").map((b) => b.textContent)).not.toEqual(expect.arrayContaining([expect.stringMatching(/Fix my cart|Report/)]));
    expect(body.all()).toMatch(/Is this the plant\?|Can't tell/);
  });

  it("asks, answers after a yes, says who confirmed it, and moves the keyboard to the answer", async () => {
    const body = await shop("Scotch Broom 1 Gal.");
    expect(body.all()).toContain(`${QUESTION}\nScotch broom (Cytisus scoparius)`);
    body.button(YES).click();
    expect(body.kids).toHaveLength(1);
    expect(body.all()).toMatch(ANSWER);
    expect(body.all()).toContain("You said this is Scotch broom (Cytisus scoparius).");
    expect(focus()?.all()).toContain("Scotch broom");
    for (const b of ["Fix my cart", "Report this listing"]) body.button(b);
    body.button(PICK_AGAIN).click();
    expect(body.all()).not.toMatch(ANSWER);
    expect(body.all()).toContain(QUESTION);
  });

  it("“No, pick another” opens the next best plants and the name box, still with no answer, and a pick answers for that plant", async () => {
    const body = await shop("Butterfly Bush #2 container", "OR");
    const no = body.button(NO);
    expect(no.getAttribute("aria-expanded")).toBe("false");
    expect(body.all()).not.toContain("Type the plant's name");
    no.click();
    expect(no.getAttribute("aria-expanded")).toBe("true");
    expect(body.all()).toContain("Type the plant's name");
    expect(body.all()).not.toMatch(ANSWER);
    const rows = body.every().find((n) => n.getAttribute("aria-label") === "Other plants it could be")!.kids;
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(NEXT_BEST);
    const picked = rows[0].every().find((n) => n.tagName === "em")!.textContent;
    rows[0].kids[0].click();
    expect(body.all()).toContain("You said this is ");
    expect(body.all()).toContain(picked);
    expect(body.all()).toMatch(ANSWER);
  });

  it("a name typed in the box is answered without a question", async () => {
    const body = await shop("Midnight Sparkle", "OR");
    expect(body.all()).toContain("Can't tell");
    (body.querySelector("#bad-seed-pick") as Node).value = "Hedera helix";
    body.button("Check this name").click();
    expect(body.all()).toContain("You picked: ");
    expect(body.all()).toMatch(ANSWER);
  });

  it("after a pick, “Not this plant?” on a title it can't tell keeps the keyboard in the card", async () => {
    const body = await shop("Ivy", "OR");
    body.every().find((n) => n.getAttribute("aria-label") === ONE_OF_THESE)!.kids[0].kids[0].click();
    expect(body.all()).toMatch(ANSWER);
    body.button(PICK_AGAIN).click();
    expect(focus()?.all()).toContain("Can't tell");
    expect(body.all()).not.toMatch(ANSWER);
  });

  it("asks for a printed scientific name too, and “Not this plant?” asks again", async () => {
    const body = await shop("Hedera helix 4 in pot", "OR");
    expect(body.all()).toContain(QUESTION);
    expect(body.all()).not.toMatch(ANSWER);
    body.button(YES).click();
    expect(body.all()).toMatch(ANSWER);
    body.button(PICK_AGAIN).click();
    expect(body.all()).toContain(QUESTION);
    expect(body.all()).not.toMatch(ANSWER);
    expect(focus()?.all()).toContain(QUESTION);
    body.button(YES).click();
    expect(body.all()).toContain("You said this is ");
  });

  it("a new state keeps the yes, and asks again when there was none", async () => {
    const body = await shop("Burning Bush", "CA");
    const change = async (s: string) => { const pick = body.querySelector("#bad-seed-state") as Node; pick.value = s; pick.on.change[0]({}); await vi.waitFor(() => expect((body.querySelector("#bad-seed-state") as Node)).not.toBe(pick)); };
    await change("PA");
    expect(body.all()).toContain(QUESTION);
    expect(body.all()).not.toMatch(ANSWER);
    body.button(YES).click();
    expect(body.all()).toMatch(/Pennsylvania/);
    await change("CA");
    expect(body.all()).toContain("You said this is ");
    expect(body.all()).toMatch(/not on any list I have for California/);
  });

  it("on a phone the sheet stays open after a yes", async () => {
    const body = await shop("Scotch Broom", "CA", true);
    body.button("Show more").click();
    body.button(YES).click();
    expect(body.button("Show less").getAttribute("aria-expanded")).toBe("true");
  });

  it.each([...OLD_NAMES.map(([line, state]) => [line, state]), ...PRINTED.map((line) => [line, "OR"]), ...HARD.map((line) => [line, "NY"])])("“%s” in %s gets a question, not an answer", async (title, state) => {
    const body = await shop(title, state);
    expect(body.all()).toMatch(/Is this the plant\?|Can't tell/);
    expect(body.all()).not.toMatch(ANSWER);
  });
});

describe("the site and the card never ask about two different plants (the card carries fewer names, so it may say it can't tell)", () => {
  it.each(TITLES)("“%s”", (title) => {
    for (const it of checkList(title, "OR").items) {
      const card = readName(verdictFor(it.text, "OR", bundle, extIndex), extIndex);
      if (card.kind !== "cant") expect(card.kind === "ask" && it.reading?.kind === "ask" && card.best.symbol === it.reading.best.symbol, it.text).toBe(true);
      if (it.reading?.kind === "ask" && extIndex.byKey.has(it.reading.best.common?.toLowerCase() ?? "")) expect(card.kind, it.text).toBe(/^I would/.test(title) ? "cant" : "ask");
    }
  });
});

describe("nothing on a page can reach an answer nobody asked for", () => {
  const files = ["app", "components"].flatMap((d) => fs.readdirSync(d, { recursive: true, encoding: "utf8" }).map((f) => `${d}/${f}`)).filter((f) => /\.tsx?$/.test(f));
  it("pages never use the matcher's own guess, and only my own samples skip the question", () => {
    const using = (word: string) => files.filter((f) => new RegExp(`\\b${word}\\b`).test(fs.readFileSync(f, "utf8")));
    expect(using("guessFor")).toEqual([]);
    expect(using("checkMine")).toEqual(["app/home-data.ts"]);
  });
  it("the question card has no verdict to show", () => {
    expect(fs.readFileSync("components/verdict/QuestionCard.tsx", "utf8")).not.toMatch(/\.v\b|entries|swaps|draft/);
    expect(fs.readFileSync("extension/src/ask.ts", "utf8")).not.toMatch(/verdictFor|verdictOnceConfirmed|entries|fixCart|reportDraft/);
  });
});
