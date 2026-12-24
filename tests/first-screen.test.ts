// The home page's first screen: one claim, one sentence, one sample to try, one real picture of the card.
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { SAMPLE_GARDEN, homeData, sampleGardenHref } from "@/app/home-data";
import { AUDIT } from "@/lib/audit";
import { checkList } from "@/lib/check";
import { dateWords } from "@/lib/copy";
import { chipWords, todayISO } from "@/lib/dates";
import shot from "@/public/clips/card-shot.json";


const h = homeData();
const page = renderToStaticMarkup(createElement(Home));
const hero = page.slice(page.indexOf('<section class="hm-hero"'), page.indexOf('<section class="hm-try"'));
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The size written inside a lossy webp file. */
const webpSize = (b: Buffer) => { expect(b.toString("latin1", 8, 16)).toBe("WEBPVP8 "); return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }; };

describe("first screen", () => {
  it("keeps the headline number and claim from the data", () => {
    expect(words(hero)).toContain(`${h.total.toLocaleString("en-US")} plants are on a noxious or invasive plant list in ${h.stateName}.`);
  });

  it("says in one sentence what it does and for whom, in list words", () => {
    expect(words(hero)).toContain("Buying plants? Paste your list, or check a shop's plant page, and see which ones are on your state's noxious or invasive lists.");
    expect(words(hero)).not.toMatch(/\bban(s|ned)?\b/i);
  });

  it("has one button, the sample garden, and it opens the normal check with the sample filled in", () => {
    expect(hero.match(/class="btn"/g)).toHaveLength(1);
    expect(hero).toMatch(new RegExp(`<a class="btn" href="${esc(sampleGardenHref.replace(/&/g, "&amp;"))}"[^>]*>Try a sample garden</a>`));
    const url = new URL(sampleGardenHref, "http://x");
    expect(url.pathname).toBe("/result");
    expect(url.searchParams.get("state")).toBe("CA");
    expect(url.searchParams.get("list")).toBe(SAMPLE_GARDEN);
  });

  it("leaves the forms for one scroll down", () => {
    expect(hero).not.toContain("<form");
    expect(page.slice(page.indexOf('<section class="hm-try"'))).toContain("Check my plants");
  });
});

describe("sample garden", () => {
  const { items, notice, capped } = checkList(SAMPLE_GARDEN, "CA");
  const rungs = Object.fromEntries(items.map((i) => [i.v.input_text, i.v.rung]));

  it("reads every line as a plant", () => {
    expect(items).toHaveLength(SAMPLE_GARDEN.split("\n").length);
    expect(notice).toBeNull();
    expect(capped).toBe(false);
    for (const i of items) expect(i.v.usda_symbol, i.v.input_text).toBeTruthy();
  });

  it("opens on a plant that is on a law list, and has plants on no list too", () => {
    expect(items[0].v.rung).toBe("LAW");
    expect(rungs).toMatchInlineSnapshot(`
      {
        "Burning bush": "NL",
        "Butterfly bush": "ADV",
        "California poppy": "NL",
        "Scotch broom": "LAW",
      }
    `);
  });
});

describe("the answers the sample button shows on the page", () => {
  it("are the full check's own answers, in its order and its words", () => {
    const { items } = checkList(SAMPLE_GARDEN, h.state);
    expect(h.sample.map((a) => a.words)).toEqual(items.map((i) => chipWords(i.v, todayISO())));
    expect(h.sample).toMatchInlineSnapshot(`
      [
        {
          "icon": "▲",
          "name": "Scotch broom",
          "tone": "bad",
          "words": "On California's noxious weed list",
        },
        {
          "icon": "◆",
          "name": "Butterfly bush",
          "tone": "info",
          "words": "On California's invasive plant watch list (advice, not a law)",
        },
        {
          "icon": "○",
          "name": "California poppy",
          "tone": "ok",
          "words": "Not on any list I check for California",
        },
        {
          "icon": "○",
          "name": "Burning bush",
          "tone": "ok",
          "words": "Not on any list I check for California",
        },
      ]
    `);
  });
  it("are on the page with no script, right under the first screen, every row with its answer", () => {
    expect(hero).toContain("card-top.webp");
    const tryIt = page.slice(page.indexOf('<section class="hm-try"'), page.indexOf('<section class="hm-say"'));
    expect(tryIt).toContain('data-run="done"');
    for (const a of h.sample) { expect(words(tryIt)).toContain(a.name); expect(words(tryIt)).toContain(a.words); }
    expect(tryIt.match(/data-tone="bad"/g)).toHaveLength(h.sample.filter((a) => a.tone === "bad").length);
  });
});

describe("the plants named instead", () => {
  it("are real swaps the checker offers for that plant, and are on the page", () => {
    const items = checkList(SAMPLE_GARDEN, h.state).items;
    expect(Object.keys(h.instead).length).toBeGreaterThan(0);
    for (const [name, native] of Object.entries(h.instead)) {
      const item = items.find((i) => i.v.input_text.toLowerCase() === name.toLowerCase());
      expect(item?.swaps?.map((s) => s.common.toLowerCase())).toContain(native.toLowerCase());
      expect(words(page)).toContain(`Plant instead: ${native}`);
    }
  });
  it("quotes the shop audit's own numbers and sentence", () => {
    expect(words(page)).toContain(`${AUDIT.found} of ${AUDIT.of} listings leave open a state that bans selling the plant`);
  });
});

describe("the packets", () => {
  it("each have a small drawing for phones", () => { for (const k of h.packets) expect(readFileSync(`public/clips/plates-clean/${k.file}-s.webp`).length).toBeGreaterThan(5000); });
});

