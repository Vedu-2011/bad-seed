/**
 * Bad Seed page card. Injected by the popup ("Check this page"), and loaded as a normal script on the demo shop.
 * Reads only this page. Builds everything with textContent (never innerHTML).
 * It sends nothing by itself. In a build with the AI reader, the title goes to my server only when you press that button.
 */
import { labelledName, readPage, type PageRead } from "../../lib/pagename";
import { verdictFor, rowsFor } from "../../lib/verdict";
import { RUNG_ICON, dateWords, entryWords, isSeedOnly, missingFor, missingWords, shownLimits, toneOf } from "../../lib/copy";
import { chipWords } from "../../lib/dates";
import { indexFor } from "../../lib/match";
import { fixCart, reportDraft, swapsFor, mailtoFor, hasUsdaPage, usdaUrl, type SwapPick } from "../../lib/actions";
import { expandBundle } from "../../lib/ext-bundle";
import { offeredStates, pickerStates, stateName } from "../../lib/states";
import type { Verdict } from "../../lib/schema";
import { swapNoteFor } from "../../lib/swap-notes";
import { askServer, NO_READ, offWords } from "../../lib/ai-reader/client";
import { tidyTitle } from "../../lib/ai-reader/ask";
import type { Answer } from "../../lib/ai-reader/read";
import { dataWith, verdictForAi, type AiPlant } from "../../lib/ai-reader/verdict";
import { ASK_FOR_READ } from "./ai-message";
import raw from "../bundle.json";

declare const __BS_AI_URL__: string | undefined; // set by the build; empty when the AI reader is off here
const AI_HERE = typeof __BS_AI_URL__ === "string" && __BS_AI_URL__ !== "";
const { bundle, swapsByState } = expandBundle(raw);
const pageIndex = indexFor(bundle);
const PICKER = pickerStates(offeredStates(bundle.entries, (e) => !isSeedOnly(e)));
const STATES = PICKER.map(([s]) => s);
const CARD_ID = "bad-seed-card";
const MAX_HEADING = 2_000;
/** The AI button must have been in plain sight this long before a press counts. */
const SEEN_MS = 300;

// Bad Seed's own colors (docs/DESIGN.md): paper, ink and field green; orange only for a plant a law lists (a light tint when it depends
// on the variety or has conditions), soft yellow only for advice.
// The fonts are the site's own where the page has them, and the closest ones on the computer everywhere else.
const TEXT = "'Hanken Grotesk','Avenir Next',ui-sans-serif,system-ui,sans-serif";
const DISPLAY = "'Bricolage Grotesque','Avenir Next Condensed','Arial Narrow',ui-sans-serif,sans-serif";
const TONE: Record<string, string> = {
  bad: "background:#FF5A36;color:#14180F", warn: "background:#FFB49F;color:#14180F", info: "background:#F0D27A;color:#14180F",
  ok: "background:#E6DDBC;color:#14180F", na: "background:#E6DDBC;color:#14180F",
};
const STATE_ID = "bad-seed-state";
const BTN = `min-height:44px;margin:8px 8px 0 0;padding:8px 12px;border:0;border-radius:8px;background:#0C2A1B;color:#F1EBD2;font:700 14px/1.2 ${TEXT};cursor:pointer`;
const BTN_ALT = `min-height:44px;margin:8px 8px 0 0;padding:8px 12px;border:0;border-radius:8px;background:#E6DDBC;color:#14180F;font:700 14px/1.2 ${TEXT};cursor:pointer;display:inline-flex;align-items:center;text-decoration:none`;
const FIELD = `display:block;width:100%;box-sizing:border-box;min-height:44px;margin:2px 0 6px;padding:6px 8px;border:0;border-radius:6px;background:#FBF6E3;color:#14180F;font:16px/1.4 ${TEXT}`; // under 16px an iPhone zooms the page when you tap the box
// Safari draws its own menu, about 24px tall whatever FIELD says. This is true in Safari only: it drops that look and draws the arrow here.
const SAFARI_MENU = globalThis.CSS?.supports?.("font", "-apple-system-body")
  ? ";-webkit-appearance:none;appearance:none;padding-right:34px;background-image:linear-gradient(45deg,transparent 42%,currentColor 42% 58%,transparent 58%),linear-gradient(-45deg,transparent 42%,currentColor 42% 58%,transparent 58%);background-size:6px 6px;background-position:right 16px center,right 11px center;background-repeat:no-repeat"
  : "";
