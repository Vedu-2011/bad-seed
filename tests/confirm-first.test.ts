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
import { NEXT_BEST, NO, ONE_OF_THESE, PICK_AGAIN, QUESTION, SCIENTIFIC_NOTE, YES, closestPlants, readName, saidYes, scientificIn, undoFor, verdictOnceConfirmed, yesFor } from "../lib/confirm";
import { loadBundle, loadIndex, loadSwaps } from "../lib/data";
import { DEMO_PLANTS } from "../lib/demo-shop";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { indexFor, nameOnlyFor, type NameOnly } from "../lib/match";
import { DataBundle } from "../lib/schema";
import { verdictFor } from "../lib/verdict";

const bundle = loadBundle(), index = loadIndex();
/** Words only an answer uses: every chip but "Can't tell", the list rows, the swaps, the cart and the report. */
const ANSWER = /\b(?:on|named on) (?:any|the federal|[A-Z][\w. ]*?['’]s)\b[^.\n]*\blists?\b|not on any list|not listed|banned|illegal|noxious|invasive|allowed|exempt|Source:|Plant one of these|Fix my cart|Report this|Every list that names/i;
const text = (html: string) => html.replace(/<(?:p|h\d|li|article|button|summary|section)\b/g, "\n$&").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const page = async (list: string, state = "CA", ok: string[] = []) => renderToStaticMarkup(await Result({ searchParams: Promise.resolve({ state, list, ok }) }));
const cards = (html: string): string[] => html.match(/<article\b.*?<\/article>/gs) ?? [];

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

class Node {
  id = ""; textContent = ""; value = ""; hidden = false; kids: Node[] = []; up: Node | null = null; attrs: Record<string, string> = {}; style: Record<string, string> = {};
  on: Record<string, ((e: unknown) => void)[]> = {};
  constructor(readonly tagName: string) {}
  setAttribute(k: string, v: string) { this.attrs[k] = v; if (k === "id") this.id = v; }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  addEventListener(k: string, f: (e: unknown) => void) { (this.on[k] ??= []).push(f); }
  append(...n: Node[]) { for (const k of n) { k.up = this; this.kids.push(k); } }
  after(n: Node) { n.up = this.up; this.up!.kids.splice(this.up!.kids.indexOf(this) + 1, 0, n); }
  replaceChildren(...n: Node[]) { this.kids = []; this.append(...n); }
  remove() { if (this.up) this.up.kids = this.up.kids.filter((k) => k !== this); }
  get firstChild() { return this.kids[0] ?? null; }
  get firstElementChild() { return this.kids[0] ?? null; }
  every(): Node[] { return [this, ...this.kids.flatMap((k) => k.every())]; }
  querySelector(q: string) { return this.every().find((n) => n.id === q.slice(1)) ?? null; }
  focus() { focused = this; }
  click() { for (const f of this.on.click ?? []) f({}); }
  /** What a shopper sees: hidden parts are left out. */
  all(): string { return this.hidden ? "" : [this.textContent, ...this.kids.map((k) => k.all())].filter(Boolean).join("\n"); }
  button(label: string) { const b = this.every().find((n) => n.tagName === "button" && n.all().replace("\n", "").startsWith(label)); if (!b) throw new Error(`no button “${label}” in\n${this.all()}`); return b; }
}
let focused: Node | null = null;

/** Opens the card on a made-up shop page and gives back the page's body. */
async function shop(title: string, state = "CA", phone = false): Promise<Node> {
  const body = new Node("body");
  focused = null;
  vi.stubGlobal("chrome", undefined);
  vi.stubGlobal("matchMedia", () => ({ matches: phone }));
  const h1 = { textContent: title };
  vi.stubGlobal("document", {
    body: Object.assign(body, { childNodes: [] }), documentElement: { dataset: { badSeedState: state } }, getElementById: () => null,
    querySelector: (q: string) => (q === "h1" ? h1 : null), querySelectorAll: () => [], createElement: (t: string) => new Node(t),
  });
  await import("../extension/src/content");
  await vi.waitFor(() => expect(body.kids).toHaveLength(1));
  return body;
}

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
    expect(focused?.all()).toContain("Scotch broom");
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
