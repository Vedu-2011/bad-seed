import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Method from "@/app/method/page";
import { splitList } from "@/lib/clean";
import { buildIndex, matchName, nameCheckFor } from "@/lib/match";

const saved = (f: string) => JSON.parse(fs.readFileSync(`public/benchmark/${f}`, "utf8"));
const [before, after] = [saved("fresh-200-baselines.json"), saved("fresh-200-after.json")];
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const page = renderToStaticMarkup(createElement(Method));
const section = page.slice(page.indexOf('id="accuracy"'), page.indexOf("Real titles, first test"));

describe("the 200 new titles on /method", () => {
  it("before and now are scores on the same sealed titles, and the finished reader ran once", () => {
    expect(after.set_sha256).toBe(before.set_sha256);
    expect(after.tries).toHaveLength(1);
  });

  it("every count adds up to the titles in its group", () => {
    for (const reader of [...Object.values<any>(before.readers), ...Object.values<any>(after.readers)]) {
      for (const g of [reader.plants, reader.goods, reader.plants_never_run_by_my_readers]) expect(g.right + g.variety + g.wrong + g.cant_tell).toBe(g.total);
    }
  });

  it("each row of the table shows its own reader's counts, in the order of the headings", () => {
    const rows = [...section.matchAll(/<tr><th scope="row">(.*?)<\/th>(.*?)<\/tr>/g)].map((m) => `${words(m[1])}: ${words(m[2])}`);
    const row = (name: string, { right, wrong, cant_tell }: Record<string, number>) => `${name}: ${right} ${wrong} ${cant_tell}`;
    expect([...section.matchAll(/<th scope="col">(.*?)<\/th>/g)].map((m) => words(m[1])).slice(1)).toEqual(["Right", "Wrong", "Can't tell"]);
    expect(rows).toEqual([
      row("Before", before.readers.live_paste_box.plants), row("Now", after.readers.paste_box.plants),
      row("Before", before.readers.live_extension_title_only.plants), row("Now", after.readers.extension_title_only.plants),
      row("Claude Opus 5.6", before.readers.plain_claude.plants),
    ]);
  });

  it("the example of a split title is what the paste box does today", () => {
    expect(words(section)).toContain("it reads “Mint, Apple” as mint and an apple tree");
    const read = (f: string) => JSON.parse(fs.readFileSync(`public-data/live/${f}`, "utf8"));
    const index = buildIndex(read("bundle.json").taxa, read("names_other.json"), undefined, read("shop_names.json"));
    const plants = splitList("Mint, Apple", 50, nameCheckFor(index)).map((i) => index.bySymbol.get(matchName(i, index).usda_symbol ?? "")?.accepted_name);
    expect(plants).toEqual(["Mentha", "Malus pumila"]);
  });

  it("the words that are typed on the page are what the score files say", () => {
    // Arrange
    const { paste_box: box, extension_title_only: ext } = after.readers;
    // "it was never a different plant": no wrong plant, and no plant for a tool or a bag of soil
    for (const r of [box, ext]) expect([r.plants.wrong, r.goods.wrong]).toEqual([0, 0]);
    // "for each of my readers now"
    expect(ext.plants.variety).toBe(box.plants.variety);
    // "All of them come from 8 shops", "Half were picked because the plant is on a list"
    const { drawn } = JSON.parse(fs.readFileSync("scripts/benchmark/fresh-200/manifest.json", "utf8"));
    expect([drawn.listed.shops, drawn.not_listed.shops]).toEqual([8, 8]);
    expect(box.listed.total).toBe(box.plants.total / 2);
    // "Claude Opus 5.6"
    expect(before.plain_claude.model).toBe("claude-opus-5-6");
  });

  it("the page never calls a changed reader the one that was scored", () => {
    const inRepo = () => { try { execFileSync("git", ["cat-file", "-e", after.reader_commit], { stdio: "ignore" }); return true; } catch { return false; } };
    if (!inRepo()) return; // a shallow copy has no history to compare with
    const changed = execFileSync("git", ["diff", "--name-only", after.reader_commit, "--", "lib/match.ts", "lib/clean.ts", "lib/shopnames.ts", "lib/title.ts", "lib/pagename.ts", "lib/shared-names.json", "lib/crop-kinds.json", "public-data/live/names_other.json", "public-data/live/shop_names.json"], { encoding: "utf8" });
    expect(changed, "the reader changed after its one run: don't score the same titles again, reword \"the reader you use now\" on /method").toBe("");
  });
});
