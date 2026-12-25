// Adds up a scorer's lines per system. node tally.mjs <key.json> <runName or -> <scores.jsonl> ...
import { readFileSync } from "node:fs";
const [keyFile, only, ...files] = process.argv.slice(2);
const key = JSON.parse(readFileSync(keyFile, "utf8"));
const rows = files.flatMap((f) => readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l)));
const wilson = (k, n, z = 1.96) => { const p = k / n, d = 1 + z * z / n, m = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d; return [m - h, m + h].map((x) => `${(100 * x).toFixed(1)}%`).join(" to "); };
const by = {};
for (const r of rows) {
  const id = /^\d+/.exec(r.id)[0], sys = key[id][r.id.slice(id.length) || "A"];
  const t = (by[sys] ??= { HELPED: 0, HONEST: 0, USELESS: 0, WRONG: 0, n: 0 });
  t[r.score]++; t.n++;
  if (sys === only && (r.score === "USELESS" || r.score === "WRONG")) console.log(r.score, r.id, "q" + r.q, r.why);
}
for (const [s, t] of Object.entries(by)) console.log(s, t, `good ${(100 * (t.HELPED + t.HONEST) / t.n).toFixed(1)}% (95%: ${wilson(t.HELPED + t.HONEST, t.n)})`);
