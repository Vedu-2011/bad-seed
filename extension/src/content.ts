/**
 * Bad Seed page card. Injected by the popup ("Check this page"), and loaded as a normal script on the demo shop.
 * Reads only this page. Builds everything with textContent (never innerHTML).
 * It sends nothing by itself. In a build with the AI reader, the title goes to my server only when you press the button in the popup
 * (on my own demo shop, the button in the card).
 */
import type { PageNode, PageRead } from "../../lib/pagename";
import { dataKinds, headings, printedNames, productTitles, readShopPage, textOf, type Clash, type Headings, type ShopRead } from "./printed-name";
import { verdictFor, rowsFor } from "../../lib/verdict";
import { RUNG_ICON, dateWords, entryWords, isSeedOnly, missingFor, missingWords, shownLimits, toneOf } from "../../lib/copy";
import { chipWords } from "../../lib/dates";
import { indexFor, matchName } from "../../lib/match";
import { fixCart, reportDraft, swapsFor, mailtoFor, hasUsdaPage, usdaUrl, type SwapPick } from "../../lib/actions";
import { expandBundle } from "../../lib/ext-bundle";
import { offeredStates, pickerStates, stateName } from "../../lib/states";
import type { Verdict } from "../../lib/schema";
import { swapNoteFor } from "../../lib/swap-notes";
import { needsName } from "../../lib/pick-rule";
import { freshCard, hasPick, withPick, pickBox } from "./pick";
import { askServer, GUESS_WHY, NO_READ, offWords, plantWords, READ_WHY } from "../../lib/ai-reader/client";
import { oneLine, tidyTitle, tooLong } from "../../lib/ai-reader/ask";
import { pageAgrees } from "./page-agrees";
import { quoted, shortAddress, shortened } from "../../lib/ai-reader/quoted";
import { dataWith, verdictForAi, type AiPlant } from "../../lib/ai-reader/verdict";
import { AI_BUTTON, AI_NOTICE, isShowPlant, NOT_THAT_PLANT, UNREAD, freshButton } from "./ai-message";
import raw from "../bundle.json";

declare const __BS_AI_URL__: string | undefined; // set by the build; empty when the AI reader is off here
declare const __BS_EVERYDAY__: string | undefined; // everyday names of plants on no list, one per line; empty when the AI reader is off here
const AI_HERE = typeof __BS_AI_URL__ === "string" && __BS_AI_URL__ !== "";
const { bundle, swapsByState } = expandBundle(raw);
const pageIndex = indexFor(bundle);
const PICKER = pickerStates(offeredStates(bundle.entries, (e) => !isSeedOnly(e)));
const STATES = PICKER.map(([s]) => s);
/** Every plant with a row in any state. */
const ON_LISTS: ReadonlySet<string> = new Set(bundle.entries.map((e) => e.usda_symbol));
const CARD_ID = "bad-seed-card";
const MAX_HEADING = 2_000;

// Bad Seed's own colors (docs/DESIGN.md): paper, ink and field green; orange only for a plant a law lists (a light tint when it depends
// on the variety or has conditions), soft yellow only for advice.
const chromeApi = () => (globalThis as any).chrome;
/** On a shop's page Chrome gives me extension storage. My demo shop runs this file as a normal script, so there it has none. */
const IN_SHOP = Boolean(chromeApi()?.storage?.local);
// My demo shop uses the site's own fonts. A shop's page could load its own font under any name I ask for and redraw the card's words with it,
// so there I only use the computer's built-in fonts, which a page can't replace.
const TEXT = IN_SHOP ? "system-ui,sans-serif" : "'Hanken Grotesk','Avenir Next',ui-sans-serif,system-ui,sans-serif";
const DISPLAY = IN_SHOP ? "system-ui,sans-serif" : "'Bricolage Grotesque','Avenir Next Condensed','Arial Narrow',ui-sans-serif,sans-serif";
const MONO = IN_SHOP ? "monospace" : "ui-monospace,Menlo,monospace";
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

