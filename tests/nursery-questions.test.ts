import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Result from "../app/result/page";
import { PickedAnswer } from "../components/verdict/PickedAnswer";
import { notListedBox } from "../extension/src/not-listed";
import { loadBundle, loadIndex } from "../lib/data";
import { compactBundle } from "../lib/ext-bundle";
import { NOT_LISTED_TITLE, QUESTIONS_CREDIT, QUESTIONS_LABEL, nurseryQuestions } from "../lib/nursery-questions";
import { answerTyped } from "../lib/pick";

// The card's data file is made by the extension build and isn't in git, so make the same thing here.
vi.mock("../extension/bundle.json", () => ({ default: JSON.stringify(compactBundle(loadBundle(), {})) }));

const plain = (html: string) => html.replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const page = async (state: string, list: string) => plain(renderToStaticMarkup(await Result({ searchParams: Promise.resolve({ state, list }) })));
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
  addEventListener() {}
  append(...n: Node[]) { this.kids.push(...n); }
  replaceChildren(...n: Node[]) { this.kids = n; }
  get firstElementChild() { return this.kids[0] ?? null; }
  all(): string { return [this.textContent, ...this.kids.map((k) => k.all())].filter(Boolean).join("\n"); }
  find(tag: string): Node[] { return [...(this.tag === tag ? [this] : []), ...this.kids.flatMap((k) => k.find(tag))]; }
}
const el = (tag: string, text = "", style = "") => { const n = new Node(tag); n.textContent = text; if (style) n.setAttribute("style", style); return n as unknown as HTMLElement; };

describe("the seven nursery questions", () => {
  it("are seven, and only the seed question changes outside California", () => {
    const ca = nurseryQuestions("CA"), ny = nurseryQuestions("NY");
    expect(ca).toHaveLength(7);
    expect(QUESTIONS_LABEL).toMatch(/^7 /);
    expect(ca.filter((q, i) => q !== ny[i])).toEqual(["Does it produce viable seeds under California's growing conditions?"]);
    expect(ny.join(" ")).not.toContain("California");
  });

  it("credit him by name and title as questions, never as a review of the app", () => {
    expect(QUESTIONS_CREDIT).toContain("Justin M. Valliere, PhD, Assistant Professor of Cooperative Extension, Invasive Weed & Restoration Ecology, University of California, Davis, suggested these questions");
    expect(QUESTIONS_CREDIT).toContain("He hasn't reviewed this plant or Bad Seed.");
  });
});

describe("a not-listed answer on the site", () => {
  it("says not listed doesn't mean safe, then asks the questions in order, already open", async () => {
    const html = await page("CA", "Pacific ninebark");
    expect(html).toContain(`${NOT_LISTED_TITLE}.`);
    inOrder(html, "CA");
    expect(html).toContain(QUESTIONS_CREDIT);
    expect(html).toContain('<details open="">');
  });

  it("opens only the first one in a list, even when a listed plant comes before it", async () => {
    const html = await page("CA", "Scotch broom\nPacific ninebark\nCalifornia poppy");
    expect(count(html, `${NOT_LISTED_TITLE}.`)).toBe(2);
    expect(count(html, '<details open="">')).toBe(1);
  });

  it("stays off listed plants and names I can't read", async () => {
    const html = await page("CA", "Scotch broom\nMystery vine");
    expect(html).not.toContain(NOT_LISTED_TITLE);
    expect(html).not.toContain(QUESTIONS_LABEL);
  });

  it("shows where I only have the federal list, without calling it California", async () => {
    const html = await page("AZ", "Pacific ninebark");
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
    return cards[0];
  };

  it("has the same note, questions and credit, with the questions folded", async () => {
    const c = await card("Pacific Ninebark", "CA");
    const text = c.all();
    expect(text).toContain(`${NOT_LISTED_TITLE}.`);
    inOrder(text, "CA");
    expect(text).toContain(QUESTIONS_CREDIT);
    expect(c.find("li").map((n) => n.textContent)).toEqual(nurseryQuestions("CA"));
    expect(c.find("details")).toHaveLength(1);
    expect(c.find("details")[0].attrs).not.toHaveProperty("open");
  });

  it("stays off a listed plant", async () => {
    expect((await card("Tree of Heaven", "CA")).all()).not.toContain(NOT_LISTED_TITLE);
  });

  it("gives the picked-plant box the same words, with a summary tall enough to tap", () => {
    const box = notListedBox("NY", el, "#F1EBD2") as unknown as Node;
    inOrder(box.all(), "NY");
    expect(box.find("summary")[0].attrs.style).toContain("min-height:44px");
    expect(fs.readFileSync("extension/src/pick.ts", "utf8")).toContain('if (v.rung === "NL") box.append(notListedBox(');
  });

  it("is in the built card the demo shop loads", () => {
    expect(fs.readFileSync("public/bad-seed-content.js", "utf8")).toContain(QUESTIONS_LABEL);
  });
});
