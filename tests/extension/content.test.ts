import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../extension/bundle.json", async () => ({
  default: (await import("../../public-data/sample/bundle.json")).default,
}));

// A small DOM stand-in that records the actual content script's text and node writes.
class Element extends EventTarget {
  readonly children: Element[] = [];
  readonly attributes = new Map<string, string>();
  id = "";
  textContent = "";

  constructor(readonly tagName: string) {
    super();
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }

  append(child: Element) {
    this.children.push(child);
  }

  set innerHTML(_value: string) {
    throw new Error("The content script must render titles through textContent");
  }

  insertAdjacentHTML() {
    throw new Error("The content script must render titles through textContent");
  }
}

interface Fixture {
  jsonLd?: string[];
  ogTitle?: string;
  heading?: string;
  card?: Element;
}

async function loadPage({ jsonLd = [], ogTitle, heading, card }: Fixture) {
  const body = new Element("body");
  if (card) body.append(card);
  vi.stubGlobal("chrome", undefined);
  vi.stubGlobal("document", {
    body,
    documentElement: { dataset: { badSeedState: "CA" } },
    getElementById: (id: string) => body.children.find((node) => node.id === id) ?? null,
    querySelectorAll: (selector: string) => selector === 'script[type="application/ld+json"]'
      ? jsonLd.map((textContent) => ({ textContent }))
      : [],
    querySelector: (selector: string) => {
      if (selector === 'meta[property="og:title"]' && ogTitle !== undefined) {
        return { getAttribute: (name: string) => name === "content" ? ogTitle : null };
      }
      if (selector === "h1" && heading !== undefined) return { textContent: heading };
      return null;
    },
    createElement: (tagName: string) => new Element(tagName),
  });
  vi.resetModules();
  await import("../../extension/src/content");
  return body.children;
}

const product = (name: string) => JSON.stringify({ "@type": "Product", name });

afterEach(() => vi.unstubAllGlobals());

describe("extension content script", () => {
  it("reads the first Product from the page and appends one status card", async () => {
    const cards = await loadPage({
      jsonLd: [product("Burning bush 3 Gal."), product("Purple coneflower")],
      ogTitle: "Tree of heaven",
      heading: "California poppy",
    });
    expect(cards).toHaveLength(1);
    expect(cards[0].id).toBe("bad-seed-card");
    expect(cards[0].attributes.get("role")).toBe("status");
    expect(cards[0].children.find((node) => node.textContent.startsWith("I read this as:"))
      ?.textContent).toBe("I read this as: Burning bush");
  });

  it("reads the Open Graph content after a malformed JSON-LD block", async () => {
    const [card] = await loadPage({ jsonLd: ["{broken"], ogTitle: "California poppy" });
    expect(card.children.some((node) => node.textContent === "I read this as: California poppy"))
      .toBe(true);
  });

  it("leaves the page alone when there is no title signal", async () => {
    expect(await loadPage({})).toEqual([]);
  });

  it("leaves an existing card in place on reinjection", async () => {
    const card = new Element("div");
    card.id = "bad-seed-card";
    expect(await loadPage({ heading: "California poppy", card })).toEqual([card]);
  });

  it("renders HTML-looking title text as literal text", async () => {
    const title = "Blue sage <em>Moonlight</em>";
    const [card] = await loadPage({ jsonLd: [product(title)] });
    const nameLine = card.children.find((node) => node.textContent.startsWith("I read this as:"));
    expect(nameLine?.textContent).toBe(`I read this as: ${title}`);
    expect(nameLine?.children).toHaveLength(0);
  });

  // Known failure (E5): a clearly non-plant Product still gets a Can't tell card.
  it.fails("leaves a tool product page without a card", async () => {
    expect(await loadPage({ jsonLd: [product("Hand Pruner, Bypass, 8 in.")] })).toEqual([]);
  });
});
