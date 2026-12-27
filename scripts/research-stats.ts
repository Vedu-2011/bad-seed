/**
 * Every headline number of the research dataset, computed from data/research/listings.csv and state-lists.csv.
 * Writes stats.json and the numbers block of CODEBOOK.md.
 *   npx esbuild scripts/research-stats.ts --bundle --platform=node --format=esm | node --input-type=module -
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { codebookNumbers, computeStats, parseCsv, putNumbers } from "../lib/research";

const dir = join(process.cwd(), "data/research");
const read = (f: string) => readFileSync(join(dir, f), "utf8");
const stats = computeStats(parseCsv(read("listings.csv")), parseCsv(read("state-lists.csv")), JSON.parse(read("method.json")));
writeFileSync(join(dir, "stats.json"), JSON.stringify(stats, null, 2) + "\n");
writeFileSync(join(dir, "CODEBOOK.md"), putNumbers(read("CODEBOOK.md"), codebookNumbers(stats, JSON.parse(read("recheck.json")), [JSON.parse(read("recheck2.json")), JSON.parse(read("recheck3.json"))])));
for (const s of stats.states) console.log(s.headline, `(${s.listing_rows} rows, ${s.rows_counted} counted)`);
