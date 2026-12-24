"use client";
import { useEffect, useRef, useState } from "react";
import s from "../verdict/verdict.module.css";

export interface SampleAnswer { name: string; words: string; icon: string; tone: "bad" | "warn" | "info" | "ok" | "na" }
interface Props {
  answers: SampleAnswer[];
  /** plant name -> a native plant the checker offers in its place */
  instead: Record<string, string>;
  stateName: string;
  /** the same garden on the full check page */
  href: string;
}

/** The first screen's button sends this to run the check again. */
export const RUN_CHECK_EVENT = "badseed:run-check";
type Run = "done" | "wait" | "go";
const IN_VIEW = 0.5;

/**
 * The sample garden, checked line by line: the page's one signature motion.
 * The answers come from the real checker at build time. The page is drawn with every answer showing (no script, reduced motion, or a
 * page opened lower down). Only when the list is still below the screen does the script hide the answers, then play the check once
 * when half the list is in view. The first screen's button plays it again.
 */
export function ListCheck({ answers, instead, stateName, href }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState<Run>("done");

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let armed = el.getBoundingClientRect().top > window.innerHeight; // still below the screen: hide the answers until it comes up
    if (armed) setRun("wait");
    const seen = new IntersectionObserver(([e]) => {
      if (!armed || !e.isIntersecting) return;
      armed = false;
      setRun("go");
    }, { threshold: IN_VIEW });
    seen.observe(el);
    const again = () => {
      armed = true;
      setRun("wait");
      seen.unobserve(el);
      requestAnimationFrame(() => seen.observe(el)); // observing again reports where it is now, so a list already on screen plays at once
    };
    window.addEventListener(RUN_CHECK_EVENT, again);
    return () => { seen.disconnect(); window.removeEventListener(RUN_CHECK_EVENT, again); };
  }, []);

  return (
    <div className="hm-check" ref={box} data-run={run} style={{ "--rows": answers.length } as React.CSSProperties}>
      <p className="hm-check-head">Sample garden in {stateName}</p>
      <div className="hm-check-rows">
        <span className="hm-scan" aria-hidden="true" />
        <ol className="hm-check-list">
          {answers.map((a, i) => (
            <li key={a.name} data-tone={a.tone} style={{ "--i": i } as React.CSSProperties}>
              <strong>{a.name}</strong>
              <span className={`${s.chip} ${s[a.tone]}`}><span aria-hidden="true">{a.icon}</span>{a.words}</span>
              {instead[a.name] && <span className="hm-instead">Plant instead: <b>{instead[a.name]}</b></span>}
            </li>
          ))}
        </ol>
      </div>
      <p className="hm-check-foot">Not on a list doesn&apos;t mean harmless. <a href={href}>See the sources and what to plant instead</a></p>
    </div>
  );
}
