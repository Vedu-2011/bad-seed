"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { QUESTION } from "@/lib/confirm-words";

export interface SampleRow { name: string; plant: string; ok: string; tone: string; says: string; why: string }
const STAGGER_MS = 140;

/**
 * Four plants to try. Each row asks first and answers after its own yes. Without JavaScript a yes opens the same four on the result
 * page with that one plant confirmed. `children` is the button that opens the paste box.
 */
export function SampleRows({ rows, label, state, children }: { rows: SampleRow[]; label: string; state: string; children: ReactNode }) {
  const [yes, setYes] = useState<string[]>([]);
  const list = useRef<HTMLUListElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const say = (name: string) => setYes((was) => (was.includes(name) ? was : [...was, name]));
  /** The pressed button goes away, so the keyboard moves on to the next question, or to the answer after the last one. */
  const sayOne = (name: string, i: number) => {
    say(name);
    requestAnimationFrame(() => {
      const items = [...(list.current?.children ?? [])];
      (items.slice(i + 1).map((li) => li.querySelector("button")).find(Boolean) ?? items[i]?.querySelector<HTMLElement>(".hm-tag"))?.focus({ preventScroll: true });
    });
  };
  const sayAll = () => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    timers.current = rows.map((r, i) => setTimeout(() => say(r.name), still ? 0 : i * STAGGER_MS));
    // The button is hidden once all four have an answer, so the keyboard goes to the first answer.
    timers.current.push(setTimeout(() => list.current?.querySelector<HTMLElement>(".hm-tag")?.focus({ preventScroll: true }), still ? 0 : (rows.length - 1) * STAGGER_MS));
  };
  return (
    <form action="/result" method="get" onSubmit={(e) => e.preventDefault()}>
      <input type="hidden" name="state" value={state} />
      <input type="hidden" name="list" value={rows.map((r) => r.name).join("\n")} />
      <ul className="hm-rows" ref={list} aria-label={label} aria-live="polite">
        {rows.map((r, i) => {
          const seen = yes.includes(r.name);
          return (
            <li key={r.name} className={seen ? `is-${r.tone}` : undefined}>
              <span className="hm-row-dot" aria-hidden="true" />
              <div><b>{r.name}</b><small>{seen ? r.why : <>{QUESTION} <em>{r.plant}</em></>}</small></div>
              {seen
                ? <span className="hm-tag" tabIndex={-1}>{r.says}</span>
                : <button className="hm-btn is-line" name="ok" value={r.ok} aria-label={`Yes, ${r.name} is the plant`} onClick={() => sayOne(r.name, i)}>Yes</button>}
            </li>
          );
        })}
      </ul>
      <div className="hm-foot-row">
        {children}
        <button type="button" className="hm-link hm-needs-js" style={yes.length === rows.length ? { visibility: "hidden" } : undefined} onClick={sayAll}>Say yes to all four</button>
      </div>
    </form>
  );
}
