// Prints how many unused titles the rules leave, before any draw. Counts only.
import { loadNames } from "./names.mjs";
import { PER_SPECIES, candidates } from "./draw.mjs";
import { unusedPool } from "./pool.mjs";

const { rows, counts } = unusedPool(), { out, left } = candidates(rows, loadNames());
console.log(counts, left);
for (const [group, list] of Object.entries(out)) {
  const per = Object.values(Object.groupBy(list, (r) => r.species ?? r.url)).map((l) => Math.min(PER_SPECIES, l.length));
  console.log(group, { titles: list.length, plants: per.length, "at most 2 a plant": per.reduce((a, b) => a + b, 0), shops: new Set(list.map((r) => r.host)).size, "never run by my readers": list.filter((r) => !r.seen_by_builders).length });
}
