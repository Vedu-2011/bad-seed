import type { ReactNode } from "react";
import Link from "next/link";
import type { ListEntry, Verdict } from "@/lib/schema";
import type { Guess } from "@/lib/check";
import { GUESS_WHY, plantWords } from "@/lib/ai-reader/client";
import { HACCP_URL, ISCC_URL, RUNG_ICON, dateWords, entryWords, quoteLead, shownLimits, toneOf } from "@/lib/copy";
import { hasUsdaPage, rowQuoteUrl, usdaUrl, type ReportDraft as Draft, type SwapPick } from "@/lib/actions";
import { stateEnd } from "@/lib/states";
import { swapNoteFor, type SwapNote } from "@/lib/swap-notes";
import { chipWords } from "@/lib/dates";
import { ReportDraft } from "../actions/ReportDraft";
import { needsName } from "@/lib/pick-rule";
import { NamePick } from "./NamePick";
import s from "./verdict.module.css";

export function VerdictChip({ v }: { v: Verdict }) {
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

/** "Can't tell" is a dead end unless it says what to try next: the plants the name could be, or the close spelling. */
export function TryInstead({ v, recheck }: { v: Verdict; recheck?: (name: string) => string }) {
  if (!recheck || v.rung !== "CT") return null;
  const tries = [
    ...(v.suggestion ? [{ key: "s", label: `Check “${v.suggestion}” instead`, name: v.suggestion }] : []),
    ...(v.candidates ?? []).map((c) => ({ key: c.symbol, label: `Check ${c.query ?? c.name}`, name: c.query ?? c.name })),
    // One line per plant, so the recheck reads each part as its own plant.
    ...(v.split?.length ? [{ key: "split", label: `Check as ${v.split.length} plants`, name: v.split.join("\n") }] : []),
  ];
  if (tries.length === 0) return null;
  return (
    <p className={s.links}>
      {tries.map((t) => <Link key={t.key} href={recheck(t.name)}>{t.label}</Link>)}
    </p>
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
  /** Link to the same check with this one line swapped for another name. */
  recheck?: (name: string) => string;
  /** The plant the AI read this line as, when my own reader couldn't. */
  aiName?: string;
  /** What the AI thinks it is, when I can't take that as the answer. */
  guess?: Guess;
}

export function VerdictCard({ v, swaps, draft, missing, recheck, aiName, guess }: VerdictCardProps) {
  return (
    <article className={s.card}>
      {/* No plant name to use as the heading on a "Can't tell" card, so the typed line is the heading. Looks the same. */}
      {v.usda_symbol ? <p className={s.input}>You typed: {v.input_text}</p> : <h2 className={s.input}>You typed: {v.input_text}</h2>}
      {v.usda_symbol && (
        <h2 className={s.name}>{v.common_name ? capitalize(v.common_name) : v.name}{v.common_name && <em>{v.name}</em>}</h2>
      )}
      {aiName && <p className={s.missing}>AI read this line as <em>{aiName}</em>. AI can be wrong, so make sure it&apos;s the plant you mean. The answer below comes from the lists, not from AI.</p>}
      <VerdictChip v={v} />
      <p className={s.reason}>{v.reason}</p>
      {v.cultivar_note && <p className={s.small}>{v.cultivar_note}</p>}
      <NoteLinks v={v} />
      {guess && recheck && (
        <div className={s.missing}>
          <p>AI&apos;s guess: <strong>{plantWords(guess)}</strong>. {GUESS_WHY}</p>
          <p className={s.links}><Link href={recheck(guess.check)}>Check {guess.check}</Link></p>
        </div>
      )}
      <TryInstead v={v} recheck={recheck} />
      {needsName(v) && <NamePick key={`${v.state} ${v.input_text}`} state={v.state} />}
      {v.entries.length > 0 && <ul className={s.rows}>{v.entries.map((e, j) => <EntryRow e={e} key={j} />)}</ul>}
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
    </article>
  );
}

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
