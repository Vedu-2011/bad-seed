/**
 * The first screen shows the demo shop's listing with its answer. These tests ask the site's check and the extension's card about the same
 * listing, the way a visitor would (the question first, then a yes), and fail if the page says anything different.
 */
import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import DemoListing from "@/app/demo-shop/[slug]/page";
import { homeData } from "@/app/home-data";
import { checkList } from "@/lib/check";
import { yesFor } from "@/lib/confirm";
import { formatAsOf, RUNG_ICON } from "@/lib/copy";
import { loadBundle, loadSwaps } from "@/lib/data";
import { chipWords } from "@/lib/dates";
import { DEMO_PLANTS } from "@/lib/demo-shop";
import { compactBundle } from "@/lib/ext-bundle";
import { nameOnlyFor, type NameOnly } from "@/lib/match";
import { DataBundle } from "@/lib/schema";
import { shop } from "./shop-page";

const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const raw = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const compact = compactBundle({ ...raw, name_only: nameOnlyFor(raw, other) }, loadSwaps());
vi.mock("../extension/bundle.json", () => ({ default: JSON.stringify(compact) }));

const page = renderToStaticMarkup(createElement(Home));
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const hero = page.slice(page.indexOf('<section class="bleed hm-hero"'), page.indexOf("</section>"));
/** The words of one line on the first screen, by its class. */
const line = (name: string) => { const m = hero.match(new RegExp(`<p class="${name}">(.*?)</p>`)); expect(m, name).not.toBeNull(); return words(m![1]); };
const title = hero.match(/<div class="hm-buy"><b>(.*?)<\/b>/)![1];
const { state } = homeData();

/** The site's own answer: ask about the listing, say yes to the plant it asks about, read what comes back. */
const asked = checkList(title, state).items;
const best = asked[0].reading?.kind === "ask" ? asked[0].reading.best : null;
const answered = checkList(title, state, undefined, [yesFor(asked[0].text, best!.symbol)]).items;

describe("the first screen's answer is the real one", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it("the listing is the demo shop's Tree of Heaven, title and price", async () => {
    const plant = DEMO_PLANTS.find((p) => p.slug === "tree-of-heaven")!;
    expect(title).toBe(plant.name);
    expect(hero).toContain(plant.price);
    expect(hero).toContain(`href="/demo-shop/${plant.slug}"`);
    const listing = renderToStaticMarkup(await DemoListing({ params: Promise.resolve({ slug: plant.slug }) } as Parameters<typeof DemoListing>[0]));
    expect(words(listing.match(/<h1.*?<\/h1>/)![0])).toBe(title);
  });
  it("matches the site's check: plant, answer, list, link and read date", () => {
    expect(asked).toHaveLength(1);
    expect(asked[0].v, "the site asks before it answers, so the page has to say the plant was confirmed").toBeNull();
    const v = answered[0].v!;
    expect(v.usda_symbol).toBe(best!.symbol);
    expect(["BAN", "LAW"], "the answer sits on law red, so it has to be a law list").toContain(v.rung);
    expect(line("hm-name").toLowerCase()).toBe(best!.common!.toLowerCase());
    expect(line("hm-sure")).toBe(`Plant confirmed: ${best!.name}`);
    expect(line("hm-chip")).toBe(`${RUNG_ICON[v.rung]} ${chipWords(v)}`);
    expect(line("hm-src")).toBe(`Source: ${v.top!.list_name} · read ${formatAsOf(v.top!.read_on ?? loadBundle().as_of)}`);
    expect(hero).toContain(`href="${v.top!.source_url.replace(/&/g, "&amp;")}"`);
  });
  it("matches the extension's card on that listing, after a yes", async () => {
    const card = await shop(title, state);
    const chip = line("hm-chip").replace(/^\S+ /, "");
    expect(card.all().toLowerCase()).toContain(`${best!.common} (${best!.name})`.toLowerCase());
    expect(card.all()).not.toContain(chip);
    card.button("Yes").click();
    expect(card.all()).toContain(chip);
    expect(card.all()).toContain(line("hm-src").match(/^Source: (.*) · read /)![1]);
    expect(card.all()).toContain(line("hm-src").match(/ · read (.*)$/)![1]);
  });
});

describe("the first screen has one clear button", () => {
  it("goes straight to the paste box", () => {
    const buttons = [...hero.matchAll(/<a class="hm-btn"[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g)];
    expect(buttons.map((m) => [m[1], words(m[2])])).toEqual([["#my-list", "Paste your own plants →"]]);
    expect(page).toMatch(/id="my-list"[\s\S]*<textarea[^>]*name="list"/);
  });
});
