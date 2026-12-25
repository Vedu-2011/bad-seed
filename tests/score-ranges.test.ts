import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Method from "@/app/method/page";
import { ScoreRanges } from "@/components/method/ScoreRanges";
import { countRow, SCORES } from "@/lib/scores";
// @ts-expect-error a plain Node script with no types
import { build, devpostTables, OUT, share, wilson } from "../scripts/score-ranges.mjs";

const read = (f: string) => fs.readFileSync(f, "utf8");
const json = (f: string) => JSON.parse(read(f));
const flat = (s: string) => s.replace(/\s+/g, " ");
const page = flat(renderToStaticMarkup(createElement(Method)).replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"'));
const devpost = flat(read("docs/story/DEVPOST.md"));
const rows = SCORES.titles.flatMap((t) => t.rows);
const row = (id: string) => rows.find((r) => r.id === id)!;

describe("the score file", () => {
  it("is what the script makes from the data files today", () => expect(json(OUT)).toEqual(JSON.parse(JSON.stringify(build()))));

  it("gives every score its size, its range and its coverage", () => {
    for (const r of rows) {
      expect(r.right + r.variety + r.wrong + r.cant_tell, r.id).toBe(r.n);
      expect(r.coverage.count, r.id).toBe(r.n - r.cant_tell);
      for (const v of [r.coverage, r.right_of_all]) {
        expect(v.of, r.id).toBe(r.n);
        expect(v.range_95[0], r.id).toBeLessThanOrEqual(v.pct);
        expect(v.range_95[1], r.id).toBeGreaterThanOrEqual(v.pct);
      }
    }
  });

  it("uses the Wilson formula", () => {
    expect(wilson(5, 10)[0]).toBeCloseTo(0.2366, 4); // a textbook case
    expect(wilson(5, 10)[1]).toBeCloseTo(0.7634, 4);
    expect(wilson(0, 10)[0]).toBe(0);
    expect(share(0, 0)).toBeNull();
    expect(() => share(3, 2)).toThrow();
  });

  it("agrees with the ranges the 200-title run saved for itself", () => {
    const own = json("public/benchmark/fresh-200-baselines.json").readers;
    for (const [id, key] of [["fresh200-claude", "plain_claude"], ["fresh200-box", "live_paste_box"], ["fresh200-ext", "live_extension_title_only"]] as const) {
      const [low, high] = own[key].plants.range_95_by_title.right;
      expect(row(id).right_of_all.range_95[0], id).toBeCloseTo(low * 100, 0);
      expect(row(id).right_of_all.range_95[1], id).toBeCloseTo(high * 100, 0);
    }
  });

  it("scores the reader the site's own set 1 file scores", () => {
    const runs = fs.readdirSync("scripts/benchmark/set1-runs").map((f) => json(`scripts/benchmark/set1-runs/${f}`));
    expect(runs).toContainEqual(json("public/benchmark/app-heldout.json"));
  });
});

describe("the write-up", () => {
  it.each(Object.entries(devpostTables() as Record<string, string>))("holds the script's %s table word for word", (_, table) => expect(read("docs/story/DEVPOST.md")).toContain(table));

  it("prints the same counts and ranges in its sentences", () => {
    const real = row("real100-box"), box = row("fresh200-box"), claude = row("fresh200-claude"), open = countRow("audit-open");
    const range = (v: { whole: { range_95: [number, number] } }) => `${v.whole.range_95[0]} to ${v.whole.range_95[1]}%`;
    for (const line of [
      `named a plant on ${real.coverage.whole.pct}% of them and was right on ${real.right_of_all.whole.pct}% (95% range ${range(real.right_of_all)})`,
      `the paste box got ${box.right} right (${box.right_of_all.whole.pct}%, range ${range(box.right_of_all)})`,
      `plain Claude got ${claude.right} right (${claude.right_of_all.whole.pct}%, range ${range(claude.right_of_all)})`,
      `Of the ${open.rate.of} listings that name a regulated plant, ${open.rate.count} didn't rule out`,
      `(${open.rate.pct}%, 95% range ${open.rate.range_95[0]} to ${open.rate.range_95[1]}%)`,
    ]) expect(devpost).toContain(line);
    for (const [id, who] of [["fresh200-box", "the paste box's range on the 200 titles below"], ["fresh200-newer-box", "the newer version's"]]) {
      const r = row(id), [low, high] = r.right_range_by_shop!;
      expect(devpost).toContain(`${who} goes from ${range(r.right_of_all)} to ${low} to ${high}%`);
    }
    for (const id of ["set1-box", "set1-audit", "set1-exact"]) expect(devpost, id).toContain(range(row(id).right_of_all));
    const goods = (id: string) => SCORES.cant_tell.find((r) => r.id === id)!.right;
    expect(devpost).toContain(`on all ${goods("goods-box").of} (95% range ${range(goods("goods-box"))}), and Claude did on ${goods("goods-claude").count} (${range(goods("goods-claude"))})`);
    expect(goods("goods-box").count).toBe(goods("goods-box").of);
  });
});

describe("/method", () => {
  const clean = (h: string) => flat(h.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'")).trim();
  const tableRows = renderToStaticMarkup(createElement(ScoreRanges)).split("<tr>").slice(1).map((h) => clean(h.split("</tr>")[0]));
  type S = { whole: { pct: number; range_95: [number, number] } } | null;
  const cell = (v: S) => (v ? `${v.whole.pct}% ${v.whole.range_95[0]}–${v.whole.range_95[1]}` : "none no answers");

  it("prints each reader's counts, coverage, scores and ranges in its own row", () => {
    for (const r of rows) {
      const [low, high] = r.wrong_of_all.whole.range_95;
      expect(tableRows, r.id).toContain(`${r.reader} ${r.right} right, ${r.variety > 0 ? `${r.variety} wrong variety, ` : ""}${r.wrong} wrong (${low}–${high}%), ${r.cant_tell} can't tell, of ${r.n} ${cell(r.coverage)} ${cell(r.right_of_all)} ${cell(r.right_of_answered)}`);
    }
    for (const r of SCORES.cant_tell) expect(tableRows, r.id).toContain(`${r.reader} ${r.right.count} of ${r.right.of} ${cell(r.right)}`);
  });

  it("prints each count's percent, range and coverage in its own row", () => {
    for (const r of [...SCORES.audit, ...SCORES.states]) {
      const low = r.rate_if_strict ?? r.rate, two = low.count !== r.rate.count;
      const settled = r.coverage ? `${r.coverage.whole.pct}% ${r.coverage.count} of ${r.coverage.of}` : "all";
      expect(tableRows, r.id).toContain(`${r.what} ${two ? `${low.count} to ` : ""}${r.rate.count} of ${r.rate.of} ${two ? `${low.pct}–` : ""}${r.rate.pct}% ${low.range_95[0]}–${r.rate.range_95[1]} ${settled}`);
    }
  });

  it("does not call a shop settled when its pages could still be open", () => {
    expect(countRow("audit-shops").coverage).toMatchObject({ count: 4, of: 6 });
    expect(countRow("audit-shops-without-biggest").coverage).toMatchObject({ count: 3, of: 5 });
  });

  it("says whether the newer version is on the site, on the page and in the write-up", () => {
    expect(page.includes("it isn't on the site or in the extension yet")).toBe(!SCORES.newer_is_live);
    expect(devpost.includes("It isn't on the site yet.")).toBe(!SCORES.newer_is_live);
  });

  it("has the box of limits", () => {
    const box = page.slice(page.indexOf("What this can't tell you", page.indexOf("Every score, with its size and range")));
    for (const words of ["AI wrote the answers", "No botanist checked", "8 shops", "Shops change their listings", "This is not legal advice", "I haven't measured that"]) expect(box).toContain(words);
    expect(box).toContain(`${countRow("audit-sold-out").rate.count} of the ${countRow("audit-open").rate.count} open pages`);
  });
});
