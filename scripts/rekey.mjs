// Moves list rows that name one species or hybrid from their genus to that plant (scripts/rekey-rules.json says which).
// make-live-bundle.mjs calls rekey() on every rebuild. Run alone, it fixes public-data/live/ in place; a second run changes nothing.
// Run: node scripts/rekey.mjs   (DATA_ROOT overrides ~/Hackathons/_data/cracklehacks)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { rules } = JSON.parse(fs.readFileSync(new URL("./rekey-rules.json", import.meta.url), "utf8"));

/** The printed line, made plain: no accents, "×" for a lone x, "-" for odd dashes, one space. */
export const plainLine = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2212\u2010-\u2015]/g, "-").replace(/\ufffd/g, "×")
  .toLowerCase().replace(/[‘’]/g, "'").replace(/\bx\s+/g, "×").replace(/×\s+/g, "×").replace(/\s+/g, " ").trim();

const ruleFor = (e) => rules.find((r) => r.from === e.usda_symbol && new RegExp(r.pattern).test(plainLine(e.listed_as ?? "")));
const addTo = (xs, more) => [...new Set([...(xs ?? []), ...more])];

/** `extra` = name-only plants (taxa_other.json) that a rule may promote into the bundle. Returns new taxa + entries. */
export function rekey(taxa, entries, extra) {
  const bySymbol = new Map(taxa.map((t) => [t.usda_symbol, { ...t, common_names: [...t.common_names] }]));
  const seen = new Set(entries.map((e) => JSON.stringify(e)));
  const moved = [];
  const used = new Set();
  const out = entries.flatMap((e) => {
    const listed_as = e.listed_as?.replace(/\ufffd\s*/g, "×"); // the source PDF's broken "×"
    const row = listed_as === e.listed_as ? e : { ...e, listed_as };
    const r = ruleFor(row);
    if (!r) return [row];
    used.add(r);
    if (r.genus_wide) return [{ ...row, genus_wide: true }];
    if (r.one_kind) return [{ ...row, one_kind: r.one_kind, variety_only: true, limits: addTo(row.limits, [`This row names ${r.one_kind}, one kind of ${r.one_kind.split(" ")[0]}.`]) }];
    moved.push([row.state, r.from, r.to.join("+"), row.listed_as]);
    return r.to.map((usda_symbol) => ({
      ...row, usda_symbol, ...(r.limit ? { variety_only: true, limits: addTo([r.limit], row.limits ?? []) } : {}),
    })).filter((n) => !seen.has(JSON.stringify(n)));
  });
  for (const r of used) {
    if (!r.to) continue;
    const from = bySymbol.get(r.from);
    if (from && r.names) from.common_names = from.common_names.filter((c) => !r.names.includes(c));
    for (const sym of r.to) {
      if (!bySymbol.has(sym)) {
        const t = extra.find((x) => x.usda_symbol === sym);
        if (!t) throw new Error(`rekey: ${sym} is in no data file`);
        bySymbol.set(sym, { ...t, common_names: [...t.common_names] });
      }
      const to = bySymbol.get(sym);
      const have = new Set(to.common_names.map((c) => c.toLowerCase()));
      to.common_names.push(...(r.names ?? []).filter((c) => !have.has(c.toLowerCase())));
    }
  }
  return { taxa: [...bySymbol.values()], entries: out, moved };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = process.env.DATA_ROOT ?? path.join(os.homedir(), "Hackathons/_data/cracklehacks");
  const file = "public-data/live/bundle.json";
  const otherFile = "public-data/live/names_other.json";
  const bundle = JSON.parse(fs.readFileSync(file, "utf8"));
  const pick = (t) => ({ usda_symbol: t.usda_symbol, accepted_name: t.accepted_name, synonyms: t.synonyms, common_names: t.common_names, growth_habit: t.growth_habit, native_states: t.native_states });
  const extra = JSON.parse(fs.readFileSync(path.join(root, "data/out/taxa_other.json"), "utf8")).map(pick);
  const { taxa, entries, moved } = rekey(bundle.taxa, bundle.entries, extra);
  const core = new Set(taxa.map((t) => t.usda_symbol));
  const other = JSON.parse(fs.readFileSync(otherFile, "utf8")).filter(([s]) => !core.has(s));
  fs.writeFileSync(file, JSON.stringify({ ...bundle, taxa, entries }));
  fs.writeFileSync(otherFile, JSON.stringify(other));
  console.log(`${moved.length} rows moved; ${taxa.length} plants, ${entries.length} rows`);
  for (const m of moved) console.log("  " + m.join(" | "));
}
