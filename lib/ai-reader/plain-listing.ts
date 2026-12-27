/**
 * The last check before a sure answer. The checks in title-says.ts look for words that speak against the AI's plant, and nobody can list every way to put harmless words
 * together so that they say something else. So this one works the other way around: a title is a plain listing only when all of it is the plant's own name, a variety
 * in quotes, and phrases from the short lists below, each whole and in its place. Anything else stays "Can't tell" or is called a guess.
 */
import type { Taxon } from "../schema";
import { forwards, plainLetters, sameLatin, single, wordsOf } from "./name-words";

const any = (...options: string[]): string => `(?:${options.join("|")})`;
const NUM = "\\d+(?:[.,/]\\d+)?", RANGE = `${NUM}(?: (?:-|to) ${NUM})?`;
const UNIT = any("(?:trade )?(?:gal|gallons?)", "qt", "quarts?", "pint", "inch", "inches", "in", "ft", "feet", "cm");
const SIZE = `${RANGE} (?:- )?${UNIT}(?: \\.)?(?: (?:tall|wide|high))?`;
const POT = "(?:nursery |trade (?:gal |gallon )?)?(?:pots?|containers?)(?: (?:- )?grown)?";
const KIND = any("plants?", "trees?", "shrubs?", "bush", "bushes", "vines?", "climbers?", "groundcovers?", "seedlings?", "cuttings?", "plugs?", "bulbs?", "seeds?", "starters?", "roots?");
/** Words about how it is sold. They are in no plant's name, so they may stand anywhere. */
const SOLD = ["live", "fresh", "organic", "potted", "mature",
  "established", "healthy", "starter", "landscape", "landscaping", "privacy", "bare (?:- )?root", "bareroot", "(?:well (?:- )?)?rooted", "(?:nursery|container) (?:- )?grown", "(?:fast|low) (?:- )?growing"];
/** Words that may be a part of a name: "Quince (flowering)" is no quince. They need a word for a plant on sale after them, or the full Latin name in the title. */
const SORT = ["large", "small", "big", "young", "rare", "new", "perennial", "annual", "evergreen", "deciduous", "flowering", "blooming", "fruiting", "ornamental", "outdoor", "indoor", "tall"];
const PLAIN = any(...SOLD), HOW = any(...SOLD, ...SORT);
const THINGS = `(?:${HOW} ){0,3}${KIND}`;
const COUNT = [`(?:set|lot|pack) of ${NUM}`, `${NUM} (?:- )?(?:packs?|count|ct)`, `(?:qty|quantity) (?:: )?${NUM}`, `x ${NUM}`, `${NUM} x`, `${NUM} (?:${PLAIN} ){0,3}${KIND}`];
const LIGHT = "(?:full|part|partial)(?: sun)?(?: (?:to|and|or|&|/) (?:full|part|partial))? sun|sun";
const CARE = ["(?:deer|drought)(?: (?:and|&|/|,) (?:deer|drought))? (?:- )?(?:resistant|tolerant)(?: (?:and|&|/|,) (?:deer|drought) (?:- )?(?:resistant|tolerant))?", LIGHT, "fast (?:- )?(?:growing|grower)", "low (?:- )?maintenance", "easy (?:- )?care",
  `(?:usda )?(?:hardiness )?zones? (?:: )?${RANGE}`, `(?:mature )?(?:height|width|size) (?:: )?${SIZE}`, "well (?:- )?rooted"];
