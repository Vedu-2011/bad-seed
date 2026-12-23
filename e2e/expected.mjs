// node expected.mjs <worktree>  -> expected.json: every number the pages should print, worked out by the app's own code.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const wt = path.resolve(process.argv[2]); const { build } = createRequire(wt + "/package.json")("esbuild");
const src = `
import { loadBundle, loadStates, newestRead } from "@/lib/data"; import { pickerStates, offeredStates, countStates } from "@/lib/states";
import { statsFor } from "@/lib/stats"; import { currentRows, todayISO } from "@/lib/dates"; import { isSeedOnly, formatAsOf } from "@/lib/copy"; import { AUDIT } from "@/lib/audit";
const b = loadBundle(); const st = statsFor(b, pickerStates(loadStates()), todayISO());
const own = new Set(currentRows(b.entries, todayISO()).filter((e) => !isSeedOnly(e) && e.state === "CA").map((e) => e.usda_symbol)).size;
export default { ca: st.CA, own, federalOnly: st.CA.plants - own, rows: b.entries.length, lists: new Set(b.entries.map((e) => e.state + "|" + e.list_name)).size,
  methodStates: countStates(offeredStates(b.entries)), extStates: countStates(loadStates()), checked: formatAsOf(newestRead(b.as_of)), audit: [AUDIT.found, AUDIT.of], or: st.OR, wa: st.WA };`;
const out = path.join(wt, ".cache/expected.mjs"); fs.mkdirSync(path.dirname(out), { recursive: true });
await build({ stdin: { contents: src, resolveDir: wt, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", tsconfig: wt + "/tsconfig.json", banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
process.chdir(wt); const e = (await import(out + "?" + Date.now())).default; const s = JSON.parse(fs.readFileSync("data/research/stats.json", "utf8"));
e.research = { sellers: s.sellers_checked, read: s.product_addresses_read, states: s.states.map((x) => ({ state: x.state, headline: x.headline, counted: x.plants_counted, listed: x.listed_plants, rows: x.listing_rows })) };
fs.writeFileSync(new URL("expected.json", import.meta.url), JSON.stringify(e, null, 1)); console.log(JSON.stringify(e));
