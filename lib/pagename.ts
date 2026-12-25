import { cleanPlantName, normalizeKey } from "./clean";
import { matchName, namesKind, turnedTitle, type NameIndex } from "./match";
import { isOtherThing } from "./shopnames";

export interface PageSignals {
  jsonLd: string[]; ogTitle: string | null; h1: string | null;
  /** The page's own "Botanical Name:" line, if it has one (labelledName below). */
  labelled?: string | null;
}

function productNameFromJsonLd(blocks: string[]): string | null {
  const walk = (node: unknown): string | null => {
    if (Array.isArray(node)) { for (const n of node) { const r = walk(n); if (r) return r; } return null; }
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      const t = o["@type"];
      const isProduct = t === "Product" || (Array.isArray(t) && t.includes("Product"));
      if (isProduct && typeof o.name === "string") return o.name;
      return walk(o["@graph"]);
    }
    return null;
  };
  for (const b of blocks) {
    try { const r = walk(JSON.parse(b)); if (r) return r; } catch { /* skip bad JSON */ }
  }
  return null;
}

/** Generic signals only, no shop names: schema.org Product → og:title → first h1. */
export function findPlantName(s: PageSignals): string | null {
  const title = productTitle(s);
  return title === null ? null : cleanPlantName(title);
}

/** The page's product title as written, commas kept. */
function productTitle(s: PageSignals): string | null {
  // Try each signal in order; one that cleans to nothing (blank og:title, a bare price) falls through to the next.
  for (const raw of [productNameFromJsonLd(s.jsonLd), s.ogTitle, s.h1]) {
    if (raw && cleanPlantName(raw).length > 0) return raw;
  }
  return null;
}

/** "Butterfly Bush, Black Knight" → "Black Knight Butterfly Bush"; "Milkweed, Common (Asclepias)" → "Common Milkweed". One comma only. */
function flippedTitle(title: string): string | null {
  const parts = title.replace(IN_PARENS, " ").split(",").map(cleanPlantName).filter(Boolean);
  return parts.length === 2 ? `${parts[1]} ${parts[0]}` : null;
}

export interface PageRead { name: string; from: "title" | "label" | "both"; /** The page's Latin name is another plant than the title seems to say: don't read the title with the shop step. */ disagree?: true }

const IN_PARENS = /\([^)]*\)/g;
const SYNONYM = /\bsyn\.?\s+[A-Z][a-z-]+ [a-z-]+/g;
const QUOTE = "['‘’\"“”]";
const LATIN = /^[A-Z][a-z-]+ (?:[x×] ?)?[A-Za-z-]{3,}/;
/** Selling words. "(Bare Root)" or "(Live Plant)" looks like a Latin name but isn't one. "Native" is left out: it can mean another kind of plant. */
const SELLING = new Set("bare root roots rooted bareroot full part partial sun shade live plant plants tree trees shrub shrubs vine vines hedge seed seeds seedling seedlings bulb bulbs starter plug plugs potted small medium large size perennial annual evergreen deciduous hardy fast growing organic certified open pollinated heirloom free shipping".split(" "));
const isSelling = (text: string) => normalizeKey(text).split(" ").every((w) => SELLING.has(w));
/** Words shops add after a plant's name: "Purple Loosestrife Plant". */
const TYPE_WORD = /^(?:plants?|shrubs?|trees?|vines?|seeds?|seedlings?|bulbs?)$/;
/** Words that mean another kind of the plant, one a list may leave out. Never read as just a variety name. */
const OTHER_KIND = /^(?:native|american|sterile|seedless|noninvasive)$/;
/** "davidii" from "Buddleia davidii 'Black Knight'". Shops often spell the genus their own way, so agreement is on this word. */
const epithet = (latin: string) => latin.replace(/ [x×] ?/, " ").toLowerCase().split(/\s+/)[1];

