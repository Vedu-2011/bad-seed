// The one place every score on /method and in docs/story/DEVPOST.md gets its size, its 95% Wilson range and its coverage.
//   node scripts/score-ranges.mjs             reads the score files and writes public/benchmark/all-scores.json
//   node scripts/score-ranges.mjs --devpost   prints the table docs/story/DEVPOST.md must hold (tests/score-ranges.test.ts checks them)
// Every count is read from a saved file. Nothing is typed in here.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = "public/benchmark/all-scores.json";
/** To swap the audit: replace these files (or point here at the new ones), run this script, then fix the lines the test names.
 *  A second audit that must not be added to this one needs its own rows: call auditRows(itsFiles, "audit2") in build() too. */
export const AUDIT_FILES = { listings: "docs/impact/audit-listings.csv", counts: "public/data/audit-public.json", byShop: "public/data/audit-by-shop.json" };
const BENCH = "public/benchmark";
const FILES = {
  practice: `${BENCH}/app-dev.json`,
  set1App: "scripts/benchmark/set1-runs/app-reader-f49d1ff.json",
  set1Newer: "scripts/benchmark/set1-runs/app-reader-80aebe3.json",
  onSite: `${BENCH}/app-heldout.json`,
  set1Older: "scripts/benchmark/results-app-set1.json",
  set1Exact: "scripts/benchmark/baseline-set1.json",
  set1Audit: `${BENCH}/resolver-heldout.json`,
  set1AuditAi: `${BENCH}/resolver-ai-heldout.json`,
  set2Audit: `${BENCH}/resolver-frozen-sealed-v2.json`,
  set2AuditAi: `${BENCH}/resolver-ai-sealed-v2.json`,
  real100: `${BENCH}/shop-titles.json`,
  fresh: `${BENCH}/fresh-200-baselines.json`,
  freshNewer: `${BENCH}/fresh-200-after.json`,
  states: "data/research/stats.json",
  secondCheck: "public/data/audit-second-check.json",
  set1ByPlant: "scripts/benchmark/ranges-audit-set1.json",
  speed: `${BENCH}/fresh-200-speed.json`,
  newest: "scripts/benchmark/live-reader-fix/result.json",
  newestShops: "scripts/benchmark/live-reader-fix/manifest.json",
  newestMissed: "scripts/benchmark/live-reader-fix/missed.json",
  olderSets: "scripts/benchmark/live-reader-fix/before-after.json",
  askFirst: "scripts/benchmark/confirm-first/result.json",
  askFirstDraw: "scripts/benchmark/confirm-first/manifest.json",
  askFirstAfter: "scripts/benchmark/confirm-first/after.json",
  leftOver: "scripts/benchmark/live-reader-fix/practice-result.json",
  fixMark: "lib/unsure-names.json", // this file came with the fix, so code that has it is the fixed reader
};
const Z = 1.959964; // 95%

const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const json = (f) => JSON.parse(read(f));
const pct = (share) => Math.round(share * 1000) / 10;

/** 95% Wilson range of k out of n, as shares from 0 to 1. */
export function wilson(k, n) {
  const p = k / n, d = 1 + (Z * Z) / n;
  const mid = (p + (Z * Z) / (2 * n)) / d;
  const half = (Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n))) / d;
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}
/** k of n with its percent and range (one decimal, and whole percents rounded once), or null when there is nothing to divide by. */
export function share(k, n) {
  if (!Number.isInteger(k) || !Number.isInteger(n) || k < 0 || k > n) throw new Error(`Bad count: ${k} of ${n}`);
  return n === 0 ? null : { count: k, of: n, pct: pct(k / n), range_95: wilson(k, n).map(pct), whole: { pct: Math.round((100 * k) / n), range_95: wilson(k, n).map((x) => Math.round(100 * x)) } };
}

const byShop = (t) => t.range_95_by_shop?.right.map((x) => Math.round(100 * x));

/** One reader on one set of titles. Coverage is how often it named a plant at all. */
function readerRow(id, reader, source, t) {
  const variety = t.variety ?? 0, answered = t.right + variety + t.wrong;
  if (answered + t.cant_tell !== t.total) throw new Error(`${id}: the counts do not add up to ${t.total}`);
  return {
    id, reader, source, n: t.total, right: t.right, variety, wrong: t.wrong, cant_tell: t.cant_tell,
    coverage: share(answered, t.total), right_of_all: share(t.right, t.total), wrong_of_all: share(t.wrong, t.total), right_of_answered: share(t.right, answered),
    right_range_by_shop: byShop(t), // redraws whole shops, saved by the run itself
    wrong_plant_warnings: t.wrong_plant_warnings, // wrong answers that would show a warning in at least one state
  };
}
/** Titles where "Can't tell" is the right answer. */
const cantTellRow = (id, what, reader, source, right, n) => ({ id, what, reader, source, right: share(right, n) });

