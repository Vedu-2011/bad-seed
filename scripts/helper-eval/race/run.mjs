// node scripts/helper-eval/race/run.mjs <address of the throwaway deploy> <word>
// Many requests at once, so Netlify runs many copies of the function. Checks that the caps hold on the real store.
const [base, word] = process.argv.slice(2);
const store = `t${Date.now().toString(36)}`;
const call = async (what, s = store) => { const r = await fetch(`${base}/api/helper-race?word=${word}&do=${what}&store=${s}`); if (!r.ok) throw new Error(`${what} ${r.status}`); return r.json(); };
const many = (n, what, s) => Promise.all(Array.from({ length: n }, () => call(what, s)));
const count = (list) => list.reduce((m, r) => ({ ...m, [r.stop ?? "yes"]: (m[r.stop ?? "yes"] ?? 0) + 1 }), {});
let bad = 0;
const check = (name, ok, more) => { if (!ok) bad++; console.log(ok ? "PASS" : "FAIL", name, JSON.stringify(more)); };

const env = await call("env"); console.log("host", JSON.stringify(env));
check("the app finds its store and the visitor's address", env.appStore && env.address, {});
for (const l of await call("steps")) console.log("  ", l);
for (let round = 1; round <= 3; round++) {
  const s = `${store}r${round}`;
  await call("start", s);
  const got = count(await many(40, "reserve", s)), spend = await call("spend", s);
  check(`round ${round}: 40 calls want 100 with 500 left, at most 5 get it, and the count is exact`, (got.yes ?? 0) <= 5 && (got.yes ?? 0) > 0 && spend.dayMicros === 1_000_000 - 500 + (got.yes ?? 0) * 100, { got, spend });
  const v = count(await many(40, "visit", s));
  check(`round ${round}: 40 questions from one visitor at once, one gets in`, v.yes === 1, v);
}
await call("start", `${store}in`);
const inside = count((await call("inside", `${store}in`)).stops.map((stop) => ({ stop })));
check("12 at once inside one copy, at most 5", (inside.yes ?? 0) <= 5 && (inside.yes ?? 0) > 0, inside);
process.exit(bad ? 1 : 0);
