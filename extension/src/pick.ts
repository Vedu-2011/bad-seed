/**
 * "Type the plant's name" on the page card: the same box, search and words as the site's (lib/pick.ts), built with textContent only.
 * Nothing typed here is sent or saved. The pick lives in memory until the page is gone or the box is changed.
 */
import { dateWords, entryWords, missingFor, missingWords, RUNG_ICON, shownLimits, toneOf } from "../../lib/copy";
import { chipWords } from "../../lib/dates";
import type { NameIndex } from "../../lib/match";
import { answerPick, answerTyped, countWords, suggestPlants, type PickAnswer, type PickOption } from "../../lib/pick";
import { MAX_NAME, NOT_IN_DATA, PICK_BUTTON, PICK_LABEL, PICK_NOTE } from "../../lib/pick-rule";
import type { DataBundle } from "../../lib/schema";

/** The card's own builders and styles, so this box looks like the rest of the card. */
export interface Kit {
  el: (tag: string, text?: string, style?: string) => HTMLElement;
  link: (text: string, href: string) => HTMLElement;
  BTN_ALT: string; FIELD: string; SMALL: string; TONE: Record<string, string>;
}
/** What the page calls the product, in its heading and in its data. */
export interface Product { heading: string; name: string }
export interface PickFor { product: Product; state: string; bundle: DataBundle; index: NameIndex }

const INPUT_ID = "bad-seed-pick";
const SAY_ID = "bad-seed-pick-say";
/** The card carries fewer names than the site, so "I don't have it" points there. */
const MORE_NAMES = "The Bad Seed website knows more plant names than this card.";
const ROW = "display:block;width:100%;box-sizing:border-box;min-height:44px;margin:6px 0 0;padding:8px 10px;border:0;border-radius:8px;background:#E6DDBC;color:#14180F;font:inherit;font-size:15px;text-align:left;overflow-wrap:anywhere;cursor:pointer";
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * The last pick, where it was made and what the page called the product then: a new state answers for the same plant, a new product starts empty.
 * "Check this page" runs all of this code again, so the pick is kept where the next run finds it. In the extension the page can't see it there.
 */
interface Pick { page: string; headings: string[]; names: string[]; option: PickOption }
const kept = globalThis as { badSeedPick?: Pick | null };
const pageNow = (): string => { const at = (globalThis as { location?: Location }).location; return at ? `${at.origin}${at.pathname}` : ""; };
/** The pick whose answer is on the card right now, and the one that goes along to the card that takes its place. */
let onCard: Pick | null = null, moving: Pick | null = null;
/** Many shops give every product the same share title or the same heading, so the address, the heading and the name in the page's data all have to be the same. */
const lastPick = ({ heading, name }: Product): Pick | null => {
  const last = kept.badSeedPick;
  return moving ?? (last && last.page === pageNow() && last.headings.includes(heading) && last.names.includes(name) ? last : null);
};

/** The shopper picked a plant for this product. Its answer stays on the card, also when AI's plant is checked after it. */
export const hasPick = (product: Product): boolean => lastPick(product) !== null;
/** A card for a product starts without one, until its box shows an answer. */
export const freshCard = (): void => { onCard = null; };
/**
 * `build` makes a new card in the place of this one, for the same product. The shop's own code may have changed the page's address or what it calls the product
 * ("..., 5 gallon") while the card was up, so the pick goes along from the card itself. At another address it stays with this card only: that page may be
 * another product's, and a new check there starts empty.
 */
export function withPick<T>({ heading, name }: Product, build: () => T): T {
  moving = onCard && onCard.page === pageNow() ? { ...onCard, headings: [...new Set([...onCard.headings, heading])], names: [...new Set([...onCard.names, name])] } : onCard;
  try { return build(); } finally { moving = null; }
}

