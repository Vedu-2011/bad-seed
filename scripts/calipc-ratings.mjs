// Cal-IPC's rating and a few answers from its plant assessments, for every plant it rates High, Moderate or Limited.
// Source: https://www.cal-ipc.org/paf-csv/ (the "Download the Inventory (CSV)" link on https://www.cal-ipc.org/plants/inventory/).
// What each question asks: https://www.cal-ipc.org/docs/ip/inventory/pdf/Criteria.pdf (read Dec 26, 2026).
// The CSV also holds reviewers' contact details, so it stays out of the repo. This keeps only plant facts.
// Run: node scripts/calipc-ratings.mjs <path to the CSV>   writes public-data/live/calipc.json
import fs from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const RATED = ["High", "Moderate", "Limited"];
/** Worksheet A, by question number: the ones an expert asked about. */
const YES_NO = { young: 1, many_seeds: 2, seed_bank: 5, fragments: 8 };
const SCORES = { native_plants: "1.2", animals: "1.3", travels: "2.6", elsewhere: "2.7" };

/** A CSV with quoted fields that hold commas, quotes and line breaks → one object per row. */
export function parseCsv(text) {
  const rows = [[""]];
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    const row = rows.at(-1);
    if (quoted) {
      if (c !== '"') row[row.length - 1] += c;
      else if (src[i + 1] === '"') { row[row.length - 1] += c; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

export function calIpcData(csv) {
  const all = parseCsv(csv);
  const counts = {};
  for (const r of all) counts[r.Rating] = (counts[r.Rating] ?? 0) + 1;
  const plants = all.filter((r) => RATED.includes(r.Rating)).map((r) => {
    const name = r["Latin binomial"].replace(/\s+/g, " ");
    const answers = {};
    for (const [key, n] of Object.entries(YES_NO)) answers[key] = r[`Worksheet A Question ${n}`];
    for (const [key, n] of Object.entries(SCORES)) answers[key] = r[`Question ${n} Score`];
    // The newest of the committee's review and re-evaluation. A blank score stays blank: that isn't the same as "U", unknown.
    const reviewed = ["Committee Review Date", "Committee Re-Evaluation Date"].map((c) => /^(20\d\d)\d{4}$/.exec(r[c])?.[1]).filter(Boolean).sort().at(-1);
    return { name, rating: r.Rating, ...(r.Alert === "Alert" ? { alert: true } : {}), ...(reviewed ? { reviewed } : {}), profile: r["Link to Cal-IPC Plant Profile"], answers };
  });
  return { source: "https://www.cal-ipc.org/paf-csv/", read_on: "2026-12-20", source_sha256: createHash("sha256").update(csv).digest("hex"), counts, plants };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const d = calIpcData(fs.readFileSync(process.argv[2], "utf8"));
  const { plants, ...top } = d;
  fs.writeFileSync("public-data/live/calipc.json", `${JSON.stringify(top).slice(0, -1)},"plants":[\n${plants.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
  console.log(d.counts, `${plants.length} rated plants`, `${plants.filter((p) => !p.reviewed).length} with no review year`);
}
