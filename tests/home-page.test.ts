// The home page: the approved draft, with every number, answer, source and swap worked out from the data.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { SAMPLE_GARDEN, homeData, resultHref } from "@/app/home-data";
import { checkList } from "./matcher-list";
import { ANSWER, cards, text } from "./shop-page";
import Result from "@/app/result/page";
import { checkList as asTyped } from "@/lib/check";
import { QUESTION, YES, yesFor } from "@/lib/confirm";
import { effectOf, formatAsOf, readWords, RUNG_LABEL } from "@/lib/copy";
import { loadBundle, loadStates } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { pickerStates } from "@/lib/states";
import { splitFor, statsFor } from "@/lib/stats";

const page = renderToStaticMarkup(createElement(Home));
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const between = (from: string, to: string) => { const a = page.indexOf(from); expect(a, from).toBeGreaterThan(-1); return page.slice(a, page.indexOf(to, a)); };
const source = readFileSync("app/page.tsx", "utf8");
const css = readFileSync("app/home.css", "utf8");
const h = homeData();
const b = loadBundle();

describe("home page answers come from the checker", () => {
  const items = checkList(SAMPLE_GARDEN, "CA").items;
  const rows = [...between('<ul class="hm-rows"', "</ul>").matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);

  it("shows one row per plant, with the verdict the checker gives", () => {
    expect(rows).toHaveLength(SAMPLE_GARDEN.split("\n").length);
    const says = { BAN: "Law list", LAW: "Law list", ADV: "Advice list", NL: "Not listed" } as Record<string, string>;
    items.forEach(({ v }, i) => {
      expect(words(rows[i])).toContain(SAMPLE_GARDEN.split("\n")[i]);
      expect(words(rows[i]).endsWith(says[v.rung]), `${v.rung}: ${words(rows[i])}`).toBe(true);
    });
  });
  it("shows all three kinds of answer", () => expect(new Set(h.sample.map((r) => r.tone))).toEqual(new Set(["law", "adv", "ok"])));
  it("names every list behind a flagged row, and says which ones are law", () => {
    items.forEach(({ v }, i) => {
      for (const name of new Set(v.entries.map((e) => e.list_name))) {
        const law = v.entries.some((e) => e.list_name === name && effectOf(e) !== "advisory");
        expect(words(rows[i])).toContain(law ? `${name} (law)` : name);
        expect(words(rows[i]).includes(`${name} (law)`)).toBe(law);
      }
    });
  });
  it("says so when a list only has the plant on its watch part", () => {
    const i = items.findIndex(({ v }) => v.top?.watch);
    expect(i, "the sample has a watch-list plant").toBeGreaterThan(-1);
    items.forEach(({ v }, n) => expect(words(rows[n]).includes("(watch only)")).toBe(v.entries.length > 0 && v.entries.some((e) => v.entries.filter((x) => x.list_name === e.list_name).every((x) => x.watch))));
  });
  it("says 'not on any list' only for a plant that is on none of the lists I read", () => {
    items.forEach(({ v }, i) => {
      if (v.rung !== "NL") return;
      const anywhere = b.entries.some((e) => e.usda_symbol === v.usda_symbol);
      expect(words(rows[i])).toContain(anywhere ? "Not on a California list" : "Not on any list I read");
    });
  });
  it("the link under the rows opens the normal check with the same four plants", () => {
    expect(page).toContain(`href="${resultHref(SAMPLE_GARDEN).replace(/&/g, "&amp;")}"`);
    expect(new URL(resultHref(SAMPLE_GARDEN), "http://x").searchParams.get("list")).toBe(SAMPLE_GARDEN);
  });
  it("the stamp on the shop card is the real verdict, list and read date for that plant", () => {
    const { v } = checkList("Scotch broom", "CA").items[0];
    const stamp = words(between('<div class="hm-stamp"', "</div>"));
    expect(stamp).toContain(RUNG_LABEL[v.rung](v.state, v.top));
    expect(stamp).toContain(v.top!.list_name);
    expect(stamp).toContain(formatAsOf(v.top!.read_on ?? b.as_of));
  });
  it("shows a swap only for a plant on a law list, and only one the checker itself offers", () => {
    const { v, swaps } = checkList("Scotch broom", "CA").items[0];
    expect(v.rung).toBe("LAW");
    expect(swaps.map((s) => s.common.toLowerCase())).toContain(h.swap!.name.toLowerCase());
    expect(words(between('<div class="hm-swap"', "</section>"))).toContain(h.swap!.name);
    expect(source).toContain("{swap && (");
  });
});

