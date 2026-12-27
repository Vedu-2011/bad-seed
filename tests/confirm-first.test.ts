/**
 * Ask before answering (lib/confirm.ts): a shop title or a pasted line never gets a verdict by itself, on the site or on the page card.
 * The checks look at what a shopper sees, so they fail if any list words, chip, "Fix my cart" or report draft shows before a yes.
 */
import fs from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import Result from "../app/result/page";
import { SAMPLE_GARDEN } from "../app/home-data";
import { checkList } from "../lib/check";
import { listItems } from "../lib/clean";
import { NEXT_BEST, NO, ONE_OF_THESE, PICK_AGAIN, QUESTION, SCIENTIFIC_NOTE, YES, closestPlants, readName, saidYes, scientificIn, undoFor, verdictOnceConfirmed, yesFor } from "../lib/confirm";
import { loadBundle, loadIndex, loadSwaps } from "../lib/data";
import { DEMO_PLANTS } from "../lib/demo-shop";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, nameCheckFor, nameOnlyFor, type NameOnly } from "../lib/match";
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

  it("no listed plant's everyday name is answered, in the state that lists it", () => {
    const seen = new Set<string>();
    for (const e of bundle.entries) {
      if (e.state === "US" || seen.has(e.usda_symbol)) continue;
      seen.add(e.usda_symbol);
      const common = index.bySymbol.get(e.usda_symbol)?.common_names[0];
      if (!common || scientificIn([common], index).symbols.length) continue; // "alyssum" and friends: one word, never two
      const [it] = checkList(common, e.state).items;
      expect(it.v, `${common} in ${e.state}`).toBeNull();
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

describe("the one exception: the full scientific name is printed", () => {
  it.each([["Hedera helix", "HEHE"], ["Buddleja davidii 3 gal", "BUDA2"], ["Scotch Broom (Cytisus scoparius)", "CYSC4"], ["Acer rubrum - Red Maple", "ACRU"]])("“%s” is answered at once, and says why", async (line, symbol) => {
    const [it] = checkList(line, "OR").items;
    expect(it).toMatchObject({ how: "scientific", checked: { symbol } });
    expect(it.v!.usda_symbol).toBe(symbol);
    const seen = text(await page(line, "OR"));
    expect(seen).toContain(SCIENTIFIC_NOTE);
    expect(seen).not.toContain("You said this is");
  });
  it.each([
    "Hedera", "Hedera sp.", "Buddleja 'Black Knight'", "Berberis x mentorensis or Berberis thunbergii", "Hedera helix subsp. canariensis", "Native alternative to Hedera helix",
    "Hedera helix and Vinca minor", "Physocarpus, like Hedera helix",
  ])("“%s” still asks: a genus, a subspecies, a cross, a second plant or a comparison", (line) => {
    for (const it of checkList(line, "OR").items) if (scientificIn([it.text], index).symbols.length !== 1 || !scientificIn([it.text], index).sure) expect(it.v, it.text).toBeNull();
    expect(scientificIn([line], index).sure && scientificIn([line], index).symbols.length === 1).toBe(false);
  });
  it.each([
    ["Phragmites australis v. americanus", "NY"], ["Phragmites australis 'Americanus'", "NY"], ["Phragmites australis (native)", "NY"], ["Phragmites australis sbsp. americanus", "NY"],
    ["Phragmites australis americanus", "NY"], ["Viburnum opulus v. americanum", "OR"], ["Hedera helix ×canariensis", "OR"], ["Hedera helix cv. Baltica", "OR"], ["Hedera helix [canariensis]", "OR"],
    ...["silk garland", "plastic vine", "control spray", "remover", "mimic", "print", "'Glacier'"].map((w) => [`Hedera helix ${w}`, "OR"]),
  ])("“%s” in %s asks: a word I can't explain may make it another plant, or no plant", async (line, state) => {
    for (const it of checkList(line, state).items) expect(it.v, it.text).toBeNull();
    for (const c of cards(await page(line, state))) expect(text(c)).not.toMatch(ANSWER);
  });
  it("no word of a subspecies or variety I know gets through, for any listed species, however it is written", () => {
    let tried = 0;
    for (const t of index.bySymbol.values()) {
      const [, species, kin] = /^([A-Z][a-z]+ [a-z-]+) (?:subsp\.|ssp\.|var\.|f\.) ([a-z-]+)$/.exec(t.accepted_name) ?? [];
      if (!species) continue;
      tried++;
      for (const line of [`${species} ${kin}`, `${species} v. ${kin}`, `${species} '${kin}'`, `${species} (${kin})`]) {
        const got = scientificIn([line], index);
        // The species' own name again ("Vinca minor var. minor") is still that species, unless the lists keep the two apart.
        expect(got.sure && got.symbols[0] !== t.usda_symbol, line).toBe(false);
      }
    }
    expect(tried).toBeGreaterThan(20);
  });
  it("a comma, a new line or any other mark before the subspecies hides nothing, for any species I know", () => {
    let tried = 0;
    const check = nameCheckFor(index);
    for (const t of index.bySymbol.values()) {
      const [, species, rank, kin] = /^([A-Z][a-z]+ [a-z-]+) (subsp\.|ssp\.|var\.|f\.) ([a-z-]+)$/.exec(t.accepted_name) ?? [];
      if (!species || species.endsWith(` ${kin}`)) continue;
      tried++;
      for (const mark of [", ", "; ", " - ", " / ", " + ", " and ", " & ", " | ", ": ", "\n"]) {
        const line = `${species}${mark}${rank} ${kin}`;
        // checkList answers an item only when its own words and its whole typed line are both sure; the cases below go through the page's own function.
        for (const it of listItems(line, 50, check)) {
          const [own, whole] = [scientificIn([it.text], index), scientificIn([it.line], index)];
          expect(own.sure && whole.sure && own.symbols[0] !== t.usda_symbol, line).toBe(false);
        }
      }
    }
    expect(tried).toBeGreaterThan(20);
  });
  const PHAU = "Phragmites australis", HEHE = "Hedera helix";
  const shopCard = (title: string) => {
    const s = { jsonLd: [], ogTitle: title, h1: title };
    return readName(verdictFor(readPage(s, index)!.name, "NY", bundle, index), index, printedNames(s)).kind;
  };
  it.each([
    // the rest of the line, after a comma or on the next line
    `${PHAU}, subsp. americanus`, `${PHAU}, native`, `${PHAU}, 'Americanus'`, `${PHAU}\n'Americanus'`, `${PHAU}\n\n(native)`, `${HEHE}, silk`, `Artificial, ${HEHE}`, `Alternative to, ${HEHE}`,
    `${HEHE}, Vinca minor`, `${PHAU} <subsp. americanus>`,
    // other alphabets and signs
    `${PHAU} американский`, `не ${HEHE}`, `${HEHE} 仿真`, `≠ ${HEHE}`, `🚫 ${HEHE}`, `${HEHE} é`, `${HEHE}?`,
    // varieties named with a number or a shop word, and goods
    "Cynodon dactylon '419'", "Cynodon dactylon 419", `${HEHE} 'Tree'`, `${HEHE} "One"`, `${HEHE} ‘Live’`, `${HEHE} plant label`, `${HEHE} trellis`, `${HEHE} seed tray`,
  ])("“%s” asks, in the paste box and on a shop page", (line) => {
    for (const it of checkList(line, "NY").items) expect(it.v, it.text).toBeNull();
    expect(shopCard(line)).not.toBe("scientific");
  });
  it.each([`${HEHE}, 3 gal, $12.99`, `1. ${HEHE}`, `<b>${HEHE}</b>`, `${HEHE} 12" pot`, `"${HEHE}"`, `${HEHE}\t2\t$12.99`, `${HEHE}\nVinca minor`])("“%s” still answers: sizes, prices, counts and copied tags explain themselves", (line) => {
    for (const it of checkList(line, "NY").items) expect(it, it.text).toMatchObject({ how: "scientific" });
  });
  it("asks when the page's share title names another plant than its product data", () => {
    const s = { jsonLd: [JSON.stringify({ "@type": "Product", name: "Hedera helix 4 in pot" })], ogTitle: "Boston Fern 6 in pot", h1: null };
    expect(readName(verdictFor(readPage(s, index)!.name, "OR", bundle, index), index, printedNames(s)).kind).toBe("ask");
  });
  it("a yes doesn't carry over to a line that differs only by an accent", () => {
    expect(saidYes([yesFor("çrable", "ACRU")], "érable", index)).toBeNull();
    expect(saidYes([yesFor("érable", "ACRU")], "e\u0301rable", index)?.symbol).toBe("ACRU"); // the same letter, stored two ways
  });
  it("still answers with only the plant's own names and shop words around it", () => {
    for (const line of ["Hedera helix, English ivy, 4 inch pot", "English Ivy Vine (Hedera helix) 3 plants", "Hedera helix seeds"]) expect(scientificIn([line], index), line).toEqual({ symbols: ["HEHE"], sure: true });
  });
  it("asks when the heading a shopper sees is another plant than the page's hidden name", () => {
    const at = (h1: string, name: string) => {
      const s = { jsonLd: [JSON.stringify({ "@type": "Product", name })], ogTitle: null, h1 };
      return readName(verdictFor(readPage(s, index)!.name, "OR", bundle, index), index, printedNames(s)).kind;
    };
    expect(at("Hedera helix 4 in pot", "Hedera helix 4 in pot")).toBe("scientific");
    expect(at("English Ivy", "Hedera helix 4 in pot")).toBe("scientific");
    expect(at("Boston Fern 6 in pot", "Hedera helix 4 in pot")).toBe("ask");
    expect(at("Vinca minor", "Hedera helix 4 in pot")).toBe("ask");
  });
  it("“Not this plant?” works on it too: the line is a question until there is a yes, also after the page is loaded again", async () => {
    const line = "Hedera helix", html = await page(line, "OR"), undo = undoFor(line);
    expect(text(html)).toContain(PICK_AGAIN);
    expect(html).toContain(`value="${undo}"`);
    const back = await page(line, "OR", [undo]);
    expect(text(cards(back)[0]!)).toContain(QUESTION);
    expect(text(cards(back)[0]!)).not.toMatch(ANSWER);
    expect(back.match(/<form id="say-yes".*?<\/form>/s)![0]).toContain(undo);
    expect(checkList(line, "OR", undefined, [undo, yesFor(line, "HEHE")]).items[0]).toMatchObject({ how: "yes", checked: { symbol: "HEHE" } });
  });
  it("counts a name on the page's own label, but not when the title and the label name two plants", () => {
    const read = (name: string, texts: string[]) => readName(verdictFor(name, "OR", bundle, index), index, texts).kind;
    expect(read("English ivy", ["English ivy"])).toBe("ask");
    expect(read("English ivy", ["English ivy", "Hedera helix"])).toBe("scientific");
    expect(read("English ivy", ["English ivy", "Vinca minor"])).toBe("ask");
    expect(read("Hedera helix", ["Hedera helix", "Vinca minor"])).toBe("ask");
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

  it("“Not this plant?” takes back an answer from a printed scientific name, and a new state still asks", async () => {
    const body = await shop("Hedera helix 4 in pot", "OR");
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

  it("answers at once only for a printed scientific name", async () => {
    const body = await shop("Scotch Broom (Cytisus scoparius) 1 Gal.");
    expect(body.all()).toContain(SCIENTIFIC_NOTE);
    expect(body.all()).toMatch(ANSWER);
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