const BOX = "Paste box", EXT = "Extension, title only";
/** The paste box and the extension, live on Dec 27 and after the fix, on one set of real titles. */
const beforeAfter = (id, source, scores, which = ["live", "fixed"]) => which.flatMap((who) => [["paste", "box", BOX], ["extension", "ext", EXT]].map(([surface, short, name]) =>
  readerRow(`${id}-${who}-${short}`, `${name}, ${who === "live" ? "live on Dec 27" : "after the fix"}`, source, scores[`${who}_${surface}`].plants ?? scores[`${who}_${surface}`])));

function titleTests() {
  const real = json(FILES.real100), fresh = json(FILES.fresh).readers, newer = json(FILES.freshNewer).readers;
  const [practice, app, newApp] = [FILES.practice, FILES.set1App, FILES.set1Newer].map(json);
  const never = "plants_never_run_by_my_readers";
  const newest = json(FILES.newest), older = json(FILES.olderSets).sets, left = json(FILES.leftOver);
  return [
    { id: "newest200", name: "A fourth 200 real shop titles", note: `Sealed, from ${json(FILES.newestShops).pool.shops} shops that no older title test used (my first shop check read them). One run, Dec 27, 2026. Code took the answers from the shops' own text.`, rows: beforeAfter("newest200", FILES.newest, newest.scores) },
    { id: "left", name: `${left.titles.toLocaleString("en-US")} more titles from the same shops`, note: "The ones that weren't picked for the 200. One run, Dec 27, 2026, after it.", rows: beforeAfter("left", FILES.leftOver, left.scores) },
    { id: "third200", name: "A third 200 real shop titles", note: "This set showed me the problem on Dec 27, 2026. I built the fix from its mistakes, so “after the fix” is not a fair test here.", rows: beforeAfter("third200", FILES.olderSets, older.third.scores) },
    { id: "second200", name: "A second 200 real shop titles", note: "Run on Dec 27, 2026. I looked at its mistakes too, so “after the fix” is not a fair test here.", rows: beforeAfter("second200", FILES.olderSets, older.second.scores) },
    { id: "real100", name: "100 real shop titles", note: "One run, Dec 23, 2026. AI wrote the answers.", rows: [
      readerRow("real100-box", BOX, FILES.real100, real.app_reader),
      readerRow("real100-ext", EXT, FILES.real100, real.extension_reader),
      readerRow("real100-exact", "Exact names only", FILES.real100, real.exact_names_baseline),
      readerRow("real100-box-listed", `${BOX}, the half picked for a listed plant`, FILES.real100, real.app_reader.by_group["listed-search"]),
      readerRow("real100-box-any", `${BOX}, the ordinary half`, FILES.real100, real.app_reader.by_group.any),
    ] },
    { id: "fresh200", name: "200 more real shop titles", note: "One run each, Dec 25, 2026. Code took the answers from the shops' own text.", rows: [
      readerRow("fresh200-claude", "Plain Claude", FILES.fresh, fresh.plain_claude.plants),
      readerRow("fresh200-box", `${BOX}, live on Dec 25`, FILES.fresh, fresh.live_paste_box.plants),
      readerRow("fresh200-ext", `${EXT}, live on Dec 25`, FILES.fresh, fresh.live_extension_title_only.plants),
      readerRow("fresh200-newer-box", `${BOX}, newer version`, FILES.freshNewer, newer.paste_box.plants),
      readerRow("fresh200-newer-ext", `${EXT}, newer version`, FILES.freshNewer, newer.extension_title_only.plants),
      readerRow("fresh200-exact", "Exact names only", FILES.fresh, fresh.exact_names.plants),
      ...beforeAfter("fresh200", FILES.olderSets, older.first.scores, ["fixed"]).map((r) => ({ ...r, reader: `${r.reader} (not a fair test)` })),
    ] },
    { id: "fresh81", name: "The 81 of those 200 I hadn't run while building the newer version", note: "The fairest part for the newer version.", rows: [
      readerRow("fresh81-newer-box", `${BOX}, newer version`, FILES.freshNewer, newer.paste_box[never]),
    ] },
    { id: "set1", name: "Set 1, 100 made-up titles", note: "First run for the audit's reader without AI. Not a clean test for the others.", rows: [
      readerRow("set1-audit", "Audit's reader", FILES.set1Audit, json(FILES.set1Audit)),
      readerRow("set1-audit-ai", "Audit's reader, with AI", FILES.set1AuditAi, json(FILES.set1AuditAi)),
      readerRow("set1-box", `${BOX}, Dec 24 version`, FILES.set1App, app.paste_box),
      readerRow("set1-ext", "Extension, Dec 24 version", FILES.set1App, app.extension),
      readerRow("set1-newer-box", `${BOX}, newer version`, FILES.set1Newer, newApp.paste_box),
      readerRow("set1-newer-ext", "Extension, newer version", FILES.set1Newer, newApp.extension),
      readerRow("set1-older-box", `${BOX}, before Dec 23`, FILES.set1Older, json(FILES.set1Older)),
      readerRow("set1-exact", "Exact names only", FILES.set1Exact, json(FILES.set1Exact)),
    ] },
    { id: "set2", name: "Set 2, 100 sealed made-up titles", note: "The clean test for the audit's reader.", rows: [
      readerRow("set2-audit", "Audit's reader", FILES.set2Audit, json(FILES.set2Audit)),
      readerRow("set2-audit-ai", "Audit's reader, with AI", FILES.set2AuditAi, json(FILES.set2AuditAi)),
    ] },
    { id: "practice", name: "100 practice titles", note: "I tuned on these, so this is not a fair test.", rows: [
      readerRow("practice-box", BOX, FILES.practice, practice.paste_box),
      readerRow("practice-ext", "Extension", FILES.practice, practice.extension),
    ] },
  ];
}

