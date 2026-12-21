import { cleanPlantName } from "./clean";

export interface PageSignals { jsonLd: string[]; ogTitle: string | null; h1: string | null }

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
  // Try each signal in order; one that cleans to nothing (blank og:title, a bare price) falls through to the next.
  for (const raw of [productNameFromJsonLd(s.jsonLd), s.ogTitle, s.h1]) {
    if (!raw) continue;
    const cleaned = cleanPlantName(raw);
    if (cleaned.length > 0) return cleaned;
  }
  return null;
}
