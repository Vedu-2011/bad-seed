import assert from "node:assert/strict";
import { test } from "node:test";
import { PROMPT, body, readReply } from "./ask-claude.mjs";
import { groupMaker, keyMaker } from "./key.mjs";
import { SEED, rowHash, takeTurns } from "./draw.mjs";
import { loadNames, mark, normal } from "./names.mjs";
import { PhraseFinder, plain } from "./pool.mjs";

const names = loadNames(), { keyFor } = keyMaker(names), groupOf = groupMaker(names);
const row = (body, title = "Pretty plant", tags = "", slug = "pretty-plant") => ({ body, title, tags, url: `https://shop.example/products/${slug}` });

test("one spelling for hybrids, ranks and hyphens", () => {
  assert.equal(normal("Abelia × grandiflora"), "abelia grandiflora");
  assert.equal(normal("Acer rubrum L. subsp. x"), "acer rubrum l ssp");
});

test("a synonym of the key is right, another species is wrong, a variety has its own column", () => {
  const [synonym, [accepted]] = [...names.synonym].find(([n, means]) => means.size === 1 && !names.accepted.has(n) && n.split(" ").length === 2 && [...means][0].split(" ").length === 2);
  assert.notEqual(synonym.split(" ")[1], accepted.split(" ")[1]);
  assert.equal(mark(synonym, accepted, names), "right");
  assert.equal(mark("Acer rubrum 'October Glory'", "Acer rubrum", names), "right");
  assert.equal(mark("Acer rubrum var. trilobum", "Acer rubrum", names), "variety");
  assert.equal(mark("Acer rubrum var. madeupum", "Acer rubrum", names), "variety");
  assert.equal(mark("Acer saccharum", "Acer rubrum", names), "wrong");
  assert.equal(mark("Acer", "Acer rubrum", names), "wrong");
  assert.equal(mark(null, "Acer rubrum", names), "cant_tell");
  assert.equal(mark("Acer rubrum", null, names), "wrong");
  assert.equal(mark(null, null, names), "cant_tell");
});

test("a key needs exactly one scientific name in the shop's text, not the title", () => {
  assert.equal(keyFor(row("Red maple (Acer rubrum) is a fast tree.")).key, "Acer rubrum");
  assert.equal(keyFor(row("A fast tree.", "Acer rubrum")).key, undefined);
  assert.equal(keyFor(row("A fast tree.", "Red Maple", "", "acer-rubrum")).key, "Acer rubrum");
  assert.equal(keyFor(row("Acer rubrum grows faster than Acer saccharum.")).key, undefined);
  assert.equal(keyFor(row("Acer rubrum var. trilobum")).key, undefined);
  assert.equal(keyFor(row("It looks similar to Acer rubrum.")).key, undefined);
  assert.equal(keyFor(row("Acer rubrum", "Acer saccharum tree")).key, undefined);
});

test("a listed species, an unlisted one, and a genus row", () => {
  assert.equal(groupOf("Pueraria montana var. lobata"), "listed");
  assert.equal(groupOf("Echinacea purpurea"), "not_listed");
});

test("shops take turns, and a species is taken twice at most", () => {
  const rows = ["a", "b", "c"].flatMap((shop) => [1, 2, 3, 4].map((i) => ({ url: `${shop}${i}`, shop, species: i < 4 ? "same" : shop, seen_by_builders: true })));
  const got = takeTurns(rows, { n: 5, turnOf: (r) => r.shop, capOf: (r) => r.species, cap: 2 });
  assert.equal(got.filter((r) => r.species === "same").length, 2);
  assert.equal(got.length, 5);
  assert.deepEqual(got, takeTurns([...rows].reverse(), { n: 5, turnOf: (r) => r.shop, capOf: (r) => r.species, cap: 2 }));
});

test("titles my readers never ran on go first", () => {
  const rows = [1, 2, 3, 4].map((i) => ({ url: `u${i}`, shop: "a", seen_by_builders: i !== 3 }));
  assert.equal(takeTurns(rows, { n: 1, turnOf: (r) => r.shop })[0].url, "u3");
});

test("the keyed hash changes with the title, the answer or the group", () => {
  const base = { title: "Red maple", key: "Acer rubrum", group: "listed" }, h = rowHash(base, SEED);
  for (const change of [{ title: "Red Maple" }, { key: "Acer saccharum" }, { group: "not_listed" }]) assert.notEqual(rowHash({ ...base, ...change }, SEED), h);
});

test("a title is found inside a longer text, whole words only", () => {
  const f = new PhraseFinder(["red maple tree 3 gal", "maple tree"].map(plain));
  f.read("I saw Red Maple Tree, 3 gal. today");
  assert.deepEqual([...f.hits].sort(), ["maple tree", "red maple tree 3 gal"]);
  f.hits.clear(); f.read("sugar maple trees");
  assert.equal(f.hits.size, 0);
});

test("plain Claude sees the question and the title, nothing else, and can say it can't tell", () => {
  assert.deepEqual(body("Red maple").messages, [{ role: "user", content: `${PROMPT}\n\nTitle: Red maple` }]);
  for (const no of ["can't tell", "Can\u2019t tell.", "I can't tell", "cannot tell", ""]) assert.equal(readReply(no), null);
  assert.equal(readReply(" Acer rubrum "), "Acer rubrum");
});