function cantTellTests() {
  const fresh = json(FILES.fresh).readers, newer = json(FILES.freshNewer).readers;
  const things = "Things that aren't plants", newest = json(FILES.newest).scores;
  const goods = [["claude", "Plain Claude", FILES.fresh, fresh.plain_claude], ["box", `${BOX}, live on Dec 25`, FILES.fresh, fresh.live_paste_box], ["ext", `${EXT}, live on Dec 25`, FILES.fresh, fresh.live_extension_title_only],
    ["newer-box", `${BOX}, newer version`, FILES.freshNewer, newer.paste_box], ["newer-ext", `${EXT}, newer version`, FILES.freshNewer, newer.extension_title_only],
    ["newest-box", `${BOX}, after the fix (fourth set)`, FILES.newest, newest.fixed_paste], ["newest-ext", `${EXT}, after the fix (fourth set)`, FILES.newest, newest.fixed_extension]];
  const real = json(FILES.real100);
  const vague = [["box", BOX, real.app_reader], ["ext", EXT, real.extension_reader]];
  return [
    ...goods.map(([k, reader, file, r]) => cantTellRow(`goods-${k}`, things, reader, file, r.goods.cant_tell, r.goods.total)),
    ...vague.map(([k, reader, t]) => cantTellRow(`vague-${k}`, "Real titles that name no single plant", reader, FILES.real100, t.correct_abstentions, t.total - t.expected_resolvable)),
  ];
}

