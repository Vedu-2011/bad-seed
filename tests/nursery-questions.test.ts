import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Result from "../app/result/page";
import { PickedAnswer } from "../components/verdict/PickedAnswer";
import { notListedBox } from "../extension/src/not-listed";
import { pickBox } from "../extension/src/pick";
import { loadBundle, loadIndex } from "../lib/data";
import { YES, yesFor } from "../lib/confirm";
import { compactBundle } from "../lib/ext-bundle";
import { NOT_LISTED_TITLE, QUESTIONS_LABEL, nurseryQuestions, questionsCredit } from "../lib/nursery-questions";
import { answerTyped } from "../lib/pick";

// The card's data file is made by the extension build and isn't in git, so make the same thing here.
vi.mock("../extension/bundle.json", () => ({ default: JSON.stringify(compactBundle(loadBundle(), {})) }));

const plain = (html: string) => html.replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const page = async (state: string, list: string, ok: string[] = []) => plain(renderToStaticMarkup(await Result({ searchParams: Promise.resolve({ state, list, ok }) })));
const NINEBARK = yesFor("Physocarpus capitatus", "PHCA11"), BROOM = yesFor("Cytisus scoparius", "CYSC4"), POPPY = yesFor("Eschscholzia californica", "ESCA2");
const count = (text: string, part: string) => text.split(part).length - 1;
/** Every question is there, once each time the note shows, and in his order. */
const inOrder = (text: string, state: string) => {
  const at = nurseryQuestions(state).map((q) => text.indexOf(q));
  expect(at).not.toContain(-1);
  expect(at).toEqual([...at].sort((a, b) => a - b));
};

/** Just enough of a DOM element for the card's builders. */
class Node {
  kids: Node[] = []; style = {} as Record<string, string>; textContent = ""; attrs: Record<string, string> = {}; id = "";
  constructor(public tag = "div") {}
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  on: Record<string, () => void> = {};
  addEventListener(k: string, f: () => void) { this.on[k] = f; }
  focus() {}
  remove() {}
  querySelector() { return null; }
  append(...n: Node[]) { this.kids.push(...n); }
  replaceChildren(...n: Node[]) { this.kids = n; }
  get firstElementChild() { return this.kids[0] ?? null; }
  all(): string { return [this.textContent, ...this.kids.map((k) => k.all())].filter(Boolean).join("\n"); }
  find(tag: string): Node[] { return [...(this.tag === tag ? [this] : []), ...this.kids.flatMap((k) => k.find(tag))]; }
}
const el = (tag: string, text = "", style = "") => { const n = new Node(tag); n.textContent = text; if (style) n.setAttribute("style", style); return n as unknown as HTMLElement; };

// The site and the card answer only for a plant someone said yes to (lib/confirm.ts), so these checks say yes first.
describe("the seven nursery questions", () => {
  it("are seven, and only the seed question changes outside California", () => {
    const ca = nurseryQuestions("CA"), ny = nurseryQuestions("NY");
    // Written out here on purpose: a reworded or reordered question has to fail.
    expect(ca).toEqual([
      "How widely available is it, and how commonly is it planted?",
      "Is it planted near natural areas where it could escape?",
      "Can it survive and reproduce without irrigation or other care?",
      "Does it produce viable seeds under California's growing conditions?",
      "Does it produce fruits that birds or other animals might eat, spreading its seeds?",
      "Can it establish from discarded garden waste?",
      "Are there already observations of it growing outside of cultivation?",
    ]);
    expect(QUESTIONS_LABEL).toMatch(/^7 /);
    expect(ca.filter((q, i) => q !== ny[i])).toEqual(["Does it produce viable seeds under California's growing conditions?"]);
    expect(ny.join(" ")).not.toContain("California");
  });

  it("credit him by name and title as questions, never as a review of the app", () => {
    for (const state of ["CA", "NY"]) expect(questionsCredit(state)).toContain("Justin M. Valliere, PhD, Assistant Professor of Cooperative Extension, Invasive Weed & Restoration Ecology, University of California, Davis, suggested these questions");
    for (const state of ["CA", "NY"]) expect(questionsCredit(state)).toContain("He tried Bad Seed on Dec 28, 2026 and checked a few species, but this answer is the app's, not his.");
    expect(questionsCredit("NY")).toContain("He asked the seed question about California.");
    expect(questionsCredit("CA")).not.toContain("seed question");
  });
});

