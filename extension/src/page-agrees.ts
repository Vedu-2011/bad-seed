/** The page an AI answer lands on. The AI only read the title, so its plant counts only if nothing else the page says about the product speaks against it. */
import { oneLine, tooLong, unmarked } from "../../lib/ai-reader/ask";
import { forwards, holdsNameOf, namesListedOther, ORDINARY, single, wordsOf, type Listed } from "../../lib/ai-reader/name-words";
import { againstAnswer, GOODS, naming, OTHER_THING, titleAgainst } from "../../lib/ai-reader/title-says";
import type { NameIndex } from "../../lib/match";
import type { Taxon } from "../../lib/schema";
import { namesThis, type ShopRead } from "./printed-name";
import { THING, THINGS } from "./things";

export { THING } from "./things";

/** Names of a field that says what kind of thing is for sale. "Material:" has a rule of its own. */
const KIND = "(?:(?:(?:product|item|plant) )?(?:type|category|format|item|kind)s?|(?:type|kind) of (?:product|item|plant)|product)", KIND_LABEL = new RegExp(`^\\s*${KIND}\\s*[:–—-]\\s*`, "i"), KIND_ALONE = new RegExp(`^\\s*${KIND}\\s*:?\\s*$`, "i");
/** What a shop writes there for a living plant ends in one of these: "Shade tree", "Home & Garden > Plants". Nobody can list all the other things a page may sell. */
const LIVING = /^(?:plants?|trees?|shrubs?|bush(?:es)?|vines?|seeds?|seedlings?|saplings?|bulbs?|perennials?|annuals?|evergreens?|deciduous|ornamentals?|ground ?covers?|cover|grass(?:es)?|ferns?|flowers?|wildflowers?|herbs?|live|living|natives?|bare ?root|roots?|potted|gallons?|gal|plugs?|liners?|whips?|starts?|shade|flowering|climbing|climbers?|woody|hedges?|succulents?)$/i;
/** A line that says it is no plant. "Not artificial" says the opposite. */
const NO_PLANT = /(?:\bnot|n['’]t|\bno|\bnon)[\s-]+(?:an? )?(?:[\w-]+ ){0,3}(?:plants?|trees?|shrubs?|vines?)\b|(?:\bnot|n['’]t|\bno|\bnon)[\s-]+(?:an? )?(?:actual |real |true |living |live )*(?:flowers?|live|living|alive|real)\b|\b(?:plants?|trees?|shrubs?|vines?) (?:(?:is|are) )?(?:not|n['’]t|never) (?:included|sold|sent|shipped|alive)\b|\bwithout (?:the |a )?(?:live )?(?:plant|tree|shrub|vine)\b|\bno physical (?:item|product)|\b(?:faux|artificial|fake|imitation|synthetic|man-?made|replicas?|lifelike|life-like|polyester|polyethylene|pvc|vinyl|acrylic|styrofoam)\b|\b(?:plastic|silk|fabric|paper) (?:leaves|flowers?|plants?|vines?|trees?|stems?)\b|^\W*silk (?!trees?\b)|\b(?:made|crafted|built) (?:of|from|out of|with) (?:[\w-]+ )?(?:plastic|silk|fabric|paper|wood|metal|resin|foam|cotton|glass|ceramic)\b/i;
const IS_REAL = /\bnot (?:an? )?(?:artificial|fake|faux|plastic|imitation|silk|synthetic)\b/gi;
/** "Real plant: No", and "Live plant" or "Is it alive?" with "No" on the next line or in the next cell. */
const REAL_NO = /\b(?:real|live|living|alive)\b[^.!]{0,30}[:?|–—-]\s*no\b/i, REAL_ASKED = /^(?=.{0,80}$)(?:.*\b(?:real|live|living|alive)\b.*\?|\W*(?:real|live|living|alive)(?: (?:plants?|trees?|shrubs?|vines?))?\W*)\s*$/i, SAYS_NO = /^\W*no\b/i;
/** Words around a product's name in a share title. */
const SELLING = /\b(?:buy|online|shop|order|get|only|best|our|home|page)\b/giu;
const SHORT = 70;
/** "This hand-poured candle", "Each cutting board": the thing itself is what is sold. */
const SOLD_THING = new RegExp(`^\\W*(?:this|these|each|our|your|the|a|an|one)\\s+(?:[\\w-]+\\s+){0,3}(?:${THINGS})\\b`, "i");
/** A button, and lines about what people do with the plant. */
const NOT_SOLD = /^\W*(?:(?:sold|comes?|ships?|shipped|wrapped|packed) (?:in|with)\b|print(?: this)?(?: page| label)?\W*$|(?:makes?|hang|free|add|its|the (?:wood|sap))\b)/i;
/** "Material:" says what a made thing is made of. A living plant has none, unless the shop writes just that. */
const MATERIAL = /^\s*(?:materials?|composition|made (?:of|from))\s*(?:[:–—-]\s*|$)/i, ALIVE = /\b(?:live|living|plants?|trees?|shrubs?|vines?|seeds?|bulbs?|bare ?root|natural|n\/?a)\b/i;
/** A cell that says only "Plant" has the plant's name next to it, unless it is itself the answer to "Type". */
const PLANT_CELL = /^\s*(?:plant|tree|shrub|vine)\s*:?\s*$/i;
const COMMON_NAME = /^\s*(?:(?:other|also|another) )?(?:common|plant|english|local)(?: or [a-z]+)? names?\s*[:–—-]?\s*/i;
/** A label for the kind of plant. What it says has to be in the title or in a name of the plant. */
const SORT_NAME = /^\s*(?:(?:plant )?(?:genus\s*(?:[/&+,]|and)\s*)?species(?: names?)?|variety|cultivar)(?:\s*[:–—-]\s*|\s*$)/i;
/** Another plant's name in a sentence like this is only a comparison or a neighbor. */
const COMPARES = /\b(?:unlike|than|like|with|near|beside|under|similar|ahead|before|after|other|others|instead|while|stays?|goes|smaller|bigger|larger|taller|shorter|faster|slower|earlier|later|both)\b/i;
/** A sentence that says what is in the pot. */
const CLAIMS = /\b(?:this|it|that|which|here|inside|(?:tree|plant|shrub|vine) in (?:this|the|your) \w+)\s+(?:is|are|was)\b|\b(?:you|you['’]ll|we|i|we['’]ll|i['’]ll)\s+(?:will\s+)?(?:receive|get|gets|ship|send|sell)\b|\b(?:sold|labell?ed|known|shipped|listed) as\b|\bships?\b|\b(?:correct|real|true) name\b|\bcalled\b/i;
/** A long text is read sentence by sentence, so words from two sentences don't make one name. */
const sentences = (line: string): string[] => line.split(/(?<=[.!?;•·|])\s+/u);
/** Longer than any paragraph a shop writes. What I can't check in full can't agree. */
const MAX_TEXT = 6_000, MAX_LINES = 1_500;
/** Room for the longest names on the lists, with a word or two between. */
const NEAR_WORDS = 7;
const SIZED = /\d+(?:[./]\d+)?\s*-?\s*(?:inch(?:es)?|in\.?|feet|foot|ft\.?|gal(?:lons?)?|quarts?|qt\.?)(?!\p{L})/giu;

const isThing = (value: string): boolean => GOODS.test(value) || THING.test(value) || /\bwood(?:en)?\b/i.test(value);
const saysNoPlant = (line: string): boolean => NO_PLANT.test(line.replace(IS_REAL, " "));

/** The everyday names of plants that aren't on any list, one per line. The extension leaves them out of its plant data, so they come on their own. */
export const everydayNames = (names: string[]): string[] => [...new Set(names.map((n) => wordsOf(forwards(n))).filter((w) => w.length > 1 && w.length < 6 && !w.every((x) => ORDINARY.has(x))).map((w) => w.join(" ")))];
/** True when the text holds a whole everyday name of another plant, outside this plant's own names and the title's. */
function namesAnother(text: string, own: ReadonlySet<string>, others: ReadonlySet<string>): boolean {
  if (!others.size) return false;
  return text.split(/[^\p{L}\p{M}\s'’-]+/u).map(wordsOf).some((words) => {
    const mine = new Set<number>(), hits: number[][] = [];
    for (let from = 0; from < words.length; from++) for (let n = 1; n < 6 && from + n <= words.length; n++) {
      const run = words.slice(from, from + n).join(" "), at = Array.from({ length: n }, (_, i) => from + i);
      if (own.has(run)) for (const i of at) mine.add(i);
      else if (n > 1 && others.has(run)) hits.push(at);
    }
    return hits.some((at) => !at.every((i) => mine.has(i)));
  });
}

/** Two short lines in a row can be one name: "Norway" over "Maple". */
const isBit = (line: string): boolean => line.length < 25 && naming(line).length > 0 && wordsOf(line).length < 3 && !LIVING.test(line.trim());
const inPairs = (lines: string[]): string[] => lines.flatMap((line, i) => (isBit(line) && wordsOf(line).length === 1 && isBit(lines[i + 1] ?? "") ? [`${line} ${lines[i + 1]}`] : []));

/** Can this plant be the answer on this page? `listing`: the title the AI read. `others`: see `everydayNames`. */
export function pageAgrees({ name, printed = [], said = [], near = [], titles = [] }: ShopRead, listing: string, plant: Taxon, index: NameIndex, listed: Listed, others: ReadonlySet<string> = new Set()): boolean {
  // The page can give me a name that isn't in the title the AI read. If it holds a listed plant's name, or is too long to check, the warning stays.
  if (tooLong(name) || namesListedOther(unmarked(name), plant, index, listed)) return false;
  if (!printed.every((names) => names.some((p) => namesThis(p, plant, index)))) return false;
  if (said.length + near.length > MAX_LINES || [...said, ...near].some((line) => line.length > MAX_TEXT)) return false;
  const own = new Set([listing, plant.accepted_name, ...plant.synonyms, ...plant.common_names].flatMap(wordsOf)), ownNames = new Set(plant.common_names.flatMap((n) => [wordsOf(n).join(" "), wordsOf(forwards(n)).join(" ")]));
  const isOwn = (text: string): boolean => naming(text).every((w) => w.length < 3 || own.has(single(w)));
  /** "Plant 12 inches apart" and "one plant in a 4 inch pot" don't name inch plant. */
  const holdsListed = (text: string): boolean => namesListedOther(unmarked(text.replace(SIZED, " ")), plant, index, listed);
  /** In a sentence the words of a name stand together. "English ivy covers walls and shady ground" doesn't name ground ivy. */
  const namesListed = (text: string): boolean => {
    if (!holdsListed(text)) return false;
    const words = text.split(/\s+/);
    return words.length <= NEAR_WORDS || words.some((_, i) => i % 2 === 0 && (i === 0 || i + NEAR_WORDS < words.length + 2) && holdsListed(words.slice(i, i + NEAR_WORDS).join(" ")));
  };
  const pieces = said.flatMap(sentences), sold = pieces.filter((s) => !NOT_SOLD.test(s));
  // No living plant, wherever the page says it.
  if (said.some(saysNoPlant) || near.some((line) => line.length < SHORT && saysNoPlant(line) && !COMPARES.test(line) && !/\blooks?\b/i.test(line))) return false;
  if ([said, near].some((lines) => lines.some((line, i) => REAL_NO.test(line) || (REAL_ASKED.test(line) && SAYS_NO.test(lines[i + 1] ?? ""))))) return false;
  if (said.some((line) => line.length < SHORT && THING.test(line) && !NOT_SOLD.test(line)) || sold.some((s) => SOLD_THING.test(s))) return false;
  const valueAt = (i: number, label: RegExp): string => said[i].replace(label, "").trim() || (said[i + 1] ?? "").replace(/^\s*:/, "");
  /** "Type: Shade tree" is a living plant. "Type: Floor lamp" isn't, and neither is anything else I don't know. */
  const isLiving = (value: string): boolean => !/\p{L}/u.test(value) || (!isThing(value) && value.split(/[>/,&|•;()]|\band\b|\s[-–—]\s/i).some((part) => { const last = part.trim().split(/[^\p{L}'’]+/u).filter(Boolean).at(-1) ?? ""; return LIVING.test(last) || (last !== "" && own.has(single(last.toLowerCase()))); }));
  if (said.some((line, i) => (KIND_LABEL.test(line) && !isLiving(valueAt(i, KIND_LABEL))) || (KIND_ALONE.test(line) && !isLiving((said[i + 1] ?? "").replace(/^\s*:/, ""))))) return false;
  if (said.some((line, i) => MATERIAL.test(line) && !ALIVE.test(valueAt(i, MATERIAL)))) return false;
  if (said.some((line, i) => SORT_NAME.test(line) && !isOwn(valueAt(i, SORT_NAME)))) return false;
  // One of the names after "Common Name:" has to be made of the title's words or the plant's own, also when my data doesn't know that name, and none may be another plant's.
  const called = said.flatMap((line, i) => (COMMON_NAME.test(line) ? [valueAt(i, COMMON_NAME)] : PLANT_CELL.test(line) && !KIND_ALONE.test(said[i - 1] ?? "") ? [said[i + 1] ?? ""] : []));
  if (called.some((value) => /\p{L}/u.test(value) && (!value.split(/[,;/|()]|\b(?:or|and)\b/i).some((part) => /\p{L}{3}/u.test(part) && isOwn(part)) || namesAnother(unmarked(value), ownNames, others)))) return false;
  if ([...pieces, ...inPairs(said)].some(namesListed)) return false;
  // Under "Goes great with" or "Questions" a listed plant may be a neighbor or this product. Only a comparison says which.
  if ([...near.flatMap(sentences), ...inPairs(near)].some((s) => (!COMPARES.test(s) || CLAIMS.test(s)) && namesListed(s))) return false;
  // Another plant's name in a short line, or where the page says what you get. In a comparison it says nothing about this plant.
  if ([...pieces, ...inPairs(said)].some((s) => (s.length < SHORT || CLAIMS.test(s)) && !COMPARES.test(s) && namesAnother(unmarked(s), ownNames, others))) return false;
  // "The plant in this listing is Algerian ivy (Hedera algeriensis)": another species of the same genus, also when my data doesn't know it.
  const latinWords = new Set([plant.accepted_name, ...plant.synonyms].flatMap((n) => n.toLowerCase().split(/[^a-z-]+/)));
  if (pieces.some((s) => !COMPARES.test(s) && [...s.matchAll(/\(\s*([A-Z][a-z]{2,})\s+([a-z-]{4,})\b/g)].some(([, genus, kind]) => latinWords.has(genus.toLowerCase()) && !latinWords.has(kind)))) return false;
  // "Cornus mas" on a line of its own, under a title about another dogwood.
  if (said.some((line) => { const [, genus, kind] = /^\W*([A-Z][a-z]{2,})\s+([a-z-]{3,})\W*$/.exec(line) ?? []; return !!genus && latinWords.has(genus.toLowerCase()) && !latinWords.has(kind) && !isOwn(kind); })) return false;
  // A guess has a word nobody can explain in its title already, so there the share title may have one too.
  const guess = againstAnswer(unmarked(listing), plant, index, listed) !== null;
  return titles.every((t) => {
    const line = unmarked(t.replace(SELLING, " "));
    if (!line || oneLine(t) === oneLine(listing)) return true;
    if (!naming(line).length && !GOODS.test(line) && !THING.test(line) && !OTHER_THING.test(line)) return true; // "3 Gallon", "Live Plants for Sale"
    if (GOODS.test(line) || THING.test(line) || OTHER_THING.test(line) || namesListedOther(line, plant, index, listed) || namesAnother(line, ownNames, others)) return false;
    const against = titleAgainst(line, plant, index, listed, guess);
    // "Maple Trees" over a red maple says less than the title, and nothing against it. "Silver Maple" has a word of its own.
    return against === null || (against === "only_a_group_word" && holdsNameOf(line, plant, index) && isOwn(line));
  });
}