/** The fifth 200, where the reader asks before it answers. A question is not an answer, so this set has its own block instead of a reader row. */
function askFirst() {
  const run = json(FILES.askFirst), draw = json(FILES.askFirstDraw), after = json(FILES.askFirstAfter), fourth = json(FILES.newestShops), out = draw.left_out;
  const side = (t) => {
    const at_once = t.scientific_name_path, no_answer = t.asked.titles + t.cant_tell.titles;
    if (at_once.titles + no_answer !== t.total || at_once.right + at_once.other_variety + at_once.wrong !== at_once.titles) throw new Error(`${FILES.askFirst}: the counts do not add up to ${t.total}`);
    return {
      n: t.total, at_once: { titles: at_once.titles, right: at_once.right, variety: at_once.other_variety, wrong: at_once.wrong, wrong_plant_warnings: at_once.wrong_plant_warnings, wrong_share: share(at_once.wrong, at_once.titles) },
      answers_nobody_asked_for: t.verdicts_before_a_yes.question_path, no_answer, asked: { titles: t.asked.titles, right: t.asked.first_right }, cant_tell: { titles: t.cant_tell.titles, first_right: t.cant_tell.first_right, first_wrong: t.cant_tell.first_wrong },
      first_right: share(t.suggestions.first_right, t.total), top3_right: share(t.suggestions.top3_right, t.total), nothing_offered: t.suggestions.none,
    };
  };
  const prints = (drawn) => Object.values(drawn).reduce((sum, d) => sum + d.title_prints_the_scientific_name, 0);
  return { source: FILES.askFirst, drawn_from: FILES.askFirstDraw, shops: draw.pool.shops, prints_scientific_name: prints(draw.drawn), fourth_prints_scientific_name: prints(fourth.drawn),
    // The kinds of titles the exception could get wrong, which this draw left out.
    left_out: { variety: out["names a variety"] + out["the title names a variety, the text doesn't"], other_plant: out["more than one plant"] + out["named only next to another plant"], two_meanings: out["the name can mean two plants"],
      no_scientific_name: out["no scientific name"], not_in_usda: out["a name the USDA list doesn't have"], maybe_not_a_plant: out["maybe not a plant"], list_unclear: out["can't say if it is on a list (genus rows with exceptions, or only a variety listed)"] },
    at_once_now: { source: FILES.askFirstAfter, paste: after.paste.answered_at_once.now, extension: after.extension.answered_at_once.now }, asked_now: { source: FILES.askFirstAfter, paste: after.paste.asked.now, extension: after.extension.asked.now }, first_changed_now: { source: FILES.askFirstAfter, paste: after.paste.first_plant_changed, extension: after.extension.first_plant_changed },
    bar: run.bar, passes: run.passes, paste: side(run.scores.paste), extension: side(run.scores.extension) };
}

/** Every set of 200 real titles, the paste box only, one line per run: the small table on /method, on /audit and in the write-up. */
function titleSets(titles, asked) {
  const rows = new Map(titles.flatMap((t) => t.rows).map((r) => [r.id, r]));
  const old = (id, name) => { const r = rows.get(id); return { id, name, source: r.source, n: r.n, right: r.right, variety: r.variety, wrong: r.wrong, no_answer: r.cant_tell, wrong_plant_warnings: r.wrong_plant_warnings }; };
  const { n, at_once: a, no_answer } = asked.paste;
  return [
    old("fresh200-box", "First set, Dec 25"),
    old("second200-live-box", "Second set, Dec 27"),
    old("third200-live-box", "Third set, Dec 27"),
    old("newest200-live-box", "Fourth set, Dec 27"),
    old("newest200-fixed-box", "Fourth set again, after a fix"),
    { id: "ask-first", name: "Fifth set, Dec 27, as scored", source: asked.source, n, right: a.right, variety: a.variety, wrong: a.wrong, no_answer, wrong_plant_warnings: a.wrong_plant_warnings },
  ];
}

const OUTCOMES = ["open_sale_ban_in_force", "blocked_in_every_listed_state", "open_cant_tell", "no_state_list_could_be_open", "no_state_list_only_new_jersey", "open_exempt_cultivar", "open_sale_not_banned"];
const OUTCOME = { hit: "open_sale_ban_in_force", blocked: "blocked_in_every_listed_state", unsettled: ["open_cant_tell", "no_state_list_could_be_open"], noList: /^no_state_list/ };

