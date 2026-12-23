"use client";
import { useEffect } from "react";
import { INTRO_DONE_EVENT, WIDE_QUERY } from "@/lib/motion/podState";

/**
 * Inline script at the top of the home page: on wide screens with motion on, hide the intro pieces until GSAP shows them.
 * The first visit of a browser session also gets the gold sheet. A 2.6 s timer shows everything if the scripts never come.
 */
export const INTRO_WAIT_SCRIPT =
  "try{var d=document.documentElement;if(matchMedia('(min-width:768px)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('mw');if(!sessionStorage.getItem('bs-pl')){d.classList.add('pl');sessionStorage.setItem('bs-pl','1')}setTimeout(function(){if(d.classList.contains('mw')&&!d.classList.contains('mr')){d.classList.remove('mw','pl');dispatchEvent(new Event('" + INTRO_DONE_EVENT + "'))}},2600)}}catch(e){}";

/** Loads the home page's motion. Reduced motion: nothing loads and everything shows its final state. */
export function HomeMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | undefined;
    let gone = false;
    let started = false;
    const start = async () => {
      if (started) return;
      started = true;
      const { startHome } = await import("@/lib/motion/home");
      if (!gone) stop = startHome();
    };
    // phones have no load timeline, so the scripts wait for the first scroll or touch and the page loads light
    const wide = window.matchMedia(WIDE_QUERY).matches;
    const wake = ["scroll", "touchstart", "pointerdown", "keydown"] as const;
    if (wide) void start();
    else wake.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
    return () => {
      gone = true;
      wake.forEach((e) => window.removeEventListener(e, start));
      stop?.();
    };
  }, []);
  return null;
}
