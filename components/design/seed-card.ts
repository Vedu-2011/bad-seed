/**
 * The Bad Seed page card, drawn as a seed packet. Used by the Chrome extension content script.
 * - CARD_CSS goes inside a shadow root so a shop page's CSS cannot change it.
 * - buildSeedCard() makes the element with textContent only (no innerHTML).
 * See docs/DESIGN.md for the 6-line wiring example.
 */
import { ICON_SHAPES, KIND_FALLBACK_HEADLINE, type SeedCardProps } from "./seed-card-data";
export { kindFor } from "./seed-card-data";
export type { CardKind, SeedCardProps } from "./seed-card-data";

export const CARD_CSS = `
:host{all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;display:block;max-width:min(360px,calc(100vw - 32px))}
@media (max-width:480px){:host{right:8px;left:8px;bottom:8px;max-width:none}}
.bs-root{--paper:#F1EBD2;--ink:#14180F;--field:#0C2A1B;--flag:#FF5A36;--advice:#F0D27A;--soft:#E6DDBC;
  font:500 15px/1.4 "Hanken Grotesk","Avenir Next",ui-sans-serif,system-ui,sans-serif;color:var(--ink);
  background:var(--paper);border-radius:0 0 12px 12px;padding:22px 16px 14px;position:relative;
  box-shadow:0 0 0 1px rgb(20 24 15 / .18),0 14px 34px rgb(0 0 0 / .32);box-sizing:border-box}
.bs-root *{box-sizing:border-box}
.bs-root::before{content:"";position:absolute;left:0;right:0;top:-7px;height:8px;background:conic-gradient(from 135deg at 50% 0,var(--paper) 90deg,transparent 0) 0 0/16px 8px repeat-x}
.bs-brand{display:flex;justify-content:space-between;align-items:center;font:800 17px/1 "Bricolage Grotesque","Avenir Next Condensed","Arial Narrow",ui-sans-serif,sans-serif;font-stretch:75%;letter-spacing:-.01em}
.bs-sample{font:700 12px/1.2 ui-sans-serif,system-ui,sans-serif;background:var(--ink);color:var(--paper);padding:3px 6px;border-radius:4px}
.bs-plant{margin:8px 0 10px;font-size:14px}
.bs-plant em{font-weight:700;font-style:normal;display:block;font-size:17px}
.bs-verdict{display:flex;gap:10px;align-items:center;padding:10px;border-radius:8px;background:var(--soft)}
.bs-icon{flex:none;width:40px;height:40px}
.bs-icon svg{width:40px;height:40px;display:block}
.bs-icon path{stroke:var(--ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
.bs-icon path.bs-fill{fill:var(--ink);stroke:none}
.bs-icon path.bs-knock{stroke:var(--paper)}
.bs-law .bs-verdict{background:var(--flag)}
.bs-law .bs-icon path.bs-fill{fill:var(--ink)}
.bs-advice .bs-verdict{background:var(--advice)}
.bs-advice .bs-icon path.bs-fill{fill:var(--ink)}
.bs-head{font:800 18px/1.15 "Bricolage Grotesque","Avenir Next",ui-sans-serif,sans-serif;letter-spacing:-.005em}
.bs-reason{margin:8px 0 0;font-size:14px}
.bs-note{margin:6px 0 0;font-size:14px;opacity:.88}
.bs-close{margin-top:10px;font:700 14px/1 inherit;font-family:inherit;color:var(--paper);background:var(--field);border:0;border-radius:8px;padding:10px 14px;min-height:36px;cursor:pointer;transition:transform .12s cubic-bezier(.23,1,.32,1)}
.bs-close:active{transform:scale(.97)}
.bs-close:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.bs-close{transition:none}}
`;

const SVG_NS = "http://www.w3.org/2000/svg";

function iconFor(doc: Document, kind: SeedCardProps["kind"]): SVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const shapes = ICON_SHAPES[kind];
  const fillable = kind === "law" || kind === "advice";
  for (const d of shapes.fill) { const p = doc.createElementNS(SVG_NS, "path"); p.setAttribute("d", d); p.setAttribute("class", "bs-fill"); svg.append(p); }
  for (const d of shapes.stroke) {
    const p = doc.createElementNS(SVG_NS, "path"); p.setAttribute("d", d);
    // on a filled octagon/leaf the marks are paper colored so they stay readable
    if (fillable) p.setAttribute("class", "bs-knock");
    svg.append(p);
  }
  return svg;
}

function el(doc: Document, tag: string, cls: string, text?: string): HTMLElement {
  const e = doc.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function buildSeedCard(doc: Document, p: SeedCardProps): HTMLElement {
  const root = el(doc, "div", `bs-root bs-${p.kind}`);
  root.setAttribute("role", "status");
  const brand = el(doc, "div", "bs-brand", "Bad Seed");
  if (p.sample) brand.append(el(doc, "span", "bs-sample", "SAMPLE data"));
  root.append(brand);
  if (p.plant) {
    const plant = el(doc, "p", "bs-plant", "I read this as");
    plant.append(el(doc, "em", "", p.plant));
    root.append(plant);
  }
  const verdict = el(doc, "div", "bs-verdict");
  const icon = el(doc, "span", "bs-icon");
  icon.append(iconFor(doc, p.kind));
  verdict.append(icon, el(doc, "span", "bs-head", p.headline ?? KIND_FALLBACK_HEADLINE[p.kind]));
  root.append(verdict);
  if (p.reason) root.append(el(doc, "p", "bs-reason", p.reason));
  for (const n of p.notes ?? []) root.append(el(doc, "p", "bs-note", n));
  const close = el(doc, "button", "bs-close", "Close");
  close.setAttribute("type", "button");
  close.addEventListener("click", () => p.onClose?.());
  root.append(close);
  return root;
}
