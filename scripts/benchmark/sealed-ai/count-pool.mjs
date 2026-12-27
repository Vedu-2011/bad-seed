// Counts what could still be drawn. Counts only, no titles: node scripts/benchmark/sealed-ai/count-pool.mjs
import { candidates } from "../fresh-200/draw.mjs";
import { loadNames } from "../fresh-200/names.mjs";
import { freshRows, sealedPool } from "./pool.mjs";

const { rows, counts } = sealedPool(), { out, left } = candidates(rows, loadNames());
const freshPlants = new Set(freshRows().map((r) => r.key).filter(Boolean));
console.log(counts, left);
for (const [group, all] of Object.entries(out)) {
  const per = new Map();
  for (const r of all) per.set(r.species, (per.get(r.species) ?? 0) + 1);
  const atMost = (n) => [...per.values()].reduce((sum, v) => sum + Math.min(v, n), 0);
  const unseen = all.filter((r) => !r.seen_by_builders);
  console.log(group, { titles: all.length, plants: per.size, shops: new Set(all.map((r) => r.host)).size, never_run: unseen.length,
    plant_not_in_fresh: all.filter((r) => r.key && !freshPlants.has(r.key)).length, by_cap: Object.fromEntries([1, 2, 3, 4, 5, 8].map((n) => [n, atMost(n)])) });
}
