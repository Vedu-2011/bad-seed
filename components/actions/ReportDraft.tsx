"use client";
import { useId, useState } from "react";
import { mailtoFor, type ReportDraft as Draft } from "@/lib/actions";
import { CopyButton } from "./CopyButton";
import s from "../verdict/verdict.module.css";

/** "Report this listing": an editable draft. Bad Seed never sends it; the person copies it or opens their own email app. */
export function ReportDraft({ draft }: { draft: Draft }) {
  const id = useId();
  const [to, setTo] = useState(draft.to);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const all = () => `To: ${to}\nSubject: ${subject}\n\n${body}`;
  return (
    <details className={s.report}>
      <summary className={s.summary}>Report this listing</summary>
      <p className={s.small}>This is a draft. Change anything you want. I never send it; you do, from your own email.</p>
      <label className={s.label} htmlFor={`${id}-to`}>To</label>
      <input id={`${id}-to`} className={s.field} type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Find the address on the office page" />
      <p className={`${s.small} ${s.office}`}>
        Office: <a href={draft.officePage} target="_blank" rel="noreferrer">{draft.officeName}</a>
        {!draft.to && " (I don't have a checked email for this office, so I left it blank.)"}
      </p>
      <label className={s.label} htmlFor={`${id}-subject`}>Subject</label>
      <input id={`${id}-subject`} className={s.field} value={subject} onChange={(e) => setSubject(e.target.value)} />
      <label className={s.label} htmlFor={`${id}-body`}>Message</label>
      <textarea id={`${id}-body`} className={s.field} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className={s.btns}>
        <CopyButton text={all} label="Copy draft" />
        <a className={s.btnAlt} href={mailtoFor({ ...draft, to, subject, body })}>Open in my email app</a>
      </div>
    </details>
  );
}
