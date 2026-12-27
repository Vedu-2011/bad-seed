import { NOT_LISTED_NOTE, NOT_LISTED_TITLE, QUESTIONS_LABEL, nurseryQuestions, questionsCredit } from "@/lib/nursery-questions";
import s from "./verdict.module.css";

/** Under a "not on any list" answer. The note always shows; the questions fold, so a long list isn't the same seven lines again and again. */
export function NotListedNote({ state, open = false }: { state: string; open?: boolean }) {
  return (
    <div className={s.notListed}>
      <p><strong>{NOT_LISTED_TITLE}.</strong> {NOT_LISTED_NOTE}</p>
      <details open={open}>
        <summary className={s.summary}>{QUESTIONS_LABEL}</summary>
        <ol>{nurseryQuestions(state).map((q) => <li key={q}>{q}</li>)}</ol>
        <p className={s.src}>{questionsCredit(state)}</p>
      </details>
    </div>
  );
}
