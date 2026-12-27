import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GET, generateStaticParams } from "../app/data/[file]/route";
import { createHash } from "node:crypto";
import { codebookNumbers, computeStats, counts, isWeedListOnly, liveSentence, liveTotal, stateList, parseCsv, putNumbers, recheckSentence, recheckTotal, shippingTextSentence, SPECIAL_RULES, type LiveRecheck, type Recheck } from "../lib/research";
import { methodsNote, wilson } from "../scripts/research-note-text";

const dir = join(process.cwd(), "data/research");
const read = (f: string) => readFileSync(join(dir, f), "utf8");
const get = (file: string) => GET(new Request("http://x/data/" + file), { params: Promise.resolve({ file }) });
const live: LiveRecheck[] = ["recheck2.json", "recheck3.json"].map((f) => JSON.parse(read(f)));
const stats = () => computeStats(parseCsv(read("listings.csv")), parseCsv(read("state-lists.csv")), JSON.parse(read("method.json")));

describe("dataset downloads", () => {
  it("serves every listed file exactly as it is in the repo", async () => {
    for (const { file } of generateStaticParams()) {
      const res = await get(file);
      expect(res.status, file).toBe(200);
      expect(await res.text()).toBe(read(file));
      expect(res.headers.get("content-disposition")).toContain(file);
    }
  });
  it("serves nothing else", async () => {
    for (const f of ["../../package.json", "seller-key.json", "constructor", "__proto__", ""]) expect((await get(f)).status, f).toBe(404);
  });
  it("offers every file in the research folder", () => {
    expect(generateStaticParams().map((p) => p.file).sort()).toEqual(readdirSync(dir).filter((f) => !f.startsWith(".")).sort());
  });
});

describe("codebook", () => {
  it("prints the numbers the data gives today", () => {
    const text = read("CODEBOOK.md");
    expect(putNumbers(text, codebookNumbers(stats(), JSON.parse(read("recheck.json")), live))).toBe(text);
    expect(JSON.parse(read("stats.json"))).toEqual(JSON.parse(JSON.stringify(stats())));
  });
  it("explains every column and every evidence type in the file", () => {
    const text = read("CODEBOOK.md"), rows = parseCsv(read("listings.csv"));
    for (const c of Object.keys(rows[0])) expect(text).toContain("| `" + c + "` |");
    for (const e of new Set(rows.map((r) => r.evidence_type))) expect(text).toContain("| `" + e + "` |");
  });
  it("refuses a codebook without its markers", () => expect(() => putNumbers("no markers", "x")).toThrow());
});

describe("specially regulated plants", () => {
  it("every counted one comes with the rule the list prints", () => {
    const special = stats().states[0].plants.filter((p) => p.list_kind === "Specially regulated");
    expect(special.length).toBeGreaterThan(0);
    for (const p of special) expect(SPECIAL_RULES[p.list_name], p.list_name).toBeTruthy();
  });
});

describe("second check", () => {
  const r: Recheck = { states: ["MN"], seed: 1, date_pt: "2026-12-23", rows_total: 100, rows_checked: 10, rows_with_an_error: 0, counted_rows_checked: 5, counted_rows_with_an_error: 0, changed_after: [] };
  it("covers every state once, and at least a tenth of the rows in each round", () => {
    const rounds: Recheck[] = JSON.parse(read("recheck.json"));
    const rows = parseCsv(read("listings.csv"));
    expect(rounds.flatMap((x) => x.states).sort()).toEqual([...new Set(rows.map((x) => x.state))].sort());
    for (const x of rounds) {
      expect(x.rows_total).toBe(rows.filter((y) => x.states.includes(y.state)).length);
      expect(x.rows_checked / x.rows_total).toBeGreaterThanOrEqual(0.1);
    }
    expect(rounds.map((x) => x.seed)).toEqual([20261223, 20261224, 20261226]);
  });
  it("adds the rounds up", () => {
    expect(recheckTotal([r, { ...r, states: ["OR"], rows_total: 50, rows_checked: 5, rows_with_an_error: 1, changed_after: ["x"] }])).toMatchObject({ states: ["MN", "OR"], rows_total: 150, rows_checked: 15, rows_with_an_error: 1, counted_rows_checked: 10, changed_after: ["x"] });
  });
  it("says it plainly with and without errors", () => {
    expect(recheckSentence(r)).toBe("A second AI reader compared 10 random rows of 100 with the saved pages and found no errors. It also checked all 5 counted rows, with no errors.");
    expect(recheckSentence({ ...r, rows_with_an_error: 1, changed_after: ["x"] })).toContain("found 1 with an error (10%)");
    expect(recheckSentence({ ...r, counted_rows_with_an_error: 1 })).toContain("with 1 error.");
    expect(recheckSentence({ ...r, rows_with_an_error: 1, changed_after: ["x"], what_the_errors_were: "A price." })).toMatch(/A price\. Everything it found is fixed, and the changes are listed in the codebook\.$/);
  });
});