describe("the sample garden asks first", () => {
  const lines = asTyped(SAMPLE_GARDEN, "CA").items;
  const open = async (href: string, ok: string[] = []) => {
    const q = new URL(href, "http://x").searchParams;
    return renderToStaticMarkup(await Result({ searchParams: Promise.resolve({ state: q.get("state")!, list: q.get("list")!, ok: [...q.getAll("ok"), ...ok] }) }));
  };
  const link = between('<p class="hm-full"', "</p>").match(/href="([^"]+)"/)![1].replace(/&amp;/g, "&");

  it("the rows say the yes was mine, and the link promises a check, not answers", () => {
    const panel = words(between('<div id="sample"', '<div id="my-list"'));
    expect(panel).toContain("I already said yes to each plant");
    expect(panel).toContain("Check these four yourself");
    expect(panel).not.toMatch(/full answers/i);
    expect(SAMPLE_GARDEN.split("\n")).toHaveLength(4);
  });
  it("the link opens four questions, each with a yes button, and no answer", async () => {
    expect(link).not.toContain("ok=");
    const html = await open(link);
    expect(cards(html)).toHaveLength(4);
    for (const c of cards(html)) {
      expect(text(c)).toContain(QUESTION);
      expect(text(c)).toContain(YES);
      expect(text(c)).not.toMatch(ANSWER);
    }
    expect(text(html)).not.toMatch(/Fix my cart|Report this/);
  });
  it("saying yes to one plant answers that one only", async () => {
    const best = lines[0].reading!;
    if (best.kind !== "ask") throw new Error("the first sample line is not a question");
    const all = cards(await open(link, [yesFor(lines[0].text, best.best.symbol)]));
    expect(text(all[0])).toMatch(ANSWER);
    for (const c of all.slice(1)) expect(text(c)).not.toMatch(ANSWER);
  });
  it("four yeses give the same answers as the rows on the home page", () => {
    const yeses = lines.map((it) => { if (it.reading?.kind !== "ask") throw new Error(`${it.text} is not a question`); return yesFor(it.text, it.reading.best.symbol); });
    const tone = { BAN: "law", LAW: "law", ADV: "adv", NL: "ok" } as Record<string, string>;
    expect(asTyped(SAMPLE_GARDEN, "CA", undefined, yeses).items.map((it) => tone[it.v!.rung])).toEqual(h.sample.map((r) => r.tone));
  });
});

describe("home page numbers", () => {
  const total = statsFor(b, pickerStates(loadStates()), todayISO()).CA.plants;
  it("shows the counted total, and /method adds up to the same number", () => {
    expect(words(between('<p class="hm-fact"', "</p>"))).toBe(`${total.toLocaleString("en-US")} plants are on a noxious or invasive plant list in California.`);
    const { own, federalOnly } = splitFor(b, "CA", todayISO());
    expect(own + federalOnly).toBe(total);
    expect(readFileSync("app/method/page.tsx", "utf8")).toContain('id="count"');
  });
  it("the 'lists checked' date covers every state, like the footer on the other pages", () => {
    expect(words(between('<p class="hm-note"', "</p>"))).toBe(`A list match is not legal advice. Lists checked ${readWords(b.entries, b.as_of)}.`);
  });
  it("has no number, list name or date typed into the page", () => {
    const typed = source.slice(source.indexOf("return ("));
    expect(typed).not.toMatch(/\b\d{3}\b(?!})/);
    for (const name of new Set(b.entries.filter((e) => e.state === "CA").map((e) => e.list_name))) expect(typed).not.toContain(name);
    expect(typed).not.toMatch(/\b20\d\d-|Dec \d/);
  });
  it("links each kind of list to its own official page", () => {
    for (const l of [h.lawList!, h.adviceList!]) {
      expect(page).toContain(`href="${l.url.replace(/&/g, "&amp;")}"`);
      expect(b.entries.some((e) => e.list_name === l.name && new URL(e.source_url).host === new URL(l.url).host)).toBe(true);
    }
    expect(page, "a raw data file is not a page to send people to").not.toMatch(/href="[^"]*csv/);
  });
});

describe("home page works as one tool", () => {
  it("has one form, one list box and one h1", () => {
    expect(page.match(/<form/g)).toHaveLength(1);
    expect(page.match(/name="list"/g)).toHaveLength(1);
    expect(page.match(/<h1/g)).toHaveLength(1);
  });
  it("every # link lands on something on the page", () => {
    const ids = new Set([...page.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    const hashes = [...page.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(hashes).toEqual(expect.arrayContaining(["sample", "my-list", "check", "lists"]));
    for (const id of hashes) expect(ids, id).toContain(id);
  });
  it("other pages open the paste box with a plain link, because a client-side link would leave it closed", () => {
    for (const f of ["app/not-found.tsx", "app/result/page.tsx", "app/plant/[symbol]/page.tsx", "app/method/page.tsx"]) {
      const text = readFileSync(f, "utf8");
      expect(text, f).toContain("/#my-list");
      expect(text, f).not.toMatch(/<Link[^>]*#my-list/);
    }
  });
});

describe("home page motion", () => {
  it("moves only the stamp and the rows, and neither with reduced motion", () => {
    expect([...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]).sort()).toEqual(["hm-in", "hm-pop"]);
    expect(css).toMatch(/prefers-reduced-motion:reduce\)[^@]*\.hm-stamp, \.hm-rows li \{ animation:none; \}/);
    expect(css).not.toMatch(/scroll-behavior|animation-timeline|position:sticky/);
  });
  it("loads no animation library", () => {
    for (const f of ["app/page.tsx", "app/layout.tsx", "components/design/Hero.tsx", "components/design/CheckActions.tsx", "components/design/SiteFrame.tsx"])
      expect([...readFileSync(f, "utf8").matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map((m) => m[1]).join(" "), f).not.toMatch(/gsap|lenis|three|motion/i);
  });
});