function auditRows(files = AUDIT_FILES, id = "audit") {
  const [head, ...lines] = read(files.listings).trim().split(/\r?\n/);
  if (head !== "listing,shop,species,outcome") throw new Error(`${files.listings} has new columns: ${head}`);
  const pages = lines.map((l) => { const [, shop, , outcome] = l.split(","); return { shop, outcome }; });
  const strange = pages.find((p) => !OUTCOMES.includes(p.outcome));
  if (strange) throw new Error(`${files.listings} has an outcome this script does not know: ${strange.outcome}`);
  const counts = json(files.counts).counts, stock = json(files.byShop).shops;
  const settled = (p) => !OUTCOME.unsettled.includes(p.outcome), hit = (p) => p.outcome === OUTCOME.hit;
  const many = (list, test) => list.filter(test).length;
  if (pages.length !== counts.page_confirms_species || many(pages, hit) !== counts.open_and_sale_ban_in_force) throw new Error("The audit files disagree. Update all three.");
  const perShop = [...new Set(pages.map((p) => p.shop))].map((shop) => ({ shop, pages: many(pages, (p) => p.shop === shop), hits: many(pages, (p) => p.shop === shop && hit(p)), unsettled: many(pages, (p) => p.shop === shop && !settled(p)) }));
  for (const x of stock) {
    const mine = perShop.find((p) => p.shop === x.shop);
    if (mine?.pages !== x.page_confirms_species || mine.hits !== x.open_and_sale_ban_in_force) throw new Error(`${files.byShop} disagrees about ${x.shop}`);
  }
  if (perShop.length !== counts.sellers_read || stock.length !== perShop.length) throw new Error("The audit files name different numbers of shops.");
  const biggest = perShop.reduce((a, b) => (b.pages > a.pages ? b : a));
  const rest = pages.filter((p) => p.shop !== biggest.shop), restShops = perShop.filter((x) => x !== biggest);
  const inStock = stock.reduce((n, x) => n + x.of_those_in_stock, 0), hits = many(pages, hit);
  if (hits === 0) throw new Error("No open pages in this audit: rewrite the sold-out row and the lines that use it first.");
  const row = (rowId, what, k, n, coverage = null) => ({ id: rowId, what, source: files.listings, rate: share(k, n), coverage });
  const cover = (list) => share(many(list, settled), list.length);
  // A shop is settled if it has an open page, or if every one of its pages is settled.
  const coverShops = (list) => share(many(list, (x) => x.hits > 0 || x.unsettled === 0), list.length);
  return [
    row(`${id}-open`, "Pages that leave open a state where a sale ban is in force", hits, pages.length, cover(pages)),
    row(`${id}-open-settled`, "The same, counting only the pages I could settle", hits, many(pages, settled)),
    row(`${id}-open-without-biggest`, "Open pages, without the shop with the most pages", many(rest, hit), rest.length, cover(rest)),
    row(`${id}-blocked`, "Pages where the shop blocks every state that lists the plant", many(pages, (p) => p.outcome === OUTCOME.blocked), pages.length, share(many(pages, (p) => !OUTCOME.noList.test(p.outcome)), pages.length)),
    row(`${id}-shops`, "Shops with at least one of those open pages", many(perShop, (x) => x.hits > 0), perShop.length, coverShops(perShop)),
    row(`${id}-shops-without-biggest`, "Shops with an open page, without the shop with the most pages", many(restShops, (x) => x.hits > 0), restShops.length, coverShops(restShops)),
    { ...row(`${id}-sold-out`, "Open pages where the plant was sold out that day", hits - inStock, hits), source: files.byShop },
  ];
}

/** Three facts /method prints beside the score table: the wider range for set 1, how many of the 200 an earlier draft had seen, and what plain Claude cost. */
function notes() {
  const byPlant = json(FILES.set1ByPlant), audit = json(FILES.set1Audit), claude = json(FILES.speed).plain_claude;
  if (byPlant.right.count !== audit.right || byPlant.titles !== audit.total) throw new Error(`${FILES.set1ByPlant} is about another run`);
  const named = json(FILES.onSite).paste_box.expected_resolvable;
  const newer = json(FILES.freshNewer).readers.paste_box;
  return {
    set1_by_plant: { source: FILES.set1ByPlant, plants: byPlant.plants, titles_per_plant: named / byPlant.plants, titles_with_no_plant: byPlant.titles - named, audit_right_range_95: byPlant.right.by_plant.map(Math.round) },
    newer_draft_had_run_on: newer.plants.total - newer.plants_never_run_by_my_readers.total,
    newest_test: { source: FILES.newest, shops: json(FILES.newestShops).pool.shops, bar: json(FILES.newest).bar, passes: json(FILES.newest).passes, missed_warnings: Object.fromEntries(Object.entries(json(FILES.newestMissed).newest).map(([k, v]) => [k, v.missed_warnings])) },
    plain_claude: { source: FILES.speed, titles: claude.titles, middle_seconds: claude.seconds_per_title.middle, cents_per_title: Math.round(claude.usd_per_title * 10000) / 100 },
  };
}

/** Coverage here: of the listings under the exact listed name, how many settled whether they ship to the state. */
function stateRows() {
  return json(FILES.states).states.map((s) => {
    const o = s.rows_by_outcome, clear = o.counted + o.does_not_ship_to_state + o.ships_but_not_in_stock;
    const low = s.open_question?.plants_low ?? null;
    return { id: `state-${s.state}`, what: `${s.state_name}'s listed plants found for sale with shipping there`, source: FILES.states,
      rate: share(s.plants_counted, s.listed_plants), rate_if_strict: low === null ? null : share(low, s.listed_plants), coverage: share(clear, clear + o.shipping_cant_tell) };
  });
}