const cut = (t: string | null | undefined): string | null => t?.slice(0, MAX_HEADING) ?? null; // a page with a giant heading can't freeze the reader
/** The page's data with every name cut to the same length. */
function shortNames(json: string): string {
  if (json.length <= MAX_HEADING) return json;
  try { return JSON.stringify(JSON.parse(json, (key, value) => (key === "name" && typeof value === "string" ? value.slice(0, MAX_HEADING) : value))); } catch { return ""; } // broken data is never read
}

function signals() {
  let tops: Headings = { title: null, others: [] };
  try { tops = headings(document.body, pageIndex); } catch { /* the page's own parts broke the reading */ }
  const said = (n: PageNode) => cut(textOf(n).trim() ? textOf(n) : n.textContent);
  return {
    jsonLd: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((n) => shortNames(n.textContent ?? "")),
    ogTitle: cut(document.querySelector('meta[property="og:title"]')?.getAttribute("content")),
    h1: tops.title ? said(tops.title) : cut(document.querySelector("h1")?.textContent),
    others: tops.others.flatMap((n) => said(n) ?? []),
    shop: [cut(document.querySelector('meta[property="og:site_name"]')?.getAttribute("content")), globalThis.location?.hostname].flatMap((n) => n ?? []),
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
  const text = `${cart.text}\n(instead of ${quoted(v.input_text)})`;
  const out = el("pre", text, "white-space:pre-wrap;margin:8px 0 0;font:13px/1.4 " + MONO);
  const status = el("span", "", "font-size:13px");
  status.setAttribute("role", "status");
  const copy = el("button", "Copy swap", BTN);
  copy.setAttribute("type", "button");
  copy.addEventListener("click", () => copyText(text, status));
  panel.append(out, copy, status);
  return panel;
}

function reportPanel(v: Verdict, listing: string, pageUrl: string | undefined): HTMLElement | null {
  const d = reportDraft(v, { listing: quoted(listing), pageUrl: pageUrl && shortAddress(pageUrl) }); // the shop's words, on one short line and in quotes
  if (!d) return null;
  const panel = el("div", "", "margin-top:8px;padding:10px;border-radius:8px;background:#E6DDBC");
  // A shop's script can't reach into the card, but it can find words on the screen and type over them. So on a shop's page the boxes are locked,
  // and what gets copied or mailed comes from my own draft, never from the boxes.
  panel.append(el("div", IN_SHOP ? "A draft for you to send yourself. I never send it. You can change it in your email app." : "A draft for you to change and send yourself. I never send it.", "font-size:13px"));
  const field = (labelText: string, value: string, tag: "input" | "textarea") => {
    const id = `bad-seed-${labelText.toLowerCase()}`;
    const l = el("label", labelText, "display:block;font-weight:700;font-size:13px;margin-top:6px");
    l.setAttribute("for", id);
    const f = el(tag, "", FIELD + (tag === "textarea" ? ";min-height:180px;font-family:" + MONO + (isPhone() ? "" : ";font-size:12px") : "")) as HTMLInputElement;
    f.id = id;
    f.value = value;
    f.readOnly = IN_SHOP;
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
  const draft = () => (IN_SHOP ? d : { ...d, to: to.value, subject: subject.value, body: body.value });
  copy.addEventListener("click", () => { const { to, subject, body } = draft(); return copyText(`To: ${to}\nSubject: ${subject}\n\n${body}`, status); });
  const mail = el("a", "Open in my email app", `${BTN_ALT};background:#F1EBD2`);
  const refresh = () => mail.setAttribute("href", mailtoFor(draft()));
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

/** The shop's own words in a box of their own, so a title can't pass for something Bad Seed says. On the card the box stays small, so it can't push the answer out of view. */
const SMALL_BOX = ";max-height:6em;overflow:hidden";
const nameBox = (name: string): HTMLElement => el("bdi", shortened(name), `display:inline-block;max-width:100%;box-sizing:border-box;vertical-align:top;padding:0 8px;border-radius:6px;background:#FBF6E3${SMALL_BOX}`);
const titleBlock = (title: string): HTMLElement => el("div", title, "margin:4px 0;padding:6px 8px;border-radius:8px;background:#FBF6E3;font-weight:700;font-size:14px;unicode-bidi:isolate");

const cardTitle = (listing: string): HTMLElement => { const box = titleBlock(shortened(listing)); box.setAttribute("style", box.getAttribute("style") + SMALL_BOX); return box; };

let everydayKept: ReadonlySet<string> | null = null;
const everyday = (): ReadonlySet<string> => (everydayKept ??= new Set((typeof __BS_EVERYDAY__ === "string" ? __BS_EVERYDAY__ : "").split("\n").filter(Boolean)));
/** The AI read only the title. The rest of the page may not speak against its plant. */
const agrees = (read: ShopRead, listing: string, ai: AiPlant): boolean => {
  const { index } = dataWith(ai, bundle), plant = index.bySymbol.get(ai.symbol);
  return plant !== undefined && pageAgrees(read, listing, plant, index, ON_LISTS, everyday());
};

/** For a title I couldn't read. On a shop's page the button is in the popup, and here I only say so. */
function aiPanel(listing: string, onPlant: (plant: AiPlant) => boolean): HTMLElement {
  const panel = el("div", "", "margin-top:8px;padding:10px;border-radius:8px;background:#E6DDBC;font-size:14px");
  if (IN_SHOP) {
    panel.append(el("div", `The Bad Seed popup can ask AI to read this title. If the popup is closed, open it from your toolbar and check this page again.`));
    return panel;
  }
  const title = tidyTitle(listing);
  const notice = el("div", AI_NOTICE);
  panel.append(notice, titleBlock(title));
  const btn = el("button", AI_BUTTON, BTN) as HTMLButtonElement;
  btn.setAttribute("type", "button");
  const status = el("div", "", "margin-top:6px");
  status.setAttribute("role", "status");
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    status.textContent = "Reading…";
    const answer = await askServer("/api/read-title", [title]), read = answer?.reads[0];
    if (read?.status === "plant" || read?.status === "guess") {
      status.textContent = read.status === "plant" ? `AI reads this title as ${plantWords(read.plant)}. ${READ_WHY}` : `AI's guess: ${plantWords(read.plant)}. ${GUESS_WHY}`;
      const pick = el("button", `Check ${read.plant.name}`, BTN) as HTMLButtonElement;
      pick.setAttribute("type", "button");
      freshButton(pick, () => { if (onPlant(read.plant)) return; pick.remove(); status.textContent = NO_READ; });
      btn.remove();
      notice.remove(); // it's about the button that is gone: checking the plant sends nothing
      panel.append(pick);
      pick.focus();
      return;
    }
    status.textContent = answer && !answer.off ? NO_READ : offWords(answer?.off ?? null);
    btn.disabled = false;
  });
  panel.append(btn, status);
  return panel;
}

const FROM: Record<PageRead["from"], string> = { title: "", label: " (from the botanical name on this page)", both: " (from the title and the botanical name on this page)" };

// On a phone the card is a sheet along the bottom that takes under half the screen, so the shop page stays readable above it.
// It starts from a clean slate, so nothing the page set (its text color, zoom or reading direction) reaches the words.
const CARD_LOOK = `all:initial;display:block;direction:ltr;unicode-bidi:isolate;position:fixed;overflow:auto;box-sizing:border-box;z-index:2147483647;background:#F1EBD2;color:#14180F;font:15px/1.45 ${TEXT};text-align:left;overflow-wrap:anywhere;box-shadow:0 8px 28px rgba(0,0,0,.28);`;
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

/** The page names more than one plant. The answer is "Can't tell", and the card says what I'd answer for each one, so a wrong label can't hide a warning. */
function clashVerdict(clash: Clash, listing: string, state: string): Verdict {
  const said = (reason: string): Verdict => ({ input_text: listing, state, rung: "CT", result: "Can't tell", usda_symbol: null, name: "", common_name: "", entries: [], top: null, reason });
  if (clash.why === "shop") return said("That looks like the shop's own name, and I found no plant in the page's title. Open one plant's page, then check again.");
  // A name my list doesn't have is the page's own words, so it goes in quotes.
  const { shown, more } = clashPlants(clash, state), names = shown.map((p) => (verdictFor(p, state, bundle, pageIndex).usda_symbol ? shortened(p) : quoted(shortened(p))));
  const reason = clash.why === "differ"
    ? `The title names ${names[0]}. The botanical name on this page is ${names[1]}. I can't tell which one you'd get.`
    : `This page names more than one plant: ${names.join("; ")}${more ? `; and ${more} more` : ""}. I can't tell which one you'd get.`;
  return said(reason);
}
const MAX_CLASH_NAMES = 5;
/** The title's plant (or the first one) stays first. After it come the plants this state lists, so the ones I leave out are not on its lists unless there are more than fit. */
function clashPlants({ plants, why }: Clash, state: string): { shown: string[]; more: number } {
  if (why === "differ") return { shown: plants, more: 0 };
  const here = new Set(rowsFor(bundle, state).map((e) => e.usda_symbol)), [first, ...rest] = plants, onList = (p: string) => here.has(matchName(p, pageIndex, { suggest: false }).usda_symbol ?? "");
  const listed = rest.filter(onList), order = [first, ...listed, ...rest.filter((p) => !listed.includes(p))];
  return { shown: order.slice(0, MAX_CLASH_NAMES), more: Math.max(0, order.length - MAX_CLASH_NAMES) };
}
function clashLines(clash: Clash, state: string): HTMLElement {
  const box = el("div", "", "margin-top:8px;padding:6px 8px;border-radius:8px;background:#E6DDBC;font-size:14px");
  const { shown, more } = clashPlants(clash, state);
  for (const plant of shown) {
    const line = el("div", "If it is "), v = verdictFor(plant, state, bundle, pageIndex);
    line.append(nameBox(plant), el("span", `: ${chipWords({ ...v, state })}`));
    box.append(line);
  }
  if (more) box.append(el("div", `This page names ${more} more. I show ${MAX_CLASH_NAMES}, plants on this state's lists first.`));
  return box;
}

function buildCard(read: ShopRead, state: string, listing: string, ai?: AiPlant): HTMLElement {
  const { name, from, clash } = read;
  freshCard();
  const data = ai ? dataWith(ai, bundle) : { bundle, index: pageIndex }, index = data.index;
  const found = ai ? verdictForAi(listing, ai, state, data.bundle, index) : clash ? clashVerdict(clash, listing, state) : verdictFor(name, state, bundle, index);
  const v = { ...found, input_text: oneLine(found.input_text).slice(0, MAX_HEADING) }; // it goes into the swap and the report, where a line break could pass for words of mine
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
  if (ai) card.append(el("div", "The shop's title:", "margin:4px 0 0"), cardTitle(listing), el("div", `You checked: ${ai.name}. AI took that name from the title and saw nothing else on this page. AI can be wrong, so make sure this is the plant for sale.`, "margin:4px 0"));
  else if (clash) card.append(el("div", "The shop's title:", "margin:4px 0 0"), cardTitle(listing));
  else {
    const line = el("div", "I read this as: ", "margin:4px 0");
    line.append(nameBox(name), el("span", FROM[from]));
    card.append(line);
  }
  if (v.usda_symbol) card.append(el("div", v.common_name ? `${cap(v.common_name)} (${v.name})` : v.name, "font-weight:700;margin:2px 0 6px"));
  card.append(el("div", `${RUNG_ICON[v.rung]} ${chipWords({ ...v, state })}`, `display:inline-block;padding:4px 10px;border-radius:8px;font-weight:700;${TONE[toneOf(v)]}`));
  if (v.reason) card.append(el("div", v.reason, "margin-top:6px;overflow-wrap:anywhere"));
  if (needsName(v) || (ai && hasPick({ heading: listing, name }))) card.append(pickBox({ product: { heading: listing, name }, state, bundle, index }, { el, link, BTN_ALT, FIELD, SMALL, TONE }));
  if (clash?.plants.length && !ai) card.append(clashLines(clash, state));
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
  if (AI_HERE && !ai && !clash && !v.usda_symbol && !tooLong(listing) && /\p{L}/u.test(oneLine(listing))) {
    askable.add(card);
    card.append(aiPanel(listing, (plant) => { if (!card.isConnected) return true; if (!agrees(read, listing, plant)) return false; swapCard(card, read, state, listing, plant); return true; }));
  }
  const listed = new Set(rowsFor(bundle, state).map((e) => e.usda_symbol));
  const swaps = swapsFor(v, swapsByState[state], index.bySymbol, listed);
  if (swaps.length) toggle(card, "Fix my cart", () => fixPanel(v, swaps));
  const pageUrl = (globalThis as any).location?.href as string | undefined;
  if (reportDraft(v)) toggle(card, "Report this listing", () => reportPanel(v, listing, pageUrl));
  card.append(statePicker(state, async (s) => {
    await saveState(s);
    const next = swapCard(card, read, s, listing, ai);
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
const HOST = ["all:initial", "display:block", "direction:ltr", "unicode-bidi:isolate", "position:fixed", "z-index:2147483647"].map((s) => `${s}!important`).join(";");
/** A page's colors for selected words reach into the card and could blank the answer out, so selected words get my colors here. */
function selectionLook(): CSSStyleSheet {
  const sheet = new CSSStyleSheet(), look = "color:#14180F!important;background-color:#F0D27A!important;-webkit-text-fill-color:#14180F!important;-webkit-text-stroke:0!important;text-shadow:none!important;text-decoration:none!important";
  for (const part of ["::selection", "::target-text"]) sheet.insertRule(`${part}{${look}}`);
  return sheet;
}
const hosts = new WeakMap<HTMLElement, HTMLElement>();
/**
 * On a shop page the card sits in a closed shadow root, so the shop's scripts can't reach the parts of the card: the state picker, the
 * report draft, the buttons. It is not a secret box. A page can still search or select the text on screen, so the privacy page says so.
 * The demo shop runs this file as a normal script on my own page, so there it stays a plain part of the page.
 */
function putOn(card: HTMLElement): void {
  if (!IN_SHOP) { document.body.append(card); return; }
  const host = el("div", "", HOST);
  host.id = CARD_ID;
  card.removeAttribute("id");
  const root = host.attachShadow({ mode: "closed" });
  root.adoptedStyleSheets = [selectionLook()];
  root.append(card);
  // Moving the card into another document and back would drop those colors, so a card that gets moved is taken off. It is one press away in the popup.
  new MutationObserver((changes, watch) => {
    if (!changes.some((c) => Array.from(c.removedNodes).some((n) => n.contains(host))) && host.isConnected) return;
    watch.disconnect();
    root.replaceChildren();
    host.remove();
  }).observe(document, { childList: true, subtree: true });
  // The page can still see which keys are pressed. From outside, a key pressed in the card looks like a key pressed on the page, so it would set off the shop's one-key shortcuts.
  for (const type of ["keydown", "keypress", "keyup"]) host.addEventListener(type, (e) => e.stopPropagation());
  hosts.set(card, host);
  document.body.append(host);
}
function takeOff(card: HTMLElement): void {
  (hosts.get(card) ?? card).remove();
}

/** A new card in the place of the old one, for the same product. An open sheet stays open, and so does the answer for a plant the shopper picked. */
function swapCard(card: HTMLElement, read: ShopRead, state: string, listing: string, ai?: AiPlant): HTMLElement {
  const wasOpen = card.querySelector(`#${SIZE_ID}`)?.getAttribute("aria-expanded") === "true";
  takeOff(card);
  const next = withPick({ heading: listing, name: read.name }, () => show(read, state, listing, ai));
  if (wasOpen) (next.querySelector(`#${SIZE_ID}`) as HTMLElement | null)?.click();
  return next;
}

/** The card on the page right now, so an answer from the popup lands only on the title it was asked for. */
let now: { card: HTMLElement; read: ShopRead; state: string; listing: string; unread: boolean } | null = null;
/** Cards whose title I could not read. */
const askable = new WeakSet<HTMLElement>();

/** Tells the popup about a title I couldn't read, and waits for the plant. Web pages can't send these messages; only my own extension can. */
function talkToPopup(): void {
  const runtime = chromeApi().runtime;
  runtime.onMessage.addListener((m: unknown, sender: { id?: string }, reply: (shown: boolean | typeof NOT_THAT_PLANT) => void) => {
    if (sender.id !== runtime.id || !isShowPlant(m) || !now?.unread || !hosts.get(now.card)?.isConnected) return;
    const { card, state } = now, fresh = readNow();
    // The page may have changed since it was checked: a new heading, or a botanical name that came in late. Then the shopper checks again.
    if (tidyTitle(now.listing) !== m.title || !fresh || tidyTitle(fresh.listing) !== m.title || fresh.read.clash || verdictFor(fresh.read.name, state, bundle, pageIndex).usda_symbol) { reply(false); return; }
    const { read, listing } = fresh;
    if (!agrees(read, listing, m.plant)) { reply(NOT_THAT_PLANT); return; }
    swapCard(card, read, state, listing, m.plant);
    reply(true);
  });
  if (now?.unread) runtime.sendMessage({ type: UNREAD, title: tidyTitle(now.listing) }).catch(() => { /* the popup was closed */ });
}

function show(read: ShopRead, state: string, listing: string, ai?: AiPlant): HTMLElement {
  const card = buildCard(read, state, listing, ai);
  if (IN_SHOP) { mine.badSeedTakeOff?.(); mine.badSeedTakeOff = () => takeOff(card); }
  now = { card, read, state, listing, unread: askable.has(card) };
  putOn(card);
  makeRoom(isPhone());
  return card;
}

/** Without the hidden marks that make a line read backwards, which could scramble the words around a title. */
const straight = (t: string): string => t.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");

/** My last card on this page. The page can't see or change this, so a box of its own with my card's id can't keep an old answer up. */
const mine = globalThis as { badSeedTakeOff?: () => void };

/** The botanical names on the page. A page whose own parts break the reading gives none, and then the title counts alone. */
function printedHere(alsoNamed: string[][], said: string[], near: string[]): ReturnType<typeof printedNames> {
  try { return printedNames(document.body, pageIndex, alsoNamed, said, near); } catch { return []; }
}

/** What the page says at this moment. */
function readNow(): { read: ShopRead; listing: string } | null {
  const s = signals();
  const alsoNamed: string[][] = [], said: string[] = [], near: string[] = [], printed = printedHere(alsoNamed, said, near), read = readShopPage(s, printed, pageIndex, ON_LISTS, alsoNamed); // the printed botanical name first, then the title
  if (!read) return null;
  const listing = [s.h1, s.ogTitle, read.name].map((t) => straight(t ?? "").trim()).find((t) => oneLine(t)) ?? ""; // some shops leave the heading empty
  return { listing, read: { ...read, name: straight(read.name), printed: [...printed.map((p) => [p.name]), ...(read.printed ?? [])], said: [...said, ...dataKinds(s.jsonLd)], near, titles: productTitles(s, pageIndex) } };
}

async function run() {
  if (IN_SHOP) { mine.badSeedTakeOff?.(); for (const old of document.querySelectorAll(`#${CARD_ID}`)) old.remove(); } // so the new state shows
  else if (document.getElementById(CARD_ID)) return;
  const page = readNow();
  if (!page) return; // never a blank card
  show(page.read, await savedState(), page.listing);
  if (AI_HERE && IN_SHOP) talkToPopup();
}
run();
