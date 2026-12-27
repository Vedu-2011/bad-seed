"use client";
import type { RefObject } from "react";
import type { PickAnswer } from "@/lib/pick";
import { PICK_NOTE } from "@/lib/pick-rule";
import { missingFor, missingWords } from "@/lib/copy";
import type { DataBundle } from "@/lib/schema";
import { NotListedNote } from "./NotListedNote";
import { EntryRow, VerdictChip } from "./VerdictCard";
import s from "./verdict.module.css";

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** The lists' answer for the plant the reader picked. It sits under the card's own answer and never replaces it. */
export function PickedAnswer({ answer: { option, v }, bundle, headingRef }: { answer: PickAnswer; bundle: DataBundle; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const missing = v.rung === "NL" || v.rung === "ADV" ? missingFor(bundle, v.state) : [];
  return (
    <div className={s.picked}>
      <h3 className={s.name} tabIndex={-1} ref={headingRef}>
        You picked: {option.common ? capitalize(option.common) : option.name}
        {option.common && <em>{option.name}</em>}
      </h3>
      <p className={s.small}>{PICK_NOTE}</p>
      <VerdictChip v={v} />
      <p className={s.reason}>{v.reason}</p>
      {v.cultivar_note && <p className={s.small}>{v.cultivar_note}</p>}
      {v.links && v.links.length > 0 && (
        <p className={s.src}>Also read: {v.links.map((l) => <span className={s.each} key={l.url + l.label}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a> </span>)}</p>
      )}
      {v.entries.length > 0 && <ul className={s.rows}>{v.entries.map((e, i) => <EntryRow e={e} key={i} />)}</ul>}
      {v.rung === "NL" && <NotListedNote state={v.state} open />}
      {missing.map((m, i) => <p className={s.missing} key={i}>{missingWords(v.state, m)}</p>)}
    </div>
  );
}