// The padding makes a link tall enough to tap without moving the text: 24px for a mouse, 44px on a phone. (position:relative keeps the next line from covering it.)
const LINK = "padding:3px 0;color:#123A26;text-decoration:underline;text-underline-offset:3px";
const LINK_PHONE = "color:#123A26;text-decoration:underline;text-underline-offset:3px;padding:13px 0;position:relative";
const lineRoom = () => (thumbs() ? ";padding:12px 0" : ""); // a line of its own for each link in a list
const SMALL = "font-size:14px;margin-top:6px";

const chromeApi = () => (globalThis as any).chrome;

function el(tag: string, text = "", style = ""): HTMLElement {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (style) e.setAttribute("style", style);
  return e;
}
function link(text: string, href: string, style = thumbs() ? LINK_PHONE : LINK): HTMLElement {
  const a = el("a", text, style);
  a.setAttribute("href", href);
  a.setAttribute("target", "_blank");
  a.setAttribute("rel", "noreferrer");
  return a;
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function signals() {
  return {
    jsonLd: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((n) => n.textContent ?? ""),
    ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? null,
    h1: document.querySelector("h1")?.textContent?.slice(0, MAX_HEADING) ?? null, // a page with a giant heading can't freeze the reader
    labelled: labelledName(document.body),
  };
}

async function savedState(): Promise<string> {
  const store = chromeApi()?.storage?.local;
  // The page's own note counts only on my demo shop, where there is no extension storage. A real shop doesn't get to pick your state.
  const s: string = store ? (await store.get("state"))?.state : document.documentElement.dataset.badSeedState || "CA";
  return STATES.includes(s) ? s : "CA";
}
async function saveState(s: string) {
  const store = chromeApi()?.storage?.local;
  if (store) await store.set({ state: s });
  else document.documentElement.dataset.badSeedState = s;
}

async function copyText(text: string, status: HTMLElement) {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = "Copied.";
  } catch {
    status.textContent = "Copy didn't work here. Select the text and copy it yourself.";
  }
}

function statePicker(state: string, onChange: (s: string) => void): HTMLElement {
  const wrap = el("div", "", "margin-top:10px");
  const id = STATE_ID;
  const label = el("label", "Your state", "display:block;font-weight:700;font-size:14px");
  label.setAttribute("for", id);
  const select = el("select", "", FIELD + SAFARI_MENU) as HTMLSelectElement;
  select.id = id;
  for (const [s, label] of PICKER) {
    const o = el("option", label) as HTMLOptionElement;
    o.value = s;
    if (s === state) o.setAttribute("selected", "");
    select.append(o);
  }
  select.addEventListener("change", () => onChange(select.value));
  wrap.append(label, select);
  return wrap;
}