/** A label without its synonyms in parentheses (but "(subsp. americanus)" stays) and without anything after the quoted variety ("'Fine Line' PPAF"). */
const tidyLabel = (label: string) => cleanPlantName(label.replace(IN_PARENS, (m) => (/^\(\s*(?:subsp|ssp|sub-?species|var)\b/i.test(m) ? m : " ")).replace(SYNONYM, " ").replace(new RegExp(`(\\s${QUOTE}[^'‘’"“”]+${QUOTE}).*$`), "$1"));

/**
 * The name to check for a product page. A title that matches a plant as written always wins. If it matches nothing:
 * 1. the title with its comma turned around, if no Latin name on the page disagrees. When the rest is only read as a variety
 *    ("Eastern Burning Bush" is really another species), a Latin name on the page has to agree. Not when the Latin name gives a
 *    subspecies or a variety that the turned title leaves out ("Privet, Chinese" and Ligustrum sinense 'Sunshine', which Florida exempts);
 * 2. the page's "Botanical Name" line, if the title backs it up (backsUp), with the title's one extra word kept as the variety;
 * 3. the title as written. The last step for shop titles (shopnames.ts) may still read it, unless a Latin name on the page is another plant;
 *    otherwise the card says "Can't tell".
 */
export function readPage(s: PageSignals, index: NameIndex): PageRead | null {
  const title = productTitle(s);
  if (title === null) return null;
  const asWritten: PageRead = { name: cleanPlantName(title), from: "title" };
  const plant = (name: string) => matchName(name, index, { suggest: false, shop: false });
  if (plant(asWritten.name).usda_symbol) return asWritten;

  const label = s.labelled ? tidyLabel(s.labelled) : null;
  const latin = [label, ...(title.match(IN_PARENS) ?? []).map(cleanPlantName).filter((t) => !isSelling(t))].filter((t): t is string => !!t && LATIN.test(t));
  const flipped = flippedTitle(title);
  const turned = flipped ? plant(flipped) : null;
  if (flipped && turned?.usda_symbol) {
    const hasVariety = !!(turned.variety_text || turned.cultivar_text);
    const agree = latin.every((t) => epithet(t) === epithet(turned.proposed_name) && !namesKind(t) && (hasVariety || normalizeKey(t).replace(/ [x×] /, " ").split(" ").length === 2));
    if (agree && (latin.length > 0 || !turned.variety_text)) return { name: flipped, from: "title" };
  }
  const symbol = label ? plant(label).usda_symbol : null;
  const extra = label && symbol ? backsUp(title, label, index.bySymbol.get(symbol)?.common_names ?? []) : null;
  if (!label || extra === null) {
    // "Ash, Pumpkin" is pumpkin ash. With a Latin name on the page, step 1 has already decided about the comma.
    const turnedName = latin.length ? null : turnedTitle(title.replace(IN_PARENS, " "), index);
    if (turnedName) return { name: turnedName, from: "title", ...(isOtherThing(title) ? { disagree: true as const } : {}) };
    const last = matchName(asWritten.name, index, { suggest: false });
    // The tidied name has lost its shop words, so "Tomato Plant Pot" has to be caught in the title itself.
    return last.usda_symbol && (isOtherThing(title) || latin.some((t) => epithet(t) !== epithet(last.proposed_name))) ? { ...asWritten, disagree: true } : asWritten;
  }
  return extra ? { name: `${label} '${extra}'`, from: "both" } : { name: label, from: "label" };
}

/**
 * Does the title fit the plant on the label? Null if not. It fits if it has the label's variety ("Rose Glow Barberry Hedge" and
 * 'Rose Glow'), or if it is nearly one of the plant's common names ("Red Cardinal Flower" and cardinalflower): same last word, and at
 * most one word not in the name. That word is returned, because it may be a variety some list exempts ("Japanese Aurea Barberry").
 * If the title doesn't fit as written, it is tried once more without a "Plant" or "Shrub" at the end; then every word has to fit.
 */
function backsUp(title: string, label: string, commonNames: string[]): string | null {
  const shown = cleanPlantName(title).split(" ").filter((w) => normalizeKey(w));
  const words = shown.map(normalizeKey);
  const last = words[words.length - 1];
  const variety = normalizeKey(new RegExp(`${QUOTE}([^'‘’"“”]+)${QUOTE}`).exec(label)?.[1] ?? "");
  if (variety) return ` ${words.join(" ")} `.includes(` ${variety} `) ? "" : null;
  for (const c of commonNames) {
    const name = normalizeKey(c).replace(/ /g, "");
    const extra = shown.filter((_, i) => !name.includes(words[i]));
    // As whole words, so "Native Common Reed" isn't taken for "non-native common reed".
    const own = normalizeKey(c).replace(/\bnon (?=native)/, "non").split(" ");
    if (words.some((w) => OTHER_KIND.test(w) && !own.includes(w))) continue;
    if (name.endsWith(last) && extra.length <= 1 && words.length - extra.length >= 2) return extra[0] ?? "";
  }
  return words.length > 2 && TYPE_WORD.test(last) && backsUp(shown.slice(0, -1).join(" "), label, commonNames) === "" ? "" : null;
}

/** The few DOM fields labelledName reads, so tests can run it on a parsed fixture without a browser. */
export interface PageNode {
  nodeType: number; textContent: string | null; childNodes: ArrayLike<PageNode>; tagName?: string;
  getAttribute?(name: string): string | null | undefined;
}

const LABEL = /^\s*(?:botanical|scientific|latin) name\s*(:?)\s*/i;
const NEXT_LABEL = /\s+(?:[A-Z][\w-]*\s+){0,2}[A-Z][\w-]*\s*:.*$/;
const INLINE = new Set(["I", "EM", "SPAN", "A"]);
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "TEXTAREA", "SELECT"]);
const PRODUCT_LINK = /\/(?:products?|items?|p|plants?|shop|catalog)\//i;
const OTHER_PRODUCTS = /also (?:like|bought|viewed)|related|recommend|similar|recently viewed|bought together|pairs? (?:well )?with|companion/i;
const MAX_CLIMB = 4;
const MAX_LABELS = 40;
const tagOf = (n: PageNode) => (n.tagName ?? "").toUpperCase();
const squash = (t: string) => t.replace(/\s+/g, " ").trim();

