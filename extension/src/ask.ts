/**
 * What the card says before the shopper has said anything: "Is this the plant?", or "Can't tell" with a few plants to pick from.
 * It is handed names only, never a verdict, so nothing on it can be an answer.
 */
import { CANT_TELL, NO, ONE_OF_THESE, QUESTION, YES, type Reading } from "../../lib/confirm";
import type { PickOption } from "../../lib/pick";
import { RUNG_ICON } from "../../lib/copy";
import { ROW, pickBox, pickedFor, type Kit, type PickFor } from "./pick";

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** The card's first line that matters: keyboard focus lands here after a yes, and after taking one back. */
export const HEADING_ID = "bad-seed-heading";

export function askBox(reading: Exclude<Reading, { kind: "scientific" }>, ask: PickFor, onYes: (o: PickOption) => void, kit: Kit & { BTN: string }): HTMLElement {
  const { el, BTN, BTN_ALT, TONE } = kit;
  const wrap = el("div");
  const button = (label: string, style: string, onClick: () => void) => {
    const b = el("button", label, style);
    b.setAttribute("type", "button");
    b.addEventListener("click", onClick);
    return b;
  };
  const options = (list: PickOption[], label: string) => {
    const ul = el("ul", "", "list-style:none;margin:0;padding:0");
    ul.setAttribute("aria-label", label);
    for (const o of list) {
      const b = button(o.common ? `${cap(o.common)} ` : "", ROW, () => onYes(o));
      b.append(el("em", o.name));
      const li = el("li");
      li.append(b);
      ul.append(li);
    }
    return ul;
  };
  if (reading.kind === "cant") {
    const top = el("div", `${RUNG_ICON.CT} ${CANT_TELL}`, `display:inline-block;padding:4px 10px;border-radius:8px;font-weight:700;outline:none;${TONE.na}`);
    top.id = HEADING_ID;
    top.setAttribute("tabindex", "-1");
    wrap.append(top, el("div", reading.say, "margin-top:6px;overflow-wrap:anywhere"));
    if (reading.options.length) wrap.append(el("div", ONE_OF_THESE, "margin-top:8px;font-weight:700"), options(reading.options, ONE_OF_THESE));
    if (reading.picker) wrap.append(pickBox(ask, kit));
    return wrap;
  }
  const { best, others } = reading;
  const heading = el("div", QUESTION, "margin-top:6px;outline:none");
  heading.id = HEADING_ID;
  heading.setAttribute("tabindex", "-1");
  heading.append(el("div", best.common ? `${cap(best.common)} (${best.name})` : best.name, "font-weight:700"));
  const more = el("div");
  more.hidden = true;
  const no = button(NO, BTN_ALT, () => {
    more.hidden = !more.hidden;
    no.setAttribute("aria-expanded", String(!more.hidden));
    if (!more.hidden && !more.firstChild) {
      if (others.length) more.append(options(others, "Other plants it could be"));
      more.append(pickBox(ask, kit));
    }
  });
  no.setAttribute("aria-expanded", "false");
  if (pickedFor(ask.title)) no.click(); // a new state keeps the plant picked in the box below
  wrap.append(heading, button(YES, BTN, () => onYes(best)), no, more);
  return wrap;
}
