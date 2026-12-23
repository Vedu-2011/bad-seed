import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GET, generateStaticParams } from "../app/data/[file]/route";
import { codebookNumbers, computeStats, parseCsv, putNumbers, recheckSentence, recheckTotal, SPECIAL_RULES, type Recheck } from "../lib/research";

const dir = join(process.cwd(), "data/research");
const read = (f: string) => readFileSync(join(dir, f), "utf8");
const get = (file: string) => GET(new Request("http://x/data/" + file), { params: Promise.resolve({ file }) });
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
    expect(putNumbers(text, codebookNumbers(stats(), JSON.parse(read("recheck.json"))))).toBe(text);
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
    expect(rounds.map((x) => x.seed)).toEqual([20261223, 20261224]);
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

describe("sentences typed by hand on the data page and in the codebook", () => {
  const rows = parseCsv(read("listings.csv"));
  const counted = (st: string) => rows.filter((r) => r.state === st && r.match_confidence !== "other" && r.ships_to_state === "yes" && r.available_when_checked === "yes" && !r.list_kind.includes("no sale rule"));
  it("Oregon's counted plants are the ones the seed and butterfly bush notes talk about", () => {
    expect([...new Set(counted("OR").map((r) => r.list_name))].sort()).toEqual(["Ailanthus altissima", "Buddleja davidii", "Cytisus scoparius"]);
  });
  it("butterfly bush still counts in both states without the cultivar another shop calls a hybrid", () => {
    for (const st of ["OR", "WA"]) expect(counted(st).some((r) => /^Buddle[ij]a davidii$/.test(r.list_name) && !r.notes.includes("hybrid")), st).toBe(true);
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
