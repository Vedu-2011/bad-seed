// Counts what could still be drawn. Counts only, no titles: node scripts/benchmark/reader-2/count-pool.mjs
import { candidates } from "../fresh-200/draw.mjs";
import { loadNames, speciesOf } from "../fresh-200/names.mjs";
import { freshRows } from "../sealed-ai/pool.mjs";
import { sealedRows, unseenPool } from "./pool.mjs";

const { rows, counts } = unseenPool(), { out, left } = candidates(rows, loadNames());
const species = (set) => new Set(set.filter((r) => r.key).map((r) => speciesOf(r.key))), dev = species(freshRows()), first = species(sealedRows());
console.log(counts, left);
for (const [group, all] of Object.entries(out)) for (const [which, some] of Object.entries({ all, "species not in the fresh 200": all.filter((r) => !dev.has(r.species)), "species in neither set": all.filter((r) => !dev.has(r.species) && !first.has(r.species)) })) {
  const per = new Map();
  for (const r of some) per.set(r.species, (per.get(r.species) ?? 0) + 1);
  console.log(group, which, { titles: some.length, species: per.size, shops: new Set(some.map((r) => r.host)).size, never_run: some.filter((r) => !r.seen_by_builders).length,
    by_cap: Object.fromEntries([1, 2, 3, 4].map((n) => [n, [...per.values()].reduce((sum, v) => sum + Math.min(v, n), 0)])) });
}
