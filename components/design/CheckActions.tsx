"use client";
import type { MouseEvent, ReactNode } from "react";

/* Works without JavaScript: the address part after # picks what the white panel shows (see :target in app/home.css).
   A second click has to scroll too, and setting the same # again doesn't, so it scrolls itself. */
const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** Opens the paste box and puts the cursor in it. */
export function OwnListLink({ className, children }: { className: string; children: ReactNode }) {
  return (
    <a className={className} href="#my-list" onClick={(e) => {
      if (!plainClick(e)) return;
      e.preventDefault(); // the browser's own jump would take the cursor out of the box again
      window.location.hash = "my-list";
      document.getElementById("my-list")?.scrollIntoView();
      document.getElementById("list")?.focus({ preventScroll: true });
    }}>{children}</a>
  );
}
