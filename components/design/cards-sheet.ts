/** Design sheet: draws every card kind with the real builder. Build: npx esbuild components/design/cards-sheet.ts --bundle --format=iife --outfile=public/design/cards.js */
import { buildSeedCard, CARD_CSS } from "./seed-card";
import type { SeedCardProps } from "./seed-card-data";

const KINDS: SeedCardProps[] = [
  { kind: "ok", plant: "California poppy", headline: "Not on any list I check for California", reason: "California poppy is on none of the lists I have for CA." },
  { kind: "law", plant: "Hydrilla", headline: "Illegal in California", reason: "Hydrilla verticillata is on a legal noxious weed list.", notes: ["On the federal noxious weed list, so it is illegal to sell or move"] },
  { kind: "advice", plant: "Scotch broom", headline: "On California's invasive list", reason: "Scotch broom is on an invasive plant list (advice, not a law).", notes: ["On California's invasive plant list (advice, not a law)"] },
  { kind: "unsure", plant: "Mystery shrub 3 gal.", headline: "Can't tell", reason: "That name did not match one plant." },
  { kind: "nostate", headline: "Pick your state first", reason: "Click the Bad Seed icon and choose where you live." },
];
const root = document.getElementById("sheet")!;
for (const p of KINDS) {
  const host = document.createElement("div");
  host.className = "host";
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = CARD_CSS;
  shadow.append(style, buildSeedCard(document, p));
  const wrap = document.createElement("figure");
  const cap = document.createElement("figcaption");
  cap.textContent = p.kind;
  wrap.append(host, cap);
  root.append(wrap);
}
