"use client";
import { useState, type MouseEvent } from "react";
import s from "../verdict/verdict.module.css";

export interface SampleAnswer { name: string; words: string; icon: string; tone: "bad" | "warn" | "info" | "ok" | "na" }
interface Props {
  answers: SampleAnswer[];
  stateName: string;
  /** The same garden on the full check page. The button is a plain link to it until this script runs. */
  href: string;
  children: React.ReactNode;
}

/**
 * The sentence, the one button and the product picture. The button swaps the picture for the sample garden's real answers, worked out
 * when the site was built by the same checker the full page uses. The answers arriving one by one are the only thing that moves here.
 */
export function HeroTry({ answers, stateName, href, children }: Props) {
  const [open, setOpen] = useState(false);
  const tap = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // opening it in a new tab still works
    if (!open) { e.preventDefault(); setOpen(true); }
    else if (e.detail > 1) e.preventDefault(); // the second half of a double click must not jump down the page
  };
  return (
    <>
      <div className="hm-ask">
        <p>Buying plants? Paste your list, or check a shop&apos;s plant page, and see which ones are on your state&apos;s noxious or invasive lists.</p>
        <a className="btn" href={open ? "#check" : href} onClick={tap}>{open ? "Check my own list" : "Try a sample garden"}</a>
      </div>
      <div className="hm-shot" aria-live="polite">
        {open ? (
          <div className="hm-answers">
            <h2>Sample garden in {stateName}</h2>
            <ul>
              {answers.map((a) => (
                <li key={a.name}>
                  <strong>{a.name}</strong>
                  <span className={`${s.chip} ${s[a.tone]}`}><span aria-hidden="true">{a.icon}</span>{a.words}</span>
                </li>
              ))}
            </ul>
            <p>Not on a list doesn&apos;t mean harmless. <a href={href}>See the sources and what to plant instead</a></p>
          </div>
        ) : children}
      </div>
    </>
  );
}
