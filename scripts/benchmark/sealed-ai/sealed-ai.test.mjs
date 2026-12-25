// node --test scripts/benchmark/sealed-ai/*.test.mjs   Made-up titles only.
import assert from "node:assert/strict";
import { test } from "node:test";
import { draw, takeTurns } from "./draw.mjs";
import { gist, withoutFresh } from "./pool.mjs";

const row = (i, more = {}) => ({ url: `https://shop.example/${i}`, title: `Sample ${i}`, host: `h${i % 3}`, species: `sp ${i % 20}`, key: `Sp ${i % 20}`, type: "", seen_by_builders: i % 2 === 0, ...more });

test("takes a title out when its text, page or gist is in the fresh set", () => {
  const fresh = [{ title: "Sample Maple 1 gal", url: "https://shop.example/a" }];
  const { rows, counts } = withoutFresh([
    { title: "sample maple, 1 GAL", url: "https://shop.example/b" }, { title: "Other", url: "https://www.shop.example/a/" },
    { title: "Sample Maple - 3 gallon (pack of 6)", url: "https://shop.example/c" }, { title: "Sample Birch", url: "https://shop.example/d" },
  ], fresh);
  assert.deepEqual(rows.map((r) => r.title), ["Sample Birch"]);
  assert.deepEqual(Object.values(counts), [2, 1]);
  assert.equal(gist("Maple, Sample 50 seeds"), gist("sample maple"));
});
test("keeps the species limit, never repeats a title, and gives the same draw twice", () => {
  const rows = Array.from({ length: 90 }, (_, i) => row(i)), got = takeTurns(rows, { n: 200, turnOf: (r) => r.host, cap: 2 });
  assert.equal(got.length, 40);
  assert.equal(new Set(got.map((r) => r.url)).size, 40);
  assert.ok(Object.values(Object.groupBy(got, (r) => r.species)).every((l) => l.length <= 2));
  assert.deepEqual(takeTurns([...rows].reverse(), { n: 200, turnOf: (r) => r.host, cap: 2 }), got);
});
test("fills up to 200 plants with unlisted ones the fresh set didn't have", () => {
  const listed = Array.from({ length: 10 }, (_, i) => row(i, { group: "listed" }));
  const not_listed = Array.from({ length: 900 }, (_, i) => row(1000 + i, { group: "not_listed", species: `other ${i % 300}` }));
  const goods = Array.from({ length: 50 }, (_, i) => row(5000 + i, { group: "goods", species: undefined, key: null }));
  const got = draw({ listed, not_listed, goods }, new Set(["other 7"]));
  assert.deepEqual(["listed", "not_listed", "goods"].map((g) => got.filter((r) => r.group === g).length), [10, 190, 30]);
  assert.ok(!got.some((r) => r.key === null && r.group !== "goods"));
});