function fixPanel(v: Verdict, swaps: SwapPick[]): HTMLElement {
  const panel = el("div", "", "margin-top:8px;padding:10px;border-radius:8px;background:#E6DDBC");
  panel.append(el("div", "Plant one of these instead (USDA lists each as native to " + stateName(v.state) + "):", "font-weight:700;font-size:14px"));
  const ul = el("ul", "", "margin:4px 0 0;padding-left:18px");
  for (const w of swaps) {
    const li = el("li", "", "font-size:14px" + lineRoom());
    li.append(link(cap(w.common), w.url), el("span", ` (${w.name})`));
    ul.append(li);
  }
  panel.append(ul);
  const note = swapNoteFor(v.usda_symbol);
  if (note) {
    // Dr. Huebner's planting note for tree of heaven, in her words, with her study (docs/experts/EXPERTS.md).
    const box = el("div", "", "margin-top:8px;padding:8px 10px;border-radius:8px;background:#F1EBD2;font-size:14px");
    box.append(el("div", note.title, "font-weight:700"), el("div", note.steps), el("div", `“${note.quote}”`, "margin-top:6px;font-style:italic"), el("div", `— ${note.who}`));
    const study = el("div", "", "margin-top:4px");
    study.append(link(note.study.label, note.study.url));
    box.append(study);
    panel.append(box);
  }
  const cart = fixCart([v], () => swaps);
  const text = `${cart.text}\n(instead of ${v.input_text})`;
  const out = el("pre", text, "white-space:pre-wrap;margin:8px 0 0;font:13px/1.4 ui-monospace,Menlo,monospace");
  const status = el("span", "", "font-size:13px");
  status.setAttribute("role", "status");
  const copy = el("button", "Copy swap", BTN);
  copy.setAttribute("type", "button");
  copy.addEventListener("click", () => copyText(text, status));
  panel.append(out, copy, status);
  return panel;
}

function reportPanel(v: Verdict, listing: string, pageUrl: string | undefined): HTMLElement | null {
  const d = reportDraft(v, { listing, pageUrl });
  if (!d) return null;
  const panel = el("div", "", "margin-top:8px;padding:10px;border-radius:8px;background:#E6DDBC");
  panel.append(el("div", "A draft for you to change and send yourself. I never send it.", "font-size:13px"));
  const field = (labelText: string, value: string, tag: "input" | "textarea") => {
    const id = `bad-seed-${labelText.toLowerCase()}`;
    const l = el("label", labelText, "display:block;font-weight:700;font-size:13px;margin-top:6px");
    l.setAttribute("for", id);
    const f = el(tag, "", FIELD + (tag === "textarea" ? ";min-height:180px;font-family:ui-monospace,Menlo,monospace" + (isPhone() ? "" : ";font-size:12px") : "")) as HTMLInputElement;
    f.id = id;
    f.value = value;
    panel.append(l, f);
    return f;
  };
  const to = field("To", d.to, "input");
  if (!d.to) to.setAttribute("placeholder", "Find the address on the office page");
  const office = el("div", "Office: ", "font-size:14px;line-height:1.4" + (thumbs() ? ";padding:10px 0" : ""));
  office.append(link(d.officeName, d.officePage));
  panel.append(office);
  const subject = field("Subject", d.subject, "input");
  const body = field("Message", d.body, "textarea");
  const status = el("span", "", "font-size:13px");
  status.setAttribute("role", "status");
  const copy = el("button", "Copy draft", BTN);
  copy.setAttribute("type", "button");
  copy.addEventListener("click", () => copyText(`To: ${to.value}\nSubject: ${subject.value}\n\n${body.value}`, status));
  const mail = el("a", "Open in my email app", `${BTN_ALT};background:#F1EBD2`);
  const refresh = () => mail.setAttribute("href", mailtoFor({ ...d, to: to.value, subject: subject.value, body: body.value }));
  refresh();
  for (const f of [to, subject, body]) f.addEventListener("input", refresh);
  panel.append(copy, mail, status);
  return panel;
}

function toggle(card: HTMLElement, label: string, make: () => HTMLElement | null): void {
  const btn = el("button", label, BTN);
  btn.setAttribute("type", "button");
  btn.setAttribute("aria-expanded", "false");
  let panel: HTMLElement | null = null;
  btn.addEventListener("click", () => {
    if (panel) { panel.remove(); panel = null; btn.setAttribute("aria-expanded", "false"); return; }
    panel = make();
    if (!panel) return;
    btn.after(panel);
    btn.setAttribute("aria-expanded", "true");
  });
  card.append(btn);
}

