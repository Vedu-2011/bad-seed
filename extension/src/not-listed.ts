/** The site's "Not listed doesn't mean safe" note and questions (lib/nursery-questions.ts), built with textContent only. */
import { NOT_LISTED_NOTE, NOT_LISTED_TITLE, QUESTIONS_LABEL, nurseryQuestions, questionsCredit } from "../../lib/nursery-questions";

type El = (tag: string, text?: string, style?: string) => HTMLElement;

/** The questions start folded, so the state picker under them stays in reach and a screen reader isn't read all seven at once. */
export function notListedBox(state: string, el: El, background: string): HTMLElement {
  const box = el("div", "", `margin-top:8px;padding:8px 10px 2px;border-radius:8px;background:${background};font-size:14px`);
  const note = el("div");
  note.append(el("strong", `${NOT_LISTED_TITLE}.`), el("span", ` ${NOT_LISTED_NOTE}`));
  const more = el("details");
  more.append(el("summary", QUESTIONS_LABEL, "min-height:44px;box-sizing:border-box;margin:0 -6px;padding:12px 6px;font-weight:700;cursor:pointer;outline-offset:-4px;border-radius:8px"));
  const list = el("ol", "", "margin:0;padding:0 0 0 20px;list-style:decimal");
  for (const q of nurseryQuestions(state)) list.append(el("li", q, "margin:0 0 6px;padding:0"));
  more.append(list, el("div", questionsCredit(state), "margin:8px 0"));
  box.append(note, more);
  return box;
}
