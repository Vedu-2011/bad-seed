// The one place this test turns a scientific name into the USDA accepted name. The key and every reader go through it. Copied unchanged from the fresh-200 test.
// The name data is the app's own USDA data at one fixed commit, read from git, so a later change to the app's names can't change a score.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "../../..");
export const NAMES_COMMIT = "ac0a3e6fb75eec33c6a751e44324b34be2996c40";
const GIT_MAX_BYTES = 64 * 1024 * 1024;

export const sha256 = (data) => createHash("sha256").update(data).digest("hex");
export const git = (args, cwd = REPO) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: GIT_MAX_BYTES }).trim();
const fromGit = (file) => JSON.parse(execFileSync("git", ["show", `${NAMES_COMMIT}:${file}`], { cwd: REPO, encoding: "utf8", maxBuffer: GIT_MAX_BYTES }));

const RANK = { var: "var", ssp: "ssp", subsp: "ssp", subspecies: "ssp", f: "f", forma: "f", convar: "convar" };

/** Lower case, one space, no hybrid sign, no hyphen inside a word, one spelling per rank, and "-ii" read as "-i". */
export function normal(name) {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/×/g, " ").replace(/-/g, "")
    .split(/[^a-z]+/).filter((w) => w && w !== "x")
    .map((w, i) => (i > 1 && RANK[w]) || w.replace(/ii$/, "i")).join(" ");
}
export const speciesOf = (name) => normal(name).split(" ").slice(0, 2).join(" ");

/** accepted: normal name -> accepted names · synonym: normal name -> accepted names it can mean */
export function loadNames() {
  const bundle = fromGit("public-data/live/bundle.json");
  const others = fromGit("public-data/live/names_other.json");
  const plants = [
    ...bundle.taxa.map((t) => ({ symbol: t.usda_symbol, name: t.accepted_name, synonyms: t.synonyms, common: t.common_names })),
    ...others.map(([symbol, name, synonyms, common]) => ({ symbol, name, synonyms, common })),
  ];
  const accepted = new Map(), synonym = new Map(), bySymbol = new Map(), byName = new Map();
  const add = (map, k, v) => map.set(k, new Set([...(map.get(k) ?? []), v]));
  for (const p of plants) {
    bySymbol.set(p.symbol, p);
    byName.set(p.name, p);
    add(accepted, normal(p.name), p.name);
    for (const s of p.synonyms) add(synonym, normal(s), p.name);
  }
  return { bundle, plants, accepted, synonym, bySymbol, byName };
}

/** Every USDA accepted name this scientific name can mean. An accepted name means itself; only then are synonyms read. */
export const meanings = (name, names) => [...(names.accepted.get(normal(name)) ?? names.synonym.get(normal(name)) ?? [])];

/**
 * Turns a free-text answer ("Acer palmatum 'Bloodgood' (Thunb.)") into USDA accepted names. Cultivar names, brackets and author names are dropped.
 * It tries the name with its variety first, then the species alone. extra = a variety was named that the USDA list doesn't have.
 */
export function readAnswer(text, names) {
  const plain = text.replace(/['‘’"“”][^'‘’"“”]*['‘’"“”]/g, " ").replace(/\([^)]*\)/g, " ");
  const words = normal(plain).split(" ").filter(Boolean);
  const at = words.findIndex((w, i) => i >= 2 && Object.values(RANK).includes(w) && words[i + 1]);
  const full = at > 0 ? [...words.slice(0, 2), words[at], words[at + 1]].join(" ") : words.slice(0, 2).join(" ");
  const own = meanings(full, names);
  if (own.length) return { species: words.slice(0, 2).join(" "), accepted: own, extra: false };
  return { species: words.slice(0, 2).join(" "), accepted: meanings(words.slice(0, 2).join(" "), names), extra: at > 0 };
}

/** right · variety (right species, another variety) · wrong · cant_tell. answer: text or null. key: a USDA accepted name, or null when no answer is right. */
export function mark(answer, key, names) {
  if (answer === null || answer.trim() === "") return "cant_tell";
  if (key === null) return "wrong";
  const read = readAnswer(answer, names);
  if (!read.extra && read.accepted.includes(key)) return "right";
  const species = [read.species, ...read.accepted.map(speciesOf)];
  return species.includes(speciesOf(key)) ? "variety" : "wrong";
}