/** On a shop page the worker sends the title. My demo shop is on my own site, so there the page asks the server itself. */
async function askAi(title: string): Promise<Answer | null> {
  const runtime = chromeApi()?.storage?.local ? chromeApi().runtime : null;
  if (!runtime) return askServer("/api/read-title", [title]);
  try { return (await runtime.sendMessage({ type: ASK_FOR_READ, title })) ?? null; } catch { return null; }
}

/**
 * A shop page can fade the card out or put something over it, so that a press meant for the shop lands on my button. Chrome itself says if the
 * button is really on show. Returns a check to run at the press.
 */
function watchSight(btn: HTMLElement): (press: Event) => boolean {
  if (!chromeApi()?.storage?.local) return () => true; // my own demo page
  let since = Number.POSITIVE_INFINITY;
  const settings = { threshold: 1, trackVisibility: true, delay: 100 } as IntersectionObserverInit;
  new IntersectionObserver((seen) => {
    const visible = (seen.at(-1) as IntersectionObserverEntry & { isVisible?: boolean }).isVisible === true;
    since = visible ? Math.min(since, performance.now()) : Number.POSITIVE_INFINITY;
  }, settings).observe(btn);
  return (press) => press.isTrusted && performance.now() - since >= SEEN_MS;
}

/** The button that lets AI try a title I couldn't read. If AI can't be used, the card stays as it is and says why. */
function aiPanel(listing: string, onPlant: (plant: AiPlant) => void): HTMLElement {
  const panel = el("div", "", "margin-top:8px;padding:10px;border-radius:8px;background:#E6DDBC;font-size:14px");
  const title = tidyTitle(listing);
  panel.append(el("div", "If you press this, the plant's title on this page goes to my server and then to Anthropic, the company that makes the AI. Nothing else goes. AI only suggests the name. The law lists decide."), el("div", `The title: “${title}”`, "margin-top:6px;font-weight:700"));
  const btn = el("button", "Let AI read the title", BTN) as HTMLButtonElement;
  btn.setAttribute("type", "button");
  const status = el("div", "", "margin-top:6px");
  status.setAttribute("role", "status");
  const inSight = watchSight(btn);
  btn.addEventListener("click", async (press) => {
    if (!inSight(press)) { status.textContent = "Something on this page is covering this card, so I sent nothing. Close it or scroll, then press again."; return; }
    btn.disabled = true;
    status.textContent = "Reading…";
    const answer = await askAi(title), read = answer?.reads[0];
    if (read?.status === "plant") { onPlant(read.plant); return; }
    status.textContent = answer && !answer.off ? NO_READ : offWords(answer?.off ?? null);
    btn.disabled = false;
  });
  panel.append(btn, status);
  return panel;
}

const FROM: Record<PageRead["from"], string> = { title: "", label: " (from the botanical name on this page)", both: " (from the title and the botanical name on this page)" };

// On a phone the card is a sheet along the bottom that takes under half the screen, so the shop page stays readable above it.
const CARD_LOOK = `position:fixed;overflow:auto;box-sizing:border-box;z-index:2147483647;background:#F1EBD2;color:#14180F;font:15px/1.45 ${TEXT};text-align:left;overflow-wrap:anywhere;box-shadow:0 8px 28px rgba(0,0,0,.28);`;
const WIDE = CARD_LOOK + "right:16px;bottom:16px;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 32px);padding:14px 16px;border-radius:14px";
const PHONE = CARD_LOOK + "left:0;right:0;bottom:0;padding:0 16px 14px;border-radius:14px 14px 0 0;max-height:";
const [SHORT, TALL] = ["42vh", "88vh"];
const HEAD = "position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:8px;padding:4px 0;background:#F1EBD2";
const SIZE_ID = "bad-seed-size";
const media = (q: string): boolean => (globalThis as any).matchMedia?.(q).matches ?? false;
const isPhone = () => media("(max-width:600px)"), thumbs = () => media("(max-width:600px),(pointer:coarse)"); // a tablet keeps the small card but gets the big links

