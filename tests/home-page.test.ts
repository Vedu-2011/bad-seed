// The home page: the approved draft, with every number, answer, source and swap worked out from the data.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { SAMPLE_GARDEN, homeData } from "@/app/home-data";
import { answerOf } from "@/components/home/answer";
import { findSeed, tidy } from "@/components/home/find-seed";
import { checkList } from "./matcher-list";
import { ANSWER, cards, text } from "./shop-page";
import Result from "@/app/result/page";
import { checkList as asTyped } from "@/lib/check";
import { QUESTION, YES, yesFor } from "@/lib/confirm";
import { effectOf, readWords, RUNG_LABEL } from "@/lib/copy";
import { loadBundle, loadStates } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { pickerStates } from "@/lib/states";
import { caLawSplit, caPlants, splitFor, statsFor } from "@/lib/stats";

const page = renderToStaticMarkup(createElement(Home));
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const between = (from: string, to: string) => { const a = page.indexOf(from); expect(a, from).toBeGreaterThan(-1); return page.slice(a, page.indexOf(to, a)); };
const source = readFileSync("app/page.tsx", "utf8");
const css = readFileSync("app/home.css", "utf8");
const h = homeData();
const b = loadBundle();

describe("home page answers come from the checker", () => {
  const items = checkList(SAMPLE_GARDEN, "CA").items;
  /** What each row says after its yes. Until then the page holds only the question (see "the sample garden asks first"). */
  const rows = h.sample.map((r) => `${r.name} ${r.why} ${r.says}`);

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
  it("shows a swap only for a plant on a law list, and only one the checker itself offers", () => {
    const { v, swaps } = checkList("Scotch broom", "CA").items[0];
    expect(v.rung).toBe("LAW");
    expect(swaps.map((s) => s.common.toLowerCase())).toContain(h.swap!.good.toLowerCase());
    expect(h.swap!.badSays).toBe(RUNG_LABEL[v.rung](v.state, v.top));
    expect(words(between('<div class="hm-swap"', "</section>"))).toContain(`${h.swap!.bad} ${h.swap!.badSays} ${h.swap!.good} Native to California`);
    expect(source).toContain("{swap && (");
  });
});