describe("nothing moves on scroll (Vedhanth, Dec 24: too many effects, then: keep some effects)", () => {
  const css = readFileSync("app/home.css", "utf8"), pkg = JSON.parse(readFileSync("package.json", "utf8"));
  it("has no animation or 3D library", () => { for (const lib of ["gsap", "lenis", "three"]) expect({ ...pkg.dependencies, ...pkg.devDependencies }).not.toHaveProperty(lib); });
  it("has no glow, blur, pinned scene, scroll-linked motion or sideways gallery", () => {
    expect(css).not.toMatch(/radial-gradient|blur\(|text-shadow|backdrop-filter|position:(fixed|sticky)|overflow-x:(auto|scroll)|scroll-snap|animation-timeline|view-timeline/);
  });
  it("has only the entrance and the list check, and the entrance is over before 600 ms", () => {
    expect([...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]).sort()).toEqual(["hm-land", "hm-rise", "hm-scan", "hm-stamp"]);
    const ins = [...page.matchAll(/data-in="[^"]*" style="--in:(\d+)"/g)].map((m) => Number(m[1]));
    const rise = css.match(/animation:hm-rise \.(\d+)s[^;]*;\s*animation-delay:calc\(var\(--in\) \* (\d+)ms\)/);
    expect(ins.length).toBeGreaterThan(0);
    expect(rise).not.toBeNull();
    expect(Number(`0.${rise![1]}`) * 1000 + Math.max(...ins) * Number(rise![2])).toBeLessThan(600);
  });
  it("only animates transform and opacity", () => {
    for (const [, body] of css.matchAll(/@keyframes [\w-]+ \{([^@]*?)\}\s*\n/g)) {
      for (const [, prop] of body.matchAll(/([a-z-]+):/g)) expect(["opacity", "transform"]).toContain(prop);
    }
  });
});

describe("the card picture", () => {
  it("shows the same answer the checker gives today (if this fails, rerun scripts/card-shot.mjs)", () => {
    expect(shot.state).toBe(h.state);
    expect(shot.plant).toBe(h.demo.plant.toLowerCase().replace(/ /g, "-"));
    expect(shot.words).toContain(`▲ ${h.demo.headline}`);
    expect(shot.words).toContain(h.demo.reason);
    const { entries } = checkList(h.demo.plant, h.state).items[0].v;
    const sources = shot.words.filter((w) => w.includes("Source: "));
    expect(sources).toHaveLength(entries.length);
    entries.forEach((e, i) => expect(sources[i]).toMatch(new RegExp(`Source: ${esc(e.list_name)}, ${esc(dateWords(e))}$`)));
  });

  it("has the size the page says, and is the top of the whole card at the same width, cut under the verdict", () => {
    const top = webpSize(readFileSync("public/clips/card-top.webp")), full = webpSize(readFileSync("public/clips/card-full.webp"));
    expect(top).toEqual(shot.top);
    expect(full).toEqual({ width: shot.full.width, height: shot.full.height });
    expect(top.width).toBe(full.width);
    expect(top.height).toBeLessThan(full.height);
    expect(hero).toContain(`width="${shot.top.width}" height="${shot.top.height}"`);
  });

  it("is really those pixels of the whole card, not a redrawn one", async () => {
    const raw = (file: string) => sharp(`public/clips/${file}`).extract({ left: 0, top: 0, width: shot.top.width, height: shot.top.height }).greyscale().raw().toBuffer();
    const [a, b] = await Promise.all([raw("card-top.webp"), raw("card-full.webp")]);
    const off = a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
    expect(off).toBeLessThan(2); // out of 255: only the webp squeeze differs
  });
});

describe("one tool, once", () => {
  it("has one form on the page, in the second section, and the last section links up to it", () => {
    expect(page.match(/<form/g)).toHaveLength(1);
    const tool = page.slice(page.indexOf('<section class="hm-try" id="check"'), page.indexOf('<section class="hm-say"'));
    expect(tool).toContain('id="check-form"');
    expect(page.slice(page.indexOf('<section class="hm-close"'))).toContain('href="#check"');
  });
  it("keeps the watch-list note word for word, with the sources, away from the headline number", () => {
    const say = words(page.slice(page.indexOf('<section class="hm-say"'), page.indexOf('<section class="hm-row"')));
    expect(say).toContain(`${h.stateName}'s lists checked ${h.checkedOn}`);
    expect(say.indexOf(`I left out ${h.watchOnly} plants that are only named on a watch list.`)).toBeGreaterThan(say.indexOf("How I got this"));
  });
  it("shows every packet without scripts, and the lead packet's line is the checker's own", () => {
    expect(page.match(/class="hm-packet"/g)).toHaveLength(h.packets.length);
    expect(words(page)).toContain(h.packets[0].reason);
    expect(page).toContain(`See all ${h.packets.length}`);
  });
  it("has at most three background changes and one crimped seam", () => {
    const css = readFileSync("app/home.css", "utf8");
    expect(css).not.toContain("conic-gradient");
    expect(css.match(/repeat-x/g)).toHaveLength(1);
    const order = [...page.matchAll(/<section class="(hm-[a-z]+)"/g)].map((m) => css.match(new RegExp(`\\.${m[1]} \\{ background:var\\((--[a-z]+)\\)`))?.[1]);
    expect(order).not.toContain(undefined);
    expect(order.filter((c, i) => i > 0 && c !== order[i - 1]).length).toBeLessThanOrEqual(3);
  });
});
