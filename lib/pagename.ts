import { cleanPlantName } from "./clean";
import { matchName, type NameIndex } from "./match";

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
      // A product sold in several sizes is a ProductGroup.
      const isProduct = (Array.isArray(t) ? t : [t]).some((x) => x === "Product" || x === "ProductGroup");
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
  const parts = title.replace(/\([^)]*\)\s*$/, "").split(",").map(cleanPlantName).filter(Boolean);
  return parts.length === 2 ? `${parts[1]} ${parts[0]}` : null;
}

export interface PageRead { name: string; from: "title" | "label" }

/**
 * The name to check for a product page. The title comes first, then the same title with its comma turned around.
 * The page's "Botanical Name" line is used only when it matches a plant and the title matches none, or names another species:
 * a title that already reads as that species may carry a variety the label leaves out. No match anywhere → the title, so the card says "Can't tell".
 */
export function readPage(s: PageSignals, index: NameIndex): PageRead | null {
  const title = productTitle(s);
  if (title === null) return null;
  const asWritten = cleanPlantName(title);
  const plant = (name: string | null) => (name ? matchName(name, index, { suggest: false }) : null);
  const species = (accepted: string) => accepted.toLowerCase().split(/\s+/).slice(0, 2).join(" ");
  const flipped = flippedTitle(title);
  const name = !plant(asWritten)?.usda_symbol && flipped && plant(flipped)?.usda_symbol ? flipped : asWritten;
  const byTitle = plant(name);
  const label = s.labelled ? cleanPlantName(s.labelled) : null;
  const byLabel = plant(label);
  if (label && byLabel?.usda_symbol && (!byTitle?.usda_symbol || species(byTitle.proposed_name) !== species(byLabel.proposed_name))) return { name: label, from: "label" };
  return { name, from: "title" };
}

/** The few DOM fields labelledName reads, so tests can run it on a parsed fixture without a browser. */
export interface PageNode { nodeType: number; textContent: string | null; childNodes: ArrayLike<PageNode>; tagName?: string }

const LABEL = /^\s*(?:botanical|scientific|latin) name\s*(:?)\s*/i;
const LATIN = /^[A-Z][a-z-]+ (?:[x×] ?)?[A-Za-z-]{3,}/;
const NEXT_LABEL = /\s+(?:[A-Z][\w-]*\s+){0,2}[A-Z][\w-]*\s*:.*$/;
const INLINE = new Set(["I", "EM", "SPAN", "A"]);
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "TEXTAREA", "SELECT"]);
const MAX_CLIMB = 3;
const tagOf = (n: PageNode) => (n.tagName ?? "").toUpperCase();
const squash = (t: string) => t.replace(/\s+/g, " ").trim();

/** The text right after a node: one block (a table cell, a <dd>), or a run of plain and inline text up to a line break or block. */
function textAfter(parent: PageNode, from: number, start = ""): string {
  let text = start;
  for (let i = from; i < parent.childNodes.length; i++) {
    const n = parent.childNodes[i];
    if (n.nodeType !== 1 && n.nodeType !== 3) continue;
    const inline = n.nodeType === 3 || INLINE.has(tagOf(n));
    if (!inline && (squash(text) || tagOf(n) === "BR")) { if (squash(text)) break; continue; }
    if (SKIP.has(tagOf(n))) continue;
    text += n.textContent ?? "";
    if (!inline && squash(text)) break;
  }
  return squash(text);
}

/**
 * The value of a "Botanical Name:" (or Scientific / Latin) line, in any markup. If the page has several with different values
 * (related products), it can't tell which is this plant's, so it returns null.
 */
export function labelledName(root: PageNode): string | null {
  const found = new Set<string>();
  const walk = (node: PageNode, path: [PageNode, number][]) => {
    for (let i = 0; i < node.childNodes.length; i++) {
      const n = node.childNodes[i];
      const here: [PageNode, number][] = [...path.slice(-MAX_CLIMB), [node, i]];
      if (n.nodeType === 1 && !SKIP.has(tagOf(n))) walk(n, here);
      if (n.nodeType !== 3) continue;
      const m = LABEL.exec(n.textContent ?? "");
      if (!m) continue;
      const rest = (n.textContent ?? "").slice(m[0].length);
      if (rest.trim() && !m[1]) continue; // "Botanical name is on the tag": a sentence, not a label
      let value = rest.trim() ? textAfter(node, i + 1, rest) : "";
      for (let up = here.length - 1; !value && up >= 0; up--) value = textAfter(here[up][0], here[up][1] + 1);
      value = value.replace(/^:\s*/, "").replace(NEXT_LABEL, "");
      if (value.length <= 100 && LATIN.test(value)) found.add(value);
    }
  };
  walk(root, []);
  return found.size === 1 ? [...found][0] : null;
}
