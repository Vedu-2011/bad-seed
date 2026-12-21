"use client";
import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { SeedPod } from "./SeedPod";

/** `label` is the picker text: the name, plus "(federal list only)" when the state has no lists of its own. */
export interface StateStat { name: string; label: string; plants: number; lists: number }
interface Props {
  stats: Record<string, StateStat>;
  defaultState: string;
  defaultList: string;
  checkedOn: string; // "Dec 20, 2026"
  isSample: boolean;
}

const COUNT_MS = 750;

/** Counts from the number on screen to `target`. Reduced motion: jumps. Starts at 0 once, on first load. */
function useCountTo(target: number): number {
  const [shown, setShown] = useState(target);
  const from = useRef<number | null>(null);
  const raf = useRef(0);
  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = from.current === null ? 0 : from.current;
    if (reduce || start === target) { from.current = target; setShown(target); return; }
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / COUNT_MS);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const v = Math.round(start + (target - start) * eased);
      from.current = v;
      setShown(v);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target]);
  return shown;
}

export function Hero({ stats, defaultState, defaultList, checkedOn, isSample }: Props) {
  const [code, setCode] = useState(defaultState);
  const cur = stats[code] ?? stats[defaultState];
  const shown = useCountTo(cur.plants);
  const n = (v: number) => v.toLocaleString("en-US");

  return (
    <section className="bleed hero" aria-labelledby="hero-claim">
      <SeedPod className="hero-pod" />
      <div className="hero-inner">
        <h1 id="hero-claim" className="hero-claim">
          <span className="sr-only" aria-live="polite">{n(cur.plants)} plants are on a noxious or invasive plant list in {cur.name}.</span>
          <span className="hero-num" aria-hidden="true">{n(shown)}</span>
        </h1>
        <p className="hero-sentence">
          <span aria-hidden="true">plants are on a noxious or invasive plant list in </span>
          <span className="state-pick">
            <span aria-hidden="true">{cur.name}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" /></svg>
            <select aria-label="Your state" id="state" name="state" form="check-form" value={code} onChange={(e) => setCode(e.target.value)} required>
              {Object.entries(stats).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </span>
          <span aria-hidden="true">.</span>
        </p>
        <p className="hero-source">
          {cur.lists} official lists, checked {checkedOn}{isSample ? ", SAMPLE data" : ""}. <Link href="/method#sources">How I got this</Link>
        </p>
      </div>

      <form id="check-form" className="packet" action="/result" method="get">
        <div className="packet-body">
          <label htmlFor="list">Your plants, one per line</label>
          <textarea id="list" name="list" defaultValue={defaultList} required rows={4} spellCheck={false} />
        </div>
        <div className="packet-act">
          <button type="submit" id="check-btn">Check my plants</button>
          <p className="note">I match names. I don't read photos.</p>
        </div>
      </form>
    </section>
  );
}
