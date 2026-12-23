// Finds subspecies and varieties that are native to the lower 48 states while the species a list names is (also) introduced there,
// like American common reed (Phragmites australis subsp. americanus). A row that names only the species doesn't say if it means them,
// so the app answers "Can't tell" for these (lib/verdict.ts). Nativity comes from USDA PLANTS, one profile per plant.
// Run: node scripts/native-kinds.mjs   (writes lib/native-kinds.json; about 230 small requests, answers kept in .cache/native-kinds.json)
import fs from "node:fs";

const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const bundle = read("public-data/live/bundle.json");
const plants = [...bundle.taxa.map((t) => [t.usda_symbol, t.accepted_name]), ...read("public-data/live/names_other.json").map(([sym, name]) => [sym, name])];
const symbolOf = new Map(plants.map(([sym, name]) => [name.toLowerCase(), sym]));
const listed = new Set(bundle.entries.map((e) => e.usda_symbol));

const kinds = plants.flatMap(([symbol, name]) => {
  const [genus, epithet, rank, own] = name.split(" ");
  if (!/^(subsp|ssp|var|f)\.$/.test(rank ?? "") || own === epithet || name.includes("×")) return [];
  const species = symbolOf.get(`${genus} ${epithet}`.toLowerCase());
  return species && listed.has(species) ? [{ symbol, name, species }] : [];
});

const CACHE = ".cache/native-kinds.json";
fs.mkdirSync(".cache", { recursive: true });
const seen = fs.existsSync(CACHE) ? read(CACHE) : {};
/** USDA's codes for the lower 48: N native, I introduced, N? / I? probably. Empty if USDA gives none. */
async function lower48(symbol) {
  if (seen[symbol]) return seen[symbol];
  const r = await fetch(`https://plantsservices.sc.egov.usda.gov/api/PlantProfile?symbol=${symbol}`);
  if (!r.ok) throw new Error(`USDA PLANTS answered ${r.status} for ${symbol}`);
  const profile = await r.json();
  if (profile.Symbol !== symbol) throw new Error(`USDA PLANTS sent ${profile.Symbol} for ${symbol}`);
  seen[symbol] = (profile.NativeStatuses ?? []).filter((s) => s.Region === "L48").map((s) => s.Status);
  fs.writeFileSync(CACHE, JSON.stringify(seen));
  await new Promise((done) => setTimeout(done, 250));
  return seen[symbol];
}

const native = [];
for (const k of kinds) {
  const [own, parent] = [await lower48(k.symbol), await lower48(k.species)];
  if (own.length && own.every((s) => s === "N") && parent.some((s) => s.includes("I"))) native.push(k);
}
native.sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync("lib/native-kinds.json", `${JSON.stringify({
  source: "USDA PLANTS (plants.usda.gov): the kind is native in the lower 48 states, and its species is introduced there or has introduced kinds too",
  read_on: new Date().toISOString().slice(0, 10),
  checked: kinds.length,
  kinds: Object.fromEntries(native.map((k) => [k.symbol, k.name])),
}, null, 2)}\n`);
console.log(`${native.length} of ${kinds.length} kinds are native where their species is introduced`);