const SHOP = ["free shipping", "fast shipping", "(?:ships?|shipped)(?: (?:now|free|fast))?", "for sale", `for (?:(?:your|a|the) )?(?:yard|landscape|landscaping|privacy|${LIGHT})`, "each"];
const POTTED = [`(?:in |in a )?(?:${SIZE} (?:- )?)${POT}`, `in (?:a )?${POT}`, "(?:trade )?(?:gal|gallon|quart|pint)(?: pots?)?", `# ${NUM} ${POT}`, "(?:nursery )?(?:pot|container) (?:- )?grown", SIZE];
const PRICE = `[$€£#] ?${NUM}`, SEP = "[,;:|()\\[\\].!*•·–—/_-]";
/** The plant's own name (N) and a variety in quotes (Q). */
const NAMED = "(?:(?:var|ssp|subsp|cv) (?:\\. )?)?[NQ]";
const rules = (phrases: string[]): RegExp[] => phrases.map((p) => new RegExp(`(?:${p}) `, "uy"));
const START = rules(["a|an|the"]), NAME = rules([NAMED.replace("[NQ]", "N")]);
const BEFORE = rules([SEP, NUM, PRICE, PLAIN, "Q", SIZE, `for sale ${SEP}`, `${THINGS} (?:${SEP}|of)`, ...COUNT.flatMap((c) => [c, `(?:${c}) of`]), ...CARE.map((c) => `(?:${c}) ${SEP}`)]);
const AFTER = rules([SEP, `\\( ${NUM} \\)`, PRICE, NAMED, THINGS, PLAIN, ...COUNT, ...POTTED, ...CARE, ...SHOP, `(?:and|&|\\+|with) (?=(?:${[...CARE, ...SHOP, ...POTTED].join("|")}) )`]);
const SORT_TOO = rules([HOW]), BEFORE_LATIN = [...BEFORE, ...SORT_TOO], AFTER_LATIN = [...AFTER, ...SORT_TOO];
/** Walks the title once per phrase from every place a phrase may end, so a long title takes no longer than its length. */
function fits(line: string, latin: boolean): boolean {
  const walk = (from: Set<number>, phrases: RegExp[]): Set<number> => {
    const all = new Set(from); // a Set also visits what is added on the way
    for (const at of all) for (const r of phrases) { r.lastIndex = at; if (r.test(line)) all.add(r.lastIndex); }
    return all;
  };
  const step = (from: Set<number>, phrases: RegExp[]): Set<number> => { const to = new Set<number>(); for (const at of from) for (const r of phrases) { r.lastIndex = at; if (r.test(line)) to.add(r.lastIndex); } return to; };
  const start = new Set([0]);
  return walk(step(walk(new Set([...start, ...step(start, START)]), latin ? BEFORE_LATIN : BEFORE), NAME), latin ? AFTER_LATIN : AFTER).has(line.length);
}

const RANK = /^(?:var|ssp|subsp)$/;
const QUOTED = /(?<![\p{L}\d])['‘"“]([^'‘’"“”]{2,40})['’"”](?!\p{L})/gu;
/** `pictures`: the ones that go with any plant for sale. They count as a space between parts. `latin`: the title prints the plant's full Latin name. `isNamed`: a word that stands for other plants, so it is no slip of the pen for this one's. */
export function isPlainListing(title: string, plant: Taxon, pictures: RegExp, latin = false, isNamed: (word: string) => boolean = () => false): boolean {
  const marked = title.replace(QUOTED, " \u0001 ").replace(pictures, " ; ").replace(/['’]s(?!\p{L})/giu, "s").replace(/(\d\s*)(?:["”″“]|''|’’)/g, "$1 in ").replace(/(\d\s*)['’′]/g, "$1 ft ").replace(/[–—−]/g, "-");
  const text = plainLetters(marked).replace(/[×✕]/g, " x ");
  const leaf = (w: string) => w.replace(/lea[fv]e?[ds]$/, "leaf").replace(/flower(?:ed|s)$/, "flower");
  const tokens = text.match(/\p{L}+|\d+(?:[.,/]\d+)?|[^\s\p{L}\d]/gu) ?? [];
  const words = (name: string) => plainLetters(name.replace(/['’]s(?!\p{L})/giu, "s")).replace(/[×✕]/g, " x ").split(/[^\p{L}]+/u).filter(Boolean);
  const names = [plant.accepted_name, ...plant.synonyms, ...plant.common_names, ...plant.common_names.map(forwards)].flatMap((n) => { const w = words(n), short = w.filter((x) => x !== "x" && !RANK.test(x)); return [w, ...(short.length < w.length ? [short] : []), ...(w.length > 1 && w.length === short.length ? [[w.at(-1)!, ",", ...w.slice(0, -1)]] : [])]; }) // "knapweed, spotted" too
    .filter((n) => n.length);
  const genus = words(plant.accepted_name)[0], out: string[] = [];
  /** Where the name that starts at token `i` ends, or 0. Hyphens inside a name don't count, and "butter cup" is "buttercup". */
  const endOf = (name: string[], i: number): number => {
    let at = i;
    const goal = name.map(leaf).join("");
    let run = "", to = i;
    while (to < tokens.length && run.length < goal.length && (/^\p{L}+$/u.test(tokens[to]) || (tokens[to] === "-" && to > i))) { if (tokens[to] !== "-") run += leaf(tokens[to]); to++; }
    if (single(run) === single(goal)) return to;
    for (const [j, w] of name.entries()) {
      if (j > 0 && (tokens[at] === "-" || (tokens[at] === "." && RANK.test(name[j - 1])))) at++;
      const t = tokens[at];
      if (t === undefined || !((sameLatin(t, w) && !isNamed(t)) || leaf(t) === leaf(w) || (j === name.length - 1 && single(t) === single(w)))) return 0;
      at++;
    }
    return at;
  };
  for (let i = 0; i < tokens.length;) {
    if (tokens[i] === "\u0001") { out.push("Q"); i++; continue; }
    const end = Math.max(...names.map((n) => endOf(n, i)), tokens[i] === genus ? i + 1 : 0);
    if (end > i) { out.push("N"); i = end; } else out.push(tokens[i++]);
  }
  return fits(`${out.join(" ")} `, latin);
}