/** The second shop check: 12 other shops, read by AI and rules. It stays its own block and is never added to the first one. */
function secondCheck() {
  const source = FILES.secondCheck, d = json(source), { hits, listings } = d.headline, rate = share(hits, listings);
  if (rate.range_95.some((x, i) => x !== d.headline.wilson_95[i])) throw new Error(`${source} has another 95% range`);
  const total = Object.values(d.outcomes).reduce((a, b) => a + b, 0);
  if (total !== listings || d.outcomes.hit !== hits) throw new Error(`${source}: the outcomes do not add up`);
  return {
    source, how: "AI + rules, not checked by a person", shops: d.sellers.read, range_95_by_shop: d.ranges_95.redraw_sellers,
    row: { id: "second-open", what: "Listings that leave open a state whose rule bars selling the plant", source, rate, coverage: share(listings - d.outcomes.no_state_list, listings) },
  };
}

export function build() {
  const titles = titleTests(), asked = askFirst();
  return {
    what: "Every score on /method and in the write-up, with its size, 95% Wilson range and coverage. Made by scripts/score-ranges.mjs from the files named in each row.",
    words: { coverage: "How often the reader named a plant, or how many pages or listings I could settle.", right_of_all: "Right answers out of every title, with Can't tell counted as not right.", right_of_answered: "Right answers out of only the titles where it named a plant." },
    titles, title_sets: titleSets(titles, asked), ask_first: asked, newer_is_live: json(FILES.onSite).reader_commit === json(FILES.set1Newer).reader_commit,
    fix_is_here: fs.existsSync(path.join(ROOT, FILES.fixMark)),
    cant_tell: cantTellTests(), audit: auditRows(), second_check: secondCheck(), states: stateRows(), notes: notes(),
  };
}

const whole = (s) => (s ? `${s.whole.pct}% (${s.whole.range_95[0]} to ${s.whole.range_95[1]})` : "no answers");
const tenth = (s) => `${s.pct.toFixed(1)}% (${s.range_95[0].toFixed(1)} to ${s.range_95[1].toFixed(1)})`;

/** The two small tables in docs/story/DEVPOST.md, one string per table: how well the app reads names, and what the shop audit found.
 *  Every other score stays on /method. Each caveat a row needs is counted from the same files. */
export function devpostTables(all = build()) {
  const readers = new Map(all.titles.flatMap((t) => t.rows).map((r) => [r.id, r])), counts = new Map([...all.audit, ...all.states].map((r) => [r.id, r]));
  const line = (name, r) => [name, r.right, `${r.wrong}${r.variety ? `, plus ${r.variety} wrong variety` : ""}`, r.no_answer ?? r.cant_tell];
  const size = all.title_sets[0].n, claude = readers.get("fresh200-claude");
  const count = (id, what) => { const { rate } = counts.get(id); return [what, `${rate.count} of ${rate.of}`, tenth(rate)]; };
  const soldOut = counts.get("audit-sold-out").rate, shops = counts.get("audit-shops").rate.of;
  const states = json(FILES.states), stillLegal = states.states.find((s) => s.state === "MN").plants_counted_by_kind["Specially regulated"];
  const names = [
    ...all.title_sets.map((r) => line(r.id === "ask-first" ? `**${r.name}**` : r.name, r)),
    line("First set, **plain Claude** instead", claude),
  ];
  const audit = [
    count("audit-open", `Shop pages naming a regulated plant that leave open a state with a sale ban in force (at ${shops} shops I picked; ${soldOut.count} of the ${soldOut.of} were sold out on Dec 20)`),
    count("state-MN", `Minnesota's listed plants I found for sale with shipping there, at ${states.sellers_checked} sellers (${stillLegal} of the ${counts.get("state-MN").rate.count} can still be sold, with extra rules)`),
    count("state-CA", `Plants on California's own noxious weed list I found the same way (all ${counts.get("state-CA").rate.count} sold as seed; I couldn't settle whether the sales rule covers seed)`),
  ];
  const table = (head, rows) => [head, `|${"---|".repeat(head.split("|").length - 2)}`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
  return { names: table(`| ${size} real titles in each set | Right | Wrong | No answer yet |`, names), audit: table("| What I counted | Found | Percent (95% range) |", audit) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = build();
  if (process.argv.includes("--devpost")) console.log(Object.values(devpostTables(all)).join("\n\n"));
  else { fs.writeFileSync(path.join(ROOT, OUT), `${JSON.stringify(all, null, 1)}\n`); console.log(`Wrote ${OUT}`); }
}