/** The page's own bottom padding while my sheet is up, so taking the sheet away puts it back as it was. */
let pagePadding: string | null = null;
function makeRoom(phone: boolean) {
  const style = document.body.style;
  if (phone && pagePadding === null) { pagePadding = style.paddingBottom; style.paddingBottom = SHORT; } // the end of the page can still scroll clear of the sheet
  else if (!phone && pagePadding !== null) { style.paddingBottom = pagePadding; pagePadding = null; }
}

function buildCard({ name, from }: PageRead, state: string, listing: string, ai?: AiPlant): HTMLElement {
  const data = ai ? dataWith(ai, bundle) : { bundle, index: pageIndex }, index = data.index;
  const v = ai ? verdictForAi(listing, ai, state, data.bundle, index) : verdictFor(name, state, bundle, index);
  const phone = isPhone(), roomy = thumbs(); // roomy: big links need big gaps, or they cover their neighbours
  const card = el("div", "", phone ? PHONE + SHORT : WIDE);
  card.id = CARD_ID;
  card.setAttribute("role", "status");
  card.setAttribute("aria-label", "Bad Seed check");
  const close = el("button", "Close", BTN_ALT);
  close.setAttribute("type", "button");
  close.addEventListener("click", () => { takeOff(card); makeRoom(false); });
  const brand = el("div", "Bad Seed" + (bundle.is_sample ? " (SAMPLE data)" : ""), `font:800 19px/1.2 ${DISPLAY};font-stretch:75%;letter-spacing:-.01em;color:#14180F`);
  if (phone) {
    const head = el("div", "", HEAD);
    const size = el("button", "Show more", BTN_ALT);
    size.id = SIZE_ID;
    size.setAttribute("type", "button");
    size.setAttribute("aria-expanded", "false");
    size.addEventListener("click", () => {
      const open = size.getAttribute("aria-expanded") !== "true";
      card.style.maxHeight = open ? TALL : SHORT;
      size.setAttribute("aria-expanded", String(open));
      size.textContent = open ? "Show less" : "Show more";
    });
    for (const b of [size, close]) { b.style.margin = "0"; b.style.minHeight = "44px"; }
    brand.style.flex = "1";
    head.append(brand, size, close);
    card.append(head);
  } else card.append(brand);
  card.append(el("div", ai ? `AI read “${listing}” as: ${ai.name}. AI can be wrong, so make sure it's the plant you mean.` : `I read this as: ${name}${FROM[from]}`, "margin:4px 0"));
  if (v.usda_symbol) card.append(el("div", v.common_name ? `${cap(v.common_name)} (${v.name})` : v.name, "font-weight:700;margin:2px 0 6px"));
  card.append(el("div", `${RUNG_ICON[v.rung]} ${chipWords({ ...v, state })}`, `display:inline-block;padding:4px 10px;border-radius:8px;font-weight:700;${TONE[toneOf(v)]}`));
  if (v.reason) card.append(el("div", v.reason, "margin-top:6px;overflow-wrap:anywhere"));
  if (v.cultivar_note) card.append(el("div", v.cultivar_note, SMALL));
  if (v.links?.length) {
    const also = el("div", "Also read: ", SMALL);
    v.links.forEach((l, i) => {
      const one = roomy ? el("div", "", "padding:12px 0") : also;
      if (i > 0 && !roomy) also.append(el("span", " · "));
      one.append(link(l.label, l.url));
      if (l.as_of) one.append(el("span", `, ${dateWords({ as_of: l.as_of, read_on: l.read_on })}`));
      if (roomy) also.append(one);
    });
    card.append(also);
  }
  for (const e of v.entries) {
    const row = el("div", "", "margin-top:6px;padding:6px 8px;border-radius:8px;background:#E6DDBC;font-size:14px");
    row.append(el("div", entryWords(e) + (e.listed_as ? ` as “${e.listed_as}”` : ""), "font-weight:700"));
    for (const l of shownLimits(e)) row.append(el("div", `• ${l}`));
    const src = el("div", "Source: ");
    src.append(link(e.list_name, e.source_url), el("span", `, ${dateWords(e)}`));
    if (e.sale_quote_url) src.append(el("span", " · "), link("Read the rule", e.sale_quote_url));
    row.append(src);
    card.append(row);
  }
  if (v.rung === "NL" || v.rung === "ADV") for (const m of missingFor(bundle, state)) card.append(el("div", missingWords(state, m), SMALL));
  if (AI_HERE && !ai && !v.usda_symbol) card.append(aiPanel(listing, (plant) => swapCard(card, { name, from }, state, listing, plant)));
  const listed = new Set(rowsFor(bundle, state).map((e) => e.usda_symbol));
  const swaps = swapsFor(v, swapsByState[state], index.bySymbol, listed);
  if (swaps.length) toggle(card, "Fix my cart", () => fixPanel(v, swaps));
  const pageUrl = (globalThis as any).location?.href as string | undefined;
  if (reportDraft(v)) toggle(card, "Report this listing", () => reportPanel(v, listing, pageUrl));
  card.append(statePicker(state, async (s) => {
    await saveState(s);
    const next = swapCard(card, { name, from }, s, listing, ai);
    (next.querySelector(`#${STATE_ID}`) as HTMLElement | null)?.focus({ preventScroll: true }); // the same picker, so a keyboard keeps its place and the answer stays in view
  }));
  if (v.usda_symbol && hasUsdaPage(v.usda_symbol)) {
    const more = el("div", "", SMALL + (roomy ? ";padding:10px 0" : ""));
    more.append(link("USDA plant page", usdaUrl(v.usda_symbol)));
    card.append(more);
  }
  if (!phone) card.append(close);
  return card;
}

