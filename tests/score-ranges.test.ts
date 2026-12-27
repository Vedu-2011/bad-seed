import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Audit from "@/app/audit/page";
import Method from "@/app/method/page";
import { RealTitleTests } from "@/components/method/RealTitleTests";
import { TitleSets } from "@/components/method/TitleSets";
import { ScoreRanges } from "@/components/method/ScoreRanges";
import { QUESTION, YES } from "@/lib/confirm";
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
const SENTENCE = "The reader guessed wrong too often, so it now asks before it answers.";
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

  // Words, small table, two paragraphs, in this order, and nothing else in the section.
  it("answers in one sentence, one small table and two short paragraphs", () => {
    const { paste } = SCORES.ask_first, now = json("scripts/benchmark/confirm-first/after.json"), total = paste.first_right.count - now.paste.first_plant_changed, results = devpost.slice(devpost.indexOf("## Results"), devpost.indexOf("## After the warning"));
    const cant = paste.cant_tell, audit = countRow("audit-open").rate, mn = countRow("state-MN").rate, ca = countRow("state-CA").rate, claude = row("fresh200-claude"), first = SCORES.title_sets[0];
    const { sellers_checked: sellers, states } = json("data/research/stats.json");
    const said = [
      `**On ${paste.n} new shop titles, Bad Seed's first guess was the right plant ${paste.first_right.count} times. It now asks about every title before it answers.**`,
      `| What it does with the ${paste.n} titles | Titles | First guess right |`,
      `| Asks "${QUESTION}" | ${now.paste.asked.now} | ${now.paste.asked.now} |`,
      `| Says "Can't tell" and offers names (${paste.nothing_offered} had none) | ${now.paste.cant_tell.now} | ${total - now.paste.asked.now} |`,
      `This is a recount, not a new score. In the scored run, ${paste.at_once.titles} got an answer right away from a printed scientific name, all right.`,
      `That cost one first guess, so the table adds up to ${total}.`,
      `**The shop audit.** At ${countRow("audit-shops").rate.of} shops I picked, ${audit.count} of ${audit.of} pages naming a regulated plant left open a state with a sale ban in force (${countRow("audit-sold-out").rate.count} of the ${audit.count} were sold out).`,
      `I checked ${sellers} sellers against ${states.length === 8 ? "eight" : states.length} states' lists and found ${mn.count} of Minnesota's ${mn.of} listed plants for sale with shipping there, and ${ca.count} of California's ${ca.of} (those ${ca.count} as seed).`,
      "**Against plain AI, my reader loses.**",
      `plain Claude got ${claude.right} right and mine got ${first.right}.`,
      "So Bad Seed now asks first. I haven't run Claude on the new titles.",
    ].map((line) => results.indexOf(line));
    expect(said).not.toContain(-1);
    expect(said[0]).toBe("## Results ".length);
    expect(said).toEqual([...said].sort((x, y) => x - y));
    expect(paste.at_once.titles + paste.asked.titles + cant.titles).toBe(paste.n);
    expect([paste.at_once.right, paste.asked.right]).toEqual([paste.at_once.titles, paste.asked.titles]); // so every title it asks about has the right plant, and a changed one was right before
    expect([now.paste.answered_at_once.now, now.paste.first_plant_changed, now.paste.first_plant_changed_where_it_asks]).toEqual([0, 1, 0]);
    expect(now.paste.asked.now + now.paste.cant_tell.now).toBe(paste.n);
    expect(paste.at_once.titles - paste.at_once.wrong + paste.asked.right + cant.first_right).toBe(paste.first_right.count);
    expect(json("scripts/benchmark/confirm-first/result.json").scores.paste.verdicts_before_a_yes.question_path).toBe(0);
    expect(row("fresh200-claude").coverage.count).toBeGreaterThan(Math.max(...SCORES.title_sets.map((r) => r.n - r.no_answer)));
  });

  it("ends with every set of 200, what the newest one means, then the shop audit", () => {
    const { paste, extension, prints_scientific_name: printed, fourth_prints_scientific_name: fourth, at_once_now: now } = SCORES.ask_first, results = devpost.slice(devpost.indexOf("## Full test numbers"));
    const said = [
      SENTENCE,
      `| ${paste.n} real titles in each set | Right | Wrong | No answer yet |`,
      ...SCORES.title_sets.map((r) => `| ${r.id === "ask-first" ? `**${r.name}**` : r.name} | ${r.right} | ${r.wrong}${r.variety ? `, plus ${r.variety} wrong variety` : ""} | ${r.no_answer} |`),
      "| First set, **plain Claude** instead |",
      "\"No answer yet\" means it said \"Can't tell\" or asked first.",
      `The fifth set is the one in Results, scored before I took out the right-away answers. Zero wrong could still mean up to ${Math.round(paste.at_once.wrong_share.whole.range_95[1])} in 100.`,
      `The right plant was in its first three for ${paste.top3_right.count} titles, but after a "Can't tell" its first name was wrong ${paste.cant_tell.first_wrong} of ${paste.cant_tell.titles} times. This set is easier: ${printed} titles print the scientific name (${fourth} did in the fourth), and the script skipped titles that name a variety or two plants.`,
      `The extension gave ${extension.at_once.titles} answers, ${extension.at_once.wrong} wrong (up to ${Math.round(extension.at_once.wrong_share.whole.range_95[1])} in 100). Both now give ${now.paste} before a yes. Its first plant was right for ${extension.first_right.count}.`,
      "**What the shop audit found.**",
    ].map((line) => results.indexOf(line));
    expect(said).not.toContain(-1);
    expect(said).toEqual([...said].sort((x, y) => x - y));
    expect(results.slice("## Full test numbers".length)).not.toContain("## "); // the last section
  });

  it("keeps plain Claude's row and the audit's rows with their ranges, and the older test on /method", () => {
    const rowsShown = read("docs/story/DEVPOST.md").split("\n").filter((l) => l.startsWith("| ")), old = row("real100-box"), claude = row("fresh200-claude");
    expect(rowsShown).toContain(`| First set, **plain Claude** instead | ${claude.right} | ${claude.wrong}, plus ${claude.variety} wrong variety | ${claude.cant_tell} |`);
    expect(old.variety).toBe(0);
    expect(page).toContain(`${old.reader} ${old.right} right, ${old.wrong} wrong`);
    for (const [id, who] of [["audit-open", "Shop pages naming a regulated plant"], ["state-MN", "Minnesota's listed plants"], ["state-CA", "Plants on California's own noxious weed list"]]) {
      const { rate } = countRow(id), line = rowsShown.find((l) => l.includes(who));
      expect(line, id).toContain(`| ${rate.count} of ${rate.of} | ${rate.pct.toFixed(1)}% (${rate.range_95[0].toFixed(1)} to ${rate.range_95[1].toFixed(1)}) |`);
    }
  });

  it("tells judges to say yes first, and says it asks every time", () => {
    const steps = devpost.slice(devpost.indexOf("## Try it in 60 seconds"), devpost.indexOf("## Results"));
    expect(steps).toContain(`The card asks "${QUESTION}" Press "${YES}". It says "On California's noxious weed list".`);
    expect(devpost).toContain("Say yes, or pick another, and it checks your state's lists. It asks every time.");
  });

  it("keeps each caveat beside the number that needs it", () => {
    const soldOut = countRow("audit-sold-out").rate;
    const stats = json("data/research/stats.json"), mn = stats.states.find((s: { state: string }) => s.state === "MN");
    for (const line of [
      `at ${countRow("audit-shops").rate.of} shops I picked; ${soldOut.count} of the ${soldOut.of} were sold out on Dec 20`,
      `at ${stats.sellers_checked} sellers (${mn.plants_counted_by_kind["Specially regulated"]} of the ${mn.plants_counted} can still be sold, with extra rules)`,
      `all ${countRow("state-CA").rate.count} sold as seed; I couldn't settle whether the sales rule covers seed`,
      `| ${countRow("state-CA").rate.count} of ${countRow("state-CA").rate.of} |`,
      "\"Wrong variety\" is the right plant in the wrong variety, so not right.",
      `The fifth set comes from ${SCORES.ask_first.shops} shops, and half its titles were picked because the plant is on a list`,
      "You can still say yes to the wrong plant. No shoppers took part in my tests. I haven't measured how often people do, or if the warning changes what they buy.",
      "Code made the answer key from the scientific name each shop prints, and no botanist checked it",
      "a plant can be on a list and still be legal to sell",
      "A 95% range shows how far a result could move just from which pages I used.",
      "None of this means a seller broke a law",
    ]) expect(devpost).toContain(line);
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
    expect(text.startsWith("I built Bad Seed because people shouldn't have to know their state's weed law just to buy a plant.\n")).toBe(true);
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

  it("says whether the newer version is on the site", () => {
    expect(page.includes("it isn't on the site or in the extension yet")).toBe(!SCORES.newer_is_live);
  });

  it("shows every set of real titles before and after the fix, and says the fix misses its limit", () => {
    const made = json("scripts/benchmark/live-reader-fix/result.json"), html = renderToStaticMarkup(createElement(RealTitleTests)), text = clean(html);
    const lines = html.split("<tr>").slice(1).map((h) => clean(h.split("</tr>")[0]));
    for (const set of ["newest200", "third200", "second200", "fresh200"]) for (const [short, who] of [["box", "Paste box"], ["ext", "Extension"]]) {
      for (const [id, when] of [[set === "fresh200" ? `fresh200-${short}` : `${set}-live-${short}`, "before the fix"], [`${set}-fixed-${short}`, "after the fix"]]) {
        const r = row(id!);
        expect(lines, id).toContain(`${who}, ${when}${r.variety ? ` plus ${r.variety} wrong variety` : ""} ${r.right} ${r.wrong} ${r.cant_tell}`);
      }
    }
    expect(row("third200-live-box").wrong).toBe(11); // the set that showed the problem
    const counts = (id: string) => [row(id).right, row(id).wrong, row(id).cant_tell, row(id).wrong_plant_warnings];
    const saved = (s: { right: number; wrong: number; cant_tell: number; wrong_plant_warnings: number }) => [s.right, s.wrong, s.cant_tell, s.wrong_plant_warnings];
    for (const [id, key] of [["newest200-live-box", "live_paste"], ["newest200-live-ext", "live_extension"], ["newest200-fixed-box", "fixed_paste"], ["newest200-fixed-ext", "fixed_extension"]] as const) expect(counts(id), id).toEqual(saved(made.scores[key].plants));
    expect(SCORES.notes.newest_test.passes).toEqual({ paste: false, extension: false });
    expect(text).toContain(`It missed both, with ${row("newest200-fixed-box").wrong} wrong and ${row("newest200-fixed-box").wrong_plant_warnings} of those warnings.`);
    expect(row("newest200-fixed-ext").wrong_plant_warnings).toBe(row("newest200-fixed-box").wrong_plant_warnings);
    expect(html).toContain(json("lib/unsure-names.json").source_url);
    expect(page).toContain(SENTENCE);
  });

  it("says the newest shops are the first shop check's shops, and counts the warnings a wrong answer hid", () => {
    const text = clean(renderToStaticMarkup(createElement(RealTitleTests))), missed = json("scripts/benchmark/live-reader-fix/missed.json").newest;
    const pool = json("scripts/benchmark/live-reader-fix/manifest.json").pool, audit = json("public/data/audit-public.json").counts, made = json("scripts/benchmark/live-reader-fix/result.json").scores;
    expect([pool.shops, pool.all]).toEqual([audit.sellers_read, audit.listings_read]);
    expect(text).toContain(`my first shop check read the same ${pool.shops} with its own name reader`);
    expect(text).not.toMatch(/never tested on|before any reader/);
    for (const [key, m] of Object.entries(missed) as [string, { wrong: number; wrong_plant_warnings: number; missed_warnings: number }][]) expect([m.wrong, m.wrong_plant_warnings], key).toEqual([made[key].plants.wrong, made[key].plants.wrong_plant_warnings]);
    for (const key of ["fixed_paste", "fixed_extension"]) expect(Object.keys(missed[key].verdicts_missed), key).toEqual(["ADV"]); // "on an advice list"
    expect(text).toContain(`${missed.fixed_paste.missed_warnings} more in the paste box and ${missed.fixed_extension.missed_warnings} in the extension hid a warning`);
  });

  it("never calls the reader almost always right, on any page or in the write-up", () => {
    const words = /(almost|nearly|hardly|barely) (never|always|ever) (wrong|right)|(rarely|seldom|never) (wrong|names the wrong)/i;
    for (const f of ["docs/story/DEVPOST.md", "docs/story/DEVPOST-FIELDS.md", "README.md", "app/page.tsx", "app/method/page.tsx", "app/audit/page.tsx", "app/extension/page.tsx", "components/method/RealTitleTests.tsx", "components/method/ScoreRanges.tsx", "components/method/CantTellYou.tsx"]) expect(flat(read(f)), f).not.toMatch(words);
  });

  it("shows the same small table of every set on /method and on /audit, under the plain sentence", () => {
    const table = renderToStaticMarkup(createElement(TitleSets)), lines = table.split("<tr>").slice(1).map((h) => clean(h.split("</tr>")[0]));
    for (const [where, body] of [["/method", renderToStaticMarkup(createElement(Method))], ["/audit", renderToStaticMarkup(createElement(Audit))]]) {
      expect(body.split(table), where).toHaveLength(2);
      expect(clean(body).indexOf(SENTENCE), where).toBeGreaterThan(-1);
      expect(body.indexOf(SENTENCE), where).toBeLessThan(body.indexOf(table));
      expect(body.slice(0, body.indexOf(table)).split("<details").length, where).toBe(body.slice(0, body.indexOf(table)).split("</details>").length); // on the page, not in a closed box
    }
    expect(lines).toHaveLength(SCORES.title_sets.length + 1);
    SCORES.title_sets.forEach((r, i) => { expect(lines[i + 1], r.id).toMatch(new RegExp(`^${r.name}`)); expect(lines[i + 1], r.id).toMatch(new RegExp(` ${r.right} ${r.wrong} ${r.no_answer}$`)); });
    expect(lines.find((l) => l.startsWith("Third set"))).toContain("plus 1 wrong variety");
    expect(clean(renderToStaticMarkup(createElement(Audit)))).toContain("wrong plant");
    expect(renderToStaticMarkup(createElement(Audit))).toContain('id="name-tests"');
  });

  it("takes the fifth set's numbers from its own run, and leaves no bad set out", () => {
    const run = json("scripts/benchmark/confirm-first/result.json"), older = json("scripts/benchmark/live-reader-fix/result.json"), before = json("scripts/benchmark/live-reader-fix/before-after.json");
    expect(SCORES.title_sets.map((r) => r.id)).toEqual(["fresh200-box", "second200-live-box", "third200-live-box", "newest200-live-box", "newest200-fixed-box", "ask-first"]);
    for (const r of SCORES.title_sets) expect(r.right + r.variety + r.wrong + r.no_answer, r.id).toBe(200);
    expect([older, before, run].every(Boolean)).toBe(true);
    expect(SCORES.title_sets[4]).toMatchObject({ right: older.scores.fixed_paste.plants.right, wrong: older.scores.fixed_paste.plants.wrong, no_answer: older.scores.fixed_paste.plants.cant_tell });
    const newest = SCORES.title_sets[5], p = run.scores.paste;
    expect([newest.right, newest.variety, newest.wrong, newest.no_answer]).toEqual([p.scientific_name_path.right, p.scientific_name_path.other_variety, p.scientific_name_path.wrong, p.asked.titles + p.cant_tell.titles]);
    const cells = clean(renderToStaticMarkup(createElement(RealTitleTests)));
    const both = (f: (t: typeof p) => string) => `${f(run.scores.paste)} ${f(run.scores.extension)}`;
    expect(cells).toContain(`Answered before a yes, with no scientific name printed ${both((t) => String(t.verdicts_before_a_yes.question_path))}`);
    expect(cells).toContain(`Answered right away, from the scientific name ${both((t) => `${t.scientific_name_path.titles} ${t.scientific_name_path.wrong} wrong`)}`);
    expect(cells).toContain(`Asked “Is this the plant?” ${both((t) => `${t.asked.titles} ${t.asked.first_right} right`)}`);
    expect(cells).toContain(`Said “Can't tell” ${both((t) => String(t.cant_tell.titles))}`);
    expect(cells).toContain(`It had nothing to suggest ${both((t) => String(t.suggestions.none))}`);
    for (const [words, key] of [["The first plant it named was right", "first_right"], ["The right plant was in its first three", "top3_right"]]) expect(cells).toMatch(new RegExp(`${words} ${p.suggestions[key]} \\d+%, \\d+–\\d+ ${run.scores.extension.suggestions[key]} `));
    expect(run.passes).toEqual(SCORES.ask_first.passes);
    expect(cells).toContain("I haven't measured how often a shopper says yes to the wrong plant.");
    // The exception came out after the score: say so, say what the set left out, and never call it a new score.
    const after = json("scripts/benchmark/confirm-first/after.json"), { left_out: out, at_once_now: now, asked_now: asks, first_changed_now: changed } = SCORES.ask_first;
    expect([now.paste, now.extension, after.paste.answered_at_once.now, after.extension.answered_at_once.now]).toEqual([0, 0, 0, 0]);
    expect([asks.paste, asks.extension]).toEqual([after.paste.asked.now, after.extension.asked.now]);
    for (const [side, scored] of [[after.paste, run.scores.paste], [after.extension, run.scores.extension]]) {
      expect([side.answered_at_once.in_the_score, side.asked.in_the_score, side.cant_tell.in_the_score]).toEqual([scored.scientific_name_path.titles, scored.asked.titles, scored.cant_tell.titles]);
      expect([side.answers_that_are_new, side.first_plant_changed_where_it_asks, side.questions_changed]).toEqual([0, 0, 0]);
    }
    expect(cells).toContain(`${out.variety} titles that name a variety, ${out.other_plant} with another plant in the text, and ${out.two_meanings} with a name that can mean two plants`);
    expect(cells).toContain(`it now answers ${now.paste} right away in the paste box instead of ${p.scientific_name_path.titles}, and asks about ${asks.paste}. The extension answers ${now.extension} instead of ${run.scores.extension.scientific_name_path.titles}, and asks about ${asks.extension}.`);
    const skip = json("scripts/benchmark/confirm-first/manifest.json").left_out;
    expect(cells).toContain(`${skip["no scientific name"].toLocaleString("en-US")} listings print no scientific name, ${skip["a name the USDA list doesn't have"]} have one the USDA list doesn't have, ${skip["maybe not a plant"]} may not be plants, and for ${out.list_unclear} I couldn't say`);
    expect(cells).toContain(`${run.scores.extension.scientific_name_path.wrong} of ${run.scores.extension.scientific_name_path.titles} in the extension up to about ${(100 * wilson(run.scores.extension.scientific_name_path.wrong, run.scores.extension.scientific_name_path.titles)[1]).toFixed(1).replace(".0", "")}`);
    expect([changed.paste, changed.extension]).toEqual([after.paste.first_plant_changed, after.extension.first_plant_changed]);
    expect(cells).toContain("One title in the paste box now offers the wrong plant first");
    expect(cells).toContain("That isn't a new score.");
  });

  it("has the box of limits", () => {
    const box = page.slice(page.indexOf("What this can't tell you", page.indexOf("Every score, with its size and range")));
    for (const words of ["AI wrote the answers", "No botanist checked", "8 shops", "Shops change their listings", "This is not legal advice", "I haven't measured that"]) expect(box).toContain(words);
    expect(box).toContain(`${countRow("audit-sold-out").rate.count} of the ${countRow("audit-open").rate.count} open pages`);
  });
});