/** Plain or inline text that can be part of the value; bold text only when it is a quoted variety, since a bold word is usually the next label. */
const isInline = (n: PageNode) => n.nodeType === 3 || INLINE.has(tagOf(n)) || (/^(?:B|STRONG)$/.test(tagOf(n)) && new RegExp(`^\\s*${QUOTE}`).test(n.textContent ?? ""));

/** The text right after a node: one block (a table cell, a <dd>), or a run of inline text up to a line break or block. */
function textAfter(parent: PageNode, from: number, start = ""): string {
  let text = start;
  for (let i = from; i < parent.childNodes.length; i++) {
    const n = parent.childNodes[i];
    if ((n.nodeType !== 1 && n.nodeType !== 3) || SKIP.has(tagOf(n))) continue;
    const inline = isInline(n);
    if (!inline && squash(text)) break;
    text += n.textContent ?? "";
    if (!inline && squash(text)) break;
  }
  return squash(text);
}

/** A part of the page about other products: it links to one, or its heading says so ("You may also like"). */
function aboutOthers(n: PageNode): boolean {
  if (tagOf(n) === "A" && PRODUCT_LINK.test(n.getAttribute?.("href") ?? "")) return true;
  if (/^H[2-6]$/.test(tagOf(n)) && OTHER_PRODUCTS.test(n.textContent ?? "")) return true;
  return Array.from(n.childNodes).some(aboutOthers);
}

/**
 * The value of this product's "Botanical Name:" (or Scientific / Latin) line, in any markup. Null when the line sits in a part of the page
 * about other products, or when the page has several lines with different values: then it can't tell which is this plant's.
 */
export function labelledName(root: PageNode): string | null {
  type Step = [PageNode, number];
  const labels: { path: Step[]; value: string }[] = [];
  let title: Step[] | null = null;
  let tried = 0;
  const valueAt = (path: Step[], text: string): string => {
    const m = LABEL.exec(text);
    if (!m || ++tried > MAX_LABELS) return "";
    const rest = text.slice(m[0].length);
    if (rest.trim() && !m[1]) return ""; // "Botanical name is on the tag": a sentence, not a label
    const [node, i] = path[path.length - 1];
    let value = rest.trim() ? textAfter(node, i + 1, rest) : "";
    for (let up = path.length - 1; !value && up >= Math.max(0, path.length - MAX_CLIMB); up--) value = textAfter(path[up][0], path[up][1] + 1);
    value = value.replace(/^:\s*/, "").replace(NEXT_LABEL, "");
    return value.length <= 100 && LATIN.test(value) ? value : "";
  };
  const walk = (node: PageNode, path: Step[]) => {
    for (let i = 0; i < node.childNodes.length && tried <= MAX_LABELS; i++) {
      const n = node.childNodes[i];
      path.push([node, i]);
      if (n.nodeType === 3) {
        const value = valueAt(path, n.textContent ?? "");
        if (value) labels.push({ path: [...path], value });
      } else if (n.nodeType === 1 && !SKIP.has(tagOf(n))) {
        if (!title && tagOf(n) === "H1") title = [...path];
        walk(n, path);
      }
      path.pop();
    }
  };
  walk(root, []);
  if (!title || tried > MAX_LABELS || new Set(labels.map((l) => l.value)).size !== 1) return null;
  const h1: Step[] = title;
  // The part of the page that holds the label but not the title.
  const partOf = ({ path }: { path: Step[] }) => {
    const [parent, i] = path.find(([p, at], d) => h1[d]?.[0] !== p || h1[d][1] !== at) ?? path[path.length - 1];
    return parent.childNodes[i];
  };
  return labels.some((l) => !aboutOthers(partOf(l))) ? labels[0].value : null;
}