function answerBox({ option, v }: PickAnswer, { bundle, state }: PickFor, { el, link, SMALL, TONE }: Kit): HTMLElement {
  const box = el("div", "", "margin-top:10px;padding:10px;border-radius:8px;background:#E6DDBC");
  const head = el("div", `You picked: ${option.common ? `${cap(option.common)} (${option.name})` : option.name}`, "font-weight:700;outline:none");
  head.setAttribute("tabindex", "-1");
  box.append(head, el("div", PICK_NOTE, SMALL + ";margin-bottom:6px"));
  box.append(el("div", `${RUNG_ICON[v.rung]} ${chipWords({ ...v, state })}`, `display:inline-block;padding:4px 10px;border-radius:8px;font-weight:700;${TONE[toneOf(v)]}${["ok", "na"].includes(toneOf(v)) ? ";background:#F1EBD2" : ""}`));
  if (v.reason) box.append(el("div", v.reason, "margin-top:6px"));
  if (v.cultivar_note) box.append(el("div", v.cultivar_note, SMALL));
  for (const l of v.links ?? []) { const also = el("div", "Also read: ", SMALL); also.append(link(l.label, l.url)); box.append(also); }
  for (const e of v.entries) {
    const row = el("div", "", "margin-top:6px;padding:6px 8px;border-radius:8px;background:#F1EBD2;font-size:14px");
    row.append(el("div", entryWords(e) + (e.listed_as ? ` as “${e.listed_as}”` : ""), "font-weight:700"));
    for (const l of shownLimits(e)) row.append(el("div", `• ${l}`));
    const src = el("div", "Source: ");
    src.append(link(e.list_name, e.source_url), el("span", `, ${dateWords(e)}`));
    if (e.sale_quote_url) src.append(el("span", " · "), link("Read the rule", e.sale_quote_url));
    row.append(src);
    box.append(row);
  }
  if (v.rung === "NL" || v.rung === "ADV") for (const m of missingFor(bundle, state)) box.append(el("div", missingWords(state, m), SMALL));
  return box;
}

export function pickBox(ask: PickFor, kit: Kit): HTMLElement {
  const { product, state, bundle, index } = ask;
  const { el, BTN_ALT, FIELD } = kit;
  const wrap = el("div", "", "margin-top:10px");
  wrap.setAttribute("aria-live", "off"); // the card is a live region; only the short line below should speak while someone types
  const label = el("label", PICK_LABEL, "display:block;font-weight:700;font-size:14px");
  label.setAttribute("for", INPUT_ID);
  const input = el("input", "", FIELD) as HTMLInputElement;
  input.id = INPUT_ID;
  for (const [k, v] of [["type", "text"], ["maxlength", String(MAX_NAME)], ["autocomplete", "off"], ["autocapitalize", "none"], ["spellcheck", "false"], ["enterkeyhint", "search"], ["aria-describedby", SAY_ID]]) input.setAttribute(k, v);
  const button = el("button", PICK_BUTTON, BTN_ALT + ";margin-top:2px");
  button.setAttribute("type", "button");
  const say = el("div", "", "margin-top:6px;font-size:14px");
  say.id = SAY_ID;
  say.setAttribute("role", "status");
  const out = el("div");

  const answer = (a: PickAnswer, focus: boolean, from?: Pick) => {
    kept.badSeedPick = onCard = from ?? { page: pageNow(), headings: [product.heading], names: [product.name], option: a.option };
    say.textContent = "";
    const box = answerBox(a, ask, kit);
    out.replaceChildren(box);
    if (focus) (box.firstElementChild as HTMLElement | null)?.focus();
  };
  const list = (options: PickOption[], words: string) => {
    kept.badSeedPick = onCard = null;
    say.textContent = words;
    out.replaceChildren();
    if (!options.length) return;
    const ul = el("ul", "", "list-style:none;margin:0;padding:0;max-height:310px;overflow-y:auto");
    ul.setAttribute("aria-label", "Plants with that name");
    for (const o of options) {
      const li = el("li");
      const pick = el("button", o.common ? `${cap(o.common)} ` : "", ROW);
      pick.setAttribute("type", "button");
      pick.append(el("em", o.name));
      if (o.other) pick.append(el("span", `Other name: ${o.other}`, "display:block;font-size:14px"));
      pick.addEventListener("click", () => answer(answerPick(o, state, bundle, index), true));
      li.append(pick);
      ul.append(li);
    }
    out.append(ul);
  };
  const check = () => {
    const r = answerTyped(input.value, state, bundle, index);
    if (r.kind === "answer") answer(r.answer, true);
    else list(r.kind === "choose" ? r.options : [], r.say === NOT_IN_DATA ? `${r.say} ${MORE_NAMES}` : r.say);
  };
  input.addEventListener("input", () => { const found = suggestPlants(input.value, index); list(found.options, countWords(found)); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); check(); } });
  button.addEventListener("click", check);
  wrap.append(label, input, button, say, out);
  const last = lastPick(product);
  if (last) answer(answerPick(last.option, state, bundle, index), false, last);
  return wrap;
}
