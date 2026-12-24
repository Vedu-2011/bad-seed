"use client";
import type { MouseEvent } from "react";
import { RUN_CHECK_EVENT } from "./ListCheck";

interface Props {
  /** The same garden on the full check page. The button is a plain link to it until this script runs. */
  href: string;
  /** id of the section that checks the sample garden on this page */
  target: string;
}

/**
 * The first screen's one button. Without scripts it opens the full check with the sample garden filled in.
 * With scripts it scrolls down to the sample garden and runs the check there, so the answer shows up right away.
 */
export function HeroTry({ href, target }: Props) {
  const tap = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // opening it in a new tab still works
    const el = document.getElementById(target);
    if (!el) return;
    e.preventDefault();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    window.dispatchEvent(new Event(RUN_CHECK_EVENT));
  };
  return <a className="btn" href={href} onClick={tap}>Try a sample garden</a>;
}
