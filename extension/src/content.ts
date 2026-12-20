import { findPlantName } from "../../lib/pagename";
import { verdictFor } from "../../lib/verdict";
import { RESULT_LABEL, LIST_KIND_WORDS } from "../../lib/copy";
import { DataBundle } from "../../lib/schema";
import raw from "../bundle.json";

const STATES: Record<string, string> = { CA: "California", OR: "Oregon", WA: "Washington" };
const bundle = DataBundle.parse(raw);

function signals() {
  return {
    jsonLd: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((n) => n.textContent ?? ""),
    ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? null,
    h1: document.querySelector("h1")?.textContent ?? null,
  };
}

function el(tag: string, text: string, style = ""): HTMLElement {
  const e = document.createElement(tag);
  e.textContent = text;
  if (style) e.setAttribute("style", style);
  return e;
}

async function run() {
  if (document.getElementById("bad-seed-card")) return;
  const name = findPlantName(signals());
  if (!name) return; // never a blank card
  const store = (globalThis as any).chrome?.storage?.local;
  const saved = store ? await store.get("state") : {};
  const state: string = saved?.state ?? (document.documentElement.dataset.badSeedState || "CA");
  const v = verdictFor(name, state, bundle);
  const card = document.createElement("div");
  card.id = "bad-seed-card";
  card.setAttribute("role", "status");
  card.setAttribute("style", "position:fixed;right:16px;bottom:16px;max-width:340px;z-index:2147483647;background:#fffdf6;color:#1d2a1f;font:15px/1.45 system-ui,sans-serif;padding:14px 16px;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.28)");
  card.append(el("div", "Bad Seed" + (bundle.is_sample ? " (SAMPLE data)" : ""), "font-weight:800;color:#1f5a36"));
  card.append(el("div", `I read this as: ${name}`, "margin:4px 0"));
  const bad = v.result === "Illegal here";
  card.append(el("div", RESULT_LABEL[v.result](STATES[state] ?? state), `display:inline-block;padding:3px 10px;border-radius:999px;font-weight:700;background:${bad ? "#9b2226" : v.result === "On invasive list here" ? "#f3d98a" : "#ebe3cd"};color:${bad ? "#fff" : "#1d2a1f"}`));
  card.append(el("div", v.reason, "margin-top:6px"));
  for (const e of v.entries) card.append(el("div", LIST_KIND_WORDS[e.list_kind](STATES[e.state] ?? state), "font-size:13px;margin-top:4px"));
  const close = el("button", "Close", "margin-top:8px;padding:4px 10px;border:0;border-radius:8px;background:#ebe3cd;cursor:pointer");
  close.addEventListener("click", () => card.remove());
  card.append(close);
  document.body.append(card);
}
run();