describe("the sample garden asks first", () => {
  const lines = asTyped(SAMPLE_GARDEN, "CA").items;
  const open = async (href: string, ok: string[] = []) => {
    const q = new URL(href, "http://x").searchParams;
    return renderToStaticMarkup(await Result({ searchParams: Promise.resolve({ state: q.get("state")!, list: q.get("list")!, ok: [...q.getAll("ok"), ...ok] }) }));
  };
  const panel = between('<div id="sample"', '<div id="my-list"');
  /** The address the rows' form opens when JavaScript is off: its hidden fields, plus the pressed button's yes. */
  const field = (name: string) => panel.match(new RegExp(`name="${name}" value="([^"]*)"`))![1];
  const link = `/result?${new URLSearchParams({ state: field("state"), list: field("list") })}`;

  it("each row asks about one plant and has its own yes, and no row shows an answer", () => {
    const asks = [...panel.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);
    expect(asks).toHaveLength(4);
    asks.forEach((li, i) => {
      const best = lines[i].reading!;
      if (best.kind !== "ask") throw new Error(`${lines[i].text} is not a question`);
      expect(words(li)).toBe(`${SAMPLE_GARDEN.split("\n")[i]} ${QUESTION} ${best.best.name} Yes`);
      expect(li.match(/<button[^>]*>/)![0]).toContain(`value="${yesFor(lines[i].text, best.best.symbol)}"`);
      expect(li.match(/<button[^>]*>/)![0]).toContain('name="ok"');
    });
    expect(words(panel)).not.toMatch(/Law list|Advice list|Not listed|Not on/);
  });
  it("without JavaScript the rows open the same four questions, each with a yes button, and no answer", async () => {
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
  it("counts the plants in the tray, and the split, from the data", () => {
    const split = caLawSplit(b, todayISO());
    expect(split.law + split.noLine).toBe(total);
    const tray = words(between('id="plants"', "</section>"));
    expect(tray).toContain(`${total} listed plants. Every seed is one.`);
    expect(tray).toContain(`${split.law} have their own line on a law list. The other ${split.noLine} are on advice lists.`);
    for (const chip of [`All ${total}`, `Law list · ${split.law}`, `Advice list · ${split.noLine}`]) expect(tray).toContain(chip);
    expect(tray).toContain(`I left out ${splitFor(b, "CA", todayISO()).watchOnly} plants that are only on Cal-IPC's watch list.`);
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
  it("has one list box and one h1, and every form opens the normal check", () => {
    expect(page.match(/<textarea/g)).toHaveLength(1);
    expect([...page.matchAll(/<form[^>]*action="([^"]+)" method="([^"]+)"/g)].map((m) => `${m[2]} ${m[1]}`)).toEqual(Array(page.match(/<form/g)!.length).fill("get /result"));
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

describe("the shop card", () => {
  const listing = "Tree of Heaven 5 Gal.";
  const card = between('<div class="hm-shop"', "</section>");

  it("is the demo shop's listing, says the store is made up, and shows only the button before anyone presses it", () => {
    expect(words(card)).toContain("made-up store");
    expect(words(card)).toContain(`${listing} $39.00 · sample price`);
    expect(words(card)).toContain("Drawing: Pierre-Joseph Redouté, 1759–1840");
    expect(words(page)).not.toMatch(/Plant confirmed|Banned from sale|On California's noxious weed list.*Source:/);
  });
  it("answers what the site's own check answers, in both states, and only after a yes", () => {
    expect(h.shop.states.map((s) => s.code)).toEqual(["CA", "PA"]);
    for (const s of h.shop.states) {
      const { v: early, reading } = asTyped(listing, s.code).items[0];
      expect(early, `${s.code}: no answer before the yes`).toBeNull();
      if (reading?.kind !== "ask") throw new Error("the listing is not a question");
      expect(s.ask).toEqual(reading.best);
      const { v } = asTyped(listing, s.code, undefined, [yesFor(listing, reading.best.symbol)]).items[0];
      expect(s.answer).toEqual(answerOf(v!, b));
      expect(s.answer.law).toBe(true);
    }
  });
  it("says banned only where the state's own words ban the sale", () => {
    const [ca, pa] = h.shop.states.map((s) => s.answer);
    expect([ca.says, ca.quote, ca.source]).toEqual(["On California's noxious weed list", undefined, "CDFA CCR 4500 Noxious Weeds · read Dec 20, 2026"]);
    expect([pa.says, pa.quote, pa.source]).toEqual(["Banned from sale in Pennsylvania", "cannot be sold, transported, planted, or otherwise propagated in Pennsylvania.", "Pennsylvania Controlled Plant and Noxious Weed Lists · read Dec 20, 2026"]);
  });
  it("an unlisted plant isn't called safe", () => {
    const v = checkList("Pacific ninebark", "CA").items[0].v;
    const a = answerOf(v, b);
    expect(a.law).toBe(false);
    expect(a.notes.join(" ")).toMatch(/Not listed doesn't mean safe\. Lists miss some plants/);
    expect(a.notes.join(" "), "the card has no questions to point at").not.toMatch(/these questions/);
  });
});

describe("the seed tray", () => {
  const seeds = [...between('<div class="hm-tray"', '<div class="hm-tell"').matchAll(/<span data-i="(\d+)"[^>]*class="is-(law|adv)"/g)];
  const split = caLawSplit(b, todayISO());

  it("has one seed for every plant in the count, coloured by the kind of list", () => {
    expect(seeds).toHaveLength(statsFor(b, pickerStates(loadStates()), todayISO()).CA.plants);
    expect(seeds.filter((m) => m[2] === "law")).toHaveLength(split.law);
    expect(seeds.filter((m) => m[2] === "adv")).toHaveLength(split.noLine);
    expect(new Set(h.plants.map((p) => p.name)).size).toBe(h.plants.length);
  });
  it("names a list that really has the plant, of the kind the seed's colour says", () => {
    const today = todayISO(), symbol = new Map(b.taxa.map((t) => [t.accepted_name, t.usda_symbol]));
    for (const p of caPlants(b, today)) {
      const mine = b.entries.filter((e) => e.usda_symbol === symbol.get(p.name) && (e.state === "CA" || e.state === "US") && (effectOf(e) !== "advisory") === p.law);
      expect(mine.some((e) => (e.state === "US" ? p.list.startsWith("Federal noxious weed list") : p.list === e.list_name)), `${p.name}: ${p.list}`).toBe(true);
    }
  });
  it("the note under it names every list behind the seeds", () => {
    const lists = new Set(b.entries.filter((e) => (e.state === "CA" || e.state === "US") && !e.watch).map((e) => `${e.state} ${effectOf(e) === "advisory" ? "advice" : "law"} ${e.list_name.split(" ")[0]}`));
    expect([...lists].sort()).toEqual(["CA advice CDFA", "CA advice Cal-IPC", "CA law CDFA", "US law 7"]);
  });
});

describe("finding a seed by name", () => {
  const any = () => true, law = (p: { law: boolean }) => p.law, advice = (p: { law: boolean }) => !p.law;
  const find = (typed: string, kind: (p: { law: boolean }) => boolean = any) => findSeed(h.plants, h.watched, typed, kind);
  const symbolOf = new Map(b.taxa.map((t) => [t.accepted_name, t]));

  it("finds every plant by every name the data has for it, however the spaces and hyphens are typed", () => {
    const missed: string[] = [];
    h.plants.forEach((p, i) => {
      const t = symbolOf.get(p.name)!;
      for (const name of new Set([t.accepted_name, ...t.common_names, ...t.synonyms, ...p.also])) {
        if (!tidy(name) || name.includes("(")) continue; // a list's own note in brackets is not part of the name
        const got = find(`  ${name.toUpperCase().replace(/[ -]/g, "  ")} `);
        if (!got.fits[i] || (got.best === null && !got.watched)) missed.push(`${name} -> ${p.name}`);
      }
    });
    expect(missed).toEqual([]);
  });
  it("finds the plants shoppers know by another name", () => {
    const named = (typed: string) => { const { best, watched } = find(typed); return best === null ? watched?.name : h.plants[best].name; };
    expect(["japanese blood grass", "water spinach", "castor bean", "salt cedar", "saltcedar", "pampasgrass", "yellow flag iris", "english  ivy"].filter((n) => !named(n))).toEqual([]);
    expect(named("castor bean")).toBe("Ricinus communis");
    expect(named("english ivy")).toBe("Hedera helix");
  });
  it("names a plant that is only on the watch list as that, and has all of them", () => {
    expect(h.watched).toHaveLength(h.watchOnly);
    expect(find("butterfly bush")).toMatchObject({ best: null, watched: { name: "Buddleja davidii" } });
    for (const p of h.watched) expect(h.plants.some((x) => x.name === p.name), p.name).toBe(false);
  });
  it("with one kind picked, still shows a plant that is on the other kind", () => {
    const ivy = find("english ivy", law);
    expect(h.plants[ivy.best!]).toMatchObject({ name: "Hedera helix", law: false });
    expect(h.plants[find("scotch broom", advice).best!]).toMatchObject({ name: "Cytisus scoparius", law: true });
    expect(find("broom", law).fits.every((yes, i) => !yes || h.plants[i].law)).toBe(true);
  });
  it("never says a plant isn't listed because a name wasn't found", () => {
    expect(find("butterly bsh")).toMatchObject({ total: 0, best: null });
    expect(find("butterly bsh").watched).toBeUndefined();
    const tray = readFileSync("components/home/SeedTray.tsx", "utf8");
    expect(tray).toContain("I can't find that name here.");
    expect(tray).not.toMatch(/Not on a/);
  });
  it("shows no list's own note as part of a name", () => {
    for (const p of [...h.plants, ...h.watched]) for (const n of p.also) expect(n).not.toMatch(/\([^()]*noxious/i);
  });
});

describe("home page look", () => {
  it("asks no other site for anything: the font is in this repo, with its licence", () => {
    expect([...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1])).toEqual(["/design/fonts/inter-tight-latin.woff2"]);
    expect(readFileSync("public/design/fonts/OFL-inter-tight.txt", "utf8")).toContain("SIL OPEN FONT LICENSE");
    expect(page).not.toMatch(/(?:src|srcset)="https?:/);
  });
  it("has square corners and no thin borders", () => {
    expect([...css.matchAll(/border-radius:([^;}]+)/g)].map((m) => m[1].trim()).filter((v) => v !== "50%" && v !== "0")).toEqual([]);
    expect(css).not.toMatch(/border(?:-(?:top|bottom|left|right))?:\s*1px/);
  });
  it("stops moving for people who ask", () => {
    const calm = css.slice(css.indexOf("(prefers-reduced-motion:reduce)"));
    expect(calm).toContain("scroll-behavior:auto");
    expect(calm).toMatch(/\.hm-tray span::before \{ transform:none; \}/);
    expect(readFileSync("app/globals.css", "utf8")).toMatch(/prefers-reduced-motion:reduce\) \{ \*, \*::before, \*::after \{ transition:none !important; animation:none !important/);
    for (const f of ["Seam", "SampleRows"]) expect(readFileSync(`components/home/${f}.tsx`, "utf8")).toContain("prefers-reduced-motion: reduce");
  });
  it("loads no animation library", () => {
    const home = ["SampleRows", "Seam", "SeedTray", "ShopCheck", "Swap"].map((f) => `components/home/${f}.tsx`);
    for (const f of ["app/page.tsx", "app/layout.tsx", "components/design/Hero.tsx", "components/design/CheckActions.tsx", "components/design/SiteFrame.tsx", ...home])
      expect([...readFileSync(f, "utf8").matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map((m) => m[1]).join(" "), f).not.toMatch(/gsap|lenis|three|motion/i);
  });
});
