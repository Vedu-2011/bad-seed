// Tests the key rule on the old 100 titles, which two AI labelers and a third had already answered. Prints counts only.
import { keyMaker } from "./key.mjs";
import { loadNames, mark } from "./names.mjs";
import { oldTitles } from "./pool.mjs";

const names = loadNames(), { keyFor } = keyMaker(names), rows = oldTitles(), tally = { titles: rows.length };
const add = (k) => { tally[k] = (tally[k] ?? 0) + 1; };
for (const r of rows) {
  const { key } = keyFor(r);
  if (!key) add(r.answer ? "no key, old answer names a plant" : "no key, old answer is blank");
  else if (!r.answer) add("key, but the old answer is blank");
  else add({ right: "key and old answer agree", variety: "same species, other variety", wrong: "key and old answer differ" }[mark(r.answer, key, names)]);
}
console.log(tally);
