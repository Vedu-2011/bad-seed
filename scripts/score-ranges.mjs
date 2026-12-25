// The one place every score on /method and in docs/story/DEVPOST.md gets its size, its 95% Wilson range and its coverage.
//   node scripts/score-ranges.mjs             reads the score files and writes public/benchmark/all-scores.json
//   node scripts/score-ranges.mjs --devpost   prints the tables docs/story/DEVPOST.md must hold (tests/score-ranges.test.ts checks them)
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
  };
}
/** Titles where "Can't tell" is the right answer. */
const cantTellRow = (id, what, reader, source, right, n) => ({ id, what, reader, source, right: share(right, n) });

const BOX = "Paste box", EXT = "Extension, title only";

function titleTests() {
  const real = json(FILES.real100), fresh = json(FILES.fresh).readers, newer = json(FILES.freshNewer).readers;
  const [practice, app, newApp] = [FILES.practice, FILES.set1App, FILES.set1Newer].map(json);
  const never = "plants_never_run_by_my_readers";
  return [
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
  const things = "Things that aren't plants";
  const goods = [["claude", "Plain Claude", FILES.fresh, fresh.plain_claude], ["box", `${BOX}, live on Dec 25`, FILES.fresh, fresh.live_paste_box], ["ext", `${EXT}, live on Dec 25`, FILES.fresh, fresh.live_extension_title_only],
    ["newer-box", `${BOX}, newer version`, FILES.freshNewer, newer.paste_box], ["newer-ext", `${EXT}, newer version`, FILES.freshNewer, newer.extension_title_only]];
  const real = json(FILES.real100);
  const vague = [["box", BOX, real.app_reader], ["ext", EXT, real.extension_reader]];
  return [
    ...goods.map(([k, reader, file, r]) => cantTellRow(`goods-${k}`, things, reader, file, r.goods.cant_tell, r.goods.total)),
    ...vague.map(([k, reader, t]) => cantTellRow(`vague-${k}`, "Real titles that name no single plant", reader, FILES.real100, t.correct_abstentions, t.total - t.expected_resolvable)),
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

/** Coverage here: of the listings under the exact listed name, how many settled whether they ship to the state. */
function stateRows() {
  return json(FILES.states).states.map((s) => {
    const o = s.rows_by_outcome, clear = o.counted + o.does_not_ship_to_state + o.ships_but_not_in_stock;
    const low = s.open_question?.plants_low ?? null;
    return { id: `state-${s.state}`, what: `${s.state_name}'s listed plants found for sale with shipping there`, source: FILES.states,
      rate: share(s.plants_counted, s.listed_plants), rate_if_strict: low === null ? null : share(low, s.listed_plants), coverage: share(clear, clear + o.shipping_cant_tell) };
  });
}

export function build() {
  return {
    what: "Every score on /method and in the write-up, with its size, 95% Wilson range and coverage. Made by scripts/score-ranges.mjs from the files named in each row.",
    words: { coverage: "How often the reader named a plant, or how many pages or listings I could settle.", right_of_all: "Right answers out of every title, with Can't tell counted as not right.", right_of_answered: "Right answers out of only the titles where it named a plant." },
    titles: titleTests(), newer_is_live: json(FILES.onSite).reader_commit === json(FILES.set1Newer).reader_commit,
    cant_tell: cantTellTests(), audit: auditRows(), states: stateRows(),
  };
}

const whole = (s) => (s ? `${s.whole.pct}% (${s.whole.range_95[0]} to ${s.whole.range_95[1]})` : "no answers");
const tenth = (s) => `${s.pct.toFixed(1)}% (${s.range_95[0].toFixed(1)} to ${s.range_95[1].toFixed(1)})`;

/** The write-up's tables, one string per table. */
export function devpostTables(all = build()) {
  const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
  const byId = new Map(all.titles.map((t) => [t.id, t]));
  const cells = (r) => [`${r.right} / ${r.variety ? `${r.variety} variety / ` : ""}${r.wrong} / ${r.cant_tell}`, whole(r.coverage), whole(r.right_of_all), whole(r.wrong_of_all), whole(r.right_of_answered)];
  const readerHead = ["Right / wrong / can't tell", "Named a plant", "Right, of all titles", "Wrong, of all titles", "Right, when it named one"];
  const main = ["real100", "set1", "set2"].flatMap((id) => byId.get(id).rows.filter((r) => !r.id.endsWith("-ai")).map((r) => [`${byId.get(id).name}: ${r.reader}`, ...cells(r)]));
  const fresh = ["fresh200", "fresh81"].flatMap((id) => byId.get(id).rows.map((r) => [id === "fresh81" ? `${r.reader}, only the ${r.n} titles I hadn't run while building it` : r.reader, ...cells(r)]));
  const counts = [...all.audit, ...all.states].map((r) => [r.what, `${r.rate_if_strict ? `${r.rate_if_strict.count} to ` : ""}${r.rate.count} of ${r.rate.of}`,
    r.rate_if_strict ? `${r.rate_if_strict.pct.toFixed(1)}% to ${r.rate.pct.toFixed(1)}% (${r.rate_if_strict.range_95[0].toFixed(1)} to ${r.rate.range_95[1].toFixed(1)})` : tenth(r.rate), r.coverage ? `${r.coverage.count} of ${r.coverage.of} (${r.coverage.whole.pct}%)` : "all"]);
  return { main: table(["Test and reader", ...readerHead], main), fresh: table(["Reader", ...readerHead], fresh), counts: table(["What I counted", "Count", "Percent and 95% range", "Could settle"], counts) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = build();
  if (process.argv.includes("--devpost")) console.log(Object.values(devpostTables(all)).join("\n\n"));
  else { fs.writeFileSync(path.join(ROOT, OUT), `${JSON.stringify(all, null, 1)}\n`); console.log(`Wrote ${OUT}`); }
}
