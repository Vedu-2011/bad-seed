import type { ReactNode } from "react";
import Link from "next/link";
import type { ListEntry, Verdict } from "@/lib/schema";
import { HACCP_URL, ISCC_URL, RUNG_ICON, dateWords, entryWords, quoteLead, shownLimits, toneOf } from "@/lib/copy";
import { hasUsdaPage, rowQuoteUrl, usdaUrl, type ReportDraft as Draft, type SwapPick } from "@/lib/actions";
import { stateEnd } from "@/lib/states";
import { swapNoteFor, type SwapNote } from "@/lib/swap-notes";
import { chipWords } from "@/lib/dates";
import { ReportDraft } from "../actions/ReportDraft";
import { PICK_AGAIN, SCIENTIFIC_NOTE, confirmedWords, undoFor } from "@/lib/confirm";
import type { PickOption } from "@/lib/pick";
import { NotListedNote } from "./NotListedNote";
import s from "./verdict.module.css";

export function VerdictChip({ v }: { v: Parameters<typeof chipWords>[0] }) {
  return (
    <span className={`${s.chip} ${s[toneOf(v)]}`}>
      <span aria-hidden="true">{RUNG_ICON[v.rung]}</span>
      {chipWords(v)}
    </span>
  );
}

/** One list row: its words, any limits, the law's quote, anything more a page adds, and the source link with its date. */
export function EntryRow({ e, children }: { e: ListEntry; children?: ReactNode }) {
  const limits = shownLimits(e);
  return (
    <li className={s.row}>
      <p><strong>{entryWords(e)}</strong>{e.listed_as ? <> as “{e.listed_as}”</> : null}</p>
      {limits.length > 0 && <ul>{limits.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      {e.sale_quote && <p className={s.quote}>{quoteLead(e)}: “{e.sale_quote}”{e.sale_quote_where ? ` (${e.sale_quote_where})` : ""}{rowQuoteUrl(e) !== e.source_url && <> <a href={rowQuoteUrl(e)} target="_blank" rel="noreferrer">Read the rule</a></>}</p>}
      {children}
      <p className={s.src}>Source: <a href={e.source_url} target="_blank" rel="noreferrer">{e.list_name}</a>, {dateWords(e)}</p>
    </li>
  );
}

/** An expert's planting note for this plant's swaps (tree of heaven: Dr. Huebner), with her words and her study. */
function SwapNoteBox({ note }: { note: SwapNote }) {
  return (
    <div className={s.swapNote}>
      <h4>{note.title}</h4>
      <p>{note.steps}</p>
      <blockquote>
        <p>“{note.quote}”</p>
        <footer>{note.who}</footer>
      </blockquote>
      <p className={s.src}><a href={note.study.url} target="_blank" rel="noreferrer">{note.study.label}</a></p>
    </div>
  );
}

export function SwapList({ swaps, state, forSymbol }: { swaps: SwapPick[]; state: string; forSymbol?: string | null }) {
  if (swaps.length === 0) return null;
  const note = swapNoteFor(forSymbol);
  return (
    <div className={s.swaps}>
      <h3>Plant one of these instead</h3>
      <ul>
        {swaps.map((w) => (
          <li key={w.symbol}><a href={w.url} target="_blank" rel="noreferrer">{capitalize(w.common)}</a> (<em>{w.name}</em>)</li>
        ))}
      </ul>
      <p className={s.small}>USDA PLANTS lists each one as native to {stateEnd(state)} Check sun and soil for your yard.</p>
      {note && <SwapNoteBox note={note} />}
    </div>
  );
}

/** Sources for the notes in the reason (exempt variety, seed law, NJDA guidance): short labels, never a raw URL. */
function NoteLinks({ v }: { v: Verdict }) {
  if (!v.links?.length) return null;
  return (
    <p className={s.src}>
      Also read:{" "}
      {v.links.map((l, i) => (
        <span className={s.each} key={l.url + l.label}>
          {i > 0 && <span className={s.dot}> · </span>}
          <a href={l.url} target="_blank" rel="noreferrer">{l.label}</a>{l.as_of ? `, ${dateWords({ as_of: l.as_of, read_on: l.read_on })}` : ""}
        </span>
      ))}
    </p>
  );
}

/** A clean result still isn't a guarantee: say where to read about hitchhikers. */
function NotAGuarantee({ state }: { state: string }) {
  return (
    <p className={s.small}>
      Plants can carry pests and weed seeds in the pot. <span className={s.each}><a href={HACCP_URL} target="_blank" rel="noreferrer">How the U.S. Fish and Wildlife Service plans for hitchhikers</a></span>
      {state === "CA" && <span className={s.each}><span className={s.dot}> · </span><a href={ISCC_URL} target="_blank" rel="noreferrer">California's invasive species list (ISCC)</a></span>}
    </p>
  );
}

interface VerdictCardProps {
  v: Verdict;
  swaps: SwapPick[];
  draft: Draft | null;
  missing: string[];
  /** The plant that was checked, and why: the shopper said yes to it, or the line prints its full scientific name. */
  checked: PickOption;
  how: "yes" | "scientific";
  /** The id of this card's heading, so the page comes back to it after a yes. */
  id?: string;
  /** The form a "Pick another" button belongs to (QuestionCard.tsx, YES_FORM). */
  form?: string;
  /** Show the questions under a "not listed" answer already open. */
  openQuestions?: boolean;
}

export function VerdictCard({ v, swaps, draft, missing, checked, how, id, form, openQuestions }: VerdictCardProps) {
  return (
    <article className={s.card}>
      <p className={s.input}>You typed: {v.input_text}</p>
      <h2 className={s.name} id={id} tabIndex={-1}>{checked.common ? capitalize(checked.common) : checked.name}{checked.common && <em>{checked.name}</em>}</h2>
      <p className={s.input}>{how === "yes" ? confirmedWords(checked) : SCIENTIFIC_NOTE}</p>
      <VerdictChip v={v} />
      <p className={s.reason}>{v.reason}</p>
      {v.cultivar_note && <p className={s.small}>{v.cultivar_note}</p>}
      <NoteLinks v={v} />
      {v.entries.length > 0 && <ul className={s.rows}>{v.entries.map((e, j) => <EntryRow e={e} key={j} />)}</ul>}
      {v.rung === "NL" && <NotListedNote state={v.state} open={openQuestions} />}
      {v.rung === "NL" && <NotAGuarantee state={v.state} />}
      {(v.rung === "NL" || v.rung === "ADV") && missing.map((m, i) => <p className={s.missing} key={i}>{m}</p>)}
      <SwapList swaps={swaps} state={v.state} forSymbol={v.usda_symbol} />
      {draft && <ReportDraft draft={draft} />}
      {v.usda_symbol && (
        <p className={s.links}>
          <Link href={`/plant/${v.usda_symbol}`}>Every list that names this exact plant</Link>
          {hasUsdaPage(v.usda_symbol) && <a href={usdaUrl(v.usda_symbol)} target="_blank" rel="noreferrer">USDA plant page</a>}
        </p>
      )}
      {form && <div className={s.btns}><button type="submit" form={form} formAction={`/result#${id}`} name="ok" value={undoFor(v.input_text)} className={s.btnAlt}>{PICK_AGAIN}</button></div>}
    </article>
  );
}

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
