// The answer key, by code only. It reads the shop's own saved text (description, tags, web address) and never a person's or an AI's opinion.
// Copied from the fresh-200 test, with one change made before this draw: words that say one plant crowds out, fights or grows next to another (NEIGHBOR).
// In the last test a text that only said a grass can crowd out Poa annua made Poa annua the answer.
// A listing gets a key only when that text prints exactly one scientific name, at species level, that is in the USDA list the app uses.
import fs from "node:fs";
import { normal, meanings, speciesOf } from "./names.mjs";

export const ENGLISH_WORDS_FILE = "/usr/share/dict/words";
const RANK_WORDS = new Set(["var", "ssp", "subsp", "subspecies", "forma", "convar"]);
const COMPANY = /\b(?:like|unlike|similar|related|relatives?|cousins?|resembles?|resembling|companions?|pairs?|paired|alongside|confused?|mistaken|versus|vs|cross|crossed|hybrids?|parents?|than|instead|replaces?|alternatives?|grafted|rootstock)\b/;
const NEIGHBOR = /\b(?:crowds?|crowded|crowding|compet\w*|chok(?:es?|ing)|smother\w*|suppress\w*|controls?|controlling|kills?|weeds?|against|over|near|with|among|beside|between|under|beneath|replaced|substitutes?|mimics?|looks)\b/;
const COMPANY_WINDOW_CHARS = 60;
const LATIN_END = /(?:us|um|is|ii|ae|ensis|ense|oides|folia|folium|flora|florum|ata|atum|osa|osum|ica|icum|ana|anum|ina|inum|ifera|escens|ens)$/;

const fold = (text) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/×/g, " x ");
/** Words with their place in the text, a hyphen inside a word taken out as names.mjs does. The hybrid sign is dropped. */
function wordsOf(text) {
  const words = [];
  for (const m of text.matchAll(/[A-Za-z]+(?:-[A-Za-z]+)*/g)) {
    if (/^x$/i.test(m[0])) continue;
    words.push({ raw: m[0], word: normal(m[0]), at: m.index, end: m.index + m[0].length });
  }
  return words;
}

export function keyMaker(names, english = new Set(fs.readFileSync(ENGLISH_WORDS_FILE, "utf8").split("\n"))) {
  const genera = new Map(), epithets = new Set();
  for (const map of [names.accepted, names.synonym]) for (const name of map.keys()) {
    const [genus, epithet] = name.split(" ");
    if (!epithet) continue;
    genera.set(genus, (genera.get(genus) ?? new Set()).add(epithet));
    epithets.add(epithet);
  }
  const isLatin = (w) => !english.has(w.raw.toLowerCase()) && w.word.length > 3 && (epithets.has(w.word) || LATIN_END.test(w.raw));

  /** Every scientific name in a text, and why the text can't be trusted, if it can't. */
  function read(text) {
    const flat = fold(text), words = wordsOf(flat), found = [];
    let trouble = null;
    for (let i = 0; i + 1 < words.length; i++) {
      const [a, b] = [words[i], words[i + 1]], between = flat.slice(a.end, b.at);
      const initial = a.raw.length === 1 && /[A-Z]/.test(a.raw) && /^\.\s*(?:x\s+)?$/.test(between);
      if (initial && isLatin(b)) found.push({ initial: a.word, epithet: b.word, at: a.at });
      if (!/^\s+(?:x\s+)?$/.test(between)) continue;
      const known = genera.get(a.word);
      if (known?.has(b.word)) {
        const next = words[i + 2];
        const rank = next && (RANK_WORDS.has(next.raw.toLowerCase()) || (/^f$/.test(next.raw) && flat[next.end] === ".")) && /^\s+$/.test(flat.slice(b.end, next.at));
        if (rank) trouble ??= "names a variety";
        found.push({ name: `${a.word} ${b.word}`, at: a.at });
      } else if (/^[A-Z]/.test(a.raw) && /^[a-z]/.test(b.raw) && isLatin(b) && (known || !english.has(a.raw.toLowerCase()))) trouble ??= "a name the USDA list doesn't have";
    }
    return { found, trouble, flat };
  }

  /** True when a title or text prints a scientific name the USDA list has. */
  const printsName = (text) => read(text).found.some((f) => f.name);

  function keyFor(row) {
    const slug = decodeURIComponent(row.url.split("/").pop()).replace(/-/g, " ");
    const parts = [read(row.body), read(row.tags), read(slug)];
    const trouble = parts.find((p) => p.trouble)?.trouble;
    if (trouble) return { why: trouble };
    const full = parts.flatMap((p) => p.found.filter((f) => f.name).map((f) => ({ ...f, before: p.flat.slice(Math.max(0, f.at - COMPANY_WINDOW_CHARS), f.at).toLowerCase() })));
    if (full.length === 0) return { why: "no scientific name" };
    const plants = new Set(full.map((f) => JSON.stringify(meanings(f.name, names).sort())));
    if (plants.size > 1) return { why: "more than one plant" };
    const accepted = JSON.parse([...plants][0]);
    if (accepted.length !== 1) return { why: "the name can mean two plants" };
    if (normal(accepted[0]).includes(" ", normal(accepted[0]).indexOf(" ") + 1)) return { why: "names a variety" }; // the species name printed is now the name of one variety
    const printed = new Set(full.map((f) => f.name.split(" ")[1]));
    if (parts.some((p) => p.found.some((f) => f.initial && !printed.has(f.epithet)))) return { why: "more than one plant" };
    if (full.every((f) => COMPANY.test(f.before) || NEIGHBOR.test(f.before))) return { why: "named only next to another plant" };
    // The title is used here only to drop a listing that contradicts itself. It never sets a key.
    const title = read(row.title);
    if (title.trouble === "names a variety") return { why: "the title names a variety, the text doesn't" };
    const inTitle = title.found.filter((f) => f.name).flatMap((f) => meanings(f.name, names));
    if (inTitle.length && !inTitle.includes(accepted[0])) return { why: "the title prints another plant" };
    return { key: accepted[0], species: speciesOf(accepted[0]) };
  }
  return { keyFor, printsName };
}

const WHOLE_GENUS = /\bspp\b|\ball other species\b|\bgenus\b/i; // as in lib/verdict.ts
/** "listed", "not_listed", or "unclear" when only a variety is listed, or a genus row has exceptions. */
export function groupMaker(names) {
  const rows = new Map();
  for (const e of names.bundle.entries) rows.set(e.usda_symbol, [...(rows.get(e.usda_symbol) ?? []), e]);
  const listed = [...rows.keys()].map((s) => names.bySymbol.get(s)).filter(Boolean);
  const byNormal = new Map(listed.map((p) => [normal(p.name), rows.get(p.symbol)]));
  return function groupOf(key) {
    const species = speciesOf(key), genus = species.split(" ")[0];
    if (byNormal.has(normal(key)) || byNormal.has(species)) return "listed";
    const genusRows = byNormal.get(genus) ?? [];
    const clear = (e) => {
      const as = (e.listed_as ?? "").trim();
      return !e.one_kind && !e.not_for && !e.limits?.some((l) => l.startsWith("Not listed:")) && (e.genus_wide || WHOLE_GENUS.test(as) || normal(as) === genus) && !/\bexcept|exclud|not to include|other than|native|only|exotic/i.test(as);
    };
    if (genusRows.some(clear)) return "listed";
    const varieties = [...byNormal.keys()].some((n) => n.startsWith(`${species} `));
    return genusRows.length || varieties ? "unclear" : "not_listed";
  };
}
