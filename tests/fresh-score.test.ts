import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { describe, expect, it } from "vitest";

const saved = (f: string) => JSON.parse(fs.readFileSync(`public/benchmark/${f}`, "utf8"));
const [before, after] = [saved("fresh-200-baselines.json"), saved("fresh-200-after.json")];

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

  it("the words that are typed on the page are what the score files say", () => {
    // Arrange
    const { paste_box: box, extension_title_only: ext } = after.readers;
    // "My reader did neither": no wrong plant, and no plant for a tool or a bag of soil
    for (const r of [box, ext]) expect([r.plants.wrong, r.goods.wrong]).toEqual([0, 0]);
    // "for each of my readers now"
    expect(ext.plants.variety).toBe(box.plants.variety);
    // "Claude Opus 5.6"
    expect(before.plain_claude.model).toBe("claude-opus-5-6");
  });

  it("the page never calls a changed reader the one that was scored", () => {
    const inRepo = () => { try { execFileSync("git", ["cat-file", "-e", after.reader_commit], { stdio: "ignore" }); return true; } catch { return false; } };
    if (!inRepo()) return; // a shallow copy has no history to compare with
    const changed = execFileSync("git", ["diff", "--name-only", after.reader_commit, "--", "lib/match.ts", "lib/clean.ts", "lib/shopnames.ts", "public-data/live/names_other.json", "public-data/live/shop_names.json"], { encoding: "utf8" });
    expect(changed, "the reader changed after its one run: don't score the same titles again, reword \"the reader you use now\" on /method").toBe("");
  });
});
