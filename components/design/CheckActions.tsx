"use client";
import type { MouseEvent, ReactNode } from "react";

/* Both links work without JavaScript: the address part after # picks what the white panel shows (see :target in app/home.css).
   The browser still follows the link itself. That scrolls to the panel even when the address already ends in the same #. */
const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** Shows the sample garden's answers and plays the rows in again. */
export function SampleLink({ className, children }: { className: string; children: ReactNode }) {
  return (
    <a className={className} href="#sample" onClick={(e) => {
      if (!plainClick(e)) return;
      document.getElementById("sample")?.getAnimations({ subtree: true }).forEach((a) => { a.cancel(); a.play(); });
    }}>{children}</a>
  );
}

/** Opens the paste box and puts the cursor in it. */
export function OwnListLink({ className, children }: { className: string; children: ReactNode }) {
  return (
    <a className={className} href="#my-list" onClick={(e) => {
      if (!plainClick(e)) return;
      window.location.hash = "my-list"; // shows the box now, so it can take the cursor
      document.getElementById("list")?.focus({ preventScroll: true });
    }}>{children}</a>
  );
}
