/** A line nobody has confirmed: "Is this the plant?", or "Can't tell" with a few to pick from. It gets no verdict, so it can't show one. */
import Link from "next/link";
import type { CheckedLine } from "@/lib/check";
import { NO, ONE_OF_THESE, QUESTION, YES, yesFor } from "@/lib/confirm";
import type { PickOption } from "@/lib/pick";
import { NamePick } from "./NamePick";
import { VerdictChip } from "./VerdictCard";
import s from "./verdict.module.css";

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** The form on the result page that holds the list, the state and every yes so far. Its buttons sit in the cards. */
export const YES_FORM = "say-yes";

interface QuestionCardProps {
  line: Extract<CheckedLine, { v: null }>;
  state: string;
  /** The id of this card's heading, so the page comes back to it. */
  id: string;
  /** Link to the same check with this one line swapped for other names. */
  recheck: (name: string) => string;
}

function Options({ options, text, id, label }: { options: PickOption[]; text: string; id: string; label: string }) {
  if (options.length === 0) return null;
  return (
    <ul className={s.options} aria-label={label}>
      {options.map((o) => (
        <li key={o.symbol}>
          <button type="submit" form={YES_FORM} formAction={`/result#${id}`} name="ok" value={yesFor(text, o.symbol)} className={s.option}>
            {o.common && <span>{capitalize(o.common)}</span>} <em>{o.name}</em>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function QuestionCard({ line: { text, reading }, state, id, recheck }: QuestionCardProps) {
  const picker = <NamePick key={`${state} ${text}`} state={state} />;
  if (reading.kind === "ask") {
    const { best, others } = reading;
    return (
      <article className={s.card}>
        <p className={s.input}>You typed: {text}</p>
        <h2 className={s.ask} id={id} tabIndex={-1}>{QUESTION} <span className={s.name}>{best.common ? capitalize(best.common) : best.name}{best.common && <em>{best.name}</em>}</span></h2>
        <div className={s.btns}>
          <button type="submit" form={YES_FORM} formAction={`/result#${id}`} name="ok" value={yesFor(text, best.symbol)} className={s.btn}>{YES}</button>
        </div>
        <details className={s.report}>
          <summary className={s.summary}>{NO}</summary>
          <Options options={others} text={text} id={id} label="Other plants it could be" />
          {picker}
        </details>
      </article>
    );
  }
  return (
    <article className={s.card}>
      <h2 className={s.input} id={id} tabIndex={-1}>You typed: {text}</h2>
      <VerdictChip v={{ rung: "CT", state, top: null }} />
      <p className={s.reason}>{reading.say}</p>
      {reading.options.length > 0 && <p className={s.label}>{ONE_OF_THESE}</p>}
      <Options options={reading.options} text={text} id={id} label={ONE_OF_THESE} />
      {/* One line per plant, so the recheck reads each part as its own plant. */}
      {reading.split && <p className={s.links}><Link href={recheck(reading.split.join("\n"))}>Check as {reading.split.length} plants</Link></p>}
      {reading.picker && picker}
    </article>
  );
}
