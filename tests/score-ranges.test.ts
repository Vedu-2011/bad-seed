import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Method from "@/app/method/page";
import { ScoreRanges } from "@/components/method/ScoreRanges";
import { todayISO } from "@/lib/dates";
import { countRow, SCORES } from "@/lib/scores";
// @ts-expect-error a plain Node script with no types
import { californiaCount } from "../scripts/california-count.mjs";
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

  it("leads with how often it's wrong, then how much it misses, then plain Claude", () => {
    const box = row("fresh200-box"), claude = row("fresh200-claude"), results = devpost.slice(devpost.indexOf("## Results"));
    const said = [
      `**On ${box.n} fresh real shop titles, ${box.wrong} of Bad Seed's ${box.coverage.count} answers was wrong.** That's partly because it answers so few.`,
      `It said "Can't tell" for the other ${box.cant_tell}, so it misses most real titles.`,
      `Plain Claude reads far more of the same ${claude.n}, and ${claude.wrong} of its ${claude.coverage.count} answers were wrong.`,
      `My ${box.coverage.count} answers are too few to say which one is wrong less often.`,
      "| Reader, same 200 titles |",
    ].map((line) => results.indexOf(line));
    expect(said[0]).toBe("## Results ".length);
    expect(said).toEqual([...said].sort((a, b) => a - b));
    expect(box.variety).toBe(0); // or the first line would have to say so
    // "Too few to say": the two wrong rates' 95% ranges overlap.
    const wrongRange = (r: typeof box) => share(r.wrong, r.coverage.count).range_95 as [number, number];
    expect(wrongRange(box)[1]).toBeGreaterThan(wrongRange(claude)[0]);
    expect(wrongRange(claude)[1]).toBeGreaterThan(wrongRange(box)[0]);
  });

  it("shows the weak score beside plain Claude's, with sizes and ranges", () => {
    const rowsShown = read("docs/story/DEVPOST.md").split("\n").filter((l) => l.startsWith("| "));
    for (const [id, who] of [["fresh200-box", "**Bad Seed's paste box**"], ["fresh200-claude", "**Plain Claude**"], ["fresh200-newer-box", "newer paste box"]]) {
      const r = row(id), line = rowsShown.find((l) => l.includes(who));
      expect(line, id).toContain(`| ${r.wrong} of ${r.coverage.count}${r.variety ? `, plus ${r.variety} wrong variety` : ""} | ${r.cant_tell} | ${r.right} (${r.right_of_all.whole.pct}%) |`);
    }
    const range = (id: string) => row(id).right_of_all.whole.range_95.join(" to "), old = row("real100-box");
    expect(devpost).toContain(`On the ${row("fresh200-box").n} titles, the 95% range for right answers is ${range("fresh200-box")}% for the paste box, ${range("fresh200-claude")}% for plain Claude and ${range("fresh200-newer-box")}% for the newer paste box.`);
    expect(old.variety).toBe(0);
    expect(devpost).toContain(`On ${old.n} earlier real titles, where an AI wrote the answer key, the paste box got ${old.right} right, ${old.wrong} wrong and ${old.cant_tell} "Can't tell" (${old.right_of_all.whole.pct}% right, range ${range("real100-box")}%).`);
    for (const [id, who] of [["audit-open", "Shop pages naming a regulated plant"], ["state-MN", "Minnesota's listed plants"], ["state-CA", "Plants on California's own noxious weed list"]]) {
      const { rate } = countRow(id), line = rowsShown.find((l) => l.includes(who));
      expect(line, id).toContain(`| ${rate.count} of ${rate.of} | ${rate.pct.toFixed(1)}% (${rate.range_95[0].toFixed(1)} to ${rate.range_95[1].toFixed(1)}) |`);
    }
    // The first result a reader meets is the weak one.
    expect(rowsShown[1]).toContain("**Bad Seed's paste box**, live on Dec 25");
  });

  it("keeps each caveat beside the number that needs it", () => {
    const soldOut = countRow("audit-sold-out").rate, seen = row("fresh200-newer-box").n - row("fresh81-newer-box").n;
    const stats = json("data/research/stats.json"), mn = stats.states.find((s: { state: string }) => s.state === "MN");
    for (const line of [
      `at ${countRow("audit-shops").rate.of} shops I picked; ${soldOut.count} of the ${soldOut.of} pages were sold out on Dec 20`,
      `out of ${stats.sellers_checked} sellers I checked (${mn.plants_counted_by_kind["Specially regulated"]} of the ${mn.plants_counted} plants can still be sold, with extra rules)`,
      `all ${countRow("state-CA").rate.count} sold as seed, and I couldn't settle whether the sales rule covers seed`,
      `My tagline says shoppers can still buy plants like these. I found ${countRow("state-CA").rate.count} for sale to California, the ones in the last row.`,
      "\"Wrong variety\" means the right plant but the wrong variety, and I don't count it as right",
      `had already run on ${seen} of the ${row("fresh200-box").n} as a draft, so its score isn't a clean one`,
      `On my ${row("set1-box").n} made-up titles the newer one got ${row("set1-newer-box").wrong} wrong to the site's ${row("set1-box").wrong}, too close to call`,
      "Code made the answer key from the scientific name each shop prints, and no botanist checked it",
      "a plant can be on a list and still be legal to sell",
      "A 95% range shows how far a result could move just from which titles or pages I used.",
      "None of this means a seller broke a law",
      "I haven't measured whether it changes what people buy",
    ]) expect(devpost).toContain(line);
    // "Too close to call": each reader's wrong count sits inside the other one's 95% range.
    const [newer, box] = [row("set1-newer-box"), row("set1-box")], inside = (x: number, [low, high]: number[]) => x >= low! && x <= high!;
    expect([inside(newer.wrong_of_all.whole.pct, box.wrong_of_all.whole.range_95), inside(box.wrong_of_all.whole.pct, newer.wrong_of_all.whole.range_95)]).toEqual([true, true]);
  });

  it("has the list and plant counts the app's own data gives", () => {
    const entries = json("public-data/live/bundle.json").entries as { state: string; list_name: string; legal_effect: string; sale_quote?: string | null }[];
    const places = new Set(entries.map((e) => e.state).filter((s) => s !== "US")), lists = new Set(entries.map((e) => `${e.state}|${e.list_name}`));
    const quoted = new Set(entries.filter((e) => e.legal_effect === "sale_ban" && e.sale_quote).map((e) => e.state));
    expect(devpost).toContain(`${lists.size} lists, ${entries.length.toLocaleString("en-US")} rows: the federal noxious weed list and lists for ${places.size - 1} states and Washington, D.C.`);
    expect(places.has("DC")).toBe(true);
    expect(devpost).toContain(`The README links all ${lists.size} lists`);
    expect(devpost).toContain(`which is ${quoted.size} states so far`);
    const california = californiaCount(entries, json("public-data/live/lists.json"), todayISO()), listed = california.headline;
    expect(new Set(entries.filter((e) => e.state === "CA" || e.state === "US").map((e) => `${e.state}|${e.list_name}`)).size).toBe(4);
    expect(devpost).toContain(`The ${listed} in my tagline counts plants on four lists for California, one of them federal. Being listed doesn't always mean banned: ${california.law} have their own line on a law list, and the other ${california.advice} are mostly there as advice.`);
    expect(devpost.indexOf(String(listed))).toBe(devpost.indexOf(`${listed} in my tagline`)); // said where the number first appears
    expect(read("docs/story/DEVPOST-FIELDS.md")).toContain(`**Tagline:** ${listed} plants are listed noxious or invasive in California.`);
  });

  it("fits in 12,000 characters, has no long dashes, and keeps the reason line", () => {
    const text = read("docs/story/DEVPOST.md");
    expect(text.length).toBeLessThan(12_000);
    expect(text).not.toMatch(/[\u2013\u2014]/);
    expect(text).toContain("\nI built Bad Seed because people shouldn't have to know their state's weed law just to buy a plant.\n");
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

  it("keeps the second shop check in its own table, with its label and both ranges", () => {
    const second = SCORES.second_check, file = json("public/data/audit-second-check.json"), html = renderToStaticMarkup(createElement(ScoreRanges));
    const tables = html.split("<table").slice(1).map((t) => clean(t.split("</table>")[0])), mine = tables.filter((t) => t.includes(second.row.what));
    expect(second.row.rate).toMatchObject({ count: file.headline.hits, of: file.headline.listings, pct: file.headline.rate_pct, range_95: file.headline.wilson_95 });
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain("11 of 192 5.7% 3.2–10 24% 46 of 192");
    for (const r of [...SCORES.audit, ...SCORES.states]) expect(mine[0], r.id).not.toContain(r.what);
    expect(page).toContain("My second shop check: AI + rules, not checked by a person.");
    expect(page).toContain("never add it to the first one");
    expect(page).toContain("the range goes from 3.2–10.0% to 0.6–24.4%");
    expect(page).not.toMatch(/17 of 266/);
  });

  it("names the right number of states", () => {
    expect(SCORES.states).toHaveLength(json("data/research/stats.json").states.length);
    expect(page).toContain(`Plants for sale in ${SCORES.states.length} states`);
    expect(page).toContain(`listed plants I found for sale online in ${SCORES.states.length} states`);
    expect(page).not.toMatch(/four states/);
  });

  it("says how much wider the ranges get, and what the newer version had already seen", () => {
    const range = (r: readonly [number, number]) => `${r[0]}–${r[1]}%`;
    for (const [id, who] of [["fresh200-box", "the paste box on the 200 titles"], ["fresh200-newer-box", "the newer version's"]]) {
      const r = row(id), wider = r.right_range_by_shop!;
      expect(wider[0], id).toBeLessThan(r.right_of_all.whole.range_95[0]);
      expect(wider[1], id).toBeGreaterThan(r.right_of_all.whole.range_95[1]);
      expect(page).toContain(`${who} goes from ${range(r.right_of_all.whole.range_95)} to ${range(wider)}`);
    }
    const plants = json("scripts/benchmark/ranges-audit-set1.json"), key = json("public/benchmark/app-heldout.json").paste_box;
    expect(plants.right.count).toBe(row("set1-audit").right);
    expect(page).toContain(`Set 1 has only ${plants.plants} plants with ${key.expected_resolvable / plants.plants} titles each, plus ${key.total - key.expected_resolvable} titles that name no plant`);
    expect(page).toContain(`the audit reader's ${plants.right.count}% on set 1 is about ${range(plants.right.by_plant)}`);
    expect(page).toContain(`had already run on ${row("fresh200-newer-box").n - row("fresh81-newer-box").n} of the 200 titles`);
    expect(page).toContain("“Wrong variety” means the right plant but the wrong variety. I don't count it as right.");
    expect(row("fresh200-claude").right_of_all.count).toBe(row("fresh200-claude").right);
    const speed = json("public/benchmark/fresh-200-speed.json").plain_claude;
    expect(page).toContain(`about ${Math.round(speed.seconds_per_title.middle)} second a title (the middle of ${speed.titles}) and cost about ${(speed.usd_per_title * 100).toFixed(2)} cents each`);
  });

  it("keeps the ranges that used to be in the write-up", () => {
    const row_ = (id: string) => tableRows.filter((l) => l.startsWith(`${row(id).reader} ${row(id).right} right, `));
    for (const id of ["set1-box", "set1-audit", "set1-exact"]) {
      const [low, high] = row(id).right_of_all.whole.range_95;
      expect(row_(id).some((l) => l.includes(`${row(id).right_of_all.whole.pct}% ${low}–${high}`)), id).toBe(true);
    }
    const goods = (id: string) => SCORES.cant_tell.find((r) => r.id === id)!;
    expect(goods("goods-box").right.count).toBe(goods("goods-box").right.of);
    for (const id of ["goods-box", "goods-claude"]) {
      const g = goods(id), [low, high] = g.right.whole.range_95;
      expect(tableRows, id).toContain(`${g.reader} ${g.right.count} of ${g.right.of} ${g.right.whole.pct}% ${low}–${high}`);
    }
  });

  it("says how the shop check got from every listing down to the pages it counts", () => {
    const c = json("public/data/audit-public.json").counts, n = (x: number) => x.toLocaleString("en-US");
    expect(page).toContain(`read ${n(c.listings_read)} listings at ${c.sellers_read} shops`);
    expect(page).toContain(`${n(c.matched_to_usda_plant)} listings matched a USDA plant and ${c.on_a_state_law_list_by_resolver} of those were on a state's law list. I kept the ${c.page_confirms_species} whose pages name the same species`);
  });

  it("does not call a shop settled when its pages could still be open", () => {
    expect(countRow("audit-shops").coverage).toMatchObject({ count: 4, of: 6 });
    expect(countRow("audit-shops-without-biggest").coverage).toMatchObject({ count: 3, of: 5 });
  });

  it("says whether the newer version is on the site, on the page and in the write-up", () => {
    expect(page.includes("it isn't on the site or in the extension yet")).toBe(!SCORES.newer_is_live);
    expect(devpost.includes("newer paste box, not on the site yet |")).toBe(!SCORES.newer_is_live);
  });

  it("has the box of limits", () => {
    const box = page.slice(page.indexOf("What this can't tell you", page.indexOf("Every score, with its size and range")));
    for (const words of ["AI wrote the answers", "No botanist checked", "8 shops", "Shops change their listings", "This is not legal advice", "I haven't measured that"]) expect(box).toContain(words);
    expect(box).toContain(`${countRow("audit-sold-out").rate.count} of the ${countRow("audit-open").rate.count} open pages`);
  });
});