/** What the page can see of the card on a real shop: an empty box, kept clear of the page's own styles. */
const HOST = "all:initial;position:fixed;z-index:2147483647";
const hosts = new WeakMap<HTMLElement, HTMLElement>();
/**
 * On a shop page the card sits in a closed shadow root, so the shop's scripts can't reach the parts of the card: the state picker, the
 * report draft, the buttons. It is not a secret box. A page can still search or select the text on screen, so the privacy page says so.
 * The demo shop runs this file as a normal script on my own page, so there it stays a plain part of the page.
 */
function putOn(card: HTMLElement): void {
  if (!chromeApi()?.storage?.local) { document.body.append(card); return; }
  const host = el("div", "", HOST);
  host.id = CARD_ID; // the popup takes the card off by this id
  card.removeAttribute("id");
  host.attachShadow({ mode: "closed" }).append(card);
  // From outside, a key pressed in the draft looks like a key pressed on the page, so it would set off the shop's one-key shortcuts.
  for (const type of ["keydown", "keypress", "keyup"]) host.addEventListener(type, (e) => e.stopPropagation());
  hosts.set(card, host);
  document.body.append(host);
}
function takeOff(card: HTMLElement): void {
  (hosts.get(card) ?? card).remove();
}

/** A new card in the place of the old one. An open sheet stays open. */
function swapCard(card: HTMLElement, read: PageRead, state: string, listing: string, ai?: AiPlant): HTMLElement {
  const wasOpen = card.querySelector(`#${SIZE_ID}`)?.getAttribute("aria-expanded") === "true";
  takeOff(card);
  const next = show(read, state, listing, ai);
  if (wasOpen) (next.querySelector(`#${SIZE_ID}`) as HTMLElement | null)?.click();
  return next;
}

function show(read: PageRead, state: string, listing: string, ai?: AiPlant): HTMLElement {
  const card = buildCard(read, state, listing, ai);
  putOn(card);
  makeRoom(isPhone());
  return card;
}

async function run() {
  if (document.getElementById(CARD_ID)) return;
  const s = signals();
  const read = readPage(s, pageIndex);
  if (!read) return; // never a blank card
  const listing = (s.h1 ?? s.ogTitle ?? read.name).trim();
  show(read, await savedState(), listing);
}
run();