describe("live check", () => {
  const all = parseCsv(read("listings.csv")).filter((r) => counts(r) && !isWeedListOnly(r.list_kind));
  it("the two rounds cover every state with a counted row, once", () => {
    expect(live.flatMap((l) => l.states).sort()).toEqual([...new Set(all.map((r) => r.state))].sort());
    expect(live.map((l) => l.seed)).toEqual([20261225, 20261227]);
    const t = liveTotal(live);
    expect([t.counted_rows, t.rows_checked, t.rows.length]).toEqual([all.length, live[0].rows_checked + live[1].rows_checked, t.rows_checked]);
  });
  it.each(live.map((l) => [stateList(l.states), l] as const))("%s: counted rows only, at least two per state, and every row has an outcome", (_, live) => {
    const pool = all.filter((r) => live.states.includes(r.state));
    expect(live.counted_rows).toBe(pool.length);
    expect(live.rows_checked).toBe(live.rows.length);
    expect(new Set(live.rows.map((r) => r.row_id)).size).toBe(live.rows.length);
    for (const r of live.rows) {
      expect(pool.some((p) => p.row_id === r.row_id), r.row_id).toBe(true);
      expect(["same", "changed", "gone", "first_read_wrong"]).toContain(r.outcome);
      if (r.outcome === "changed") expect(r.what_changed, r.row_id).toBeTruthy();
    }
    for (const st of live.states) expect(live.rows.filter((r) => r.row_id.startsWith(st)).length, st).toBeGreaterThanOrEqual(2);
  });
  it("never folds the rows that had to be settled into the ones that matched by themselves", () => {
    const t = liveTotal(live), open = live.flatMap((l) => l.settled?.row_ids ?? []);
    expect(open.length).toBeGreaterThan(0);
    for (const l of live) for (const id of l.settled?.row_ids ?? []) expect(l.rows.some((r) => r.row_id === id), id).toBe(true);
    expect(t.settled?.row_ids).toEqual(open);
    expect(liveSentence(t)).toContain(`${t.rows.filter((r) => r.outcome === "same" && !open.includes(r.row_id)).length} of the ${t.rows_checked} matched outright`);
  });
  it("holds row ids and outcomes, nothing that points at a shop", () => {
    for (const r of live.flatMap((l) => l.rows)) expect(Object.keys(r).filter((k) => !["row_id", "outcome", "what_changed"].includes(k))).toEqual([]);
    expect(read("recheck2.json") + read("recheck3.json")).not.toMatch(/https?:|www\.|\.com\b/);
  });
  it("says it plainly when rows changed, went away or were wrong", () => {
    const l: LiveRecheck = { states: ["MN", "OR"], seed: 1, date_pt: "2026-12-23", hours_after_first_read: { from: 1, to: 3 }, counted_rows: 9, rows_checked: 2, pages_loaded: 2, other_shipping_text: { row_ids: [], excluded_states_row_ids: [] }, rows: [{ row_id: "a", outcome: "same" }, { row_id: "b", outcome: "same" }] };
    expect(liveSentence(l)).toContain("1 to 3 hours after the first read");
    expect(liveSentence(l)).toContain("All 2 matched");
    expect(liveSentence(l, true)).toContain("behind the headline numbers for Minnesota and Oregon again");
    expect(liveSentence({ ...l, rows: [{ row_id: "a", outcome: "changed", what_changed: "price" }, { row_id: "b", outcome: "gone" }] })).toMatch(/0 matched on plant, price, stock and shipping; 1 had changed \(price\); 1 was gone\. This/);
    expect(liveSentence({ ...l, rows: [{ row_id: "a", outcome: "same" }, { row_id: "b", outcome: "first_read_wrong" }] })).toMatch(/1 was wrong the first time and is fixed\. This/);
    const settled = { ...l, settled: { row_ids: ["b"], of: 2, how: "The packet was short." } };
    expect(liveSentence(settled)).toMatch(/1 of the 2 matched outright: .* The other 1 did not\. The packet was short\. This/);
    expect(liveSentence(settled)).not.toContain("All 2 matched");
    expect(liveTotal([l, settled, settled]).settled).toEqual({ row_ids: ["b", "b"], of: 4, how: "The packet was short. The packet was short." });
    expect(shippingTextSentence(l)).toBe("");
    expect(shippingTextSentence({ ...l, other_shipping_text: { row_ids: ["MN-1"], excluded_states_row_ids: [] } })).toMatch(/^For one of the rows, .* It doesn't involve a list/);
    expect(shippingTextSentence({ ...l, other_shipping_text: { row_ids: ["MN-1", "OR-1"], excluded_states_row_ids: ["MN-1"] } })).toMatch(/^For 2 of the rows, .* In 1 of them \(Minnesota\)/);
  });
});

describe("methods note", () => {
  it("prints the numbers the data gives today, and the PDF was made from this text", () => {
    const note = read("methods-note.md"), saysCcBy = note.includes("CC BY 4.0");
    if (saysCcBy) expect(existsSync(join(dir, "LICENSE-DATA.md")), "the note may only name the license once the license file is here").toBe(true);
    const md = methodsNote(JSON.parse(read("stats.json")), JSON.parse(read("recheck.json")), live, saysCcBy);
    expect(md === note, "run scripts/research-note.mjs again").toBe(true);
    const pdf = readFileSync(join(dir, "methods-note.pdf"), "latin1");
    expect(pdf).toContain(`%methods-note.md sha256 ${createHash("sha256").update(md).digest("hex")}`);
    expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(2);
  });
  it("gives the usual interval for a small sample", () => {
    const [lo, hi] = wilson(4, 51);
    expect([lo, hi].map((x) => Math.round(x * 1000))).toEqual([31, 185]);
  });
});

describe("sentences typed by hand on the data page and in the codebook", () => {
  it("the page leads with Minnesota and California, then gives Oregon and Washington as ranges", () => {
    const page = readFileSync(join(process.cwd(), "app/data/page.tsx"), "utf8");
    const at = ["{mn.headline}", "{ca.headline}", "<h2>Minnesota</h2>", "<h2>California</h2>", "<h2>Oregon</h2>", "<Range st={or} />", "<h2>Washington</h2>", "<Range st={wa} />", "<h2>Wisconsin</h2>", "<Range st={wi} />", "<h2>Michigan</h2>", "<Range st={mi} />", "<h2>New York</h2>", "<Range st={ny} />", "<h2>Pennsylvania</h2>", "<Range st={pa} />"].map((x) => page.indexOf(x));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(page).not.toMatch(/\{(or|wa|pa)\.(headline|plants_counted)\}/);
  });
  it("tells readers not to add the states together", () => {
    const page = readFileSync(join(process.cwd(), "app/data/page.tsx"), "utf8");
    expect(page).toContain("The states can’t be added together. It’s the same {stats.sellers_checked} sellers, and one listing can count in more than one state.");
  });
  const rows = parseCsv(read("listings.csv"));
  const counted = (st: string) => rows.filter((r) => r.state === st && r.match_confidence !== "other" && r.ships_to_state === "yes" && r.available_when_checked === "yes" && !r.list_kind.includes("no sale rule"));
  it("Oregon's counted plants are the ones the seed and butterfly bush notes talk about", () => {
    expect([...new Set(counted("OR").map((r) => r.list_name))].sort()).toEqual(["Ailanthus altissima", "Buddleja davidii", "Cytisus scoparius"]);
  });
  it("butterfly bush still counts in both states without the cultivar another shop calls a hybrid", () => {
    for (const st of ["OR", "WA"]) expect(counted(st).some((r) => /^Buddle[ij]a davidii$/.test(r.list_name) && !r.notes.includes("hybrid")), st).toBe(true);
  });
  it("all counted barberry in New York and Pennsylvania is from one shop, as the page and codebook say", () => {
    for (const st of ["NY", "PA"]) expect(new Set(counted(st).filter((r) => r.list_name === "Berberis thunbergii").map((r) => r.seller)).size, st).toBe(1);
  });
  it("autumn olive is the only Michigan-listed plant with a row, and no federal-list plant counts in Pennsylvania", () => {
    expect([...new Set(rows.filter((r) => r.state === "MI").map((r) => r.list_name))]).toEqual(["Elaeagnus umbellata"]);
    expect(counted("PA").filter((r) => r.list_kind.includes("federal"))).toEqual([]);
  });
  it("Oregon's butterfly bush entry keeps the exemption the state prints", () => {
    expect(rows.find((r) => r.state === "OR" && r.list_name === "Buddleja davidii")!.list_entry).toMatch(/less than 2% viable seed and inter-specific hybrids that are not regulated/);
  });
});

// The private folder exists only on the build machine. When it's there, prove that no shop from it is in a public file.
const key = join(process.env.HOME ?? "", "Hackathons/_data/cracklehacks/research/seller-key.json");
describe.skipIf(!existsSync(key) || JSON.parse(read("stats.json")).seller_names === "named")("anonymous copy", () => {
  it("has no shop name or shop address in any public file", () => {
    const names = Object.keys(JSON.parse(readFileSync(key, "utf8")));
    expect(names.length).toBeGreaterThan(0);
    for (const f of readdirSync(dir)) for (const n of names) expect(read(f).toLowerCase().includes(n.toLowerCase()), f).toBe(false);
  });
});
