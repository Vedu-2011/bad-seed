"use client";
import { useId, useState, type ReactNode } from "react";
import { mailtoFor } from "@/lib/actions";
import type { Block, Chip as ChipT, Pick, VerdictRow } from "@/lib/helper/types";
import { STATE_NAMES, stateName } from "@/lib/states";
import s from "./helper.module.css";

export type Draft = Extract<Block, { kind: "draft" }>;
interface Acts { send: (words: string) => void; busy: boolean; follow: () => void }
type Species = { label: string; latin: string; url: string };

/** Links come from my data files. Anything that isn't a page of this site or an https address is shown as plain words. */
export function To({ href, follow, className, children }: { href: string; follow: () => void; className?: string; children: ReactNode }) {
  if (/^\/(?![/\\])/.test(href)) return <a href={href} className={className} onClick={follow}>{children}</a>;
  if (/^https:\/\//.test(href)) return <a href={href} className={className} target="_blank" rel="noreferrer">{children}</a>;
  return <span>{children}</span>;
}
const TONE = { bad: s.bad, warn: s.warn, info: s.info, ok: s.ok, na: s.ok };
const Chip = ({ chip }: { chip: ChipT }) => <span className={`${s.chip} ${TONE[chip.tone]}`}><span aria-hidden="true">{chip.icon}</span>{chip.words}</span>;

export function Copy({ text, label }: { text: () => string; label: string }) {
  const [msg, setMsg] = useState("");
  const copy = () => navigator.clipboard.writeText(text()).then(() => setMsg("Copied."), () => setMsg("Copy didn't work here. Select the text and copy it yourself."));
  return <><button type="button" className={s.act} onClick={copy}>{label}</button><span className={s.done} role="status">{msg}</span></>;
}

export const Picks = ({ picks, send, busy }: { picks: Pick[]; send: (words: string) => void; busy: boolean }) => (
  <div className={s.picks}>{picks.map((p) => <button key={p.label + p.send} type="button" className={s.pick} disabled={busy} onClick={() => send(p.send)}>{p.label}</button>)}</div>
);

export const StateOptions = () => <>{Object.entries(STATE_NAMES).sort((a, b) => a[1].localeCompare(b[1])).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</>;

function PickState({ send, busy }: Acts) {
  const id = useId();
  const [state, setState] = useState("");
  return (
    <form className={s.card} onSubmit={(e) => { e.preventDefault(); if (state) send(stateName(state)); }}>
      <label className={s.label} htmlFor={id}>Your state</label>
      <div className={s.acts}>
        <select id={id} className={s.field} value={state} onChange={(e) => setState(e.target.value)}><option value="">Pick a state</option><StateOptions /></select>
        <button type="submit" className={s.act} disabled={busy || !state}>Check</button>
      </div>
    </form>
  );
}

const Verdict = ({ row: r, ...acts }: { row: VerdictRow } & Acts) => (
  <li className={s.card}>
    <p className={s.plant}>{r.plant}{r.latin && r.latin.toLowerCase() !== r.plant.toLowerCase() && <em>{r.latin}</em>}</p>
    <Chip chip={r.chip} />
    {!r.chip.words.includes(stateName(r.state)) && <p className={s.small}>For {stateName(r.state)}</p>}
    <p>{r.reason}</p>
    {r.quote && <blockquote className={s.quote}><p>{r.quote.lead}</p><p>“{r.quote.text}”</p></blockquote>}
    {r.limits.map((l) => <p key={l} className={s.small}>{l}</p>)}
    {r.picks && <Picks picks={r.picks} send={acts.send} busy={acts.busy} />}
    {(r.source || r.href) && (
      <p className={s.small}>
        {r.source && <><To href={r.source.url} follow={acts.follow}>{r.source.label}</To>{r.source.date && `, ${r.source.date}`}</>}
        {r.source && r.href && <br />}
        {r.href && <To href={r.href} follow={acts.follow}>More about this plant</To>}
      </p>
    )}
  </li>
);

const SpeciesList = ({ picks, follow }: { picks: Species[]; follow: () => void }) => (
  <ul className={s.species}>{picks.map((p) => <li key={p.label + p.latin}><To href={p.url} follow={follow}>{p.label}</To> <em>{p.latin}</em></li>)}</ul>
);

function DraftCard({ draft, edit, follow }: { draft: Draft; edit: (next: Draft) => void; follow: () => void }) {
  const id = useId();
  const all = () => [draft.to && `To: ${draft.to}`, `Subject: ${draft.subject}`, "", draft.body].filter((l) => l !== undefined).join("\n");
  return (
    <div className={s.card}>
      <p className={s.plant}>{draft.label}</p>
      <p className={s.small}>This is a draft. Change anything you want. I never send it; you do.</p>
      {draft.office && <p className={s.small}>Office: <To href={draft.office.url} follow={follow}>{draft.office.name}</To></p>}
      {draft.to && <p className={s.small}>To: {draft.to}</p>}
      <label className={s.label} htmlFor={`${id}-s`}>Subject</label>
      <input id={`${id}-s`} className={s.field} value={draft.subject} onChange={(e) => edit({ ...draft, subject: e.target.value })} />
      <label className={s.label} htmlFor={`${id}-b`}>Message</label>
      <textarea id={`${id}-b`} className={`${s.field} ${s.body}`} value={draft.body} onChange={(e) => edit({ ...draft, body: e.target.value })} />
      <div className={s.acts}>
        <Copy text={all} label="Copy" />
        {draft.email && draft.to && <a className={s.alt} href={mailtoFor({ to: draft.to, subject: draft.subject, body: draft.body, officeName: draft.office?.name ?? "", officePage: draft.office?.url ?? "" })}>Open in my email app</a>}
      </div>
    </div>
  );
}

/** Draws one card. Every plant name, verdict, date, quote and link on it came from the checker, not from the AI's words. */
export function BlockCard({ block: b, last, edit, ...acts }: { block: Block; last: boolean; edit: (next: Draft) => void } & Acts) {
  switch (b.kind) {
    case "verdicts": return <><ul className={s.rows}>{b.rows.map((r, i) => <Verdict key={i} row={r} {...acts} />)}</ul>{b.note && <p className={s.small}>{b.note}</p>}</>;
    case "states": return (
      <div className={s.card}>
        <p className={s.plant}>{b.plant}</p>
        {b.groups.map((g, i) => <div key={i} className={s.group}><Chip chip={g.chip} /><p>{g.states.map(stateName).join(", ")}</p></div>)}
        {b.href && <p className={s.small}><To href={b.href} follow={acts.follow}>More about this plant</To></p>}
      </div>
    );
    case "swaps": return (
      <div className={s.card}>
        {b.picks.length > 0 && <><p className={s.plant}>Instead of {b.plant}</p><SpeciesList picks={b.picks} follow={acts.follow} /></>}
        {b.note && <div className={s.group}><p><strong>{b.note.title}</strong></p><p>{b.note.text}</p><p className={s.small}>{b.note.who} <To href={b.note.url} follow={acts.follow}>{b.note.label}</To></p></div>}
      </div>
    );
    case "natives": return <div className={s.card}><p className={s.plant}>Native {b.what} in {stateName(b.state)}</p><SpeciesList picks={b.picks} follow={acts.follow} /></div>;
    case "list": return (
      <div className={s.card}>
        <p className={s.plant}>Your list for {stateName(b.state)}</p>
        {b.lines.length > 0 && <ul className={s.lines}>{b.lines.map((l, i) => <li key={i}><span>{l.text}</span>{l.was && <small>instead of {l.was}</small>}{l.chip && <Chip chip={l.chip} />}</li>)}</ul>}
        {b.out.length > 0 && <p className={s.small}>Taken out: {b.out.join(", ")}</p>}
        {b.note && <p className={s.small}>{b.note}</p>}
        {b.lines.length > 0 && <div className={s.acts}><Copy text={() => b.lines.map((l) => l.text).join("\n")} label="Copy" /><To href={b.href} follow={acts.follow} className={s.alt}>Open full check</To></div>}
      </div>
    );
    case "pickState": return last ? <PickState {...acts} /> : null;
    case "draft": return <DraftCard draft={b} edit={edit} follow={acts.follow} />;
    case "next": return last ? <Picks picks={b.picks} send={acts.send} busy={acts.busy} /> : null;
    case "links": return <ul className={s.links}>{b.links.map((l) => <li key={l.href + l.label}><To href={l.href} follow={acts.follow}>{l.label}</To></li>)}</ul>;
    default: return null;
  }
}