describe("a not-listed answer on the site", () => {
  it("says not listed doesn't mean safe, then asks the questions in order, already open", async () => {
    expect(await page("CA", "Physocarpus capitatus")).not.toContain(NOT_LISTED_TITLE); // nothing before the yes
    const html = await page("CA", "Physocarpus capitatus", [NINEBARK]);
    expect(html).toContain(`${NOT_LISTED_TITLE}.`);
    inOrder(html, "CA");
    expect(html).toContain(questionsCredit("CA"));
    expect(html).toContain('<details open="">');
  });

  it("opens only the first one in a list, even when a listed plant comes before it", async () => {
    const html = await page("CA", "Cytisus scoparius\nPhysocarpus capitatus\nEschscholzia californica", [BROOM, NINEBARK, POPPY]);
    expect(count(html, `${NOT_LISTED_TITLE}.`)).toBe(2);
    expect(count(html, '<details open="">')).toBe(1);
    const at = (part: string, from = 0) => html.indexOf(part, from);
    const first = at(`${NOT_LISTED_TITLE}.`), second = at(`${NOT_LISTED_TITLE}.`, first + 1), open = at('<details open="">');
    expect(open).toBeGreaterThan(first);
    expect(open).toBeLessThan(second);
  });

  it("stays off listed plants, names I can't read, and plants nobody has said yes to", async () => {
    const html = await page("CA", "Cytisus scoparius\nMystery vine\nPacific ninebark", [BROOM]);
    expect(html).not.toContain(NOT_LISTED_TITLE);
    expect(html).not.toContain(QUESTIONS_LABEL);
  });

  it("shows where I only have the federal list, without calling it California", async () => {
    const html = await page("AZ", "Physocarpus capitatus", [NINEBARK]);
    expect(html).toContain(NOT_LISTED_TITLE);
    inOrder(html, "AZ");
  });

  it("shows under a plant the reader picked, and not when that plant is listed", () => {
    const show = (name: string) => {
      const r = answerTyped(name, "CA", loadBundle(), loadIndex());
      if (r.kind !== "answer") throw new Error(`${name}: ${r.kind}`);
      return plain(renderToStaticMarkup(createElement(PickedAnswer, { answer: r.answer, bundle: loadBundle(), headingRef: { current: null } })));
    };
    inOrder(show("Pacific ninebark"), "CA");
    expect(show("Tree of heaven")).not.toContain(NOT_LISTED_TITLE);
  });
});

describe("a not-listed answer on the extension card", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  /** The card after the shopper says yes. */
  const card = async (title: string, state: string) => {
    const cards: Node[] = [];
    vi.stubGlobal("chrome", undefined);
    vi.stubGlobal("document", {
      body: { childNodes: [], append: (c: Node) => cards.push(c) },
      documentElement: { dataset: { badSeedState: state } },
      getElementById: () => null,
      querySelector: (q: string) => (q === "h1" ? { textContent: title, innerText: title, childNodes: [] } : null),
      querySelectorAll: () => [],
      createElement: (t: string) => new Node(t),
    });
    await import("../extension/src/content");
    await vi.waitFor(() => expect(cards).toHaveLength(1));
    expect(cards[0].all()).not.toContain(NOT_LISTED_TITLE);
    cards[0].find("button").find((b) => b.textContent === YES)!.on.click();
    expect(cards).toHaveLength(2); // a yes draws the card again
    return cards[1];
  };

  it("has the same note, questions and credit, with the questions folded", async () => {
    const c = await card("Physocarpus capitatus", "CA");
    const text = c.all();
    expect(text).toContain(`${NOT_LISTED_TITLE}.`);
    inOrder(text, "CA");
    expect(text).toContain(questionsCredit("CA"));
    expect(c.find("li").map((n) => n.textContent)).toEqual(nurseryQuestions("CA"));
    expect(c.find("details")).toHaveLength(1);
    expect(c.find("details")[0].attrs).not.toHaveProperty("open");
  });

  it("stays off a listed plant", async () => {
    expect((await card("Ailanthus altissima", "CA")).all()).not.toContain(NOT_LISTED_TITLE);
  });

  it("gives the picked-plant box the same words, with a summary tall enough to tap", () => {
    const box = notListedBox("NY", el, "#F1EBD2") as unknown as Node;
    inOrder(box.all(), "NY");
    expect(box.find("summary")[0].attrs.style).toContain("min-height:44px");
  });

  it("shows in the box after someone picks an unlisted plant, and not after a listed one", () => {
    const pick = (name: string) => {
      const kit = { el, link: (t: string) => el("a", t), BTN_ALT: "", FIELD: "", SMALL: "", TONE: {} };
      const box = pickBox({ title: name, state: "CA", bundle: loadBundle(), index: loadIndex() }, kit) as unknown as Node;
      const input = box.find("input")[0] as Node & { value: string };
      input.value = name;
      box.find("button")[0].on.click();
      expect(box.all()).toContain("You picked:");
      return box.all();
    };
    inOrder(pick("Pacific ninebark"), "CA");
    expect(pick("Tree of heaven")).not.toContain(NOT_LISTED_TITLE);
  });

  it("is in the built card the demo shop loads", () => {
    expect(fs.readFileSync("public/bad-seed-content.js", "utf8")).toContain(QUESTIONS_LABEL);
  });
});
